import { expect, test, type Page } from '@playwright/test';

const URL = '/cardiac/tavr-ct/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the TAVR page shows its head, its sections in order and both Applies to panels', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('TAVR planning CT');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Cardiac');
  await expect(page.locator('.topic-meta')).toContainText('SCCT TAVI/TAVR consensus 2019 · CAR/CSTR 2024 part 2');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['applies-to', 'management', 'measurement', 'reporting', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Applies to', 'Management', 'Measurement', 'Reporting', 'Technique', 'Background', 'Sources']);
  await expect(page.locator('.scope-use h3')).toHaveText('Use for');
  await expect(page.locator('.scope-not h3')).toHaveText('Not for');
  await expect(page.locator('.scope-use li')).toHaveText(['CT before TAVI/TAVR', 'CT before valve-in-valve TAVI, in a failing surgical bioprosthesis']);
  await expect(page.locator('.scope-not li')).toHaveText([/^CT after TAVR/]);
  await expect(page.locator('.scope-not a')).toHaveAttribute('href', /ct-after-transcatheter-valves/);
  await expect(page.locator('#source-1 .cite')).toContainText('Blanke P');
  await expect(page.locator('#source-2 .cite')).toContainText('Part 2-Non-Coronary Imaging');
});

test('coronary occlusion risk follows CAR and SCCT, without the old height bands', async ({ page }) => {
  await page.goto(URL);
  const row = (finding: string) => page.locator('#management tr', { hasText: finding });
  await expect(row('Coronary ostial height < 12 mm')).toContainText('Increased');
  await expect(row('Mean sinus of Valsalva diameter < 30 mm')).toContainText('Increased');
  await expect(row('virtual valve-to-coronary distance (VTC) < 4 mm')).toContainText('Increased');
  await expect(row('valve-to-STJ distance < 3.5 mm')).toContainText('Can indicate higher risk');
  await expect(page.locator('#management')).toContainText('There is no absolute threshold at which TAVR is contraindicated');
  await expect(page.locator('#management')).not.toContainText('BASILICA');
  await expect(page.locator('#management')).not.toContainText('10–15 mm');
  await expect(page.locator('#management a', { hasText: 'CT after transcatheter valve replacement' })).toHaveAttribute('href', /ct-after-transcatheter-valves/);
});

test('measurement keeps area and perimeter equal, labels the LVOT row as local practice, and drops unsourced cut-offs', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#measurement h3')).toHaveText([
    'Annulus',
    /^Landing-zone calcium/,
    /^Valve morphology/,
    /^Aortic root/,
    /^Access/,
    /^Alternative access/,
    /^Valve-in-valve/,
  ]);
  await expect(page.locator('#measurement')).toContainText('Balloon-expandable valves are largely sized by area, self-expanding valves by perimeter.');
  await expect(page.locator('#measurement tr', { hasText: 'LVOT diameter, 3–5 mm below the annulus' })).toContainText('Local practice');
  await expect(page.locator('#measurement')).not.toContainText('Primary sizing metric');
  await expect(page.locator('#measurement')).not.toContainText('0.10');
  await expect(page.locator('#measurement')).not.toContainText('27–35 mm');
  await expect(page.locator('#measurement')).not.toContainText('>90°');
  await expect(page.locator('#measurement')).toContainText('No cut-off for tortuosity or for the extent of calcification has been established.');
});

test('reporting gives the fluoroscopic angles with their two caveats', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#reporting h3')).toHaveText([/^Fluoroscopic projection/]);
  await expect(page.locator('#reporting')).toContainText('give alternatives');
  await expect(page.locator('#reporting')).toContainText('Patient not supine on the CT: say so, and give no angles.');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#applies-to > h2 [data-ref]').first();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText(/SCCT/);
  await expect(pop).toContainText('Preamble/Introduction');
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveCount(1);
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveAttribute('href', 'https://doi.org/10.1016/j.jcct.2018.11.008');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
