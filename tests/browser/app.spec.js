import { expect, test } from '@playwright/test';

async function login(page, username = 'alice') {
  await page.goto('/');
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password', { exact: true }).fill('ParcelDemo!24');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your parcels, in good hands.' })).toBeVisible();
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
  await expect(page.getByRole('heading', { name: 'Your parcels, in good hands.' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Your parcels, in good hands.' })).toBeVisible();
  await logout(page);
  expect(errors).toEqual([]);
});

test('sender creates a parcel and receiver can see it in received parcels', async ({ page }) => {
  await login(page);
  await page.getByRole('button', { name: 'Create shipment', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Send something good.' })).toBeVisible();
  await page.getByLabel('Sender name').fill('Alice Demo');
  await page.getByLabel('Sender phone').fill('20000001');
  await page.getByLabel('Pickup address').fill('DEMO 10 Prototype Lane, Kwun Tong');
  await page.getByLabel('Receiver account').selectOption('bob');
  await page.getByLabel('Receiver name').fill('Bob Demo');
  await page.getByLabel('Receiver phone').fill('20000002');
  await page.getByLabel('Delivery address').fill('DEMO 20 Prototype Lane, Central');
  await page.getByLabel('Parcel description').fill('Browser test books');
  await page.getByLabel('Weight (kg)').fill('1.5');
  await page.getByRole('button', { name: 'Confirm shipment' }).click();
  await expect(page.getByRole('heading', { name: 'Parcel details' })).toBeVisible();
  const tracking = await page.getByTestId('tracking-number').textContent();
  await expect(page.getByText('Browser test books', { exact: true })).toBeVisible();
  await logout(page);
  await login(page, 'bob');
  await page.getByRole('button', { name: 'Received', exact: true }).click();
  await expect(page.getByRole('button', { name: `View parcel ${tracking}` })).toBeVisible();
});

test('receiver reveals pickup code and operator completes pickup', async ({ page }) => {
  await login(page);
  await page.getByRole('button', { name: 'Received', exact: true }).click();
  await page.getByRole('button', { name: 'View parcel TEDEMO000002' }).click();
  await expect(page.getByRole('heading', { name: 'Your pickup code' })).toBeVisible();
  await page.getByRole('button', { name: 'Reveal code' }).click();
  const code = await page.getByTestId('receipt-code').textContent();
  expect(code).toMatch(/^\d{6}$/);
  await logout(page);
  await login(page, 'operator');
  await page.getByRole('button', { name: 'Operations', exact: true }).click();
  await page.getByRole('button', { name: 'View parcel TEDEMO000002' }).click();
  await page.getByLabel('Receipt code').fill(code);
  await page.getByRole('button', { name: 'Confirm handover' }).click();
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

test('mobile layout, search, empty state, map and browser back work', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);
  await page.getByLabel('Search parcels').fill('does-not-exist');
  await expect(page.getByText('No parcels here yet.')).toBeVisible();
  await page.getByLabel('Search parcels').fill('TEDEMO000001');
  await page.getByRole('button', { name: 'View parcel TEDEMO000001' }).click();
  await expect(page.getByRole('img', { name: /Schematic route/ })).toBeVisible();
  await expect(page.getByText('Illustrative route · not live GPS').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Your parcels, in good hands.' })).toBeVisible();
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
