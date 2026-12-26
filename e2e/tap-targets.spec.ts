import { expect, test, type Page } from '@playwright/test';

async function addCompanion(page: Page) {
  await page.getByRole('button', { name: '旅伴' }).click();
  await page.getByPlaceholder('名字').fill('小明');
  await page.getByRole('dialog').getByRole('button', { name: '新增旅伴' }).click();
  await page.getByRole('button', { name: '關閉' }).click();
}

async function expectTapTargets(page: Page, label: string) {
  const small = await page.evaluate(() => {
    const selector = 'button, input, select, textarea, [role="button"], [role="tab"], [role="combobox"]';
    return [...document.querySelectorAll<HTMLElement>(selector)]
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden';
      })
      .map((e) => {
        const r = e.getBoundingClientRect();
        return {
          label: (e.getAttribute('aria-label') || e.textContent || e.getAttribute('placeholder') || e.tagName).trim().slice(0, 24),
          w: Math.round(r.width),
          h: Math.round(r.height),
        };
      })
      .filter((b) => b.h < 44 || b.w < 44);
  });
  expect(small, `${label} 觸控區 < 44px: ${JSON.stringify(small)}`).toEqual([]);
}

test('收據頁觸控區', async ({ page }) => {
  await page.goto('/');
  await expectTapTargets(page, '收據頁');
});

test('對帳頁觸控區', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '對帳' }).click();
  await expectTapTargets(page, '對帳頁');
});

test('日期對話窗觸控區', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '對帳' }).click();
  await page.getByRole('button', { name: '日期' }).click();
  await expectTapTargets(page, '日期對話窗');
});

test('異常頁觸控區', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '異常' }).click();
  await expectTapTargets(page, '異常頁');
});

test('新增明細編輯頁觸控區', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '對帳' }).click();
  await page.getByRole('button', { name: '新增明細' }).click();
  await expectTapTargets(page, '新增明細編輯頁');
});

test('分帳頁觸控區', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '分帳' }).click();
  await expectTapTargets(page, '分帳頁');
});

test('新增分帳對話窗觸控區', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '分帳' }).click();
  await addCompanion(page);
  await page.getByRole('button', { name: '新增分帳' }).click();
  await expectTapTargets(page, '新增分帳對話窗');
});

test('旅伴對話窗觸控區', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '分帳' }).click();
  await page.getByRole('button', { name: '旅伴' }).click();
  await expectTapTargets(page, '旅伴對話窗');
});
