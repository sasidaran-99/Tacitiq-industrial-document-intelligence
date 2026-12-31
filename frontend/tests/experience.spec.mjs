import { test, expect } from '@playwright/test';
const live = !!process.env.TACITIQ_TEST_PASSWORD;
const sizes = [
  [1440, 900],
  [390, 844],
  [360, 800],
  [768, 1024],
  [1024, 768],
  [1366, 768],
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
  await expect(p.getByRole('button', { name: /PX-7 · Pump/ })).toBeVisible();
  await p.getByLabel('Filter modules').press('Enter');
  await expect(p).toHaveURL(/dashboard\/a1/);
  await go(p, 'chat');
  await p.getByLabel('Ask Operations Assistant').fill('Inspect PX-7');
  await p.getByLabel('Send message').click();
  await p.getByText('Evidence and mentioned records').click();
  await p.locator('details a[href="#documents/d1"]').click();
  await p.getByPlaceholder('Search title or tag').fill('no-such-record');
  await expect(p.getByText('0 matching', { exact: true })).toBeVisible();
  await expect(p.getByText(/Select a document or upload/)).toBeVisible();
  await go(p, 'documents/upload');
  await p.locator('input[type=file]').waitFor({ state: 'attached' });
  await p.keyboard.press('Escape');
  await expect(p).toHaveURL(/#documents$/);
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
  await go(p, 'chat');
  await expect(p.getByText('Inspect PX-7', { exact: true })).toBeVisible();
  await p.getByTitle('Inspect service status').click();
  await expect(p.getByRole('dialog')).toContainText('Backend API');
  await p.keyboard.press('Escape');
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
  test.skip(
    !live,
    'Requires isolated backend sign-in to exercise real workspace pages',
  );
  test.setTimeout(300000);
  p.setDefaultTimeout(30000);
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
      if (name === 'dashboard' && width <= 390) {
        const bottoms = await p
          .locator('.assetReadings strong')
          .evaluateAll((nodes) =>
            nodes.map((node) =>
              Math.round(node.getBoundingClientRect().bottom),
            ),
          );
        expect(bottoms).toHaveLength(3);
        expect(new Set(bottoms).size).toBe(1);
      }
      if ([1440, 1366, 390].includes(width)) await shot(p, name + '-' + width);
    }
    await p.setViewportSize({ width: 1440, height: 900 });
  }
  await p.goto('/', { waitUntil: 'domcontentloaded' });
  await p.locator('.plant .mapPin').first().waitFor();
  await inspect('landing');
  await p.setViewportSize({ width: 390, height: 844 });
  await p.reload({ waitUntil: 'domcontentloaded' });
  await p.getByRole('button', { name: 'Workshop' }).click();
  await shot(p, 'landing-390');
  await p.getByRole('link', { name: 'Inspect the twin' }).click();
  await p.locator('.tourStage .loadM').click();
  await p.waitForSelector('.axis:not(:empty)', {
    state: 'attached',
    timeout: 20000,
  });
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await p.getByRole('link', { name: 'Explore the platform' }).click();
  await p.waitForTimeout(450);
  await shot(p, 'story');
  await p.evaluate(() => scrollTo(0, 0));
  await p
    .locator('.mast')
    .getByRole('link', { name: 'Sign in', exact: true })
    .click();
  await expect(p.getByLabel('Email Address')).toBeVisible();
  await inspect('login');
  await login(p);
  for (const id of routes) {
    await go(p, id);
    if (id === 'overview')
      await expect(p.locator('.strip strong').nth(1)).toContainText('%');
    if (id === 'graph') await p.waitForSelector('.network [role=button]');
    if (id === 'documents') {
      await p.waitForSelector('.big');
      const file = p.locator(
        '.libraryList button[title="TacitIQ_UI_verification_1796736520158.txt"]',
      );
      if (await file.count()) await file.click();
      await expect(p.locator('.big .filename')).toHaveCSS(
        'white-space',
        'nowrap',
      );
      await p
        .getByRole('button', { name: 'Extracted fields', exact: true })
        .click();
      await shot(p, 'fields');
      await p.getByRole('button', { name: 'Overview', exact: true }).click();
    }
    if (id === 'dashboard') await p.waitForSelector('.signal svg');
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
      await p.getByLabel('Collapse asset register').click();
      await expect(p.getByLabel('Search equipment')).toBeHidden();
      await expect(p.getByLabel('Time range')).toHaveValue('1 hour');
      // Let the resized Recharts series finish drawing before capturing it.
      if (process.env.CAPTURE === '1') await p.waitForTimeout(1800);
      await shot(p, 'telemetry-focus');
      await p.getByLabel('Expand asset register').click();
      await p.getByRole('button', { name: 'Forecast', exact: true }).click();
      await expect(
        p.getByText('Estimated failure probability', { exact: true }),
      ).toBeVisible();
      await shot(p, 'forecast');
    }
    if (id === 'graph') {
      await p.getByLabel('Entity type').selectOption('Asset');
      await p.getByLabel('Entity type').selectOption('All types');
      await p.getByLabel('Search entities').fill('P-101');
      await p.getByLabel('Search entities').press('ArrowDown');
      await expect(p.locator('.searchMatches button').first()).toBeFocused();
      await p.keyboard.press('Enter');
      await p.getByText('Trace relationships').click();
      await expect(p.getByText('Investigation path')).toBeVisible();
      await p.waitForTimeout(3800);
      await shot(p, 'traversal');
      await p.getByRole('button', { name: 'Fit view' }).click();
      await p.getByLabel('Zoom in').click();
      const prev = p.getByRole('button', { name: 'Previous', exact: true });
      if (await prev.isEnabled()) {
        await prev.click();
        await p.getByRole('button', { name: 'Next', exact: true }).click();
        await p.getByText('Replay', { exact: true }).click();
      }
    }
    if (id === 'twin') {
      // Software WebGL can block pointer dispatch during material changes.
      p.setDefaultTimeout(30000);
      await p.getByLabel('Component', { exact: true }).selectOption('Impeller');
      await p.getByText('Transparent housing').click();
      await p.waitForTimeout(500);
      await shot(p, 'inspection');
      await p.getByText('Transparent housing').click();
      await p.getByText('Explode assembly').click();
      await expect(
        p.getByRole('button', { name: 'Assemble', exact: true }),
      ).toHaveAttribute('aria-pressed', 'true');
      await p.waitForTimeout(1500);
      await shot(p, 'exploded');
      await p.getByRole('button', { name: 'Top', exact: true }).click();
      await p.getByLabel('Reset camera').click();
      await p.getByLabel('Speed').fill('2100');
      await expect(p.getByText('2100 rpm setpoint')).toBeVisible();
      const btn = (name) =>
        p.getByRole('button', { name, exact: typeof name === 'string' });
      for (const name of [
        'Front',
        'Side',
        'Iso',
        'Assemble',
        'Isolate part',
        'Bearing heat',
      ])
        await btn(name).click();
      await expect(btn('Isolate part')).toHaveAttribute('aria-pressed', 'true');
      await btn('Isolate part').click();
      await p.getByLabel('Vibration', { exact: true }).fill('3');
      await p.getByLabel('Bearing temperature', { exact: true }).fill('65');
      await btn('Pause').click();
      await btn('Play').click();
      await btn('Reset inputs').click();
      await expect(p.getByLabel('Speed')).toHaveValue('1480');
      await btn(/Low power/).click();
      await expect(btn(/Low power/)).toHaveAttribute('aria-pressed', 'true');
      await btn('Fullscreen').click();
      await btn('Exit fullscreen').click();
      await p.setViewportSize({ width: 390, height: 844 });
      await btn('Simulation').click();
      await expect(p.getByLabel('Speed')).toBeVisible();
      await btn('Component').click();
      await p.setViewportSize({ width: 1440, height: 900 });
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
  test.skip(
    !live || process.env.TEST_UPLOAD !== '1',
    'Needs isolated backend and opt-in to persist a synthetic document',
  );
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
      name +
        ' Frontend integration verification only. No operational observations or instructions.',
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

test('non-default record identity survives module links, mobile reader and broker inspection', async ({
  page: p,
}) => {
  test.setTimeout(100000);
  const title =
    'Long_non_default_inspection_record_with_no_spaces_'.repeat(3) + '.txt';
  const asset = {
    id: 'asset-2',
    tagNumber: 'TEST-42',
    assetType: 'Centrifugal Pump',
    healthScore: 0.75,
  };
  const doc = {
    id: 'doc-2',
    title,
    docType: 'inspection',
    relatedAssets: [asset.id],
    embeddingStatus: 'DONE',
    extractedFindings: JSON.stringify({ finding: 'Observation '.repeat(450) }),
  };
  await p.route('/api/**', (r) => {
    const path = new URL(r.request().url()).pathname;
    if (path.endsWith('/refresh')) return r.fulfill({ status: 401, json: {} });
    const data = {
      '/api/auth/login': {
        accessToken: 'test.e30=.test',
        user: { email: 'fixture@example.invalid' },
      },
      '/api/dashboard/summary': { averageHealthScore: '.8' },
      '/api/assets': [{ ...asset, id: 'first', tagNumber: 'FIRST' }, asset],
      '/api/documents': [{ ...doc, id: 'first', title: 'First' }, doc],
      '/api/graph/nodes': {
        elements: [
          { id: 'FIRST', label: 'First', type: 'Asset' },
          { id: asset.tagNumber, label: asset.tagNumber, type: 'Asset' },
          { id: title, label: title, type: 'Document' },
          {
            id: 'edge',
            source: title,
            target: asset.tagNumber,
            label: 'REFERENCES',
          },
        ].map((data) => ({ data })),
      },
    };
    return r.fulfill({ json: data[path] ?? [] });
  });
  await p.routeWebSocket('**/ws/websocket', (ws) =>
    ws.onMessage((raw) => {
      const msg = String(raw);
      if (msg.startsWith('CONNECT'))
        ws.send('CONNECTED\nversion:1.2\nheart-beat:0,0\n\n\0');
      if (msg.startsWith('SUBSCRIBE'))
        ws.send(
          'MESSAGE\nsubscription:' +
            msg.match(/\nid:([^\n]+)/)[1] +
            '\nmessage-id:fixture\ndestination:/topic/events\n\n' +
            JSON.stringify({
              eventType: 'FixtureEvent',
              payload: { assetId: asset.id },
            }) +
            '\0',
        );
    }),
  );
  await login(p);
  p.setDefaultTimeout(20000);
  const click = (href) =>
    p
      .locator('#workspace a[href="' + href + '"]')
      .first()
      .click();
  await p.getByRole('button', { name: /TEST-42 Centrifugal/ }).click();
  await click('#dashboard/asset-2');
  await expect(p.locator('.big')).toContainText(asset.tagNumber);
  await p.getByLabel('Search equipment').fill('no-such-equipment');
  await expect(p.getByText('No matching equipment.')).toBeVisible();
  await expect(p.locator('.big')).toHaveCount(0);
  await p.getByLabel('Search equipment').clear();
  await expect(p.locator('.big')).toContainText(asset.tagNumber);
  await click('#twin/TEST-42');
  await click('#dashboard/TEST-42');
  await expect(p.locator('.big')).toContainText(asset.tagNumber);
  await click('#graph/TEST-42');
  await expect(p.locator('.network [aria-pressed=true]')).toHaveAttribute(
    'aria-label',
    'Inspect TEST-42',
  );
  await click('#dashboard/asset-2');
  await click('#chat/Investigate%20TEST-42');
  await expect(p.getByText(/Included in query/)).toContainText(asset.tagNumber);
  await go(p, 'documents/doc-2');
  await expect(p.locator('.big')).toHaveText(title);
  await p.getByRole('button', { name: 'Extracted fields' }).click();
  await expect(p.locator('.readerBody')).toBeVisible();
  expect(
    await p.locator('.readerBody').evaluate((n) => {
      n.scrollTop = 80;
      return n.scrollTop > 0 && n.closest('#workspace').scrollTop === 0;
    }),
  ).toBeTruthy();
  await p.setViewportSize({ width: 360, height: 800 });
  await expect(p.locator('.big .filename')).toHaveCSS(
    'text-overflow',
    'ellipsis',
  );
  await p.getByRole('button', { name: 'Relationships', exact: true }).click();
  await p
    .getByText(/Inspect graph links/)
    .first()
    .click();
  await expect(p.locator('.network [aria-pressed=true]')).toHaveAttribute(
    'aria-label',
    'Inspect ' + title,
  );
  await click('#documents/doc-2');
  await expect(p.locator('.big')).toHaveText(title);
  await go(p, 'events');
  await p.getByRole('button', { name: /FixtureEvent/ }).click();
  await p.getByRole('link', { name: /Inspect TEST-42/ }).click();
  await expect(p.locator('.big')).toContainText(asset.tagNumber);
});

test('ingested pump measurements synchronize without touching simulation controls', async ({
  page: p,
}) => {
  test.skip(
    !live ||
      process.env.TACITIQ_SCENARIO_TAG !== 'P-897' ||
      process.env.TEST_URL !== 'http://localhost:13001',
    'Requires the isolated pump scenario and disposable telemetry store',
  );
  test.setTimeout(95000);
  await login(p);
  const token = await p.evaluate(() => localStorage.tacitiq_token);
  const headers = { Authorization: 'Bearer ' + token };
  const list = await p.request.get('/api/assets', { headers });
  expect(list.ok()).toBe(true);
  const pump = (await list.json()).find(
    (a) => a.tagNumber === 'P-897' && a.plantArea === 'Audit',
  );
  expect(pump).toBeTruthy();
  await go(p, 'twin/P-897');
  const status = p.getByTestId('twin-condition');
  for (const [temperature, vibration, flow, expected] of [
    [52, 2, 180, 'NORMAL'],
    [86, 9, 58, 'CRITICAL'],
  ]) {
    const started = Date.now();
    const r = await p.request.post('/api/assets/' + pump.id + '/telemetry', {
      headers,
      data: {
        timestamp: new Date().toISOString(),
        source: 'LAB',
        sourceId: 'browser-bench',
        values: { temperature, vibration, flow, rpm: 1480 },
        units: {
          temperature: 'C',
          vibration: 'mm/s',
          flow: 'm3/h',
          rpm: 'rpm',
        },
      },
    });
    expect(r.ok()).toBe(true);
    expect((await r.json()).condition.status).toBe(expected);
    await expect(status).toContainText(expected, { timeout: 20000 });
    await expect(status).toContainText('LAB / browser-bench');
    console.log('Twin synchronized', expected, Date.now() - started, 'ms');
    await expect(status).toContainText('temperature ' + temperature + ' C');
    await expect(status).toContainText('Measurement view');
    await expect(
      p.getByLabel('Bearing temperature', { exact: true }),
    ).toBeDisabled();
  }
  await expect(
    p.locator('.twinPanels code').filter({ hasText: 'Bearings' }),
  ).toBeVisible();
  await shot(p, 'synchronized-twin');
  const selector = p.getByRole('combobox', {
    name: 'Observation',
    exact: true,
  });
  await expect(
    selector.locator('option').filter({ hasText: 'NORMAL' }).first(),
  ).toBeAttached({ timeout: 24000 });
  const previous = await selector
    .locator('option')
    .filter({ hasText: 'NORMAL' })
    .first()
    .getAttribute('value');
  await selector.selectOption(previous);
  await expect(status).toContainText('Historical');
  await expect(status).toContainText('NORMAL');
  await selector.selectOption('');
  await expect(status).toContainText('CRITICAL');
});
