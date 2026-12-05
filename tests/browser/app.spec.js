import { expect, test } from '@playwright/test';

async function login(page, username = 'alice') {
  await page.goto('/');
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password', { exact: true }).fill('ParcelDemo!24');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your parcels' })).toBeVisible();
}
async function logout(page) {
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome back.' })).toBeVisible();
}

test('login, persisted session and logout work in the browser', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await page.getByLabel('Username').fill('alice');
  await page.getByLabel('Password', { exact: true }).fill('wrong');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('incorrect');
  await page.getByLabel('Password', { exact: true }).fill('ParcelDemo!24');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your parcels' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Your parcels' })).toBeVisible();
  await logout(page);
  expect(errors).toEqual([]);
});

test('sender creates a parcel and receiver can see it in received parcels', async ({ page }) => {
  await login(page);
  await page.getByRole('button', { name: 'Create shipment', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Create shipment' })).toBeVisible();
  await page.getByLabel('Sender name').fill('Alice Demo');
  await page.getByLabel('Sender phone').fill('20000001');
  await page.getByLabel('Pickup address').fill('DEMO 10 Prototype Lane, Kwun Tong');
  await page.getByLabel('Receiver account').selectOption('bob');
  await page.getByLabel('Receiver name').fill('Bob Demo');
  await page.getByLabel('Receiver phone').fill('20000002');
  await page.getByLabel('Destination district').selectOption('kwun-tong');
  await page.getByLabel('Delivery address').fill('DEMO 20 Prototype Lane, Kwun Tong');
  await page.getByLabel('Parcel description').fill('Browser test books');
  await page.getByLabel('Weight (kg)').fill('1.5');
  await page.getByRole('button', { name: 'Confirm shipment' }).click();
  await expect(page.getByRole('heading', { name: 'Parcel details' })).toBeVisible();
  const tracking = await page.getByTestId('tracking-number').textContent();
  await expect(page.getByText('Browser test books', { exact: true })).toBeVisible();
  const map = page.getByTitle('Google Maps district map of Kwun Tong');
  await expect(map).toBeVisible();
  expect(new URL(await map.getAttribute('src')).searchParams.get('q')).toBe('Kwun Tong, Hong Kong');
  await expect(page.getByRole('link', { name: 'Open in Google Maps' })).toHaveAttribute(
    'href',
    'https://www.google.com/maps/search/?api=1&query=Kwun+Tong%2C+Hong+Kong',
  );
  await logout(page);
  await login(page, 'bob');
  await page.getByRole('button', { name: 'Received', exact: true }).click();
  await expect(page.getByRole('button', { name: `View parcel ${tracking}` })).toBeVisible();
});

test('receiver reveals pickup code and operator completes pickup on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);
  await page.getByRole('button', { name: 'Received', exact: true }).click();
  await page.getByRole('button', { name: 'View parcel TEDEMO000002' }).click();
  const map = page.getByTitle('Google Maps driving route from Central to Sha Tin');
  await expect(map).toBeVisible();
  expect(new URL(await map.getAttribute('src')).searchParams.get('z')).toBe('11');
  await expect(page.getByRole('heading', { name: 'Your pickup code' })).toBeVisible();
  await page.getByRole('button', { name: 'Reveal code' }).click();
  const code = await page.getByTestId('receipt-code').textContent();
  expect(code).toMatch(/^\d{6}$/);
  await logout(page);
  await login(page, 'operator');
  await page.getByRole('button', { name: 'Operations', exact: true }).click();
  await page.getByRole('button', { name: 'View parcel TEDEMO000002' }).click();
  const handover = page.getByRole('button', { name: 'Confirm handover' });
  await expect(handover).toBeInViewport({ ratio: 1 });
  const action = await handover.boundingBox();
  const navigation = await page.getByRole('navigation').boundingBox();
  expect(action.y + action.height).toBeLessThanOrEqual(navigation.y);
  await page.getByLabel('Receipt code').fill(code);
  await handover.click();
  await expect(page.getByTestId('detail-status')).toHaveText('Picked up');
});

test('operator assigns courier and advances a doorstep delivery', async ({ page }) => {
  await login(page, 'operator');
  await page.getByRole('button', { name: 'Operations', exact: true }).click();
  await page.getByRole('button', { name: 'View parcel TEDEMO000003' }).click();
  await page.getByLabel('Courier name').fill('Demo Courier B');
  await page.getByRole('button', { name: 'Assign courier' }).click();
  await page.getByRole('button', { name: 'Mark as collected' }).click();
  await expect(page.getByTestId('detail-status')).toHaveText('Collected');
  await page.getByRole('button', { name: 'Start delivery' }).click();
  await expect(page.getByTestId('detail-status')).toHaveText('Out for delivery');
});

test('mobile search, district directions and Back work when embedded maps are offline', async ({
  page,
}) => {
  await page.route('https://www.google.com/maps?**', (route) => route.abort());
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);
  await page.getByLabel('Search parcels').fill('does-not-exist');
  await expect(page.getByText('No matching parcels')).toBeVisible();
  await page.getByLabel('Search parcels').fill('TEDEMO000001');
  await page.getByRole('button', { name: 'View parcel TEDEMO000001' }).click();
  const map = page.getByTitle('Google Maps driving route from Kwun Tong to Central');
  await expect(map).toBeVisible();
  const embed = new URL(await map.getAttribute('src'));
  expect(embed.origin + embed.pathname).toBe('https://www.google.com/maps');
  expect(Object.fromEntries(embed.searchParams)).toEqual({
    output: 'embed',
    hl: 'en',
    saddr: 'Kwun Tong, Hong Kong',
    daddr: 'Central, Hong Kong',
    dirflg: 'd',
    z: '12',
  });
  await expect(page.getByRole('link', { name: 'Open in Google Maps' })).toHaveAttribute(
    'href',
    'https://www.google.com/maps/dir/?api=1&origin=Kwun+Tong%2C+Hong+Kong&destination=Central%2C+Hong+Kong&travelmode=driving',
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Your parcels' })).toBeVisible();
  await page.screenshot({ path: 'test-results/mobile-dashboard.png', fullPage: true });
});

test('desktop dashboard has no overflow or runtime errors', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await login(page, 'bob');
  await page.screenshot({ path: 'test-results/desktop-dashboard.png', fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  expect(errors).toEqual([]);
});

test('creates a pickup shipment on mobile without requiring a doorstep address', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);
  await page.getByRole('button', { name: 'Create shipment', exact: true }).first().click();
  await page.getByLabel('Sender phone').fill('20000001');
  await page.getByLabel('Pickup address').fill('DEMO 10 Prototype Lane');
  await page.getByRole('radio', { name: /Pickup point/ }).check();
  await page.getByLabel('Receiver account').selectOption('bob');
  await page.getByLabel('Receiver phone').fill('20000002');
  await page.getByLabel('Pickup point', { exact: true }).selectOption('mong-kok-point');
  await page.getByLabel('Parcel description').fill('Mobile pickup parcel');
  await page.getByLabel('Weight (kg)').fill('0.5');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.getByRole('button', { name: 'Confirm shipment' }).click();
  await expect(page.getByRole('heading', { name: 'Parcel details' })).toBeVisible();
  await expect(page.getByText('Mong Kok Parcel Studio', { exact: true })).toBeVisible();
  await page.screenshot({ path: 'test-results/mobile-detail.png', fullPage: true });
});

test('doorstep handover works in the browser and customer has no operations navigation', async ({
  page,
}) => {
  await login(page, 'bob');
  await expect(page.getByRole('button', { name: 'Operations', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'View parcel TEDEMO000001' }).click();
  await page.getByRole('button', { name: 'Reveal code' }).click();
  const code = await page.getByTestId('receipt-code').textContent();
  await logout(page);
  await login(page, 'operator');
  await page.getByRole('button', { name: 'Operations', exact: true }).click();
  await page.getByRole('button', { name: 'View parcel TEDEMO000001' }).click();
  await page.getByLabel('Receipt code').fill(code);
  await page.getByRole('button', { name: 'Confirm handover' }).click();
  await expect(page.getByTestId('detail-status')).toHaveText('Delivered');
});

test('narrow phone navigation keeps the queue, current section and form controls reachable', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 667 });
  await login(page, 'operator');
  const nav = page.getByRole('navigation');
  const overview = nav.getByRole('button', { name: 'Overview' });
  const operations = nav.getByRole('button', { name: 'Operations' });
  const back = page.getByRole('button', { name: 'Back to parcels' });
  for (const section of [overview, operations]) {
    await section.click();
    await page.locator('.parcel-row').first().click();
    await expect(page.getByRole('heading', { name: 'Parcel details' })).toBeVisible();
    await expect(section).toHaveAttribute('aria-current', 'location');
    await back.click();
    await expect(section).toHaveAttribute('aria-current', 'location');
    await expect(page.locator('.parcel-row').first()).toBeVisible();
  }
  await page.getByTestId('language-selector').selectOption('zh-HK');
  await expect(page.locator('.stat-card > strong')).toHaveText([
    /^\d+$/,
    /^\d+$/,
    /^\d+$/,
    /^\d+$/,
  ]);
  await expect(page.locator('.parcel-row').first()).toBeInViewport({ ratio: 1 });
  await nav.getByRole('button', { name: '建立寄件單' }).click();
  await expect(page.locator('#senderName')).toBeVisible();
  const submit = page.locator('.form-actions [type=submit]');
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(submit).toBeInViewport({ ratio: 1 });
  const confirm = await submit.boundingBox();
  const bar = await nav.boundingBox();
  expect(confirm.y + confirm.height).toBeLessThanOrEqual(bar.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
