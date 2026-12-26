import { handleParseReceipt } from './parseReceiptCore';

/**
 * Vercel serverless function（Node.js runtime，Web-standard fetch handler）。
 * API key 只在伺服器端讀取，照片不落地。
 */
export default {
  async fetch(req: Request): Promise<Response> {
    try {
      return await handleParseReceipt(req, {
        GEMINI_API_KEY: process.env.GEMINI_API_KEY,
        GEMINI_MODEL: process.env.GEMINI_MODEL,
      });
    } catch (err) {
      console.error('parse-receipt failed', err);
      return new Response(JSON.stringify({ error: '辨識服務暫時異常，請稍後再試' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      });
    }
  },
};
