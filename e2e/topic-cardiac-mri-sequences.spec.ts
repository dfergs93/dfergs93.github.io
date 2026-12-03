import { expect, test, type Page } from '@playwright/test';

// Cardiac MRI technique and normal values (SCMR 2020 protocols; SCMR 2025 reference values).
// No calculator on this page.

const URL = '/cardiac/cardiac-mri-sequences/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));
const row = (page: Page, scope: string, label: string | RegExp) => page.locator(`${scope} tr`, { hasText: label });

test('the page shows its head, its sections in order and both Applies to panels', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cardiac MRI technique and normal values');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Cardiac');
  await expect(page.locator('.topic-meta')).toContainText('SCMR 2025 reference values · 2020 protocols');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['applies-to', 'measurement', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Applies to', 'Measurement', 'Technique', 'Background', 'Sources']);
  await expect(page.locator('.scope-use h3')).toHaveText('Use for');
  await expect(page.locator('.scope-not h3')).toHaveText('Not for');
  await expect(page.locator('.scope-use li')).toHaveText([
    'Cardiac MRI technique: sequences, views, contrast doses',
    'Normal values in adults: LV and RV volumes and function, myocardial T1 and T2, strain',
  ]);
  await expect(page.locator('.scope-not li')).toHaveText([/^Children: SCMR 2025 gives separate reference values/, /^Congenital heart disease protocols/]);
  await expect(page.locator('.scope-not a')).toHaveAttribute('href', /congenital/);
  await expect(page.locator('#source-1 .cite')).toContainText('Kawel-Boehm N');
  await expect(page.locator('#source-2 .cite')).toContainText('Kramer CM');
});

test('the protocols table follows SCMR: stress before rest, and the masses row without "multi-echo T1"', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#applies-to h3')).toHaveText(['Use for', 'Not for', /^Protocols/]);
  await expect(row(page, '#applies-to', 'Stress perfusion')).toContainText('Stress perfusion, then rest perfusion (can be omitted');
  const masses = row(page, '#applies-to', 'Cardiac masses');
  await expect(masses).toContainText('T2w FSE with fat suppression');
  await expect(masses).toContainText('TI set to null thrombus (about 500–550 ms at 1.5 T, 850–900 ms at 3 T)');
  await expect(masses).not.toContainText('Multi-echo');
  await expect(row(page, '#applies-to', 'Stress perfusion').locator('a')).toHaveAttribute('href', /stress/);
});

test('LV and RV normal values are SCMR 2025 by papillary-muscle convention; the old ranges are gone', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#measurement h3')).toHaveText([
    /^LV: papillary muscles and trabeculations counted as mass/,
    /^LV: papillary muscles and trabeculations counted as blood volume/,
    /^RV: papillary muscles and trabeculations counted as mass/,
    /^RV: papillary muscles and trabeculations counted as blood volume/,
    /^Myocardial T1 and T2: a local range/,
    /^Native T1 at 1\.5 T, guidance only/,
    /^Native T1 at 3 T, guidance only/,
    /^Post-contrast T1 and ECV/,
    /^Myocardial T2, guidance only/,
    /^Strain: tagging/,
  ]);
  const table = (i: number) => page.locator('#measurement table').nth(i);
  // Table 2 (papillary muscles in the LV mass), at the edges the old page got wrong.
  await expect(table(0).locator('tr', { hasText: 'EDV/BSA' })).toContainText('46–104');
  await expect(table(0).locator('tr', { hasText: 'EF (%)' })).toContainText('53–79');
  await expect(table(0).locator('tr', { hasText: 'EF (%)' })).toContainText('55–80');
  await expect(table(0).locator('tr', { hasText: 'LV mass/BSA' })).toContainText('44–84');
  // Table 3 (papillary muscles in the LV volume).
  await expect(table(1).locator('tr', { hasText: 'EF (%)' })).toContainText('51–77');
  await expect(table(1).locator('tr', { hasText: 'LV mass/BSA' })).toContainText('33–56');
  // Tables 8 and 9 (RV).
  await expect(table(2).locator('tr', { hasText: 'EF (%)' })).toContainText('44–77');
  await expect(table(2).locator('tr', { hasText: 'EDV/BSA' })).toContainText('49–117');
  await expect(table(3).locator('tr', { hasText: 'EDV/BSA' })).toContainText('47–116');
  await expect(table(3).locator('tr', { hasText: 'EF (%)' })).toContainText('47–75');
  const measurement = page.locator('#measurement');
  for (const old of ['62–96', '54–82', '57–75', '50–88', '74–108', '52–69', '55–72', 'Biplane Simpson']) {
    await expect(measurement).not.toContainText(old);
  }
});

test('mapping asks for a local range, gives SCMR 2025 only as guidance, and drops the old T1 and T2 rows', async ({ page }) => {
  await page.goto(URL);
  const measurement = page.locator('#measurement');
  await expect(measurement).toContainText('Without a local reference range, native T1 and T2 results should not be reported clinically.');
  await expect(measurement).toContainText('for guidance only: site-specific ranges must be established');
  await expect(page.locator('#measurement table').nth(4).locator('tr', { hasText: 'Siemens, MOLLI 5s(3s)3s' })).toContainText('946–1102');
  await expect(page.locator('#measurement table').nth(5).locator('tr', { hasText: 'Philips, MOLLI 3b(3s)3b(3s)5b' })).toContainText('1011–1103');
  await expect(row(page, '#measurement', '3 T, Siemens, T2-prepared FLASH')).toContainText('36–43');
  await expect(measurement).toContainText('SCMR 2025 gives no reference range for post-contrast T1');
  for (const old of ['950–1050', '1150–1280', '350–550', '45–55']) {
    await expect(measurement).not.toContainText(old);
  }
  await expect(page.locator('#technique')).not.toContainText('45–55');
});

test('tagging strain is SCMR 2025 Table 102, not the old feature-tracking-like range', async ({ page }) => {
  await page.goto(URL);
  const limits = row(page, '#measurement', 'Lower–upper limit (%)');
  await expect(limits).toContainText('−21.6 to −14.0');
  await expect(limits).toContainText('−23.0 to −13.0');
  await expect(page.locator('#measurement')).toContainText('feature tracking on cine is currently the standard for CMR strain');
  await expect(page.locator('#measurement')).not.toContainText('−20 to −25');
});

test('technique follows SCMR 2020: temporal resolution not a phase count, doses without "macrocyclic preferred"', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#technique h3')).toHaveText([/^Sequences/, /^Mapping/, /^Contrast doses/, /^Standard views/, /^Problems and fixes/]);
  const cine = row(page, '#technique', 'Cine bSSFP');
  await expect(cine).toContainText(/Temporal resolution ≤\s45 ms between phases/);
  await expect(cine).not.toContainText('25–35 phases');
  await expect(row(page, '#technique', 'Single-shot black blood (HASTE)')).toContainText('Half-Fourier single-shot fast (turbo) spin echo');
  await expect(page.locator('#technique')).not.toContainText('SE EPI');
  await expect(row(page, '#technique', 'Contrast-enhanced MRA')).toContainText('a contrast bolus is not recommended');
  await expect(row(page, '#technique', /^\s*Perfusion\s*0\.05/)).toContainText('0.05–0.1');
  await expect(row(page, '#technique', 'T1 mapping for ECV')).toContainText('0.1–0.2');
  await expect(page.locator('#technique')).not.toContainText(/macrocyclic preferred/i);
  await expect(row(page, '#technique', '3-chamber')).not.toContainText('rules out');
  await expect(row(page, '#technique', '4-chamber')).toContainText('From the 2-chamber view');
  await expect(row(page, '#technique', 'LGE: TI wrong')).toContainText('etched');
  await expect(row(page, '#technique', 'Banding on bSSFP')).toContainText('shorten the TR');
  await expect(page.locator('#technique')).not.toContainText('FIESTA');
  await expect(page.locator('#technique a', { hasText: 'Contrast safety' })).toHaveAttribute('href', /contrast/);
});

test('the anaesthesia list is labelled local practice', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#background h3')).toHaveText([/^Anaesthesia: local practice/]);
  await expect(page.locator('#background')).toContainText('Local practice: conditions that raise the anaesthetic risk of CMR under general anaesthesia.');
  await expect(page.locator('#background li')).toHaveText(['Severe aortic stenosis', 'Pulmonary hypertension', 'Severe LV failure', 'Ventricular arrhythmia']);
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#applies-to > h2 [data-ref]').first();
  await expect(ref.locator('.ref-mark')).toHaveText('2');
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText(/SCMR/);
  await expect(pop).toContainText('p1: Introduction');
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveCount(1);
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveAttribute('href', 'https://doi.org/10.1186/s12968-020-00607-1');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('a normal-values table marker names its SCMR 2025 table', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#measurement h3 [data-ref]').first();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop).toContainText('Table 2 (§3)');
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveAttribute('href', 'https://doi.org/10.1016/j.jocmr.2025.101853');
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
