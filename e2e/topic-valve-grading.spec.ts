import { expect, test, type Page } from '@playwright/test';

// The Valve disease page (ACC/AHA 2020 stages, ASE echo grading). Its calculator is the front
// page's Bernoulli quick view shown in the Calculator section (notes/valve-grading.md §5: the
// module has no honest chart, so the page mounts the quick view; selectors are quick-calc.spec's).

const URL = '/cardiac/valve-grading/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

test('the Valve disease page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Valve disease');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Cardiac');
  await expect(page.locator('.topic-meta')).toContainText('ACC/AHA 2020 stages · ASE/EACVI echo grading');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-05');
  expect(await sectionIds(page)).toEqual(['calculator', 'categories', 'management', 'measurement', 'technique', 'background', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Calculator', 'Categories', 'Management', 'Measurement', 'Technique', 'Background', 'Sources']);
  // No Applies to section on this page (layout.json).
  await expect(page.locator('.scope')).toHaveCount(0);
  await expect(page.locator('#source-1 .cite')).toContainText('Otto CM');
  await expect(page.locator('#source-2 .cite')).toContainText('Baumgartner H');
});

test.describe('the calculator (the Bernoulli quick view, on the page)', () => {
  const panel = (page: Page) => page.locator('#calculator .quick-calc');
  const field = (page: Page, name: string) => panel(page).locator(`input[name="${name}"]`);

  test('a peak velocity fills the peak gradient, with the signed-off wording', async ({ page }) => {
    await page.goto(URL);
    await field(page, 'vmax').fill('4.2');
    await expect(field(page, 'gradient')).toHaveValue('70.6');
    await expect(panel(page).locator('.quick-headline')).toHaveText('4.20 m/s ↔ 70.6 mmHg');
    await expect(panel(page).locator('.quick-label')).toHaveText('Peak gradient');
    await expect(panel(page).locator('.quick-note')).toHaveText(/^The mean gradient is traced from the Doppler envelope; it can.t be worked out from one velocity\.$/);
    await expect(panel(page).getByLabel('Peak gradient')).toHaveValue('70.6');
    // The page links nowhere else for the full calculator: it is the full page.
    await expect(panel(page).locator('.quick-full')).toHaveCount(0);
  });

  test('a peak gradient fills the velocity; at the 4 m/s edge the velocity is shown rounded', async ({ page }) => {
    await page.goto(URL);
    await field(page, 'gradient').fill('63.9');
    await expect(field(page, 'vmax')).toHaveValue('4.00');
    await expect(panel(page).locator('.quick-headline')).toHaveText('4.00 m/s ↔ 63.9 mmHg');
    await field(page, 'vmax').fill('3.999');
    await expect(field(page, 'gradient')).toHaveValue('64.0');
    await field(page, 'vmax').fill('0');
    await expect(panel(page).locator('.quick-message')).toHaveText('Enter a peak velocity or a peak gradient.');
  });

  test('junk in the address is not read: the module asks for a value', async ({ page }) => {
    await page.goto(`${URL}?vmax=abc`);
    await expect(field(page, 'vmax')).toHaveValue('');
    await expect(panel(page).locator('.quick-message')).toHaveText('Enter a peak velocity or a peak gradient.');
    await expect(panel(page).locator('.quick-headline')).toHaveCount(0);
  });

  test('the proximal-velocity caveat is on the page, under the calculator', async ({ page }) => {
    await page.goto(URL);
    await expect(page.locator('#calculator li')).toContainText([
      '4v² of the peak velocity is the peak (maximum) gradient.',
      /^The mean gradient is traced from the Doppler envelope; it can.t be worked out from one velocity\.$/,
      'With a proximal (LVOT) velocity over 1.5 m/s, or a peak velocity under 3.0 m/s, use ΔP = 4(Vmax² − Vproximal²) (ASE/EACVI 2017).',
    ]);
  });
});

test('grading tables carry the audited thresholds and edges', async ({ page }) => {
  await page.goto(URL);
  // Headings are matched from their start: "Low-flow, low-gradient aortic stenosis" isn't "Aortic stenosis".
  const row = (heading: string, label: string) =>
    page.locator('#categories h3', { hasText: new RegExp(`^${heading}`) }).locator('xpath=following-sibling::table[1]').locator('tr', { hasText: label });
  // Aortic stenosis: mild mean gradient < 20; very severe without a valve area.
  await expect(row('Aortic stenosis', 'Mild (stage B)')).toContainText('< 20');
  await expect(row('Aortic stenosis', 'Moderate (stage B)')).toContainText('20–39');
  await expect(row('Aortic stenosis', 'Very severe')).not.toContainText('0.6');
  // Aortic regurgitation: severe vena contracta > 6 mm (6 mm is moderate).
  await expect(row('Aortic regurgitation', 'Severe (IV)')).toContainText('> 6');
  // Mitral stenosis: severe at ≤ 1.5 cm², no moderate stage.
  await expect(row('Mitral stenosis', 'C and D')).toContainText('MVA ≤ 1.5 cm²');
  // Tricuspid regurgitation: 3D VCA from severe up only (owner's ruling, ≥ 0.75 cm²).
  await expect(row('Tricuspid regurgitation', 'Severe')).toContainText('75–94.9');
  await expect(row('Tricuspid regurgitation', 'Mild')).not.toContainText('0.20 cm');
  // Pulmonary regurgitation: severe > 40%.
  await expect(row('Pulmonary regurgitation', 'Severe')).toContainText('> 40%');
  await expect(page.locator('body')).not.toContainText('Adamo');
  await expect(page.locator('body')).not.toContainText('MitraClip');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  const ref = page.locator('#categories h3', { hasText: /^Aortic stenosis/ }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(ref.locator('.ref-mark')).toHaveText('1');
  await expect(pop.locator('.ref-name')).toHaveText('ACC/AHA valve 2020');
  await expect(pop).toContainText('Table 13 Stages of AS (e91)');
  await expect(pop.getByRole('link', { name: 'Open' }).first()).toHaveAttribute('href', 'https://doi.org/10.1161/CIR.0000000000000923');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
  await expect(ref.locator('.ref-mark')).toBeFocused();
});

test('the 4D flow link goes to its page', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#technique a', { hasText: '4D flow' })).toHaveAttribute('href', /flow/);
});

test('no horizontal scroll at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(URL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('ESC/EACTS 2025 aorta rows are labelled as ESC gives them (plan 2b final review)', async ({ page }) => {
  await page.goto('/cardiac/valve-grading/');
  await expect(page.locator('#management td', { hasText: /^50 mm$/ })).toHaveCount(1);
  await expect(page.locator('#management td', { hasText: /^50–55 mm$/ })).toHaveCount(0);
});
