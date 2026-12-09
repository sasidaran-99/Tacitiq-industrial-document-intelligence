import { test, expect } from '@playwright/test';
const live = !!process.env.TACITIQ_TEST_PASSWORD;
const sizes = [
  [1440, 900],
  [390, 844],
  [360, 800],
  [768, 1024],
  [1024, 768],
  [1366,768],
  [1280, 720],
  [1920, 1080],
];
const routes = [
  'overview',
  'chat',
  'documents',
  'dashboard',
  'graph',
  'twin',
  'heatmap',
  'events',
];
const shot = async (p, name) => {
  if (process.env.CAPTURE === '1')
    await p.screenshot({
      path: '../docs/frontend-redesign/precision/after/' + name + '.png',
      animations: 'disabled',
      timeout: 15000,
    });
};
async function login(p) {
  await p.goto('/#login', { waitUntil: 'domcontentloaded' });
  await p
    .getByLabel('Email Address')
    .fill(process.env.TACITIQ_TEST_EMAIL || 'operator@example.invalid');
  await p
    .getByLabel('Password', { exact: true })
    .fill(process.env.TACITIQ_TEST_PASSWORD || 'fixture');
  await p.getByRole('button', { name: /Sign In with email/ }).click();
  await expect(p.locator('#workspace')).toBeVisible({ timeout: 15000 });
}
async function go(p, id) {
  await p.evaluate((id) => (location.hash = id), id);
  await expect(p.locator('#workspace')).toHaveAttribute(
    'data-module',
    id.split('/')[0],
  );
  await expect(p.locator('#workspace .work')).toBeVisible({ timeout: 15000 });
}
test('record search, assistant evidence, theme, upload lifecycle and local scheduling', async ({
  page: p,
}) => {
  let done = false,
    uploaded = false;
  const doc = {
    id: 'd1',
    title: 'inspection.txt',
    docType: 'SOP',
    relatedAssets: ['a1'],
    embeddingStatus: 'DONE',
    chunkCount: 1,
  };
  await p.route('/api/**', async (r) => {
    const path = new URL(r.request().url()).pathname;
    if (path.endsWith('/refresh')) return r.fulfill({ status: 401, json: {} });
    if (path.endsWith('/upload')) {
      uploaded = true;
      return r.fulfill({ json: { ...doc, id: 'd2' } });
    }
    const data = {
      '/api/auth/login': {
        accessToken: 'test.e30=.test',
        user: { email: 'fixture@example.invalid' },
      },
      '/api/dashboard/summary': { totalAssets: 1, averageHealthScore: '0.85' },
      '/api/assets': [
        { id: 'a1', tagNumber: 'PX-7', assetType: 'Pump', healthScore: 0.85 },
      ],
      '/api/graph/nodes': { elements: [] },
      '/api/documents': uploaded
        ? [{ ...doc, id: 'd2', embeddingStatus: done ? 'DONE' : 'PROCESSING' }]
        : [doc],
      '/api/agents/chat': {
        response:
          'Review inspection.txt for PX-7.\n\n- **Source**: inspection.txt',
      },
    };
    return r.fulfill({ json: data[path] ?? [] });
  });
  await login(p);
  await expect(p.getByText('85%', { exact: true }).first()).toBeVisible();
  await p.getByLabel('User profile menu').click();
  await p.getByText(/High contrast/).click();
  await p.keyboard.press('Escape');
  await p.reload({ waitUntil: 'domcontentloaded' });
  await expect(p.locator('html')).toHaveAttribute('data-theme', 'contrast');
  await p.keyboard.press('Control+k');
  await p.getByLabel('Filter modules').fill('PX-7');
  await p.getByLabel('Filter modules').press('Enter');
  await expect(p).toHaveURL(/dashboard\/a1/);
  await go(p, 'chat');
  await p.getByLabel('Ask Operations Assistant').fill('Inspect PX-7');
  await p.getByLabel('Send message').click();
  await p.getByText('Evidence and mentioned records').click();
  await p.locator('details a[href="#documents/d1"]').click();
  await p.getByRole('button', { name: 'Upload document' }).click();
  await p.locator('input[type=file]').setInputFiles({
    name: 'bad.exe',
    mimeType: 'text/plain',
    buffer: Buffer.from('test'),
  });
  await expect(p.getByRole('alert')).toContainText('Unsupported');
  await p.locator('input[type=file]').setInputFiles({
    name: 'inspection.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('test'),
  });
  await p.getByText('Upload and process').click();
  await expect(
    p.getByRole('status').filter({ hasText: 'PROCESSING' }),
  ).toBeVisible();
  done = true;
  await expect(p.getByRole('status').filter({ hasText: 'DONE' })).toBeVisible({
    timeout: 10000,
  });
  await go(p, 'heatmap');
  await p.getByText('Schedule capture').click();
  await p.getByLabel('Expert email').fill('test@example.invalid');
  await p.getByLabel('Capture topic').fill('Alignment');
  await p.getByLabel('Local date and time').fill('2030-01-10T14:00');
  await p.getByText('Save locally').click();
  await p.reload({ waitUntil: 'domcontentloaded' });
  await expect(p.getByText(/· Alignment/)).toBeVisible();
});
test('live visual matrix and engineering interactions', async ({ page: p }) => {
  test.skip(!live);
  test.setTimeout(300000);
  const errors = [],
    overflow = [];
  p.on('pageerror', (e) => errors.push(e.message));
  async function inspect(name) {
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(
        ['twin', 'landing', 'login'].includes(name) ? 550 : 120,
      );
      const extra = await p.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll(
            '#workspace,.work,.iq-bar,.iq-heading,.plate,.public',
          ),
        ]
          .filter((n) => n.scrollWidth > n.clientWidth + 2)
          .map((n) => n.className + ' ' + n.scrollWidth + '/' + n.clientWidth),
      );
      if (extra.length) overflow.push([name, width, extra]);
      if ([1440,1366,390].includes(width)) await shot(p, name + '-' + width);
    }
    await p.setViewportSize({ width: 1440, height: 900 });
  }
  await p.goto('/', { waitUntil: 'domcontentloaded' });
  await p.waitForSelector('canvas', { timeout: 20000 });
  await inspect('landing');
  await p.setViewportSize({ width: 390, height: 844 });
  await p.reload({ waitUntil: 'domcontentloaded' });
  await p.getByText('Explore interactive 3D').waitFor();
  await shot(p, 'landing-390');
  await p.getByText('Explore interactive 3D').click();
  await p.waitForSelector('.axis:not(:empty)', { timeout: 20000 });
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.getByText('Explore the platform ↓').click();
  await p.waitForTimeout(450);
  await shot(p, 'story');
  await p.evaluate(() => scrollTo(0, 0));
  await p.getByRole('link', { name: 'Sign in' }).click();
  await inspect('login');
  await login(p);
  for (const id of routes) {
    await go(p, id);
    if (id === 'overview') await expect(p.locator('.metric strong').nth(1)).toContainText('%');
    if (id === 'graph') await p.waitForSelector('.network [role=button]');
    if (id === 'documents') await p.waitForSelector('.big');
    if (id === 'dashboard') await p.waitForSelector('.recharts-surface');
    if (id === 'twin') await p.waitForSelector('.axis:not(:empty)');
    if (id === 'events')
      await expect(p.getByText('● Connected')).toBeVisible({ timeout: 15000 });
    await p.waitForTimeout(500);
    await inspect(id);
    if (id === 'chat') {
      await p
        .getByLabel('Ask Operations Assistant')
        .fill('Why did Pump P-101 fail?');
      await p.getByLabel('Send message').click();
      await p
        .getByText('Evidence and mentioned records')
        .click({ timeout: 35000 });
      await shot(p, 'answer');
    }
    if (id === 'heatmap') {
      await p.getByText('Schedule capture').click();
      await shot(p, 'schedule');
      await p.keyboard.press('Escape');
    }
    if (id === 'dashboard') {
      await p.getByRole('button', { name: /K-201/ }).click();
      await expect(p.locator('.big')).toContainText('K-201');
      await p.getByRole('button', { name: /Temperature ·/ }).click();
      await p.getByLabel('Time range').selectOption('1 hour');
    }
    if (id === 'graph') {
      await p.getByLabel('Entity type').selectOption('Asset');
      await p.getByLabel('Entity type').selectOption('All types');
      await p.getByLabel('Search entities').fill('P-101');
      await p.getByLabel('Search entities').press('Enter');
      await p.getByText('Trace relationships').click();
      await expect(p.getByText('Investigation path')).toBeVisible();
      await p.waitForTimeout(3800);
      await shot(p, 'traversal');
    }
    if (id === 'twin') {
      await p.getByLabel('Component', { exact: true }).selectOption('Impeller');
      await p.getByText('Transparent housing').click();
      await p.waitForTimeout(500);
      await shot(p, 'inspection');
      await p.getByText('Transparent housing').click();
      await p.getByText('Explode assembly').click();
      await p.waitForTimeout(1500);
      await shot(p, 'exploded');
      await p.getByRole('button', { name: 'Top', exact: true }).click();
      await p.getByLabel('Reset camera').click();
      await p.getByLabel('Speed').fill('2100');
      await expect(p.getByText('2100 rpm setpoint')).toBeVisible();
    }
    if (id === 'events') {
      await p.getByText('Pause display').click();
      await expect(p.getByText('● Connected')).toBeVisible();
      await p.getByText('Resume display').click();
    }
  }
  console.log('Overflow', JSON.stringify(overflow), 'Page errors', errors);
  expect(overflow).toEqual([]);
  expect(errors).toEqual([]);
});
test('opt-in live upload reaches DONE and delivers a broker event', async ({
  page: p,
  context,
}) => {
  test.skip(!live || process.env.TEST_UPLOAD !== '1');
  test.setTimeout(95000);
  await login(p);
  await go(p, 'events');
  await expect(p.getByText('● Connected')).toBeVisible({ timeout: 15000 });
  const d = await context.newPage();
  await d.goto('/#documents', { waitUntil: 'domcontentloaded' });
  await d.getByRole('button', { name: 'Upload document' }).click();
  const name = 'TacitIQ_UI_verification_' + Date.now() + '.txt';
  await d.locator('input[type=file]').setInputFiles({
    name,
    mimeType: 'text/plain',
    buffer: Buffer.from(
      'Frontend integration verification only. No operational observations or instructions.',
    ),
  });
  await shot(d, 'upload');
  await d.getByText('Upload and process').click();
  await expect(d.locator('.big')).toHaveText(name, { timeout: 20000 });
  await expect(d.locator('.work [role=status]')).toContainText('DONE', {
    timeout: 45000,
  });
  await p
    .getByRole('button', { name: /DocumentProcessed/i })
    .first()
    .click({ timeout: 15000 });
  await expect(p.getByRole('dialog')).toContainText(name);
  await shot(p, 'event-inspection');
});

test('loading, failed assistant retry and disconnected stream', async ({
  page: p,
}) => {
  let attempts = 0,
    release;
  const wait = new Promise((resolve) => (release = resolve));
  await p.route('/api/**', async (r) => {
    const path = new URL(r.request().url()).pathname;
    if (path.endsWith('/refresh')) return r.fulfill({ status: 401, json: {} });
    if (path.endsWith('/login'))
      return r.fulfill({
        json: {
          accessToken: 'test.e30=.test',
          user: { email: 'test@example.invalid' },
        },
      });
    if (path.endsWith('/summary'))
      return r.fulfill({ json: { totalAssets: 0 } });
    if (path.endsWith('/chat')) {
      attempts++;
      if (attempts === 1) return r.fulfill({ status: 503, json: {} });
      return r.fulfill({ json: { response: 'Fixture response' } });
    }
    if (path.endsWith('/documents')) await wait;
    return r.fulfill({ json: [] });
  });
  await p.routeWebSocket('**/ws/websocket', (socket) =>
    socket.close({ code: 1000 }),
  );
  await login(p);
  await go(p, 'chat');
  await expect(p.getByText('Loading records…').first()).toBeVisible();
  release();
  await p.getByLabel('Ask Operations Assistant').fill('test');
  await p.getByLabel('Send message').click();
  await p.getByText('Retry', { exact: true }).click();
  await expect(p.getByText('Fixture response')).toBeVisible();
  await go(p, 'events');
  await expect(p.getByText(/Disconnected · retrying/)).toBeVisible({
    timeout: 15000,
  });
});
