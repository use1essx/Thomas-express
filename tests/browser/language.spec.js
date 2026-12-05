import { expect, test } from '@playwright/test';

async function signInChinese(page, username) {
  await page.goto('/');
  await page.getByTestId('language-selector').selectOption('zh-HK');
  await page.getByLabel('用戶名稱').fill(username);
  await page.getByLabel('密碼', { exact: true }).fill('ParcelDemo!24');
  await page.getByRole('button', { name: '登入', exact: true }).click();
  await expect(page.getByRole('heading', { name: '你的包裹' })).toBeVisible();
}

test('language selection translates login, persists through reload/login/logout and can return to English', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByTestId('language-selector')).toBeVisible();
  await page.getByTestId('language-selector').selectOption('zh-HK');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-HK');
  await expect(page).toHaveTitle('Thomas Express · 讓距離近一點');
  await expect(page.getByRole('heading', { name: '歡迎回來。' })).toBeVisible();
  await page.getByLabel('用戶名稱').fill('alice');
  await page.getByLabel('密碼', { exact: true }).fill('wrong');
  await page.getByRole('button', { name: '登入', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('用戶名稱或密碼不正確。');
  await page.reload();
  await expect(page.getByTestId('language-selector')).toHaveValue('zh-HK');
  await page.getByLabel('用戶名稱').fill('alice');
  await page.getByLabel('密碼', { exact: true }).fill('ParcelDemo!24');
  await page.getByRole('button', { name: '登入', exact: true }).click();
  await expect(page.getByRole('heading', { name: '你的包裹' })).toBeVisible();
  await expect(page.getByRole('button', { name: '營運管理', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: '登出', exact: true }).click();
  await expect(page.getByRole('heading', { name: '歡迎回來。' })).toBeVisible();
  await page.getByTestId('language-selector').selectOption('en-HK');
  await expect(page.getByRole('heading', { name: 'Welcome back.' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-HK');
  await expect(page).toHaveTitle('Thomas Express · Deliver a little closer');
});

test('Chinese mobile shipment form keeps entered data when switching languages and creates pickup delivery', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signInChinese(page, 'alice');
  await page.getByRole('button', { name: '建立寄件單', exact: true }).first().click();
  await page.getByLabel('寄件人姓名').fill('保留這個姓名');
  await page.getByLabel('寄件人電話').fill('20000001');
  await page.getByLabel('寄件地址').fill('DEMO 測試寄件地址');
  await page.getByTestId('language-selector').selectOption('en-HK');
  await expect(page.getByLabel('Sender name')).toHaveValue('保留這個姓名');
  await page.getByTestId('language-selector').selectOption('zh-HK');
  await page.getByRole('radio', { name: /自提點/ }).check();
  await page.getByLabel('收件人帳戶').selectOption('bob');
  await page.getByLabel('收件人電話').fill('20000002');
  await page.getByLabel('自提點', { exact: true }).selectOption('central-point');
  await page.getByLabel('包裹描述').fill('測試書本，不應被翻譯');
  await page.getByLabel('重量（公斤）').fill('1');
  await page.getByRole('button', { name: '確認寄件', exact: true }).click();
  await expect(page.getByRole('heading', { name: '包裹詳情' })).toBeVisible();
  await expect(page.getByTestId('detail-status')).toHaveText('待收件');
  await expect(page.getByText('測試書本，不應被翻譯', { exact: true })).toBeVisible();
  await expect(page.getByText('中環包裹站', { exact: true })).toBeVisible();
  const map = page.getByTitle('Google 地圖：由觀塘前往中環的駕駛路線');
  await expect(map).toBeVisible();
  expect(new URL(await map.getAttribute('src')).searchParams.get('hl')).toBe('zh-HK');
  await expect(page.getByRole('link', { name: '在 Google 地圖開啟' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/zh-hk-mobile-detail.png', fullPage: true });
});

test('Chinese operator interface translates status, receipt errors, reissue and Hong Kong dates', async ({
  page,
}) => {
  await signInChinese(page, 'operator');
  const data = {
    receiverId: 'charlie',
    senderName: 'Demo Sender',
    senderPhone: '20000001',
    receiverName: 'Charlie Demo',
    receiverPhone: '20000002',
    originId: 'kwun-tong',
    senderAddress: 'DEMO Test Address',
    mode: 'doorstep',
    destinationId: 'central',
    receiverAddress: 'DEMO Destination',
    description: 'Language operator test',
    weight: 1,
  };
  const headers = { 'X-Thomas-Client': 'web' };
  const created = await page.request.post('/api/shipments', { data, headers });
  expect(created.status()).toBe(201);
  const { shipment } = await created.json();
  expect(
    (
      await page.request.patch(`/api/shipments/${shipment.id}/assignment`, {
        data: { courier: 'Demo Courier A' },
        headers,
      })
    ).status(),
  ).toBe(200);
  for (const status of ['collected', 'out_for_delivery'])
    expect(
      (
        await page.request.post(`/api/shipments/${shipment.id}/transition`, {
          data: { status },
          headers,
        })
      ).status(),
    ).toBe(200);
  await page.getByRole('button', { name: '營運管理', exact: true }).click();
  await page.getByRole('button', { name: '更新包裹列表', exact: true }).click();
  await page.getByRole('button', { name: `查看包裹 ${shipment.trackingNumber}` }).click();
  await expect(page.getByRole('heading', { name: '配送工作台' })).toBeVisible();
  await expect(page.getByTestId('detail-status')).toHaveText('派送中');
  await expect(page.getByText('所有時間均以香港時間顯示。')).toBeVisible();
  await expect(page.locator('.timeline li div > span').first()).toContainText('月');
  // Generated codes are in 100000–999999, so 000000 is a guaranteed wrong code.
  await page.getByLabel('收件碼', { exact: true }).fill('000000');
  await page.getByRole('button', { name: '確認交收', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('收件碼不正確');
  page.once('dialog', (dialog) => {
    expect(dialog.message()).toContain('原有收件碼會即時失效');
    return dialog.accept();
  });
  await page.getByRole('button', { name: '補發收件碼', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: '包裹已更新' })).toBeVisible();
  await page.evaluate(() => {
    document.activeElement?.blur();
    window.scrollTo(0, 0);
  });
  await page.screenshot({ path: 'test-results/zh-hk-operator.png', fullPage: true });
});
