import { test, expect } from '@playwright/test';
test('registered asset to incident, graph, document and assistant', async ({
  page: p,
}) => {
  test.skip(!process.env.TACITIQ_TEST_PASSWORD);
  test.setTimeout(200000);
  p.setDefaultTimeout(30000);
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.goto('/#login', { waitUntil: 'domcontentloaded' });
  await p.getByLabel('Email Address').fill(process.env.TACITIQ_TEST_EMAIL);
  await p
    .getByLabel('Password', { exact: true })
    .fill(process.env.TACITIQ_TEST_PASSWORD);
  await p.getByRole('button', { name: /Sign In with email/ }).click();
  const work = p.locator('#workspace');
  await work.waitFor();
  const btn = (name) => work.getByRole('button', { name, exact: true });
  await p.getByLabel('Collapse navigation').click();
  await p.getByLabel('Expand navigation').click();
  await p.keyboard.press('Control+k');
  await p.getByLabel('Filter modules').fill('command center');
  await p.keyboard.press('ArrowDown');
  await expect(p.locator('.iq-result').first()).toBeFocused();
  await p.keyboard.press('Enter');
  const fleet = work.locator('.fleetLine');
  await fleet.first().waitFor();
  const line = await fleet.allTextContents();
  const i = line.findIndex((s) => /[1-9]\d* open/.test(s));
  let found = false;
  for (const index of [Math.max(0, i), ...line.map((_, index) => index)]) {
    await fleet.nth(index).click();
    const record = work.getByRole('link', { name: /Asset dashboard/ });
    await record.click();
    await work.locator('.signal svg').waitFor();
    await btn('Records').click();
    const matches = work
      .locator('.analysis details')
      .filter({ hasText: /Investigate incident|Explore equipment/ });
    if (await matches.count()) {
      found = true;
      await btn('Telemetry').click();
      break;
    }
    await p.goBack();
    await fleet.first().waitFor();
  }
  expect(found).toBeTruthy();

  await work.locator('.signal svg').waitFor();
  await work
    .getByRole('slider', { name: 'Start', exact: true })
    .press('ArrowRight');
  await btn('Reset zoom').click();
  await btn('Records').click();
  const details = work
    .locator('.analysis details')
    .filter({ hasText: /Investigate incident|Explore equipment/ });
  if (await details.count()) {
    await details.first().locator('summary').click();
    await details.first().getByRole('link').click();
  } else await work.getByText('Trace graph ↗').click();
  await work.locator('.network [role=button]').first().waitFor();
  await btn('Focus').click();
  await btn('Expand two hops').click();
  await expect(p).toHaveURL(/depth=2/);
  await p.reload({ waitUntil: 'domcontentloaded' });
  await expect(btn('One hop')).toBeVisible({ timeout: 20000 });
  await btn('Root cause').click();
  await expect(btn('Root cause')).toHaveAttribute('aria-pressed', 'true');
  await btn('List').click();
  await work.locator('th button').first().click();
  await expect(work.locator('th').first()).toHaveAttribute(
    'aria-sort',
    'descending',
  );
  await work
    .getByLabel('Entity type', { exact: true })
    .selectOption('Document');
  await expect(work.locator('tbody tr').first()).toBeVisible();
  await work
    .getByLabel('Entity type', { exact: true })
    .selectOption({ index: 0 });
  await btn('Network').click();
  await btn('Center').click();
  const centered = await work.locator('svg.network').getAttribute('viewBox');
  await btn('Fit view').click();
  await expect(work.locator('svg.network')).not.toHaveAttribute(
    'viewBox',
    centered,
  );
  await work
    .getByLabel('Entity type', { exact: true })
    .selectOption('Document');
  await work
    .getByLabel('Relationship', { exact: true })
    .selectOption({ index: 1 });
  await work
    .getByLabel('Relationship', { exact: true })
    .selectOption({ index: 0 });
  await btn('Fullscreen').click();
  await p.keyboard.press('Escape');
  await expect(btn('Fullscreen')).toBeVisible();
  await work.locator('.network [role=button]').first().press('Enter');
  await work.getByRole('link', { name: /Open document/ }).click();
  await work.locator('.big .filename').waitFor();
  await work.getByLabel('Category filter').selectOption({ index: 1 });
  await work.getByLabel('Processing filter').selectOption({ index: 1 });
  await expect(p).toHaveURL(/category=.+state=/);
  await btn('Grid').click();
  await expect(work.locator('.fileGrid')).toBeVisible();
  await btn('List').click();
  await work.getByLabel('Category filter').selectOption({ index: 0 });
  await work.getByLabel('Processing filter').selectOption({ index: 0 });
  await btn('Processing').click();
  await work.locator('.stage').waitFor();
  const returnToDocument = p.url();
  await btn('Relationships').click();
  await work.locator('a[href^="#chat/"]:visible').first().click();
  await expect(work.getByLabel('Ask Operations Assistant')).toHaveValue(
    /findings in/,
  );
  await p.goBack();
  await expect(p).toHaveURL(returnToDocument);
  await p.goForward();
  await expect(p).toHaveURL(/#chat\//);
});
