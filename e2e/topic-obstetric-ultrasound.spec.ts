import { expect, test, type Page } from '@playwright/test';

const URL = '/guidelines/obstetric-ultrasound/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the Obstetric ultrasound page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Obstetric ultrasound findings');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Obstetrics');
  await expect(page.locator('.topic-meta')).toContainText('PSBC Obstetrical Ultrasound Standards November 2025, v.2');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['management', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Management', 'Sources']);
  await expect(page.locator('#management h3')).toHaveText([
    /^Routine scans and dating/,
    /^Before 11 weeks/,
    /^Uncertain viability: when to repeat the scan/,
    /^11 to 14 weeks/,
    /^Anatomy scan/,
    /^Fetal growth/,
    /^Amniotic fluid/,
    /^Placenta and cord/,
    /^Cervix/,
    /^Soft markers/,
    /^Twins and more/,
    /^Doppler and fetal wellbeing/,
  ]);
  await expect(page.locator('#source-1 .cite')).toContainText('Perinatal Services BC');
  await expect(page.locator('#source-1 .cite')).toContainText('Obstetrical Ultrasound Standards for Radiologists and Sonographers');
});

test('each finding has its action and its next step, from the PSBC standards', async ({ page }) => {
  await page.goto(URL);
  const row = (finding: string) => page.locator('#management tr', { hasText: finding });
  await expect(row('Pregnancy of unknown location')).toContainText('Urgent report. Involve gynecology');
  await expect(row('Tubal ectopic pregnancy')).toContainText('send them to emergency with appropriate documentation');
  await expect(row('Sac only, MSD < 12 mm')).toContainText('≥ 2 weeks');
  await expect(row('NT ≥ 3.5 mm')).toContainText('refer to Medical Genetics');
  await expect(row('AC or EFW < 10th centile').first()).toContainText('From 32w0d: local OBGYN or MFM');
  await expect(row('Severe polyhydramnios')).toContainText('Phone or verified report. Refer to FDS or MFM');
  await expect(row('Cervical length < 15 mm')).toContainText('Phone and hold. Urgent referral to OBGYN or MFM');
  await expect(row('Single umbilical artery')).toContainText('Follow-up scan at 32 weeks for growth');
  await expect(row('Twin-twin transfusion syndrome')).toContainText('Phone and hold');
  await expect(row('Absent or reversed end-diastolic flow, new')).toContainText('Phone and hold');
});

test('the thresholds keep their edges as the standards word them', async ({ page }) => {
  await page.goto(URL);
  const row = (finding: string) => page.locator('#management tr', { hasText: finding });
  // Early pregnancy loss at CRL ≥ 7 mm; below it, uncertain viability.
  await expect(row('Embryo without a heartbeat')).toContainText('CRL ≥ 7 mm');
  await expect(row('Embryo without a heartbeat')).toContainText('CRL < 7 mm');
  // Cervical length: ≥ 15 and < 25 mm is an urgent report; < 15 mm is phone and hold.
  await expect(row('Cervical length ≥ 15 mm and < 25 mm')).toContainText('Urgent report. Refer to OBGYN or MFM');
});

test('the page names no hospital or health authority, only the standards and services', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#management')).not.toContainText('Hospital');
  await expect(page.locator('#management')).not.toContainText('Health Authority');
  await expect(page.locator('#management')).toContainText('the Fetal Diagnosis Service, or the maternal fetal medicine service, for the patient');
});

test('a marker opens its pop-up with the places in the standards, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#management > h2 [data-ref]');
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText('PSBC OB ultrasound 2025');
  await expect(pop).toContainText('p10: Non Viable Pregnancy / Early Pregnancy Loss');
  await expect(pop).toContainText('p24: Cervical Length <15 mm');
  // One address (the publisher's guidance hub): one Open link, not one per line.
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveCount(1);
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveAttribute('href', 'https://www.psbchealthhub.ca/clinical-guidance');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('every sub-heading names its source', async ({ page }) => {
  await page.goto(URL);
  for (const h3 of await page.locator('#management h3').all()) await expect(h3.locator('.ref-mark')).toHaveText(['1']);
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('a recalculated chance over 1 in 300 says what it qualifies for (final review, 1c)', async ({ page }) => {
  await page.goto('/guidelines/obstetric-ultrasound/');
  for (const marker of ['Echogenic bowel', 'Increased nuchal fold']) {
    await expect(page.locator('tr', { hasText: marker }).first()).toContainText('over 1 in 300 qualifies for amniocentesis or funded NIPT');
  }
});
