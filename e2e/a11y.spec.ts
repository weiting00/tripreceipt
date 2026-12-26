import { expect, test, type Page } from '@playwright/test';
import { checkA11y } from './a11y-check';

async function addCompanion(page: Page) {
  await page.getByRole('button', { name: '旅伴' }).click();
  await page.getByPlaceholder('名字').fill('小明');
  await page.getByRole('dialog').getByRole('button', { name: '新增旅伴' }).click();
  await page.getByRole('button', { name: '關閉' }).click();
}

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

test('還沒旅伴時先開旅伴對話窗', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '分帳' }).click();
  await page.getByRole('button', { name: '新增分帳' }).click();
  await expect(page.getByRole('heading', { name: '旅伴' })).toBeVisible();
});

test('新增分帳對話窗', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '分帳' }).click();
  await addCompanion(page);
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
