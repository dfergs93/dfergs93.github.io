import { expect, test, type Page } from '@playwright/test';

const URL = '/cardiac/ttvr-ct/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the TTVR page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('TTVR planning CT');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Cardiac');
  await expect(page.locator('.topic-meta')).toContainText('Hausleiter expert consensus 2025');
  await expect(page.locator('.topic-meta')).toContainText('Checked: pending');
  expect(await sectionIds(page)).toEqual(['management', 'measurement', 'reporting', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Management', 'Measurement', 'Reporting', 'Technique', 'Background', 'Sources']);
  await expect(page.locator('#measurement h3')).toHaveText([/^Annulus/, /^Coaptation gap/, /^Right heart and nearby structures/, /^Access/, /^By device type/]);
  await expect(page.locator('#source-1 .cite')).toContainText('Hausleiter J');
  await expect(page.locator('#source-1 .cite')).toContainText('Transcatheter tricuspid valve replacement');
});

test('the annulus is measured in both phases, with no single sizing rule', async ({ page }) => {
  await page.goto(URL);
  const measurement = page.locator('#measurement');
  await expect(measurement).toContainText('measure it in end-systole and mid-diastole');
  await expect(measurement).toContainText('40% (systole) and 90% (diastole) of the R-R interval');
  await expect(measurement).toContainText('The sizing phase and measurements are device-specific');
  await expect(measurement).not.toContainText('Primary sizing metric');
  await expect(measurement).not.toContainText('40–55 mm');
});

test('the coaptation gap table gives the consensus edges', async ({ page }) => {
  await page.goto(URL);
  const row = (gap: string) => page.locator('#measurement tr', { hasText: gap });
  await expect(row('≤ 7 mm')).toContainText('Favourable for edge-to-edge repair');
  await expect(row('> 7 to ≤ 8.5 mm')).toContainText('Edge-to-edge repair feasible');
  await expect(row('Favours replacement')).toContainText('> 8.5 mm');
  await expect(page.locator('#measurement')).toContainText('Transfemoral delivery systems: 28–35 F');
});

test('Management links to the shared page on CT after valve replacement', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#management a', { hasText: 'CT after transcatheter valve replacement' })).toHaveAttribute(
    'href',
    '/cardiac/ct-after-transcatheter-valves/#categories',
  );
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#technique > h2 [data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText('Hausleiter 2025');
  await expect(pop).toContainText('journal p272: Cardiac computed tomography');
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveCount(1);
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveAttribute('href', 'https://doi.org/10.1016/j.jacc.2024.10.071');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('the technique heading names its five sources', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#technique > h2 .ref-mark')).toHaveText(['1', '2', '3', '4', '5']);
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
