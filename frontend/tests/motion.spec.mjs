import { test, expect } from '@playwright/test';
const sizes = [
  [1440, 900],
  [1366, 768],
  [1280, 720],
  [1920, 1080],
  [1024, 768],
  [768, 1024],
  [390, 844],
  [360, 800],
];
const shot = async (p, name, fullPage = false) => {
  if (process.env.MOTION_CAPTURE === '1') {
    await p.waitForTimeout(650);
    await p.screenshot({
      path: 'test-results/plant-shots/' + name + '.png',
      fullPage,
      timeout: 30000,
    });
  }
};
const jump = async (p, id) => {
  await p
    .locator('#' + id)
    .evaluate((n) => n.scrollIntoView({ behavior: 'instant' }));
  await p.waitForTimeout(350);
};
const button = (p, name) => p.getByRole('button', { name, exact: true });
test.beforeEach(async ({ page: p }) => {
  p.setDefaultTimeout(30000);
  await p.route('https://**', (r) => r.abort());
});
test('public investigation, responsive composition and guided assembly', async ({
  page: p,
}) => {
  test.setTimeout(280000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.goto('/', { waitUntil: 'domcontentloaded' });
  await p.locator('.plant .mapPin').first().waitFor();
  await p.locator('#begin').waitFor();
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(420);
    const extra = await p.evaluate(() =>
      [
        document.documentElement,
        ...document.querySelectorAll('[data-chapter],.wrapM,.stepLine,.mast'),
      ]
        .filter((n) => n.scrollWidth > n.clientWidth + 2)
        .map((n) => [n.id || n.className, n.scrollWidth, n.clientWidth]),
    );
    console.log(width, extra);
    expect.soft(extra).toEqual([]);
    if (width >= 1024)
      expect
        .soft((await p.locator('.launchM').boundingBox()).y + 40)
        .toBeLessThanOrEqual(height);
    await shot(p, 'hero-' + width);
  }
  await p.setViewportSize({ width: 1440, height: 900 });
  for (const area of [
    'Tank farm',
    'Workshop',
    'Control room',
    'Process towers',
  ]) {
    await button(p, area).click();
    await expect(p.locator('.siteCaption h2')).toHaveText(area);
  }
  await button(p, 'Next area').click();
  await expect(p.locator('.siteCaption a')).toHaveAttribute(
    'href',
    '#condition',
  );
  await button(p, 'Previous area').click();
  await button(p, 'Pause motion').click();
  await button(p, 'Resume motion').click();
  await p.locator('.mast').getByText('Platform', { exact: true }).click();
  await expect(p).toHaveURL(/#explore$/);
  await jump(p, 'explore');
  await shot(p, 'problem');
  await jump(p, 'document');
  await button(p, 'Connect').click();
  await expect(p.locator('#document .processGuide p')).toContainText(
    'asset records',
  );
  await shot(p, 'document');
  await jump(p, 'relationships');
  await button(p, 'Root cause').click();
  await expect(p.locator('#relationships .processGuide p')).toContainText(
    'incident-to-failure',
  );
  await shot(p, 'graph');
  await jump(p, 'digital-twin');
  await p.waitForSelector('.tourStage .axis:not(:empty)', {
    state: 'attached',
  });
  await expect(p.locator('canvas')).toHaveCount(1);
  await button(p, 'Inspect Motor').click();
  await expect(p.locator('.tourStage h3')).toHaveText('Motor');
  await shot(p, 'selection');
  await button(p, 'Inspect Bearings').click();
  await button(p, 'Inspect Volute').click();
  await p.locator('.tourStage').getByText('Explode view').click();
  await p.locator('.tourStage [aria-label="Reset view"]').click();
  await button(p, 'Assembly').click();
  await shot(p, 'assembled');
  await button(p, 'Exploded').click();
  await p.waitForTimeout(1450);
  await shot(p, 'exploded');
  await button(p, 'Inside').click();
  await expect(p.locator('.tourStage h3')).toHaveText('Impeller');
  await button(p, 'Resume guided scroll').click();
  await jump(p, 'condition');
  await button(p, 'Forecast').click();
  await expect(p.locator('#condition .processGuide p')).toContainText(
    'rule-based',
  );
  await shot(p, 'condition');
  await jump(p, 'assistant');
  await button(p, 'Safety').click();
  await expect(p.locator('#assistant .processGuide p')).toContainText(
    'safety procedures',
  );
  await shot(p, 'assistant');
  await jump(p, 'people');
  await p.getByRole('button', { name: /Maintenance specialist/ }).click();
  await shot(p, 'people');
  await jump(p, 'capabilities');
  await expect(p.locator('.catalogM button')).toHaveCount(8);
  await p.locator('.catalogM button').nth(1).click();
  await shot(p, 'capabilities');
  await jump(p, 'architecture');
  await shot(p, 'architecture');
  await jump(p, 'begin');
  await shot(p, 'closing');
  expect(errors).toEqual([]);
  await p.locator('.closingM .ctaM').click();
  await expect(p.getByLabel('Email Address')).toBeVisible();
});
test('phone menu, reduced motion, deep links and static fallback', async ({
  page: p,
}) => {
  test.setTimeout(120000);
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto('/', { waitUntil: 'domcontentloaded' });
  await p.locator('#begin').waitFor();
  await expect(p.locator('canvas')).toHaveCount(0);
  await shot(p, 'mobile');
  await shot(p, 'mobile-full', true);
  await button(p, 'Toggle navigation').click();
  await shot(p, 'navigation');
  await p.keyboard.press('Escape');
  await expect(button(p, 'Toggle navigation')).toBeFocused();
  await button(p, 'Toggle navigation').click();
  await p.locator('.mast nav').getByText('Digital Twin').click();
  await expect(p).toHaveURL(/#digital-twin$/);
  await expect(p.locator('.tourStage')).toHaveCSS('position', 'relative');
  await p.goBack();
  await jump(p, 'home');
  await p.evaluate(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith('webgl')
        ? null
        : original.call(this, type, ...args);
    };
  });
  await jump(p, 'digital-twin');
  await p.locator('.tourStage .loadM').click();
  await expect(p.locator('.tourStage [role=status]')).toContainText(
    'WebGL unavailable',
  );
  await shot(p, 'fallback');
  await p.locator('.mast .ctaM').click();
  await expect(p.getByLabel('Email Address')).toBeVisible();
});
test('full editorial overview and chapter deep link', async ({ page: p }) => {
  test.setTimeout(95000);
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.goto('/#document', { waitUntil: 'domcontentloaded' });
  await expect(p.locator('#document')).toBeInViewport({ timeout: 25000 });
  await jump(p, 'home');
  await p.locator('.plant .mapPin').first().waitFor();
  await p.evaluate(async () => {
    await Promise.all(
      [...document.images].map((i) => {
        i.loading = 'eager';
        return i.decode();
      }),
    );
  });
  await expect(button(p, 'Process towers')).toBeInViewport();
  await shot(p, 'full', true);
});

test('guide keeps the chosen draft through sign-in', async ({ page: p }) => {
  await p.route('/api/**', (r) =>
    r.request().url().endsWith('/refresh')
      ? r.fulfill({ status: 401, json: {} })
      : r.fulfill({
          json: r.request().url().endsWith('/login')
            ? {
                accessToken: 'fixture.e30.fixture',
                user: { displayName: 'Operator' },
              }
            : [],
        }),
  );
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.goto('/#assistant', { waitUntil: 'domcontentloaded' });
  await button(p, 'Safety').click();
  const draft = await p.locator('#assistant .processGuide p').textContent();
  await p.getByRole('link', { name: /Use this question/ }).click();
  await p.getByLabel('Email Address').fill('operator@example.invalid');
  await p.getByLabel('Password', { exact: true }).fill('fixture');
  await p.getByRole('button', { name: /Sign In with email/ }).click();
  await expect(p.getByLabel('Ask Operations Assistant')).toHaveValue(draft);
});
