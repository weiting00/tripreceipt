import { handleParseReceipt } from './parseReceiptCore';

/** Vercel serverless function：API key 只在這裡讀取，照片不落地。 */
export default async function handler(req: Request): Promise<Response> {
  return handleParseReceipt(req, {
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GEMINI_MODEL: process.env.GEMINI_MODEL,
  });
}
