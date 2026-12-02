import { expect, test, type Page } from '@playwright/test';

const URL = '/cardiac/tmvr-ct/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the TMVR page shows its head, its sections in order and both Applies to panels', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('TMVR planning CT');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Cardiac');
  await expect(page.locator('.topic-meta')).toContainText('ESCR/NASCI TMVR recommendations 2026');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['applies-to', 'categories', 'management', 'measurement', 'reporting', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Applies to', 'Categories', 'Management', 'Measurement', 'Reporting', 'Technique', 'Background', 'Sources']);
  await expect(page.locator('.scope-use h3')).toHaveText('Use for');
  await expect(page.locator('.scope-not h3')).toHaveText('Not for');
  await expect(page.locator('.scope-use li')).toHaveText([/valve-in-MAC/, /valve-in-valve.*valve-in-ring/]);
  await expect(page.locator('.scope-not a')).toHaveAttribute('href', /ct-after-transcatheter-valves/);
  await expect(page.locator('#source-1 .cite')).toContainText('Palmisano A');
  // The old page's danger notice is not copied.
  await expect(page.locator('article.topic')).not.toContainText('do not use them for patient management');
});

test('neo-LVOT categories are the lead\'s, edges written as "below"', async ({ page }) => {
  await page.goto(URL);
  const row = (area: string) => page.locator('#categories tr', { hasText: area });
  await expect(row('< 2 cm²')).toContainText('At risk of significant LVOT obstruction');
  await expect(row('< 1.7 cm²')).toContainText('Predicts LVOT obstruction');
  await expect(row('Near 1.5 cm²')).toContainText('Contraindicates TMVR, or needs adjunctive measures');
  await expect(row('Tendyne')).toContainText('< 1.5 cm²');
  await expect(row('Intrepid')).toContainText('< 1.3 cm²');
  await expect(page.locator('#categories')).toContainText('device- and patient-specific');
  await expect(page.locator('#categories')).not.toContainText('≤1.7');
  await expect(page.locator('#categories')).not.toContainText('single most important');
});

test('management measures the skirt neo-LVOT before LAMPOON or septal reduction', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#management')).toContainText('Examine several systolic phases');
  const row = (skirt: string) => page.locator('#management tr', { hasText: skirt });
  await expect(row('Normal size')).toContainText('Suitable for LAMPOON');
  await expect(row('Also small')).toContainText('May benefit from septal reduction');
  await expect(page.locator('#management')).not.toContainText('1.7–2.0');
  await expect(page.locator('#management a', { hasText: 'CT after transcatheter valve replacement' })).toHaveAttribute('href', /ct-after-transcatheter-valves/);
});

test('the annulus is sized in diastole on the D-shaped contour, and unsourced numbers are gone', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#measurement h3')).toHaveText([
    'Annulus',
    /^Neo-LVOT simulation/,
    /^LVOT obstruction risk factors/,
    /^Neighbouring structures/,
    /^Transseptal access/,
  ]);
  await expect(page.locator('#measurement')).toContainText('Prefer diastolic phases for sizing and device planning, when the annulus is larger.');
  await expect(page.locator('#measurement tr', { hasText: 'Perimeter' })).toContainText('The posterior annulus plus the TT distance');
  await expect(page.locator('#measurement tr', { hasText: 'Aortomitral angle' })).toContainText('< 90°');
  await expect(page.locator('#measurement')).toContainText('3.5 to 4 cm above the mitral annulus');
  await expect(page.locator('#measurement')).not.toContainText('smallest and most reproducible');
  await expect(page.locator('#measurement')).not.toContainText('Annular height');
  await expect(page.locator('#measurement')).not.toContainText('<4 mm');
  await expect(page.locator('#measurement')).not.toContainText('4.5 cm');
  await expect(page.locator('#measurement')).not.toContainText('Pulmonary veins');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#categories > h2 [data-ref]').first();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText(/ESCR\/NASCI/);
  await expect(pop).toContainText('p10: Neo-LVOT and predictors of LVOT obstruction');
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveCount(1);
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveAttribute('href', 'https://doi.org/10.1007/s00330-026-12955-0');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
