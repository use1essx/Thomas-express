import { expect, test } from '@playwright/test';

const headers = { 'X-Thomas-Client': 'web' };
const shipment = {
  senderName: 'Demo Test Sender',
  senderPhone: '20000001',
  originId: 'kwun-tong',
  senderAddress: 'DEMO 10 Test Lane',
  receiverId: 'bob',
  receiverName: 'Bob Wong',
  receiverPhone: '20000002',
  mode: 'doorstep',
  destinationId: 'central',
  receiverAddress: 'DEMO 20 Destination Lane',
  description: 'Customer workflow sample',
  weight: 0.125,
};

async function login(page, username = 'alice', locale = 'en-HK') {
  await page.goto('/');
  await page.getByTestId('language-selector').selectOption('en-HK');
  await page.locator('#username').fill(username);
  await page.locator('#password').fill('ParcelDemo!24');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('navigation', { name: 'Main navigation' }).waitFor();
  await page.getByTestId('language-selector').selectOption(locale);
}

const openForm = (page) =>
  page
    .getByRole('navigation')
    .getByRole('button', { name: /Create shipment|建立寄件單/ })
    .click();

async function fillDraft(page) {
  for (const key of [
    'senderName',
    'senderPhone',
    'senderAddress',
    'receiverPhone',
    'receiverAddress',
    'description',
    'weight',
  ])
    await page.locator(`#${key}`).fill(String(shipment[key]));
  await page.locator('#receiverId').selectOption(shipment.receiverId);
}

test('draft survives navigation and language changes, warns on reload, and clears on reload or logout', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, 'alice', 'zh-HK');
  await openForm(page);
  await page.locator('#senderAddress').fill('DEMO private draft');
  await page.getByRole('button', { name: '返回包裹列表' }).click();
  await page.goBack();
  await expect(page.locator('#senderAddress')).toHaveValue('DEMO private draft');
  await page.getByTestId('language-selector').selectOption('en-HK');
  await expect(page.getByLabel('Pickup address')).toHaveValue('DEMO private draft');
  expect(
    await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage })),
  ).not.toContain('DEMO private draft');
  await page.getByRole('button', { name: 'Back to parcels', exact: true }).click();
  const dismissed = page.waitForEvent('dialog').then(async (dialog) => {
    expect(dialog.type()).toBe('beforeunload');
    await dialog.dismiss();
  });
  await page.evaluate(() => setTimeout(() => location.reload(), 0));
  await dismissed;
  const closeWarning = page.waitForEvent('dialog').then(async (dialog) => {
    expect(dialog.type()).toBe('beforeunload');
    await dialog.dismiss();
  });
  await Promise.all([closeWarning, page.close({ runBeforeUnload: true })]);
  await openForm(page);
  await expect(page.locator('#senderAddress')).toHaveValue('DEMO private draft');
  const accepted = page.waitForEvent('dialog').then(async (dialog) => {
    expect(dialog.type()).toBe('beforeunload');
    await dialog.accept();
  });
  const reloaded = page.waitForEvent('load');
  await page.evaluate(() => setTimeout(() => location.reload(), 0));
  await Promise.all([accepted, reloaded]);
  await expect(page.locator('#senderAddress')).toHaveValue('');
  await page.locator('#senderAddress').fill('DEMO clear at logout');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
  await login(page, 'bob');
  await openForm(page);
  await expect(page.locator('#senderAddress')).toHaveValue('');
  await expect(page.locator('#senderName')).toHaveValue('Bob Wong');
});

test('expired session clears an idle draft', async ({ page }) => {
  await page.clock.install();
  await login(page);
  await openForm(page);
  await page.locator('#senderAddress').fill('DEMO expiring draft');
  await page.clock.fastForward('08:00:02');
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
  // Playwright advances the page clock. The browser cookie and server use real time.
  await page.context().clearCookies();
  await page.clock.setSystemTime(new Date());
  await login(page);
  await openForm(page);
  await expect(page.locator('#senderAddress')).toHaveValue('');
});

test('validation focuses the first field, failed submissions keep input, and one pending POST succeeds', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 844 });
  await login(page, 'alice', 'zh-HK');
  await openForm(page);
  await page.locator('#senderPhone').fill('123456789');
  await page.getByRole('button', { name: '確認寄件' }).click();
  await expect(page.locator('#senderPhone')).toBeFocused();
  await expect(page.locator('#senderPhone')).toHaveAccessibleDescription(/8 位數/);
  await expect(page.locator('#senderPhone')).toHaveAttribute('aria-invalid', 'true');
  await page.getByTestId('language-selector').selectOption('en-HK');
  await expect(page.locator('#senderPhone')).toHaveAccessibleDescription(/eight digits/i);
  await fillDraft(page);
  const confirm = page.getByRole('button', { name: 'Confirm shipment' });
  await page.locator('#weight').fill('31');
  await confirm.click();
  await expect(page.locator('#weight')).toBeFocused();
  await expect(page.locator('#weight')).toHaveAccessibleDescription(/at most 30 kg/);
  await page.locator('#weight').fill('0.125');
  const post = (route) => route.request().method() === 'POST';
  const rejection = (route) =>
    post(route)
      ? route.fulfill({
          status: 400,
          json: {
            error: 'Select a valid pickup point.',
            fields: { receiverId: 'Select a receiver account.' },
          },
        })
      : route.fallback();
  await page.route('**/api/shipments', rejection);
  await confirm.click();
  await expect(page.locator('#receiverId')).toBeFocused();
  await expect(page.locator('#receiverId')).toHaveAccessibleDescription(
    'Select a receiver account.',
  );
  await expect(page.locator('#description')).toHaveValue(shipment.description);
  await page.unroute('**/api/shipments', rejection);

  const offline = (route) => (post(route) ? route.abort('internetdisconnected') : route.fallback());
  await page.route('**/api/shipments', offline);
  await confirm.click();
  await expect(page.getByRole('alert')).toContainText('Cannot connect');
  await expect(page.locator('#weight')).toHaveValue('0.125');
  await page.unroute('**/api/shipments', offline);

  let posts = 0;
  let release;
  const pending = new Promise((resolve) => {
    release = resolve;
  });
  await page.route('**/api/shipments', async (route) => {
    if (!post(route)) return route.fallback();
    posts++;
    await pending;
    await route.continue();
  });
  await confirm.click();
  try {
    await expect.poll(() => posts).toBe(1);
    await page.getByRole('button', { name: 'Back to parcels', exact: true }).click();
    await openForm(page);
    await expect(page.getByRole('button', { name: 'Creating shipment…' })).toBeDisabled();
    await page.locator('form.shipment-form').evaluate((form) => form.requestSubmit());
    expect(posts).toBe(1);
  } finally {
    release();
  }
  await expect(page.getByRole('heading', { name: 'Parcel details' })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Shipment created' })).toContainText(
    /TE[A-F0-9]{16}/,
  );
  await openForm(page);
  await expect(page.locator('#description')).toHaveValue('');
  expect(posts).toBe(1);
});

test('pickup counts and receipt code follow the logged-in receiver, with clipboard feedback', async ({
  page,
  context,
  playwright,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await login(page);
  const result = await page.request.post('/api/shipments', {
    data: { ...shipment, mode: 'pickup', pickupPointId: 'central-point' },
    headers,
  });
  expect(result.status()).toBe(201);
  const { shipment: parcel } = await result.json();
  const operator = await playwright.request.newContext({ baseURL: 'http://127.0.0.1:3101' });
  try {
    expect(
      (
        await operator.post('/api/auth/login', {
          headers,
          data: { username: 'operator', password: 'ParcelDemo!24' },
        })
      ).ok(),
    ).toBe(true);
    const url = `/api/shipments/${parcel.id}`;
    expect(
      (
        await operator.patch(`${url}/assignment`, { headers, data: { courier: 'Demo Courier A' } })
      ).ok(),
    ).toBe(true);
    for (const status of ['collected', 'to_pickup_point', 'ready_for_pickup'])
      expect((await operator.post(`${url}/transition`, { headers, data: { status } })).ok()).toBe(
        true,
      );
    expect((await operator.get(`${url}/receipt`)).status()).toBe(403);
    expect((await page.request.get(`${url}/receipt`)).status()).toBe(403);
  } finally {
    await operator.dispose();
  }

  const row = page.getByRole('button', { name: new RegExp(parcel.trackingNumber) });
  await page.getByRole('button', { name: 'Refresh parcels' }).click();
  await expect(row).toBeVisible();
  await page.getByRole('button', { name: /Awaiting my pickup/ }).click();
  await expect(row).toHaveCount(0);
  await page.getByRole('button', { name: 'Sent', exact: true }).click();
  await row.click();
  await expect(page.getByRole('heading', { name: 'Parcel details' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reveal code' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
  await login(page, 'bob', 'zh-HK');
  await page.getByRole('button', { name: /待我領取/ }).click();
  await expect(page.locator('.parcel-row')).toHaveCount(1);
  await row.click();
  const reveal = page.getByRole('button', { name: '顯示收件碼' });
  await expect(reveal).toBeInViewport({ ratio: 1 });
  await expect(page.getByText(/請聯絡營運人員/)).toBeVisible();
  const inactive = (route) =>
    route.fulfill({
      status: 409,
      json: { error: 'No active code. If the parcel is ready, ask the operator to reissue it.' },
    });
  await page.route('**/api/shipments/*/receipt', inactive);
  await reveal.click();
  await expect(page.getByRole('alert')).toContainText('補發');
  await page.unroute('**/api/shipments/*/receipt', inactive);
  await reveal.click();
  await expect(page.getByTestId('receipt-code')).toHaveText(/^\d{6}$/);
  const copy = page.getByRole('button', { name: '複製運單編號' });
  await copy.click();
  await expect(page.getByRole('status').filter({ hasText: '已複製運單編號' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(parcel.trackingNumber);
  await page.evaluate(() => {
    Object.defineProperty(navigator.clipboard, 'writeText', {
      value: () => Promise.reject(new DOMException('Denied', 'NotAllowedError')),
    });
  });
  await copy.click();
  await expect(page.getByRole('alert')).toContainText('未能複製');
});

test('a committed shipment whose response was lost can be retried without creating a duplicate', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, 'alice', 'zh-HK');
  await openForm(page);
  await fillDraft(page);
  const description = 'Synthetic lost-response test parcel';
  await page.locator('#description').fill(description);
  const keys = [];
  let original;
  await page.route('**/api/shipments', async (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    keys.push(route.request().headers()['idempotency-key']);
    if (keys.length > 1) return route.continue();
    const response = await route.fetch();
    expect(response.status()).toBe(201);
    original = (await response.json()).shipment;
    await route.abort('internetdisconnected');
  });
  const confirm = page.getByRole('button', { name: '確認寄件' });
  await confirm.click();
  await expect(page.getByRole('alert')).toContainText('未能連線');
  await expect(page.locator('#description')).toHaveValue(description);
  const parcels = async () => {
    const response = await page.request.get('/api/shipments?view=sent');
    expect(response.ok()).toBe(true);
    return (await response.json()).shipments.filter((parcel) => parcel.description === description);
  };
  expect((await parcels()).map((parcel) => parcel.id)).toEqual([original.id]);
  await confirm.click();
  await expect(page.getByTestId('tracking-number')).toHaveText(original.trackingNumber);
  await expect(page.getByRole('status').filter({ hasText: original.trackingNumber })).toBeVisible();
  expect(keys[0]).toBeTruthy();
  expect(keys).toEqual([keys[0], keys[0]]);
  expect((await parcels()).map((parcel) => parcel.id)).toEqual([original.id]);
  await openForm(page);
  await expect(page.locator('#description')).toHaveValue('');
});

test('overview preserves its row and focus across Back, Forward and Back, and handles refresh states', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const original = async (route) => {
    const response = await route.fetch();
    const { shipments } = await response.json();
    const ready = shipments.find((parcel) => parcel.status === 'ready_for_pickup') ?? shipments[0];
    await route.fulfill({
      response,
      json: {
        shipments: Array.from({ length: 12 }, (_, index) => ({
          ...ready,
          id: index === 8 ? ready.id : String(index).padStart(24, '0'),
          trackingNumber: index === 8 ? ready.trackingNumber : `TEFIXTURE${index}`,
          senderId: index === 8 ? ready.senderId : 'bob',
          receiverId: 'alice',
          description: `Synthetic list fixture ${index} ${'A'.repeat(145)}`,
        })),
      },
    });
  };
  await page.route('**/api/shipments', original);
  const broken = (route) => route.fulfill({ status: 503, body: 'Temporarily unavailable' });
  await page.route('**/api/shipments', broken);
  await login(page);
  const search = page.getByLabel('Search parcels');
  const updated = page.locator('.shipments-panel time');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(updated).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'No parcels yet' })).toHaveCount(0);
  await page.unroute('**/api/shipments', broken);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(updated).toBeVisible();
  await page.getByRole('button', { name: 'Received', exact: true }).click();
  await search.fill('Synthetic list');
  await expect(page.locator('.parcel-row')).toHaveCount(12);
  const row = page.locator('.parcel-row').nth(8);
  await row.scrollIntoViewIfNeeded();
  const scroll = await page.evaluate(() => window.scrollY);
  await row.click();
  await expect(page.getByRole('heading', { name: 'Parcel details' })).toBeVisible();
  await page.goBack();
  await expect(search).toHaveValue('Synthetic list');
  await expect(page.getByRole('button', { name: 'Received', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(scroll);
  await expect(row).toBeFocused();
  await page.goForward();
  await expect(page.getByRole('heading', { name: 'Parcel details' })).toBeVisible();
  await page.goBack();
  await expect(search).toHaveValue('Synthetic list');
  await expect(page.getByRole('button', { name: 'Received', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(scroll);
  await expect(row).toBeFocused();
  await page.reload();
  await expect(search).toHaveValue('Synthetic list');
  await expect(page.getByRole('button', { name: 'Received', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  const previous = await updated.getAttribute('datetime');
  await page.route('**/api/shipments', broken);
  await page.getByRole('button', { name: 'Refresh parcels' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.locator('.parcel-row')).toHaveCount(12);
  await expect(updated).toHaveAttribute('datetime', previous);
  await page.unroute('**/api/shipments', broken);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(updated).not.toHaveAttribute('datetime', previous);
  await search.fill('No matching shipment');
  await expect(page.getByRole('heading', { name: 'No matching parcels' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear search and filters' }).click();
  await expect(search).toHaveValue('');
  await page.unroute('**/api/shipments', original);
  await page.route('**/api/shipments', (route) => route.fulfill({ json: { shipments: [] } }));
  await page.getByRole('button', { name: 'Refresh parcels' }).click();
  await expect(page.getByRole('heading', { name: 'No parcels yet' })).toBeVisible();
  await expect(
    page.locator('.shipments-panel').getByRole('button', { name: 'Create shipment' }),
  ).toBeVisible();
});
