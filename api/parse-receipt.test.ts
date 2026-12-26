import { afterEach, describe, expect, it } from 'vitest';
import type { IncomingMessage, ServerResponse } from 'node:http';
import handler from './parse-receipt';

const originalKey = process.env.GEMINI_API_KEY;

afterEach(() => {
  if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = originalKey;
});

describe('parse-receipt Vercel handler', () => {
  it('Web fetch handler 回傳 Response，方法錯誤不拋出未捕獲例外', async () => {
    const res = await handler.fetch(new Request('https://example.com/api/parse-receipt', { method: 'GET' }));
    expect(res.status).toBe(405);
    expect(await res.json()).toEqual({ error: '只接受 POST' });
  });

  it('舊式 Node (req, res) 呼叫也回 JSON，不造成平台 500', async () => {
    const req = {
      method: 'GET',
      url: '/api/parse-receipt',
      headers: { host: 'example.com' },
      async *[Symbol.asyncIterator]() {},
    } as unknown as IncomingMessage;
    const headers: Record<string, string> = {};
    let body = '';
    const res = {
      statusCode: 0,
      setHeader(k: string, v: string) { headers[k] = v; },
      end(chunk: Buffer) { body = chunk.toString('utf-8'); },
    } as unknown as ServerResponse;

    await handler(req, res);
    expect(res.statusCode).toBe(405);
    expect(JSON.parse(body)).toEqual({ error: '只接受 POST' });
    expect(headers['content-type']).toContain('application/json');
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
