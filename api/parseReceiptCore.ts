/**
 * 共用的辨識代理核心：serverless 與 Vite dev middleware 都呼叫這裡。
 * 照片直接轉成 base64 送給 Gemini，不在伺服器留下任何檔案。
 */

export interface ParseReceiptEnv {
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
}

const MAX_BYTES = 10 * 1024 * 1024;
const WINDOW_MS = 60_000;
const LIMIT_PER_WINDOW = 12;
const buckets = new Map<string, { count: number; resetAt: number }>();

const cors: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function json(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors, ...extra },
  });
}

function rateLimit(ip: string): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  const current = buckets.get(ip);
  if (!current || now >= current.resetAt) {
    buckets.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return { ok: true, retryAfter: 0 };
  }
  current.count += 1;
  return {
    ok: current.count <= LIMIT_PER_WINDOW,
    retryAfter: Math.ceil((current.resetAt - now) / 1000),
  };
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function extractJson(text: string): unknown {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  return JSON.parse(cleaned);
}

const prompt = `你是日本收據辨識助理。辨識一張照片，只輸出一個 JSON 物件，不要 markdown、不要解釋。
欄位：
- txType: PURCHASE | TOPUP | REFUND
- date: YYYY-MM-DD；time: HH:mm；看不清就 null，絕對不要猜。
- merchantRaw: 收據上的原文店名
- merchantZh: 繁體中文店名（不要簡體字）
- summaryZh: 繁體中文簡短品項，例如 拉麵、藥妝、服飾
- totalJpy: 收據上的日圓總金額（數字）。若為 DCC 台幣結帳，仍要填日圓金額。
- dccTwd: 只有當收據上另列台幣金額（DCC）才填數字，否則 null
- payments: 陣列，每筆 { type, cardId, printedLast4, providerName, amountJpy }
  - type: CREDIT_CARD | IC_CARD | E_PAY | CASH | UNKNOWN
  - cardId 永遠 null
  - printedLast4: 信用卡收據或刷卡單常會印卡號：例如 ****1234、末4碼 1234、下4桁 1234、card no. xxxx1234；若印的是完整卡號（如 4910 1234 5678 9012），請取「最後四碼」9012。只輸出4位數字，不要輸出星號或字幕。會員編號、訂單編號、發票號碼、門市編號、條碼號碼都不是卡號，絕對不可填。看不到明確卡號末四碼就填 null。
  - providerName: 看到的卡別/支付名稱。信用卡只能填 Mastercard / VISA / JCB / AMEX / 其他；交通卡或電子支付填 Suica / PASMO / LINE Pay / icash 等；看不到就 null
  - amountJpy 為數字
- confidence: 字體清楚且金額明確填 HIGH，其餘填 LOW
看不到的欄位一律 null 或空字串，不要推測。`;

type GeminiModel = { name?: string; supportedGenerationMethods?: string[] };

let cachedModel: { name: string; at: number } | null = null;
const MODEL_CACHE_MS = 10 * 60_000;

function normalizeModelName(name: string): string {
  return name.replace(/^models\//, '').trim();
}

function scoreModel(name: string): number {
  const n = name.toLowerCase();
  let score = 0;
  if (n.includes('flash')) score += 50;
  if (n.includes('lite')) score += 10;
  if (n.includes('latest')) score += 5;
  if (n.includes('preview')) score -= 5;
  if (n.includes('pro')) score -= 10;
  if (n.includes('image')) score -= 20;
  if (n.includes('tts')) score -= 50;
  if (n.includes('embedding')) score -= 100;
  // prefer newer-ish version hints
  const m = n.match(/gemini-(\d+(?:\.\d+)?)/);
  if (m) score += Math.min(20, Number(m[1]) * 5);
  return score;
}

async function listAvailableModels(apiKey: string): Promise<string[]> {
  try {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', {
      headers: { 'x-goog-api-key': apiKey },
    });
    if (!res.ok) return [];
    const data = await res.json().catch(() => null) as { models?: GeminiModel[] } | null;
    const models = (data?.models ?? [])
      .filter((m) => (m.supportedGenerationMethods ?? []).includes('generateContent'))
      .map((m) => normalizeModelName(m.name ?? ''))
      .filter((n) => n.startsWith('gemini-'));
    models.sort((a, b) => scoreModel(b) - scoreModel(a));
    return models;
  } catch {
    return [];
  }
}

function isModelUnavailable(status: number, message: string): boolean {
  const m = message.toLowerCase();
  return status === 404 || (status === 400 && (m.includes('model') || m.includes('not found') || m.includes('not supported')));
}

async function callGemini(model: string, apiKey: string, mime: string, bytes: Uint8Array): Promise<{ ok: true; text: string } | { ok: false; status: number; message: string }> {
  let upstream: Response;
  try {
    upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mime, data: toBase64(bytes) } },
            ],
          }],
          generationConfig: { temperature: 0, responseMimeType: 'application/json' },
        }),
      },
    );
  } catch {
    return { ok: false, status: 502, message: '無法連到辨識服務' };
  }

  if (!upstream.ok) {
    const errBody = await upstream.text().catch(() => '');
    let reason = '';
    try {
      const j = JSON.parse(errBody);
      reason = j?.error?.message || j?.error?.status || '';
    } catch {
      reason = errBody.slice(0, 160);
    }
    return { ok: false, status: upstream.status, message: reason || `HTTP ${upstream.status}` };
  }

  const data = await upstream.json().catch(() => null) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  } | null;
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
  if (!text) return { ok: false, status: 502, message: '辨識服務沒有回傳內容' };
  return { ok: true, text };
}

async function resolveAndCall(apiKey: string, configuredModel: string | undefined, mime: string, bytes: Uint8Array) {
  const tried = new Set<string>();
  const candidates: string[] = [];

  const push = (name: string | undefined | null) => {
    const n = name ? normalizeModelName(name) : '';
    if (!n || tried.has(n)) return;
    tried.add(n);
    candidates.push(n);
  };

  push(configuredModel);
  if (!configuredModel && cachedModel && Date.now() - cachedModel.at < MODEL_CACHE_MS) push(cachedModel.name);

  // 先試已知候選；失敗且是模型不可用時再動態查清單
  let lastError: { status: number; message: string } | null = null;
  for (const model of candidates) {
    const result = await callGemini(model, apiKey, mime, bytes);
    if (result.ok) {
      cachedModel = { name: model, at: Date.now() };
      return result;
    }
    lastError = { status: result.status, message: result.message };
    if (!isModelUnavailable(result.status, result.message)) return result;
  }

  const listed = await listAvailableModels(apiKey);
  for (const model of listed) {
    if (tried.has(model)) continue;
    tried.add(model);
    const result = await callGemini(model, apiKey, mime, bytes);
    if (result.ok) {
      cachedModel = { name: model, at: Date.now() };
      return result;
    }
    lastError = { status: result.status, message: result.message };
    if (!isModelUnavailable(result.status, result.message)) return result;
  }

  if (lastError) return { ok: false as const, ...lastError };
  return { ok: false as const, status: 502, message: '找不到可用的辨識模型' };
}

export async function handleParseReceipt(req: Request, env: ParseReceiptEnv): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return json({ error: '只接受 POST' }, 405, { Allow: 'POST' });

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const limit = rateLimit(ip);
  if (!limit.ok) return json({ error: '太少人了，請稍後再試' }, 429, { 'Retry-After': String(limit.retryAfter) });

  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) return json({ error: '伺服器尚未設定 GEMINI_API_KEY' }, 503);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json({ error: '上傳格式不正確' }, 400);
  }
  const file = form.get('image');
  if (!(file instanceof Blob)) return json({ error: '沒有收到照片' }, 400);
  if (file.size > MAX_BYTES) return json({ error: '照片太大（上限 10MB）' }, 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = file.type || 'image/jpeg';
  const configuredModel = env.GEMINI_MODEL?.trim() || undefined;

  const result = await resolveAndCall(apiKey, configuredModel, mime, bytes);
  if (!result.ok) {
    if (result.status === 429) {
      return json({ error: '辨識服務繁忙，請稍後再試' }, 429, { 'Retry-After': '5' });
    }
    const msg = result.message.includes('API key') || result.status === 401 || result.status === 403
      ? `辨識服務驗證失敗：${result.message}`
      : isModelUnavailable(result.status, result.message)
        ? `找不到可用的辨識模型：${result.message}`
        : `辨識服務錯誤：${result.message}`;
    return json({ error: msg }, 502);
  }

  try {
    return json({ draft: extractJson(result.text) });
  } catch {
    return json({ error: '辨識結果無法解析' }, 502);
  }
}
