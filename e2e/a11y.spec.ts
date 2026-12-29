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

test('分帳頁', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '分帳' }).click();
  await checkA11y(page, '分帳頁');
});

test('還沒旅伴時按儲存才開旅伴對話窗', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '分帳' }).click();
  await page.getByRole('button', { name: '新增分帳' }).click();
  await page.getByPlaceholder('例如 拉麵').fill('拉麵');
  await page.getByPlaceholder('整數圓').fill('1000');
  await page.getByRole('dialog').getByRole('button', { name: '新增分帳' }).click();
  await expect(page.getByRole('heading', { name: '旅伴' })).toBeVisible();
});

test('新增分帳對話窗', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '分帳' }).click();
  await page.getByRole('button', { name: '新增分帳' }).click();
  await expect(page.getByRole('heading', { name: '新增分帳' })).toBeVisible();
  await checkA11y(page, '新增分帳對話窗');
});

test('旅伴對話窗', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '分帳' }).click();
  await page.getByRole('button', { name: '旅伴' }).click();
  await expect(page.getByRole('heading', { name: '旅伴' })).toBeVisible();
  await checkA11y(page, '旅伴對話窗');
});

test('導入收據對話窗', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '分帳' }).click();
  await page.getByRole('button', { name: '導入收據' }).click();
  await expect(page.getByRole('heading', { name: '導入收據' })).toBeVisible();
  await checkA11y(page, '導入收據對話窗');
});
