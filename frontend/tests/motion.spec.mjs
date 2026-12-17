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
      path: '../docs/frontend-redesign/motion/' + name + '.png',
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
  await p.waitForSelector('.heroStage .axis:not(:empty)', {
    state: 'attached',
  });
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
  await button(p, 'Inspect Motor').click();
  await expect(p.locator('.heroStage h3')).toHaveText('Motor');
  await shot(p, 'selection');
  await button(p, 'Inspect Bearings').click();
  await button(p, 'Inspect Volute').click();
  await p.locator('.heroStage').getByText('Explode view').click();
  await p.locator('.heroStage [aria-label="Reset view"]').click();
  await p.locator('.mast').getByText('Platform', { exact: true }).click();
  await expect(p).toHaveURL(/#explore$/);
  await jump(p, 'explore');
  await shot(p, 'problem');
  await jump(p, 'document');
  await button(p, 'Connect').click();
  await expect(p.getByText('Trace P-101', { exact: true })).toBeVisible();
  await shot(p, 'document');
  await jump(p, 'relationships');
  await button(p, 'Replay path').click();
  await button(p, 'Next link').click();
  await p.locator('.mapM button').nth(3).click();
  await expect(p.locator('.traceInfo h3')).toHaveText('Misalignment');
  await shot(p, 'graph');
  await jump(p, 'digital-twin');
  await p.waitForSelector('.tourStage .axis:not(:empty)', {
    state: 'attached',
  });
  await expect(p.locator('canvas')).toHaveCount(1);
  await button(p, 'Assembly').click();
  await shot(p, 'assembled');
  await button(p, 'Exploded').click();
  await p.waitForTimeout(1450);
  await shot(p, 'exploded');
  await button(p, 'Inside').click();
  await expect(p.locator('.tourStage h3')).toHaveText('Impeller');
  await button(p, 'Resume guided scroll').click();
  await jump(p, 'condition');
  await button(p, 'Temperature').click();
  await p.getByLabel('Inspect sample').fill('5');
  await jump(p, 'condition');
  await expect(p.locator('.plotM output')).toContainText('°C');
  await shot(p, 'condition');
  await jump(p, 'assistant');
  await button(p, 'Play example').click();
  await button(p, 'Pause').click();
  for (let i = 0; i < 3; i++) await button(p, 'Next response').click();
  await shot(p, 'assistant');
  await button(p, 'Replay').click();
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
  await p.locator('.heroStage .loadM').click();
  await expect(p.locator('.heroStage [role=status]')).toContainText(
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
  await p.waitForSelector('.heroStage .axis:not(:empty)', {
    state: 'attached',
  });
  await p.evaluate(async () => {
    await Promise.all(
      [...document.images].map((i) => {
        i.loading = 'eager';
        return i.decode();
      }),
    );
  });
  const marker = button(p, 'Inspect Motor');
  await expect(marker).toBeInViewport();
  if (process.env.MOTION_CAPTURE === '1') {
    // Chromium clears the WebGL surface when expanding the full-page clip.
    // Freeze the rendered scene at its actual viewport size for this capture.
    const scene = p.locator('.heroStage .scene');
    const pixels = await scene.screenshot({ timeout: 20000 });
    await scene.evaluate(async (el, png) => {
      const frame = new Image();
      frame.src = 'data:image/png;base64,' + png;
      await frame.decode();
      frame.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
      el.style.visibility = 'hidden';
      el.after(frame);
    }, pixels.toString('base64'));
    await shot(p, 'full', true);
  }
});
