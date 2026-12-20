import { z } from 'zod';
import type { ReceiptDraft, ReceiptItem } from '@/types';

/** AI 只做：辨識欄位、翻譯、判斷是否模糊。輸出須通過 Zod 驗證，看不到填 null，不得猜測。 */
const last4Schema = z.string().regex(/^\d{4}$/).nullable();

/** 模型常回 13:45:00、9:05、空白字串；先正規化，認不出就當 null，不要整筆丟掉。 */
function normalizeTime(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  if (!s) return null;
  const m = s.match(/(\d{1,2}):(\d{2})(?::\d{2})?/);
  if (!m) return null;
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  if (hour > 23 || minute > 59) return null;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/** 模型常回 2026/12/24 或 2026-12-24 00:00:00；只取年月日。 */
function normalizeDate(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  if (!s) return null;
  const m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (!m) return null;
  const [, year, month, day] = m;
  const normalized = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  return Number.isNaN(new Date(`${normalized}T00:00:00`).getTime()) ? null : normalized;
}

export const receiptDraftSchema = z.object({
  txType: z.enum(['PURCHASE', 'TOPUP', 'REFUND']),
  date: z.preprocess(normalizeDate, z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable()),
  time: z.preprocess(normalizeTime, z.string().regex(/^\d{2}:\d{2}$/).nullable()),
  merchantRaw: z.string(),
  merchantZh: z.string(),
  summaryZh: z.string(),
  totalJpy: z.number().nullable(),
  dccTwd: z.number().nullable(),
  payments: z.array(z.object({
    type: z.enum(['CREDIT_CARD', 'IC_CARD', 'E_PAY', 'CASH', 'UNKNOWN']),
    cardId: z.string().nullable(),
    printedLast4: z.preprocess((v) => {
      if (v === null || v === undefined) return null;
      const s = String(v).trim();
      if (!s) return null;
      // 會員/訂單/發票/門市/條碼編號一律不是卡號，即使剛好四碼也不收。
      if (/(會員|訂單|發票|門市|條碼|order|invoice|barcode|store\s*no)/i.test(s)) return null;
      // ****1234 / 末4碼 1234 / 下4桁 1234 / card no. xxxx1234 都取最後四碼。
      const masked = s.match(/^\*{2,}\s*(\d{4})$/);
      if (masked) return masked[1];
      const cardContext = /(末\s*4\s*碼|末四碼|下\s*4\s*桁|下四桁|card\s*(?:no\.?|number|#)|卡號)/i.test(s);
      if (cardContext) return s.match(/(\d{4})\s*$/)?.[1] ?? null;
      return /^\d{4}$/.test(s) ? s : null;
    }, last4Schema),
    providerName: z.string().nullable().optional(),
    amountJpy: z.number(),
  })),
  confidence: z.enum(['HIGH', 'LOW']),
});

export interface ReceiptProvider {
  parseReceipt(image: Blob): Promise<ReceiptDraft>;
}

export class RateLimitError extends Error {
  constructor(message = '已超過辨識額度，請稍後再試') {
    super(message);
    this.name = 'RateLimitError';
  }
}

export class ProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProviderError';
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Gemini 只透過 serverless proxy 呼叫，API key 不進前端。429 用指數退避重試。 */
class GeminiProxyProvider implements ReceiptProvider {
  constructor(private readonly endpoint = '/api/parse-receipt') {}

  async parseReceipt(image: Blob): Promise<ReceiptDraft> {
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt > 0) await wait(1000 * 2 ** (attempt - 1));
      const form = new FormData();
      form.append('image', image, 'receipt.jpg');
      let res: Response;
      try {
        res = await fetch(this.endpoint, { method: 'POST', body: form });
      } catch {
        throw new ProviderError('連不上辨識服務，請檢查網路');
      }
      if (res.status === 429) continue;
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new ProviderError(`辨識失敗（${res.status}）${text ? `：${text.slice(0, 120)}` : ''}`);
      }
      const data = await res.json().catch(() => null) as { draft?: unknown } | null;
      if (!data?.draft) throw new ProviderError('辨識服務回傳格式不正確');
      return validateDraft(data.draft);
    }
    throw new RateLimitError();
  }
}

let provider: ReceiptProvider | null = null;

/** 只換 provider 與環境變數，不改畫面與計算邏輯。 */
export function getProvider(): ReceiptProvider {
  if (!provider) provider = new GeminiProxyProvider();
  return provider;
}

const fieldNames: Record<string, string> = {
  date: '日期',
  time: '時間',
  txType: '交易類型',
  totalJpy: '金額',
  dccTwd: '台幣金額',
  payments: '付款方式',
  confidence: '信心程度',
};

export function validateDraft(data: unknown): ReceiptDraft {
  const result = receiptDraftSchema.safeParse(data);
  if (result.success) return result.data;
  const fields = [...new Set(result.error.issues.map((issue) => {
    const key = String(issue.path[0] ?? '');
    return fieldNames[key] ?? key;
  }).filter(Boolean))].join('、');
  throw new ProviderError(fields
    ? `辨識結果的「${fields}」格式不正確，請再試一次`
    : '辨識結果格式不正確，請再試一次');
}

function keep<T>(item: ReceiptItem, current: T | null, incoming: T | null): T | null {
  return item.manuallyEdited && current !== null ? current : incoming;
}

function keepText(item: ReceiptItem, current: string, incoming: string): string {
  return item.manuallyEdited && current.trim() !== '' ? current : incoming;
}

function mergePayments(item: ReceiptItem, draft: ReceiptDraft): ReceiptItem['payments'] {
  if (!item.manuallyEdited || item.payments.length === 0) return draft.payments;
  // 手改過：保留使用者選的付款方式/卡片分組，但補上 AI 新辨識到的末四碼/卡別（若原本沒有）
  return item.payments.map((p, i) => {
    const d = draft.payments[i] ?? draft.payments[0];
    if (!d) return p;
    return {
      ...p,
      printedLast4: p.printedLast4 ?? d.printedLast4 ?? null,
      providerName: p.providerName ?? d.providerName ?? null,
    };
  });
}

/** AI 重讀時，手改過的欄位保留；沒填過的欄位才補上。 */
export function applyDraft(item: ReceiptItem, draft: ReceiptDraft): ReceiptItem {
  return {
    ...item,
    status: 'PARSED',
    txType: item.manuallyEdited ? item.txType : draft.txType,
    date: keep(item, item.date, draft.date),
    time: keep(item, item.time, draft.time),
    merchantRaw: keepText(item, item.merchantRaw, draft.merchantRaw),
    merchantZh: keepText(item, item.merchantZh, draft.merchantZh),
    summaryZh: keepText(item, item.summaryZh, draft.summaryZh),
    totalJpy: keep(item, item.totalJpy, draft.totalJpy),
    dccTwd: keep(item, item.dccTwd, draft.dccTwd),
    payments: mergePayments(item, draft),
    confidence: draft.confidence,
    ocrConfirmed: false,
  };
}
