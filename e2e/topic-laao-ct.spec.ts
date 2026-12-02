import { expect, test, type Page } from '@playwright/test';

const URL = '/cardiac/laao-ct/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the LAAO page shows its head, its sections in order and both Applies to panels', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('LAAO planning CT');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Cardiac');
  await expect(page.locator('.topic-meta')).toContainText('Korsholm expert CT recommendations 2020');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-02');
  expect(await sectionIds(page)).toEqual(['applies-to', 'management', 'measurement', 'reporting', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Applies to', 'Management', 'Measurement', 'Reporting', 'Technique', 'Background', 'Sources']);
  await expect(page.locator('.scope-use h3')).toHaveText('Use for');
  await expect(page.locator('.scope-not h3')).toHaveText('Not for');
  await expect(page.locator('.scope-use li')).toHaveText([/^Cardiac CT before transcatheter LAA occlusion/]);
  await expect(page.locator('.scope-not li')).toHaveText([/^CT after LAA occlusion/]);
  await expect(page.locator('#source-1 .cite')).toContainText('Korsholm K');
  await expect(page.locator('#source-1 .cite')).toContainText('Expert recommendations on cardiac computed tomography');
});

test('Management leaves device choice to the implanters and gives the Watchman range as TEE-based', async ({ page }) => {
  await page.goto(URL);
  const management = page.locator('#management');
  await expect(management).toContainText(/Device choice and size: the implanters./);
  await expect(management).toContainText('a maximum ostium of 14.0–31.5 mm');
  await expect(management).toContainText('a 40 mm size for 28.0–36.0 mm');
  await expect(management).toContainText('The FLX ranges are based on TEE');
  await expect(management).toContainText('2–3 mm larger than on TEE');
  await expect(page.locator('article.topic')).not.toContainText('3–6 mm');
  await expect(page.locator('article.topic')).not.toContainText('8–20%');
});

test('the landing zone is device-specific, with SCAI/HRS 2023 beside it', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#measurement h3')).toHaveText([/^By device/, /^SCAI\/HRS 2023/]);
  const row = (device: string) => page.locator('#measurement tr', { hasText: device });
  await expect(row('Watchman')).toContainText('a point 1–2 cm inside the LAA, measured from the tip of the LUPV ridge');
  await expect(row('Amulet')).toContainText('10–12 mm inside the orifice');
  await expect(page.locator('#measurement')).toContainText('at the level of the circumflex artery');
  await expect(page.locator('#technique')).toContainText('in mid-to-late systole');
});

test('a persisting defect is consistent with thrombus, not thrombus', async ({ page }) => {
  await page.goto(URL);
  const reporting = page.locator('#reporting');
  await expect(reporting.locator('h3')).toHaveText([/^Thrombus/, /^In the report/]);
  await expect(reporting).toContainText('fills completely on the delayed phase is slow flow, not thrombus');
  await expect(reporting).toContainText('report it as consistent with thrombus');
  await expect(reporting).toContainText('about 92%');
  await expect(page.locator('#technique')).toContainText('60 s after the contrast peak');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#reporting h3', { hasText: 'Thrombus' }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText('Korsholm 2020');
  await expect(pop).toContainText('journal p289: Pre-LAAO cardiac CT analysis');
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveCount(1);
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveAttribute('href', 'https://doi.org/10.1016/j.jcin.2019.08.054');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

test('an FDA PDF source opens at its page', async ({ page }) => {
  await page.goto(URL);
  const marks = page.locator('#management > h2 .ref-mark');
  await expect(marks).toHaveText(['1', '2', '3', '7', '8']);
  const ref = page.locator('#management > h2 [data-ref]').nth(3);
  await ref.locator('.ref-mark').click();
  await expect(ref.locator('.ref-pop').getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', /P130013S074B\.pdf#page=2$/);
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
