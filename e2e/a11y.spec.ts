import { expect, test } from '@playwright/test';
import { checkA11y } from './a11y-check';

test('收據頁', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: '收據' })).toBeVisible();
  await checkA11y(page, '收據頁');
});

test('對帳頁', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '對帳' }).click();
  await checkA11y(page, '對帳頁');
});

test('日期對話窗', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '對帳' }).click();
  await page.getByRole('button', { name: '日期' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await checkA11y(page, '日期對話窗');
});

test('異常頁', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '異常' }).click();
  await checkA11y(page, '異常頁');
});

test('新增明細編輯頁', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '對帳' }).click();
  await page.getByRole('button', { name: '新增明細' }).click();
  await expect(page.getByRole('heading', { name: '新增明細' })).toBeVisible();
  await checkA11y(page, '新增明細編輯頁');
});
