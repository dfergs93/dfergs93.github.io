import { expect, test, type Page } from '@playwright/test';

const URL = '/cardiac/tpvr-ct/';

test.beforeEach(async ({ page }) => {
  // No network: links out are not followed in these tests.
  await page.route(/^https:\/\/(?!localhost)/, (r) => r.fulfill({ body: 'ok', contentType: 'text/html' }));
});

const sectionIds = (page: Page) => page.locator('section.topic-section').evaluateAll((els) => els.map((e) => e.id));

// A body row by its exact label (hasText alone is a case-insensitive substring, and labels recur in other cells).
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const row = (page: Page, label: string) =>
  page.locator('#measurement tbody tr').filter({ has: page.locator('td:first-child', { hasText: new RegExp(`^${escape(label)}$`) }) });

test('the TPVR planning page shows its head and its sections in order', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Transcatheter pulmonary valve planning CT');
  await expect(page.locator('.topic-head .crumb')).toHaveText('Cardiac');
  await expect(page.locator('.topic-meta')).toContainText('SCCT/CHSS/SCAI white paper 2023');
  await expect(page.locator('.topic-meta')).toContainText('Checked 2026-12-05');
  expect(await sectionIds(page)).toEqual(['measurement', 'sources']);
  await expect(page.locator('.jumps a')).toHaveText(['Measurement', 'Sources']);
  await expect(page.locator('#measurement h3')).toHaveText([
    /^What CT is for/,
    /^Acquisition/,
    /^Coverage/,
    /^Contrast/,
    /^Landing zone/,
    /^Native or patched RVOT: which phase/,
    /^Measuring the RVOT and MPA/,
    /^Conduit or bioprosthetic valve/,
    /^Coronary compression/,
    /^Right ventricle/,
    /^Report/,
  ]);
  await expect(page.locator('#source-1 .cite')).toContainText('Han BK');
  await expect(page.locator('#source-1 .cite')).toContainText('right ventricular outflow tract');
  await expect(page.locator('#source-2 .cite')).toContainText('Gurvitz M');
  await expect(page.locator('#source-3 .cite')).toContainText('Part 2');
});

test('indications stay on the TOF page: one link to its Management', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#measurement a', { hasText: 'Tetralogy of Fallot' })).toHaveAttribute('href', /\/cardiac\/tof\/#management$/);
  const measurement = page.locator('#measurement');
  await expect(measurement).toContainText(
    'ACC/AHA 2025 (class 1): in adults with repaired TOF and native RVOT anatomy being considered for transcatheter pulmonary valve replacement (TPVR), cardiac CT is recommended to determine anatomic suitability.',
  );
  await expect(measurement).toContainText('cardiac CT is necessary, to evaluate the valve geometry in both phases of the cardiac cycle.');
});

test('acquisition keeps the white paper’s windows and heart-rate edges', async ({ page }) => {
  await page.goto(URL);
  await expect(row(page, 'Fully radiated window')).toContainText('Kept minimal (10% of the cycle) and set by heart rate: typically systole above 80 bpm, diastole below 65 bpm');
  await expect(row(page, 'Heart rate 65–80 bpm')).toContainText('can be used, if detailed coronary imaging is needed to exclude coronary disease');
  await expect(row(page, 'Current screening protocols')).toContainText('Systolic windows vary between 30 and 45%, diastolic between 70 and 90%');
  await expect(row(page, 'Native or patched RVOT')).toContainText('reduced exposure (typically 20%)');
  await expect(page.locator('#measurement')).toContainText('a total injection time of at least 20 s');
  await expect(row(page, 'TOF with pulmonary atresia and major aortopulmonary collaterals')).toContainText('The whole lung fields');
});

test('the landing zone is measured on the planes the white paper names, in the phase it names', async ({ page }) => {
  await page.goto(URL);
  const measurement = page.locator('#measurement');
  await expect(measurement).toContainText('Evaluate both systolic and diastolic phases, to find the maximal dimensions of the native RVOT and MPA.');
  await expect(measurement).toContainText('30% (systole) for the Alterra Adaptive Prestent, 70% (diastole) for the Harmony TPV');
  const planes = page.locator('#measurement table', { hasText: 'About halfway between the annulus' }).locator('tbody td:first-child');
  await expect(planes).toHaveText(['Distal RVOT', 'Annulus', 'Mid-MPA', 'PA bifurcation', 'Other']);
  await expect(row(page, 'Bifurcation to ridge')).toContainText('along the centreline');
  const shapes = page.locator('#measurement table', { hasText: 'Type III, flaring' }).locator('tbody tr');
  await expect(shapes).toHaveCount(6);
  await expect(row(page, 'Melody TPV (balloon-expandable)')).toContainText('≤ 24 mm');
});

test('coronary compression: the high-risk features with the white paper’s edges, and ACC/AHA class 1', async ({ page }) => {
  await page.goto(URL);
  const rows = page.locator('#measurement table', { hasText: 'Conotruncal abnormality' }).locator('tbody tr');
  await expect(rows).toHaveCount(8);
  await expect(row(page, 'Short distance').locator('td').nth(1)).toHaveText('Coronary < 3 mm from the RVOT landing zone; < 8 mm from the sternum');
  await expect(row(page, 'Pulmonary hypertension').locator('td').nth(1)).toHaveText(
    'Highest risk with a PA diameter > 4 cm or a PA/Ao diameter ratio > 1.2',
  );
  const measurement = page.locator('#measurement');
  await expect(measurement).toContainText('assessment of coronary compression risk is indicated.');
  await expect(measurement).toContainText('ACC/AHA 2025: that assessment is done at catheterization');
  await expect(measurement).toContainText('Balloon-expandable valves may carry a higher risk than self-expanding devices');
});

test('the report table gives both RVOT types, with what each list leaves out', async ({ page }) => {
  await page.goto(URL);
  const table = page.locator('#measurement table', { hasText: 'Conduit or bioprosthetic valve' });
  await expect(table.locator('thead th')).toHaveText(['Item', 'Native or patched RVOT', 'Conduit or bioprosthetic valve']);
  await expect(table.locator('tr', { hasText: 'Calcification extent' }).locator('td')).toHaveText([
    'Calcification extent',
    'Mild, moderate or severe',
    'Mild, moderate, severe or circumferential',
  ]);
  await expect(table.locator('tr', { hasText: 'Coronary arteries' }).locator('td').nth(2)).toHaveText('Not listed');
  await expect(table.locator('tr', { hasText: 'Units' }).locator('td').nth(1)).toHaveText('Diameters in mm, areas in cm²');
});

test('a marker opens its pop-up with the place in the source, and Escape closes it', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('#measurement h3', { hasText: 'What CT is for' }).locator('.ref-mark')).toHaveText(['1', '2', '3']);
  await expect(page.locator('#measurement h3', { hasText: 'Coronary compression' }).locator('.ref-mark')).toHaveText(['1', '2']);
  const ref = page.locator('#measurement h3', { hasText: 'Conduit or bioprosthetic valve' }).locator('[data-ref]').first();
  await ref.locator('.ref-mark').click();
  const pop = ref.locator('.ref-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ref-name')).toHaveText('SCCT/CHSS/SCAI 2023');
  await expect(pop).toContainText('journal p14: §5.3 Conduit and bioprosthetic valve landing zone');
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveCount(1);
  await expect(pop.getByRole('link', { name: 'Open' })).toHaveAttribute('href', 'https://doi.org/10.1016/j.jscai.2023.101117');
  await page.keyboard.press('Escape');
  await expect(pop).toBeHidden();
});

for (const width of [320, 768, 1280]) {
  test(`no horizontal scroll at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(URL);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}

test("the white paper's time-bound claims are dated (plan 3a final review)", async ({ page }) => {
  await page.goto(URL);
  const m = page.locator('#measurement');
  await expect(m).toContainText('had not been shown to cause compression as of the 2023 white paper');
  await expect(m).toContainText('Not standard in protocols as of the 2023 white paper');
  await expect(m.locator('th', { hasText: 'as of the 2023 white paper' })).toHaveCount(1);
});
