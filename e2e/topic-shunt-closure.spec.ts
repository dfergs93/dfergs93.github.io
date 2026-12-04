import { expect, test, type Page } from '@playwright/test';

// The Shunt closure and pulmonary hypertension page (ACC/AHA 2025 ACHD guideline): a new page
// written from three batch 5 VSD findings and three stage 2 gaps, shared by the ASD, VSD and
// AVSD pages. No calculator and no Applies to (layout.json): Management, linking to Flow
// quantification for the significant-shunt line, then Sources.

const URL = '/cardiac/shunt-closure/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));
const table = (page: Page, n: number) => page.locator('#management table').nth(n);

test('the shunt closure page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Shunt closure and pulmonary hypertension');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Congenital heart');
  await expect(page.locator('.topic-meta')).toContainText('ACC/AHA ACHD guideline 2025');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-04');
  expect(await sectionIds(page)).toEqual(['management', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Management', 'Sources']);
  await expect(page.locator('.scope')).toHaveCount(0);
  await expect(page.locator('#management h3')).toHaveText([
    /^PAH with a shunt lesion/,
    /^Checking for PAH/,
    /^ASD: closure by PVR/,
    /^VSD: closure by PVR/,
    /^AVSD: closure by PVR/,
    /^Treat-and-repair/,
    /^Eisenmenger syndrome/,
  ]);
  await expect(page.locator('#source-1 .cite')).toContainText('Gurvitz');
  await expect(page.locator('#source-2 .cite')).toContainText('Baumgartner');
});

test('the significant-shunt line links to Flow quantification, not a repeat of it', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#management a', { hasText: 'Flow quantification' })).toHaveAttribute('href', '/cardiac/flow-4d/#categories');
});

test('PAH is defined at its edges, with ESC 2020 beside it', async ({ page }) => {
  await page.goto(URL);
  const m = page.locator('#management');
  await expect(m).toContainText('PAH: mean PA pressure > 20 mm Hg at rest, PVR > 2 WU and pulmonary arterial wedge pressure ≤ 15 mm Hg.');
  await expect(m).toContainText('ESC 2020 differs: PAH (pre-capillary pulmonary hypertension) is mean PA pressure > 20 mm Hg with wedge pressure ≤ 15 mm Hg and PVR ≥ 3 WU.');
  await expect(table(page, 0).locator('tbody tr td:first-child')).toHaveText([
    'Eisenmenger syndrome',
    'Left-to-right shunt with raised PVR, not meeting the criteria for Eisenmenger syndrome',
    'Coincidental defect with raised PVR',
    'Raised PVR after the defect was corrected',
  ]);
});

test('every lesion is checked for PAH (class 1), and Table 13 gives the echo findings', async ({ page }) => {
  await page.goto(URL);
  await expect(table(page, 1).locator('tbody tr td:first-child')).toHaveText([
    'ASD, unrepaired',
    'VSD, unrepaired',
    'AVSD, unrepaired, or a residual shunt after repair',
  ]);
  await expect(table(page, 2).locator('tbody tr', { hasText: 'Transthoracic echo' })).toContainText('peak TR jet > 2.9 m/s; RVOT acceleration time < 105 ms; TAPSE < 18 mm');
  await expect(table(page, 2).locator('tbody tr', { hasText: 'Haemodynamics' })).toContainText('Mean PA pressure > 20 mm Hg and PVR > 2 WU and PCWP ≤ 15 mm Hg');
  await expect(page.locator('#management')).toContainText('a calculated systolic PA pressure > 40 mm Hg, or indirect signs when it cannot be estimated');
  await expect(page.locator('#management')).toContainText('VSD: the role of acute reversibility testing at catheterization remains controversial.');
});

test('the PVR tiers keep their classes, edges and conditions for ASD, VSD and AVSD', async ({ page }) => {
  await page.goto(URL);
  const asd = table(page, 3);
  await expect(asd.locator('tbody tr td:first-child')).toHaveText([
    '≤ 2 WU (no PAH)',
    '> 2 to < 5 WU',
    '5–8 WU',
    '5–8 WU while on targeted PAH therapy',
    'PAH, closure indicated',
    'Eisenmenger physiology',
  ]);
  await expect(asd.locator('tbody tr td:nth-child(2)')).toHaveText(['1', '2a', '2a', '2b', '2b', '3: Harm']);
  await expect(asd.locator('tbody tr').nth(0)).toContainText('with a significant left-to-right shunt (Qp:Qs ≥ 1.5), RV dilation and no significant LV disease');
  await expect(asd.locator('tbody tr').nth(2)).toContainText('Can be beneficial if targeted PAH therapy brings PVR below 5 WU');
  const vsd = table(page, 4);
  await expect(vsd.locator('tbody tr td:nth-child(2)')).toHaveText(['1', '2a', '2b', '3: Harm']);
  await expect(vsd.locator('tbody tr').nth(2)).toContainText('without hypoxaemia');
  await expect(vsd.locator('tbody tr').nth(2)).toContainText('usefulness uncertain');
  const avsd = table(page, 5);
  await expect(avsd.locator('tbody tr td:first-child')).toHaveText(['≤ 2 WU (no PAH)', '> 2 to < 5 WU (mild PAH)', 'Eisenmenger physiology, or PVR > 10 WU']);
  await expect(avsd.locator('tbody tr td:nth-child(2)')).toHaveText(['1', '2a', '3: Harm']);
  await expect(avsd.locator('tbody tr').nth(0)).toContainText('and/or significant or progressive atrial or ventricular dilatation');
  await expect(page.locator('#management')).toContainText('ESC 2020 differs: PVR 3–5 WU: closure should be considered (IIa) with a significant left-to-right shunt (Qp:Qs > 1.5).');
  await expect(page.locator('#management')).toContainText('Nonrestrictive VSD with severe PAH (PVR > 10 WU), Eisenmenger syndrome included');
});

test('Eisenmenger syndrome: closing any shunt is harmful', async ({ page }) => {
  await page.goto(URL);
  const es = table(page, 6);
  await expect(es.locator('tbody tr td:first-child')).toHaveText(['1', '1', '1', '3: Harm']);
  await expect(es.locator('tbody tr').nth(3)).toContainText('Closure of any intracardiac or vascular shunt should not be done');
  await expect(page.locator('#management')).not.toContainText('afterload crisis');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#management h3', { hasText: 'ASD: closure by PVR' }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await expect(pop).toContainText('§4.1.1 rec 5 (e149)');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1016/j.jacc.2025.09.006');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
