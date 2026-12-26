import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  webServer: [
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 5193 --strictPort',
      env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '' },
      url: 'http://127.0.0.1:5193',
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 5194 --strictPort',
      env: { VITE_SUPABASE_URL: 'https://example.supabase.co', VITE_SUPABASE_ANON_KEY: 'test-anon-key' },
      url: 'http://127.0.0.1:5194',
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
  projects: [
    { name: 'app', testMatch: ['a11y.spec.ts', 'tap-targets.spec.ts', 'split-receipt-flow.spec.ts'], use: { baseURL: 'http://127.0.0.1:5193' } },
    { name: 'login', testMatch: 'login-a11y.spec.ts', use: { baseURL: 'http://127.0.0.1:5194' } },
  ],
  use: {
    channel: 'chrome',
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  },
  reporter: 'list',
});
