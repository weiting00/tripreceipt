import { afterEach, describe, expect, it } from 'vitest';
import handler from './parse-receipt';

const originalKey = process.env.GEMINI_API_KEY;

afterEach(() => {
  if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = originalKey;
});

describe('parse-receipt Vercel handler', () => {
  it('回傳 Web Response，方法的錯誤不拋出未捕獲例外', async () => {
    const res = await handler.fetch(new Request('https://example.com/api/parse-receipt', { method: 'GET' }));
    expect(res.status).toBe(405);
    expect(await res.json()).toEqual({ error: '只接受 POST' });
  });

  it('缺少 GEMINI_API_KEY 時回 503 JSON，而非平台 500', async () => {
    delete process.env.GEMINI_API_KEY;
    const form = new FormData();
    form.set('image', new Blob(['test'], { type: 'image/jpeg' }), 'a.jpg');
    const res = await handler.fetch(new Request('https://example.com/api/parse-receipt', { method: 'POST', body: form }));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: '伺服器尚未設定 GEMINI_API_KEY' });
  });
});
