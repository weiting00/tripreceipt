import { expect, test } from '@playwright/test';
import { checkA11y } from './a11y-check';

test('登入頁', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: '登入' })).toBeVisible();
  await checkA11y(page, '登入頁');
});
