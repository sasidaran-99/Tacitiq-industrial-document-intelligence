import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
const after = process.argv.includes('--after'),
  folder = '../docs/redesign/' + (after ? 'after' : 'before');
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(45000);
  page.on('pageerror', (e) => console.error(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 120));
  });
  page.on('response', (r) => {
    if (r.status() >= 400) console.log(r.status(), new URL(r.url()).pathname);
  });
  page.on('requestfailed', (r) => {
    if (!r.failure().errorText.includes('ABORTED'))
      console.log(r.failure().errorText, new URL(r.url()).pathname);
  });
  async function capture(id) {
    for (const [width, height] of after
      ? [
          [1440, 900],
          [1920, 1080],
          [1280, 720],
          [1024, 768],
          [768, 1024],
          [390, 844],
        ]
      : [
          [1440, 900],
          [390, 844],
        ]) {
      await page.setViewportSize({ width, height });
      if (id === 'landing' && width === 390) {
        await page.reload({ waitUntil: 'domcontentloaded' });
        await page.locator('.heroStage .poster').waitFor();
      }
      await page.waitForTimeout(
        ['graph', 'twin', 'landing'].includes(id) ? 1200 : 450,
      );
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll(
            '#workspace,.work,.iq-heading,.iq-bar,.plate,.motionSite',
          ),
        ]
          .filter((e) => e.scrollWidth > e.clientWidth + 2)
          .map((e) => [e.className, e.scrollWidth - e.clientWidth]),
      );
      console.log(id, width, overflow);
      await page.screenshot({
        path: folder + '/' + id + '-' + width + '.png',
        timeout: 40000,
      });
    }
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  const graphOnly = after && process.argv.includes('--graph');
  if (graphOnly) {
    await page.goto('http://localhost:3001/#login', { waitUntil: 'domcontentloaded' });
  } else {
    await page.goto('http://localhost:3001/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.heroStage .axis:not(:empty)', {
      state: 'attached',
    });
    await capture('landing');
    await page.locator('.mast .ctaM').click();
    await page.getByLabel('Email Address').waitFor();
    await capture('login');
  }
  await page.getByLabel('Email Address').fill(process.env.TACITIQ_TEST_EMAIL);
  await page
    .getByLabel('Password', { exact: true })
    .fill(process.env.TACITIQ_TEST_PASSWORD);
  await page.getByRole('button', { name: /Sign In with email/ }).click();
  await page.locator('#workspace').waitFor();
  for (const id of [
    'overview',
    'dashboard',
    'graph',
    'documents',
    'chat',
    'heatmap',
    'events',
    'twin',
  ]) {
    if (graphOnly && id !== 'graph') continue;
    await page.evaluate((id) => (location.hash = id), id);
    await page.locator('#workspace[data-module="' + id + '"] .work').waitFor();
    if (id === 'twin')
      await page.waitForSelector('.axis:not(:empty)', { state: 'attached' });
    await page.waitForTimeout(1700);
    await capture(id);
  }
} finally {
  await browser.close();
}
