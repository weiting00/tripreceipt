import type { IncomingMessage, ServerResponse } from 'node:http';
// Vercel ESM runtime 需要明確副檔名，否則會 ERR_MODULE_NOT_FOUND。
import { handleParseReceipt } from './parseReceiptCore.js';

const env = () => ({
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  GEMINI_MODEL: process.env.GEMINI_MODEL,
});

const errorJson = (error: string, status = 500) => new Response(JSON.stringify({ error }), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
});

async function webHandler(req: Request): Promise<Response> {
  let res: Response;
  try {
    res = await handleParseReceipt(req, env());
  } catch (err) {
    console.error('parse-receipt failed', err);
    res = errorJson('辨識服務暫時異常，請稍後再試');
  }
  const headers = new Headers(res.headers);
  headers.set('x-tripreceipt-handler', 'dual-v3');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

/** 相容舊版 @vercel/node 的 Node.js (req, res) 簽章。 */
function nodeHandler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  return (async () => {
    try {
      const headers: Record<string, string> = {};
      for (const [k, v] of Object.entries(req.headers)) {
        if (typeof v === 'string') headers[k] = v;
        else if (Array.isArray(v)) headers[k] = v.join(', ');
      }
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const method = req.method ?? 'GET';
      const body = chunks.length && method !== 'GET' && method !== 'HEAD'
        ? Buffer.concat(chunks)
        : undefined;
      const webReq = new Request(`http://${req.headers.host ?? 'localhost'}${req.url ?? '/'}`, {
        method,
        headers,
        body,
      });
      const response = await webHandler(webReq);
      res.statusCode = response.status;
      response.headers.forEach((value, key) => res.setHeader(key, value));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (err) {
      console.error('parse-receipt node handler failed', err);
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: '辨識服務暫時異常，請稍後再試' }));
    }
  })();
}

/**
 * Vercel serverless function：API key 只在伺服器端讀取，照片不落地。
 * 新款 Node.js runtime 認 default.fetch；舊款認可呼叫的 default(req, res)，兩者皆支援。
 */
const handler = Object.assign(nodeHandler, { fetch: webHandler });
export default handler;
