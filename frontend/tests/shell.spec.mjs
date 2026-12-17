import { test, expect } from '@playwright/test';
const live = !!process.env.TACITIQ_TEST_PASSWORD;
const sizes = [
  [1920, 1080],
  [1440, 900],
  [1366, 768],
  [1280, 720],
  [1024, 768],
  [768, 1024],
  [390, 844],
  [360, 800],
];
async function capture(page, name) {
  if (process.env.CAPTURE === '1')
    await page.screenshot({
      path: '../docs/frontend-redesign/precision/after/' + name + '.png',
      animations: 'disabled',
      timeout: 8000,
    });
}
test.beforeEach(async ({ page }) => {
  await page.route('https://accounts.google.com/**', (r) => r.abort());
  await page.route('https://fonts.*/*', (r) => r.abort());
  if (!live)
    await page.route('/api/**', (r) => {
      const path = new URL(r.request().url()).pathname;
      if (path.endsWith('/refresh'))
        return r.fulfill({ status: 401, json: {} });
      if (path.endsWith('/login'))
        return r.fulfill({
          json: {
            accessToken:
              'fixture.' + Buffer.from('{}').toString('base64') + '.fixture',
            user: { displayName: 'Test Operator' },
          },
        });
      return r.fulfill({
        json: path.startsWith('/api/graph/')
          ? { elements: [] }
          : path.endsWith('/summary')
            ? { totalAssets: 0, averageHealthScore: 0 }
            : [],
      });
    });
  await page.goto('/#login', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#workspace')).toHaveCount(0);
  await page
    .getByLabel('Email Address')
    .fill(process.env.TACITIQ_TEST_EMAIL || 'operator@example.invalid');
  await page
    .getByLabel('Password', { exact: true })
    .fill(process.env.TACITIQ_TEST_PASSWORD || 'fixture');
  await page.getByRole('button', { name: /Sign In with email/ }).click();
  await expect(page.getByText('API online', { exact: true })).toBeVisible({
    timeout: 12000,
  });
  await page.locator('nav a[href="#chat"]').click();
  await expect(page.getByPlaceholder(/Query Operations/)).toBeVisible();
});
test('responsive shell, drawer, palette and focus', async ({ page }) => {
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    const mobile = width < 960;
    await expect(page.getByLabel('Open navigation')).toBeVisible({
      visible: mobile,
    });
    expect(
      await page.locator('#workspace').evaluate((n) => n.clientWidth),
    ).toBe(width - (mobile ? 0 : 226));
    await capture(page, 'shell-' + width);
    if (mobile) {
      await page.getByLabel('Open navigation').click();
      await expect(
        page.getByRole('link', { name: 'Knowledge Graph', exact: true }),
      ).toBeVisible();
      if (width === 390) await capture(page, 'drawer');
      await page.keyboard.press('Escape');
      await expect(page.getByLabel('Open navigation')).toBeFocused();
    }
  }
  await page.keyboard.press('Control+k');
  const input = page.getByLabel('Filter modules');
  await input.fill('xyz');
  await expect(page.getByText('No matching modules.')).toBeVisible();
  await input.fill('document');
  await input.press('Enter');
  await expect(page).toHaveURL(/#documents$/);
  await page.goBack();
  await expect(page).toHaveURL(/#chat$/);
});
test('all module mounts, compact preference, account and logout', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByLabel('Collapse navigation').click();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByLabel('Expand navigation')).toBeVisible();
  await expect(page.getByPlaceholder(/Query Operations/)).toBeVisible();
  await capture(page, 'compact');
  await page.keyboard.press('Control+k');
  await capture(page, 'palette');
  await page.keyboard.press('Escape');
  for (const link of await page
    .getByRole('navigation')
    .getByRole('link')
    .all()) {
    await link.click();
    await expect(link).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('#workspace > div:not(.iq-state)')).toBeVisible({
      timeout: 12000,
    });
  }
  await expect(page.getByRole('navigation').getByRole('link')).toHaveCount(8);
  await page.getByLabel('Local schedule details').click();
  await expect(page.getByRole('dialog')).toContainText('browser');
  await page.keyboard.press('Escape');
  await page.getByLabel('User profile menu').click();
  await Promise.all([
    page.waitForURL((url) => !url.hash, { waitUntil: 'domcontentloaded' }),
    page.getByRole('button', { name: 'Sign out' }).click(),
  ]);
  await page.getByRole('link', { name: 'Sign in', exact: true }).click({ timeout: 30000 });
  await expect(page.getByLabel('Email Address')).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem('tacitiq_token')),
  ).toBeNull();
});
test('dashboard failure is visible', async ({ page }) => {
  await page.route('**/api/dashboard/summary', (r) =>
    r.fulfill({ status: 503, json: {} }),
  );
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByText('API unavailable')).toBeVisible();
});
