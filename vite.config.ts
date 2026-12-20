import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { handleParseReceipt } from './api/parseReceiptCore';

/** 本機開發也能打 /api/parse-receipt；上線用同核心的 serverless function。 */
function localParseReceipt(env: Record<string, string>): Plugin {
  return {
    name: 'local-parse-receipt',
    configureServer(server) {
      server.middlewares.use('/api/parse-receipt', async (req, res) => {
        const chunks: Uint8Array[] = [];
        for await (const chunk of req) {
          chunks.push(typeof chunk === 'string' ? new TextEncoder().encode(chunk) : new Uint8Array(chunk));
        }
        const headers = new Headers();
        for (const [key, value] of Object.entries(req.headers)) {
          if (typeof value === 'string') headers.set(key, value);
          else if (Array.isArray(value)) value.forEach((v) => headers.set(key, v));
        }
        const request = new Request(`http://localhost${req.url ?? ''}`, {
          method: req.method,
          headers,
          body: req.method === 'GET' || req.method === 'HEAD'
            ? undefined
            : chunks.length
              ? chunks.reduce((acc, c) => {
                const merged = new Uint8Array(acc.length + c.length);
                merged.set(acc); merged.set(c, acc.length);
                return merged;
              }, new Uint8Array())
              : undefined,
        });
        const response = await handleParseReceipt(request, {
          GEMINI_API_KEY: env.GEMINI_API_KEY,
          GEMINI_MODEL: env.GEMINI_MODEL,
        });
        res.statusCode = response.status;
        response.headers.forEach((value, key) => res.setHeader(key, value));
        res.end(new Uint8Array(await response.arrayBuffer()));
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), localParseReceipt(env)],
    resolve: {
      alias: { '@': path.resolve(__dirname, './src') },
    },
  };
});
