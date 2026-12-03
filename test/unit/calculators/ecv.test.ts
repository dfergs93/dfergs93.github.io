import { describe, expect, test } from 'vitest';
import { ecv, ecvBand } from '../../../shared/calculators/ecv.ts';

const WORKED = { hct: 40, pre_myo: 1000, pre_blood: 1700, post_myo: 450, post_blood: 300 };

describe('ECV', () => {
  test('the worked example gives 26.7%, Normal, the working and the report', () => {
    const out = ecv.compute(WORKED);
    expect(out).toMatchObject({ status: 'ok', headline: '26.7%', label: 'Normal', note: 'ECV <30%: normal extracellular matrix' });
    if (out.status !== 'ok') throw new Error('expected ok');
    expect(out.details).toEqual(['λ (partition coeff.): 0.445', 'ΔR1 myo: 1.2222 s⁻¹', 'ΔR1 blood: 2.7451 s⁻¹', '1 – Hct: 0.600']);
    // B4-ecv-07: all four T1 values, the hematocrit and the ECV, the band marked as local; the
    // reader adds the sequence, the contrast agent and dose, and the reference range.
    expect(out.report).toBe(
      [
        'T1 Mapping / ECV:',
        '  Hematocrit: 40%',
        '  Pre-contrast T1: myocardium 1000 ms, blood pool 1700 ms',
        '  Post-contrast T1: myocardium 450 ms, blood pool 300 ms',
        '  ECV: 26.7% (Normal, local bands)',
      ].join('\n'),
    );
  });

  // Hand-worked from Messroghli 2017's formula (Table 1, p3): ECV = ΔR1 myo / ΔR1 blood × (100 − Hct).
  test('the audit\'s hand-worked example: Hct 42, native 1000/1600, post 450/300 ms gives 26.2%', () => {
    // ΔR1 myo = 1/450 − 1/1000 = 1.2222 s⁻¹; ΔR1 blood = 1/300 − 1/1600 = 2.7083 s⁻¹;
    // λ = 0.4513; ECV = 0.4513 × 58 = 26.17%.
    const out = ecv.compute({ hct: 42, pre_myo: 1000, pre_blood: 1600, post_myo: 450, post_blood: 300 });
    expect(out).toMatchObject({ status: 'ok', headline: '26.2%', label: 'Normal' });
    if (out.status !== 'ok') throw new Error('expected ok');
    expect(out.details).toEqual(['λ (partition coeff.): 0.451', 'ΔR1 myo: 1.2222 s⁻¹', 'ΔR1 blood: 2.7083 s⁻¹', '1 – Hct: 0.580']);
  });

  test('the fields\' placeholders (Hct 40, native 1000/1700, post 550/350 ms) give 21.6%, as on the old page', () => {
    // ΔR1 myo = 1/550 − 1/1000 = 0.8182 s⁻¹; ΔR1 blood = 1/350 − 1/1700 = 2.2689 s⁻¹; λ = 0.3606; × 60 = 21.64%.
    expect(ecv.compute({ hct: 40, pre_myo: 1000, pre_blood: 1700, post_myo: 550, post_blood: 350 })).toMatchObject({
      status: 'ok',
      headline: '21.6%',
      label: 'Normal',
    });
  });

  // The band's line under the result, as the page's Categories table words it (B4-ecv-09, -10;
  // rows <30, 30–32, >32–40, >40 so each edge sits in one row, B4-ecv-05). No em dashes: the
  // topic page shows this quick view.
  test.each([
    [WORKED, '26.7%', 'Normal', 'ECV <30%: normal extracellular matrix'],
    [{ hct: 45, pre_myo: 1000, pre_blood: 1600, post_myo: 400, post_blood: 300 }, '30.5%', 'Borderline', 'ECV 30–32%: borderline; correlate with clinical context'],
    [{ hct: 35, pre_myo: 1150, pre_blood: 1750, post_myo: 380, post_blood: 280 }, '38.2%', 'Elevated', 'ECV >32–40%: elevated; consistent with diffuse fibrosis or edema'],
    [
      { hct: 30, pre_myo: 1100, pre_blood: 1700, post_myo: 350, post_blood: 300 },
      '49.7%',
      'Markedly elevated',
      'ECV >40%: markedly elevated; suggests amyloid (diffuse fibrosis rarely exceeds 40%); also seen over scar or necrosis',
    ],
  ])('%o gives %s, %s, with its line', (values, headline, label, note) => {
    const out = ecv.compute(values);
    expect(out).toMatchObject({ status: 'ok', headline, label, note });
    if (out.status !== 'ok') throw new Error('expected ok');
    expect(out.report).toContain(`  ECV: ${headline} (${label}, local bands)`);
    expect(`${out.note}\n${out.report}`).not.toContain('—');
  });

  test('the report copies all four T1 values as typed', () => {
    const out = ecv.compute({ hct: 42, pre_myo: 1050, pre_blood: 1650, post_myo: 480, post_blood: 330 });
    if (out.status !== 'ok') throw new Error('expected ok');
    expect(out.report!.split('\n')).toEqual([
      'T1 Mapping / ECV:',
      '  Hematocrit: 42%',
      '  Pre-contrast T1: myocardium 1050 ms, blood pool 1650 ms',
      '  Post-contrast T1: myocardium 480 ms, blood pool 330 ms',
      '  ECV: 27.1% (Normal, local bands)',
    ]);
  });

  // Expected values computed from the current ECV page's formula.
  test.each([
    [42, 1050, 1650, 480, 330, '27.1%', 'Normal'],
    [38, 1100, 1700, 420, 290, '31.9%', 'Borderline'],
    [45, 1000, 1600, 400, 300, '30.5%', 'Borderline'],
    [35, 1150, 1750, 380, 280, '38.2%', 'Elevated'],
    [30, 1100, 1700, 350, 300, '49.7%', 'Markedly elevated'],
  ])('parity: Hct %d, pre %d/%d, post %d/%d → %s %s', (hct, pre_myo, pre_blood, post_myo, post_blood, headline, label) => {
    expect(ecv.compute({ hct, pre_myo, pre_blood, post_myo, post_blood })).toMatchObject({ status: 'ok', headline, label });
  });

  // B4-ecv-05 (owner, 2026-11-30): the band follows the value as shown, to 0.1%. Unrounded, and
  // through floating point, these fell on the other side of an edge from the number shown.
  test.each([
    ['29.955', 38, 1000, 1600, 423, 290, '30.0%', 'Borderline'],
    ['29.97', 44, 1000, 1700, 405, 300, '30.0%', 'Borderline'],
    ['30.0 in floating point', 43, 950, 1750, 399, 300, '30.0%', 'Borderline'],
    ['32.004', 38, 1000, 1600, 412, 295, '32.0%', 'Borderline'],
    ['32.0 in floating point', 40, 1000, 1600, 540, 450, '32.0%', 'Borderline'],
    ['40.015', 38, 1000, 1600, 378, 315, '40.0%', 'Elevated'],
    ['40.0 in floating point', 44, 1050, 1700, 300, 255, '40.0%', 'Elevated'],
    ['31.961', 38, 1000, 1600, 397, 280, '32.0%', 'Borderline'],
    ['39.999', 38, 1000, 1600, 364, 300, '40.0%', 'Elevated'],
  ])('an unrounded ECV of %s is banded as shown', (_v, hct, pre_myo, pre_blood, post_myo, post_blood, headline, label) => {
    const out = ecv.compute({ hct, pre_myo, pre_blood, post_myo, post_blood });
    expect(out).toMatchObject({ status: 'ok', headline, label });
    if (out.status !== 'ok') throw new Error('expected ok');
    expect(out.report).toContain(`ECV: ${headline} (${label}, local bands)`);
  });

  test.each([
    [29.99, 'Normal'],
    [30, 'Borderline'],
    [32, 'Borderline'],
    [32.01, 'Elevated'],
    [40, 'Elevated'],
    [40.01, 'Markedly elevated'],
  ])('band of %d is %s', (value, band) => expect(ecvBand(value)).toBe(band));

  test.each(['hct', 'pre_myo', 'pre_blood', 'post_myo', 'post_blood'])('an empty %s gives the prompt', (key) => {
    expect(ecv.compute({ ...WORKED, [key]: undefined })).toEqual({
      status: 'incomplete',
      message: 'Enter all T1 values and hematocrit to calculate ECV.',
    });
  });

  test.each([0.42, 0.99])('a hematocrit of %d (a fraction, as some labs report it) is refused, not banded', (hct) => {
    expect(ecv.compute({ ...WORKED, hct })).toEqual({ status: 'invalid', message: 'Enter hematocrit as a percentage (e.g. 42, not 0.42).' });
  });

  test.each([
    { post_blood: 0 },
    { post_myo: 0 },
    { post_myo: 0, post_blood: 0 },
    { post_myo: -450 },
    { pre_myo: 0 },
  ])('a T1 of zero or below is refused, never banded (%o)', (change) => {
    expect(ecv.compute({ ...WORKED, ...change })).toEqual({ status: 'invalid', message: 'T1 values must be greater than 0 ms.' });
  });

  // B4-ecv-06: a blood T1 barely shorter than native (a typo), or one T1 typed in seconds,
  // gave "3808.0%" or "48549.6%" with a "Markedly elevated" band.
  test.each([
    { post_myo: 300, post_blood: 1600 },
    { post_myo: 0.45 },
  ])('an ECV over 100% is refused, never banded (%o)', (change) => {
    expect(ecv.compute({ ...WORKED, ...change })).toEqual({ status: 'invalid', message: 'Check the T1 values: this gives an ECV over 100%.' });
  });

  test.each([0, 100, -5])('hematocrit %d is refused', (hct) => {
    expect(ecv.compute({ ...WORKED, hct })).toEqual({ status: 'invalid', message: 'Hematocrit must be between 1–99%.' });
  });

  test.each([
    { post_myo: 1000 },
    { post_blood: 1800 },
  ])('post-contrast T1 not shorter than pre-contrast is refused (%o)', (change) => {
    expect(ecv.compute({ ...WORKED, ...change })).toEqual({
      status: 'invalid',
      message: 'Post-contrast T1 must be shorter than pre-contrast T1.',
    });
  });

  test('fields are grouped as on the current page, with address-ready keys', () => {
    expect(ecv.groups.flatMap((g) => g.fields.map((f) => f.key))).toEqual(['hct', 'pre_myo', 'pre_blood', 'post_myo', 'post_blood']);
    expect(ecv.groups.map((g) => g.label)).toEqual([undefined, 'Pre-contrast T1', 'Post-contrast T1']);
  });

  test('cites its sources, saying the bands are local practice', () => {
    expect(ecv.citation).toEqual({
      full: 'Formula: Messroghli DR et al. Clinical recommendations for cardiovascular magnetic resonance mapping of T1, T2, T2* and extracellular volume. J Cardiovasc Magn Reson 2017;19:75. Bands: local practice.',
      short: 'Formula: Messroghli et al., JCMR 2017 · Bands: local practice',
    });
    expect(ecv).toMatchObject({ id: 'ecv', title: 'Extracellular volume (ECV)', implements: 'none' });
  });
});
