import { expect, test, type Page } from '@playwright/test';

// The Coarctation of the aorta page (ACC/AHA 2025 ACHD guideline), rebuilt in plan 1i from the
// old cardiac site's congenital/coa page and the batch 5 audit. No calculator and no Applies to
// section (layout.json). Significance is ACC/AHA's Table 25; the old 2 m/s phase-contrast bands
// are gone (owner, B5-coarctation-08).

const URL = '/cardiac/coarctation/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the coarctation page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Coarctation of the aorta');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Congenital heart');
  await expect(page.locator('.topic-meta')).toContainText('ACC/AHA ACHD guideline 2025');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-04');
  expect(await sectionIds(page)).toEqual(['categories', 'management', 'measurement', 'reporting', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Categories', 'Management', 'Measurement', 'Reporting', 'Technique', 'Background', 'Sources']);
  await expect(page.locator('.scope')).toHaveCount(0);
  await expect(page.locator('#categories h3')).toHaveText([/^Signs of hemodynamic significance/]);
  await expect(page.locator('#management h3')).toHaveText([/^Repair/, /^ESC 2020 and CCS 2022 differ/, /^Blood pressure/, /^Imaging/, /^Follow-up/]);
  await expect(page.locator('#measurement h3')).toHaveText([/^The narrowing/, /^Collateral flow/, /^The aorta/]);
  await expect(page.locator('#source-1 .cite')).toContainText('Gurvitz M');
});

test('significance is ACC/AHA Table 25, with no 2 m/s bands', async ({ page }) => {
  await page.goto(URL);
  const t25 = page.locator('#categories table').nth(0);
  await expect(t25.locator('tbody tr td:nth-child(3)')).toHaveText([
    '> 20 mm Hg',
    '> 20 mm Hg',
    '> 20 mm Hg',
    'Diastolic tail in the descending aorta and diastolic forward flow in the abdominal aorta',
    '> 20 mm Hg',
    '< 0.5–0.7',
    'Collateral arteries',
  ]);
  await expect(page.locator('#categories')).toContainText('the descending aorta at the level of the diaphragm');
  await expect(page.locator('#categories')).toContainText('a ratio < 0.7 may be optimal for recommending repair');
  await expect(page.locator('#categories')).toContainText('ESC 2020 differs: an upper-to-lower limb systolic blood pressure gradient ≥ 20 mm Hg');
  for (const id of ['#categories', '#measurement', '#reporting']) {
    await expect(page.locator(id)).not.toContainText('2 m/s');
    await expect(page.locator(id)).not.toContainText('16 mm');
  }
  await expect(page.locator('#measurement')).toContainText('is not one of Table 25');
});

test('repair: class 1 for anatomically and hemodynamically significant coarctation; ESC and CCS attributed', async ({ page }) => {
  await page.goto(URL);
  const repair = page.locator('#management table').nth(0);
  await expect(repair.locator('tbody tr td:first-child')).toHaveText(['1', '1']);
  await expect(repair.locator('tbody tr').nth(0)).toContainText('anatomically and hemodynamically significant');
  await expect(repair.locator('tbody tr').nth(0)).toContainText('Surgical or transcatheter stent therapy is recommended');
  await expect(page.locator('#management')).toContainText('ESC 2020 differs: stenting should be considered (IIa) in hypertensive patients with ≥ 50% narrowing');
  await expect(page.locator('#management')).toContainText('CCS 2022 differs: intervention is recommended (strong)');
  await expect(page.locator('#management')).toContainText('stent fracture, restenosis, and aneurysm or pseudoaneurysm');
});

test('blood pressure and imaging keep their classes, and follow-up gives the 5-year interval', async ({ page }) => {
  await page.goto(URL);
  const bp = page.locator('#management table').nth(1);
  await expect(bp.locator('tbody tr td:first-child')).toHaveText(['1', '2a', '2a']);
  await expect(page.locator('#management')).toContainText('target systolic blood pressure should be < 130 mm Hg');
  const imaging = page.locator('#management table').nth(2);
  await expect(imaging.locator('tbody tr td:first-child')).toHaveText(['1', '1', '2b']);
  await expect(imaging.locator('tbody tr').nth(1)).toContainText('stent fracture');
  const intervals = page.locator('#management table').nth(3);
  await expect(intervals.locator('tbody tr').nth(0)).toContainText('May be performed every 5 years');
  const t24 = page.locator('#management table').nth(4);
  await expect(t24.locator('tbody tr td:first-child')).toHaveText(['ACHD cardiologist', 'ECG', 'Transthoracic echo']);
  await expect(t24.locator('tbody tr').nth(2)).toHaveText(/24\s*24\s*12\s*12/);
  await expect(page.locator('#management')).toContainText('ESC 2020 differs: every coarctation patient needs regular follow-up at least yearly');
  await expect(page.locator('#management')).toContainText('EACVI 2023 differs');
});

test('links: the congenital CMR protocol and the overview', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#technique a', { hasText: 'Congenital heart disease CMR' })).toHaveAttribute('href', /congenital/);
  await expect(page.locator('#technique a', { hasText: 'Adult congenital heart disease: overview' })).toHaveAttribute('href', /\/cardiac\/chd-overview\/#technique$/);
  await expect(page.locator('#technique')).toContainText('case by case, in the long-axis aortic arch plane');
  await expect(page.locator('#technique')).not.toContainText('Axial dark blood');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#categories h3').first().locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await expect(pop.locator('.ref-name')).toHaveText('ACC/AHA ACHD 2025');
  await expect(pop).toContainText('§4.2.6 Table 25 (e171)');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1016/j.jacc.2025.09.006');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
