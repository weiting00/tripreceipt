import { expect, test, type Page } from '@playwright/test';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
  'base64',
);

function draft(merchantZh: string, totalJpy: number) {
  return {
    draft: {
      txType: 'PURCHASE',
      date: '2026-12-25',
      time: '12:30',
      merchantRaw: merchantZh,
      merchantZh,
      summaryZh: merchantZh,
      totalJpy,
      dccTwd: null,
      payments: [{ type: 'CASH', cardId: null, printedLast4: null, amountJpy: totalJpy }],
      confidence: 'HIGH',
    },
  };
}

async function addCompanion(page: Page) {
  await page.getByRole('button', { name: '旅伴' }).click();
  await page.getByPlaceholder('名字').fill('小明');
  await page.getByRole('dialog').getByRole('button', { name: '新增旅伴' }).click();
  await page.getByRole('button', { name: '關閉' }).click();
}

test('沒旅伴時先拍、focus 誰付的，按儲存才引導加旅伴並補進參與分攤', async ({ page }) => {
  await page.route('**/api/parse-receipt', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(draft('拉麵店', 1200)),
    });
  });

  await page.goto('/');
  await page.getByRole('button', { name: '分帳' }).click();
  await page.locator('input[type="file"]').setInputFiles({ name: 'ramen.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByRole('heading', { name: '新增分帳' })).toBeVisible();
  await expect(page.locator('label', { hasText: '誰付的' }).getByRole('combobox')).toBeFocused();

  await page.getByRole('dialog').getByRole('button', { name: '新增分帳' }).click();
  await expect(page.getByRole('heading', { name: '旅伴' })).toBeVisible();
  await expect(page.getByRole('button', { name: '刪除 拉麵店' })).toHaveCount(0);

  await page.getByPlaceholder('名字').fill('小明');
  await page.getByRole('dialog').getByRole('button', { name: '新增旅伴' }).click();
  await page.getByRole('button', { name: '關閉' }).last().click();

  await expect(page.getByPlaceholder('例如 拉麵')).toHaveValue('拉麵店');
  await expect(page.getByRole('button', { name: '小明', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('dialog').getByRole('button', { name: '新增分帳' }).click();
  await expect(page.getByRole('button', { name: '刪除 拉麵店' })).toBeVisible();
});

test('改已連結分帳金額才問是否一起改收據，不自動覆蓋', async ({ page }) => {
  await page.route('**/api/parse-receipt', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(draft('拉麵店', 1200)) });
  });

  await page.goto('/');
  await page.getByRole('button', { name: '分帳' }).click();
  await addCompanion(page);
  await page.locator('input[type="file"]').setInputFiles({ name: 'ramen.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByRole('heading', { name: '新增分帳' })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: '新增分帳' }).click();
  await expect(page.getByRole('button', { name: '刪除 拉麵店' })).toBeVisible();

  await page.getByRole('button', { name: '編輯 拉麵店' }).click();
  await page.getByPlaceholder('整數圓').fill('1000');
  await page.getByRole('dialog').getByRole('button', { name: '儲存修改' }).click();
  await expect(page.getByRole('heading', { name: '金額不同' })).toBeVisible();
  await expect(page.getByRole('dialog').getByText('¥1,200')).toBeVisible();
  await expect(page.getByRole('dialog').getByText('¥1,000')).toBeVisible();
  await page.getByRole('button', { name: '只改這邊' }).click();

  await page.getByRole('button', { name: '收據', exact: true }).click();
  await expect(page.getByRole('button').filter({ hasText: '拉麵店' }).first()).toContainText('¥1,200');

  await page.getByRole('button', { name: '分帳' }).click();
  await page.getByRole('button', { name: '編輯 拉麵店' }).click();
  await page.getByPlaceholder('整數圓').fill('900');
  await page.getByRole('dialog').getByRole('button', { name: '儲存修改' }).click();
  await expect(page.getByRole('heading', { name: '金額不同' })).toBeVisible();
  await page.getByRole('button', { name: '兩邊一起改' }).click();

  await page.getByRole('button', { name: '收據', exact: true }).click();
  await expect(page.getByRole('button').filter({ hasText: '拉麵店' }).first()).toContainText('¥900');
});

test('改已連結收據金額才問是否一起改分帳，不自動覆蓋', async ({ page }) => {
  await page.route('**/api/parse-receipt', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(draft('拉麵店', 1200)) });
  });

  await page.goto('/');
  await page.getByRole('button', { name: '分帳' }).click();
  await addCompanion(page);
  await page.locator('input[type="file"]').setInputFiles({ name: 'ramen.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByRole('heading', { name: '新增分帳' })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: '新增分帳' }).click();
  await expect(page.getByRole('button', { name: '刪除 拉麵店' })).toBeVisible();

  await page.getByRole('button', { name: '收據', exact: true }).click();
  await page.getByRole('button').filter({ hasText: '拉麵店' }).first().click();
  await expect(page.getByRole('heading', { name: '編輯收據' })).toBeVisible();
  await page.getByPlaceholder('日圓金額').fill('1500');
  await page.getByRole('button', { name: '儲存修改' }).click();
  await expect(page.getByRole('heading', { name: '金額不同' })).toBeVisible();
  await expect(page.getByRole('dialog').getByText('¥1,500')).toBeVisible();
  await expect(page.getByRole('dialog').getByText('¥1,200')).toBeVisible();
  await page.getByRole('button', { name: '只改這邊' }).click();

  await page.getByRole('button', { name: '分帳' }).click();
  await expect(page.getByText('¥1,200')).toBeVisible();

  await page.getByRole('button', { name: '收據', exact: true }).click();
  await page.getByRole('button').filter({ hasText: '拉麵店' }).first().click();
  await page.getByPlaceholder('日圓金額').fill('1600');
  await page.getByRole('button', { name: '儲存修改' }).click();
  await expect(page.getByRole('heading', { name: '金額不同' })).toBeVisible();
  await page.getByRole('button', { name: '兩邊一起改' }).click();

  await page.getByRole('button', { name: '分帳' }).click();
  await expect(page.getByText('¥1,600')).toBeVisible();
});

test('刪已連結分帳的收據時問使用者：只刪收據或連分帳一起刪', async ({ page }) => {
  let calls = 0;
  await page.route('**/api/parse-receipt', async (route) => {
    calls += 1;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(draft(calls === 1 ? '拉麵店' : '咖啡店', 1200)),
    });
  });

  const importToSplit = async (merchant: string) => {
    await page.getByRole('button', { name: '分帳' }).click();
    await page.getByRole('button', { name: '導入收據' }).click();
    await page.getByRole('button', { name: `導入 ${merchant}` }).click();
    await page.getByRole('dialog').getByRole('button', { name: '新增分帳' }).click();
    await expect(page.getByRole('button', { name: `刪除 ${merchant}` })).toBeVisible();
  };

  await page.goto('/');
  await page.getByRole('button', { name: '分帳' }).click();
  await addCompanion(page);
  await page.getByRole('button', { name: '收據', exact: true }).click();
  await page.locator('input[type="file"]').setInputFiles({ name: 'ramen.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByText('拉麵店')).toBeVisible();
  await importToSplit('拉麵店');

  await page.getByRole('button', { name: '收據', exact: true }).click();
  await page.getByRole('button').filter({ hasText: '拉麵店' }).first().click();
  await page.getByRole('button', { name: '刪除', exact: true }).click();
  await expect(page.getByRole('heading', { name: '刪除收據' })).toBeVisible();
  await expect(page.getByText('拉麵店 已連結 1 筆分帳')).toBeVisible();
  await page.getByRole('button', { name: '只刪收據' }).click();
  await expect(page.getByText('拉麵店')).toHaveCount(0);
  await page.getByRole('button', { name: '分帳' }).click();
  await expect(page.getByRole('button', { name: '刪除 拉麵店' })).toBeVisible();

  await page.getByRole('button', { name: '收據', exact: true }).click();
  await page.locator('input[type="file"]').setInputFiles({ name: 'coffee.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByText('咖啡店')).toBeVisible();
  await importToSplit('咖啡店');

  await page.getByRole('button', { name: '收據', exact: true }).click();
  await page.getByRole('button').filter({ hasText: '咖啡店' }).first().click();
  await page.getByRole('button', { name: '刪除', exact: true }).click();
  await expect(page.getByRole('heading', { name: '刪除收據' })).toBeVisible();
  await page.getByRole('button', { name: '連分帳一起刪' }).click();
  await expect(page.getByText('咖啡店')).toHaveCount(0);
  await page.getByRole('button', { name: '分帳' }).click();
  await expect(page.getByRole('button', { name: '刪除 咖啡店' })).toHaveCount(0);
});

test('分帳頁導入既有收據：不重打 AI，旅伴付就從對帳消失，已導入不再列出', async ({ page }) => {
  let calls = 0;
  await page.route('**/api/parse-receipt', async (route) => {
    calls += 1;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(draft('拉麵店', 1200)),
    });
  });

  await page.goto('/');
  await page.getByRole('button', { name: '分帳' }).click();
  await addCompanion(page);
  await page.getByRole('button', { name: '收據', exact: true }).click();
  await page.locator('input[type="file"]').setInputFiles({ name: 'ramen.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByText('拉麵店')).toBeVisible();
  await page.getByRole('button', { name: '對帳' }).click();
  await expect(page.getByText('拉麵店')).toBeVisible();

  await page.getByRole('button', { name: '分帳' }).click();
  await page.getByRole('button', { name: '導入收據' }).click();
  await expect(page.getByRole('heading', { name: '導入收據' })).toBeVisible();
  await page.getByRole('button', { name: '導入 拉麵店' }).click();
  await expect(page.getByRole('heading', { name: '新增分帳' })).toBeVisible();
  await expect(page.getByPlaceholder('例如 拉麵')).toHaveValue('拉麵店');
  await expect(page.getByPlaceholder('整數圓')).toHaveValue('1200');
  await expect(page.locator('label', { hasText: '誰付的' }).getByRole('combobox')).toBeFocused();
  await page.locator('label', { hasText: '誰付的' }).getByRole('combobox').click();
  await page.getByRole('option', { name: '小明' }).click();
  await page.getByRole('dialog').getByRole('button', { name: '新增分帳' }).click();

  await expect(page.getByRole('button', { name: '刪除 拉麵店' })).toBeVisible();
  expect(calls).toBe(1);
  await page.getByRole('button', { name: '對帳' }).click();
  await expect(page.getByText('拉麵店')).toHaveCount(0);

  await page.getByRole('button', { name: '分帳' }).click();
  await page.getByRole('button', { name: '導入收據' }).click();
  await expect(page.getByText('沒有可導入的收據')).toBeVisible();
});

test('分帳頁拍收據：誰付的決定是否進個人對帳，刪除分帳不刪收據', async ({ page }) => {
  let calls = 0;
  await page.route('**/api/parse-receipt', async (route) => {
    calls += 1;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(draft(calls === 1 ? '拉麵店' : '咖啡店', 1200)),
    });
  });

  await page.goto('/');
  await page.getByRole('button', { name: '分帳' }).click();
  await addCompanion(page);

  await page.locator('input[type="file"]').setInputFiles({ name: 'ramen.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByRole('heading', { name: '新增分帳' })).toBeVisible();
  await expect(page.getByPlaceholder('例如 拉麵')).toHaveValue('拉麵店');
  await expect(page.getByPlaceholder('整數圓')).toHaveValue('1200');
  await page.locator('label', { hasText: '誰付的' }).getByRole('combobox').click();
  await page.getByRole('option', { name: '小明' }).click();
  await page.getByRole('button', { name: '新增分帳' }).last().click();

  await expect(page.getByText('拉麵店')).toBeVisible();
  await page.getByRole('button', { name: '收據', exact: true }).click();
  await expect(page.getByText('拉麵店')).toBeVisible();
  await page.getByRole('button', { name: '對帳' }).click();
  await expect(page.getByText('拉麵店')).toHaveCount(0);

  await page.getByRole('button', { name: '分帳' }).click();
  await page.locator('input[type="file"]').setInputFiles({ name: 'coffee.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByRole('heading', { name: '新增分帳' })).toBeVisible();
  await expect(page.getByPlaceholder('例如 拉麵')).toHaveValue('咖啡店');
  await page.getByRole('button', { name: '新增分帳' }).last().click();

  await page.getByRole('button', { name: '對帳' }).click();
  await expect(page.getByText('咖啡店')).toBeVisible();
  await expect(page.getByText('拉麵店')).toHaveCount(0);

  await page.getByRole('button', { name: '分帳' }).click();
  await page.getByRole('button', { name: '刪除 拉麵店' }).click();
  await page.getByRole('button', { name: '收據', exact: true }).click();
  await expect(page.getByText('拉麵店')).toBeVisible();
});
