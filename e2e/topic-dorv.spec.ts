import { expect, test, type Page } from '@playwright/test';

// The Double-outlet right ventricle page (ACC/AHA 2025 ACHD guideline), rebuilt in plan 1i from
// the old cardiac site's congenital/dorv page and the batch 5 audit. No calculator and no
// Applies to section (layout.json). Management says which lesion's recommendations apply after
// each repair and links to the TOF, TGA and Fontan pages instead of restating them.

const URL = '/cardiac/dorv/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the DORV page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Double-outlet right ventricle');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Congenital heart');
  await expect(page.locator('.topic-meta')).toContainText('ACC/AHA ACHD guideline 2025');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-04');
  expect(await sectionIds(page)).toEqual(['categories', 'management', 'measurement', 'reporting', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Categories', 'Management', 'Measurement', 'Reporting', 'Technique', 'Background', 'Sources']);
  await expect(page.locator('.scope')).toHaveCount(0);
  await expect(page.locator('#categories h3')).toHaveText([/^Types by VSD position/, /^Repairs by type/, /^RVOT stenosis and pulmonary regurgitation/]);
  await expect(page.locator('#source-1 .cite')).toContainText('Gurvitz M');
});

test('types: ICD-11 types by VSD position, with the textbook shares and ACC/AHA Table 41 repairs', async ({ page }) => {
  await page.goto(URL);
  const types = page.locator('#categories table').nth(0);
  await expect(types.locator('tbody tr td:first-child')).toHaveText([/^Subaortic/, /^Doubly committed/, /^Subpulmonary/, /^Non-committed/]);
  await expect(types.locator('tbody tr td:nth-child(2)')).toHaveText(['About 50%', 'Perhaps 5%', 'About 30%', '–']);
  await expect(types.locator('tbody tr').nth(2)).toContainText('Transposition type');
  await expect(types).not.toContainText('Physiology (like)');
  const repairs = page.locator('#categories table').nth(1);
  await expect(repairs.locator('tbody tr td:first-child')).toHaveText(['VSD type', /^Tetralogy of Fallot type/, 'd-TGA type', /^Hypoplastic ventricle/]);
  await expect(repairs.locator('tbody tr').nth(2)).toContainText('Arterial switch with VSD closure; Rastelli-type repair; aortic translocation');
});

test('RVOT grades are Doppler values; severe PR is not the reintervention threshold', async ({ page }) => {
  await page.goto(URL);
  const grades = page.locator('#categories table').nth(2);
  await expect(grades.locator('tbody tr td:first-child')).toHaveText(['Mild', 'Moderate', 'Severe']);
  await expect(grades.locator('tbody tr').nth(1)).toContainText('3–4 m/s (36–64 mm Hg)');
  await expect(grades.locator('tbody tr').nth(2)).toContainText('> 4 m/s (> 64 mm Hg)');
  await expect(grades.locator('tbody tr').nth(2)).toContainText('> 40%');
  await expect(page.locator('#categories')).toContainText('ESC 2020 differs');
  const tof = page.locator('#management');
  await expect(tof).toContainText('CMR regurgitant fraction > 25%');
  await expect(tof).toContainText('RVEF ≤ 46%');
  await expect(tof).not.toContainText('150–160');
  await expect(tof).not.toContainText('40–45%');
});

test('conduits: ACC/AHA classes at > 64 mm Hg, no 50 mm Hg line; ESC differs', async ({ page }) => {
  await page.goto(URL);
  const conduit = page.locator('#management table').nth(1);
  await expect(conduit.locator('tbody tr td:first-child')).toHaveText(['1', '2a', '2a']);
  await expect(conduit.locator('tbody tr').nth(0)).toContainText('Severe stenosis and/or severe regurgitation');
  await expect(conduit.locator('tbody tr').nth(1)).toContainText('Moderate stenosis and/or moderate regurgitation');
  await expect(page.locator('#management')).toContainText('severe stenosis is a peak velocity > 4 m/s (> 64 mm Hg)');
  await expect(page.locator('#management')).not.toContainText('50 mm Hg');
  await expect(page.locator('#management')).toContainText('RV systolic pressure > 60 mm Hg');
  await expect(page.locator('#management')).toContainText('CCS 2022 differs');
});

test('imaging after each repair: ACC/AHA intervals, echo for a tunnel, links for TOF, TGA and Fontan', async ({ page }) => {
  await page.goto(URL);
  const intervals = page.locator('#management table').nth(3);
  await expect(intervals.locator('tbody tr td:first-child')).toHaveText(['Tetralogy type', 'Arterial switch', 'Rastelli type', 'LV-to-aorta baffle (tunnel)', 'Fontan']);
  await expect(intervals.locator('tbody tr').nth(2)).toContainText('CMR every 3–5 years');
  await expect(intervals.locator('tbody tr').nth(2)).toContainText('otherwise every 1–3 years');
  await expect(intervals.locator('tbody tr').nth(3)).toContainText('TTE for subaortic obstruction');
  await expect(intervals.locator('tbody tr').nth(3)).not.toContainText('CMR');
  await expect(intervals.locator('tbody tr').nth(0).locator('a')).toHaveAttribute('href', /tof/);
  await expect(intervals.locator('tbody tr').nth(1).locator('a')).toHaveAttribute('href', /tga/);
  await expect(intervals.locator('tbody tr').nth(4).locator('a')).toHaveAttribute('href', /fontan/);
  await expect(page.locator('#management')).toContainText('preconception counselling, in collaboration with an ACHD cardiologist');
  await expect(page.locator('#management')).not.toContainText('mandatory');
});

test('links: TOF, TGA and Fontan management, reference ranges, congenital CMR and the overview', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#management a', { hasText: 'Tetralogy of Fallot' }).first()).toHaveAttribute('href', /tof/);
  await expect(page.locator('#management a', { hasText: 'Transposition of the great arteries' }).first()).toHaveAttribute('href', /tga/);
  await expect(page.locator('#management a', { hasText: 'Fontan circulation' }).first()).toHaveAttribute('href', /fontan/);
  await expect(page.locator('#management a', { hasText: 'Cardiac MRI technique and normal values' })).toHaveAttribute('href', /cardiac-mri-sequences/);
  await expect(page.locator('#categories a', { hasText: 'Transposition of the great arteries' })).toHaveAttribute('href', /tga/);
  await expect(page.locator('#technique a', { hasText: 'Congenital heart disease CMR' })).toHaveAttribute('href', /congenital/);
  await expect(page.locator('#technique a', { hasText: 'Adult congenital heart disease: overview' })).toHaveAttribute('href', /\/cardiac\/chd-overview\/#technique$/);
  await expect(page.locator('#technique')).toContainText('only as a minimum');
  await expect(page.locator('#technique')).toContainText('ventricular stroke volume minus the forward flow');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#management h3', { hasText: 'RV-to-PA conduit' }).first().locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await expect(pop.locator('.ref-name')).toHaveText('ACC/AHA ACHD 2025');
  await expect(pop).toContainText('§4.3.7 rec 6 (e189)');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1016/j.jacc.2025.09.006');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
