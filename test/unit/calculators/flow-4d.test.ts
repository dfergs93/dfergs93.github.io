import { describe, expect, test } from 'vitest';
import { AT_OR_OVER, bsaDuBois, flow4d, HEART_RATE, UNDER } from '../../../shared/calculators/flow-4d.ts';
import { applies, parseField, type Choices, type Outcome, type Values } from '../../../shared/calculators/types.ts';

// Flow quantification, rebuilt to the batch 4 rulings (plan 1f). Hand-worked examples, every
// threshold edge, every invalid input, and parity with the old page's calculator where the audit
// ruled its arithmetic correct (docs/audit/batch-4/cases/flow_old.results.md, run 2026-11-29).

const biv = (v: Values): Outcome => flow4d.compute(v, undefined, { circ: 'biv' });
const fontan = (v: Values): Outcome => flow4d.compute(v, undefined, { circ: 'fontan' });
const ok = (o: Outcome) => {
  if (o.status !== 'ok') throw new Error(`expected a result, got ${o.status}: ${o.message}`);
  return o;
};
const fields = flow4d.groups.flatMap((g) => g.fields);

describe('the module', () => {
  test('is the flow-4d calculator, with its sources named', () => {
    expect(flow4d).toMatchObject({ id: 'flow-4d', title: 'Flow quantification', implements: 'SCMR 2024 congenital reporting (Tables 3 and 4)' });
    expect(flow4d.citation.short).toBe('SCMR 2024 · ACC/AHA 2025 · ASE/SCMR 2017');
    for (const part of ['Grosse-Wortmann', '2024;26(2):101062', 'Gurvitz', '2026;87(7):822–976', 'Zoghbi', '2017;30(4):303–371', 'Bissell', '2023;25:40', 'Alsaied', '2018;20:85'])
      expect(flow4d.citation.full).toContain(part);
    // A page that shows the quick view: no chart to light.
    expect(flow4d.chart).toBeUndefined();
  });

  test('has address-ready keys, the circulation first, and each field in its circulation', () => {
    expect(fields.map((f) => f.key)).toEqual(['circ', 'ht', 'wt', 'hr', 'ao', 'mpa', 'rpa', 'lpa', 'svc', 'ivc', 'rpv', 'lpv', 'ar', 'pr', 'lvsv', 'rvsv', 'sv']);
    for (const f of fields) expect(f.key).toMatch(/^[a-z][a-z0-9_]*$/);
    const on = (c: Choices) => fields.filter((f) => applies(f, c)).map((f) => f.key);
    expect(on({})).toEqual(['circ', 'ht', 'wt', 'hr']);
    expect(on({ circ: 'biv' })).toEqual(['circ', 'ht', 'wt', 'hr', 'ao', 'mpa', 'rpa', 'lpa', 'ar', 'pr', 'lvsv', 'rvsv']);
    expect(on({ circ: 'fontan' })).toEqual(['circ', 'ht', 'wt', 'hr', 'ao', 'rpa', 'lpa', 'svc', 'ivc', 'rpv', 'lpv', 'ar', 'sv']);
  });

  test('labels its fields and units in the words the page uses', () => {
    const label = (k: string) => fields.find((f) => f.key === k)!;
    expect(label('circ')).toMatchObject({ label: 'Circulation', options: [{ value: 'biv', label: 'Two ventricles' }, { value: 'fontan', label: 'Fontan' }] });
    expect(label('ao')).toMatchObject({ label: 'Ascending aorta', unit: 'L/min' });
    expect(label('ar')).toMatchObject({ label: 'Aortic regurgitant volume', unit: 'mL/beat' });
    expect(label('lvsv')).toMatchObject({ label: 'LV stroke volume', unit: 'mL' });
    expect(flow4d.groups.map((g) => g.label)).toEqual([undefined, 'Patient', 'Net flow', 'Regurgitation']);
  });
});

describe('what it asks for first', () => {
  test('the circulation', () => {
    expect(flow4d.compute({ ao: 5, mpa: 6 })).toEqual({ status: 'incomplete', message: 'Choose the circulation: two ventricles or Fontan.' });
    expect(flow4d.compute({ ao: 5 }, undefined, { circ: 'other' })).toMatchObject({ status: 'incomplete' });
  });

  test('two ventricles, nothing typed: the vessels for Qp:Qs', () =>
    expect(biv({})).toEqual({ status: 'incomplete', message: 'Enter RPA and LPA (or the main PA) and the ascending aorta for Qp:Qs.' }));

  test('Fontan, nothing typed: the vessels for Qp:Qs', () =>
    expect(fontan({})).toEqual({ status: 'incomplete', message: 'Enter the pulmonary veins, SVC and IVC for Qp:Qs.' }));

  test('one vessel of a pair is not enough', () => {
    expect(biv({ ao: 5, lpa: 3 })).toMatchObject({ status: 'incomplete' });
    expect(fontan({ svc: 1.5 })).toMatchObject({ status: 'incomplete' });
  });
});

describe('two ventricles: Qp:Qs (hand-worked)', () => {
  test('RPA + LPA over the ascending aorta, named, for an ASD, PAPVC or VSD', () => {
    expect(biv({ ao: 5, rpa: 4, lpa: 3 })).toEqual({
      status: 'ok',
      subject: 'Two ventricles: Qp from RPA + LPA, Qs from the ascending aorta (ASD, PAPVC or VSD)',
      headline: '1.40',
      label: 'Qp:Qs',
      note: UNDER,
      details: ['Qp 7.00 L/min (RPA + LPA)', 'Qs 5.00 L/min (ascending aorta)', 'RPA 57% · LPA 43%'],
      report: [
        'Flow quantification, two ventricles',
        'Method: ___ (2D phase contrast or 4D flow); VENC: ___',
        'Heart rate: ___ bpm',
        'Height, weight, BSA (Du Bois): ___',
        'Qp 7.00 L/min (RPA + LPA)',
        'Qs 5.00 L/min (ascending aorta)',
        'Qp:Qs 1.40',
        'RPA 57% · LPA 43%',
      ].join('\n'),
    });
  });

  test('the main PA over the ascending aorta, for an ASD or PAPVC only (SCMR 2024 Table 3 lists branch PAs for a VSD)', () => {
    expect(ok(biv({ ao: 4, mpa: 6 }))).toMatchObject({ subject: 'Two ventricles: Qp from the main PA, Qs from the ascending aorta (ASD or PAPVC)', headline: '1.50' });
  });

  test('the line is ACC/AHA 2025’s, worded against the number; ESC 2020’s over 1.5 beside it', () => {
    expect(AT_OR_OVER).toBe('1.5 or more: haemodynamically significant if sustained (ACC/AHA 2025; ESC 2020: over 1.5).');
    expect(UNDER).toBe('Under 1.5: significant only with chamber enlargement distal to the shunt (ACC/AHA 2025).');
  });

  // B4-flow-4d-05, B5-chd-overview-10: exactly 1.5 is at the lead's line (ESC's > 1.5 would leave it out).
  test.each([
    [{ ao: 4, mpa: 6 }, '1.50', AT_OR_OVER],
    [{ ao: 4.2, mpa: 6.3 }, '1.50', AT_OR_OVER], // 6.3 / 4.2 is 1.4999999999999998 in floating point
    [{ ao: 4, mpa: 6.08 }, '1.52', AT_OR_OVER],
    [{ ao: 4, mpa: 5.99 }, '1.498', UNDER], // 1.4975: shown to three places, never as "1.50" under the line
    [{ ao: 4, mpa: 5.96 }, '1.49', UNDER],
    [{ ao: 5, mpa: 5 }, '1.00', UNDER],
    [{ ao: 7.5, mpa: 5 }, '0.67', UNDER],
  ])('%o: Qp:Qs %s', (v, headline, note) => expect(ok(biv(v))).toMatchObject({ headline, label: 'Qp:Qs', note }));

  // B4-flow-4d-06: no bands, no shunt words, whatever the ratio.
  test.each([0.5, 0.69, 0.7, 0.9, 1, 1.1, 1.5, 2, 2.02, 3])('Qp:Qs %d: a number and the line, nothing more', (r) => {
    const out = ok(biv({ ao: 4, mpa: 4 * r }));
    const text = JSON.stringify(out);
    for (const word of ['No shunt', 'R→L', 'L→R', 'right-to-left', 'left-to-right', 'mild', 'moderate', 'severe', 'balanced'])
      expect(text.toLowerCase()).not.toContain(word.toLowerCase());
    expect([AT_OR_OVER, UNDER]).toContain(out.note);
  });

  test('a Fontan Qp:Qs carries no biventricular line', () => {
    const out = ok(fontan({ svc: 1, ivc: 1, rpv: 2, lpv: 1.5 }));
    expect(out).toMatchObject({ headline: '1.75', label: 'Qp:Qs' });
    expect(out.note).toBeUndefined();
  });
});

describe('two ventricles: main PA and branch PAs (B4-flow-4d-03)', () => {
  test('both entered: each ratio, labelled by its vessels, and a gap over 5% flagged', () => {
    const out = ok(biv({ ao: 5, mpa: 6, rpa: 4, lpa: 3 }));
    expect(out.headline).toBe('1.40');
    expect(out.details).toEqual([
      'Qp 7.00 L/min (RPA + LPA)',
      'Qs 5.00 L/min (ascending aorta)',
      'Main PA 6.00 L/min: Qp:Qs 1.20',
      'RPA 57% · LPA 43%',
      'Main PA and RPA + LPA differ by 17% of the main PA flow; ideally 5% or less (4D flow consensus 2023).',
    ]);
  });

  test.each([
    [6.3, false], // 5% exactly
    [5.7, false], // 5% the other way
    [6.31, true], // 5.17%
    [6.306, true], // 5.1%: shown as "5.1", not "5"
  ])('main PA 6, branches %d: flagged %s', (sum, flagged) => {
    const out = ok(biv({ ao: 5, mpa: 6, rpa: sum / 2, lpa: sum / 2 }));
    const flag = out.details.find((d) => d.startsWith('Main PA and RPA + LPA differ'));
    expect(Boolean(flag)).toBe(flagged);
    if (sum === 6.306) expect(flag).toContain('differ by 5.1%');
  });

  test('the main PA with one branch: Qp from the main PA, and a request for the other branch', () => {
    const out = ok(biv({ ao: 5, mpa: 6, lpa: 3 }));
    expect(out).toMatchObject({ headline: '1.20' });
    expect(out.details).toContain('Enter both RPA and LPA for the branch flow.');
  });
});

describe('the branch split', () => {
  // B4-flow-4d-08: no flag in a two-ventricle heart, whatever the split; RPA first.
  test.each([
    [2.75, 2.25, 'RPA 55% · LPA 45%'],
    [3, 2, 'RPA 60% · LPA 40%'],
    [3.1, 1.9, 'RPA 62% · LPA 38%'],
    [1.8, 3.2, 'RPA 36% · LPA 64%'],
    [1.7, 3.3, 'RPA 34% · LPA 66%'],
    [2.5, 2.5, 'RPA 50% · LPA 50%'],
  ])('two ventricles, RPA %d, LPA %d: %s, unflagged', (rpa, lpa, line) => {
    const out = ok(biv({ ao: 5, rpa, lpa }));
    expect(out.details).toContain(line);
    expect(out.details.join(' ')).not.toMatch(/differ by|maldistribution|asymmetric/);
  });

  // B4-flow-4d-19: in a Fontan, a difference over 20% (beyond 60:40) is flagged, either way round.
  test.each([
    [3, 2, 'RPA 60% · LPA 40%', false], // 20% exactly
    [2.4, 1.6, 'RPA 60% · LPA 40%', false], // 20% in floating-point arithmetic too
    [3.01, 1.99, 'RPA 60.2% · LPA 39.8% (difference over 20%)', true], // shown to a decimal, never as 60:40
    [2.48, 1.52, 'RPA 62% · LPA 38% (difference over 20%)', true],
    [2.8, 1.2, 'RPA 70% · LPA 30% (difference over 20%)', true],
    [1.52, 2.48, 'RPA 38% · LPA 62% (difference over 20%)', true],
    [2.75, 2.25, 'RPA 55% · LPA 45%', false],
  ])('Fontan, RPA %d, LPA %d: %s', (rpa, lpa, line, flagged) => {
    const out = ok(fontan({ rpa, lpa }));
    expect(out.details).toContain(line);
    const flag = out.details.find((d) => d.includes('maldistribution'));
    expect(Boolean(flag)).toBe(flagged);
    if (flagged) expect(flag).toMatch(/^RPA and LPA differ by [\d.]+% of branch flow, over 20% \(beyond 60:40\): maldistribution in Fontan patients \(Alsaied 2018\)\.$/);
  });

  test('a flagged difference is never shown as 20%', () => {
    expect(ok(fontan({ rpa: 3.01, lpa: 1.99 })).details).toContain('RPA and LPA differ by 20.4% of branch flow, over 20% (beyond 60:40): maldistribution in Fontan patients (Alsaied 2018).');
  });

  test('branch PAs alone give the split as the headline', () =>
    expect(ok(fontan({ rpa: 2.8, lpa: 1.2 }))).toMatchObject({ headline: '70% : 30%', label: 'RPA : LPA' }));
});

describe('BSA and indexing (B4-flow-4d-02)', () => {
  test('Du Bois, as SCMR 2024 Table 1 prints it', () => {
    expect(bsaDuBois(170, 70)).toBeCloseTo(1.8097, 4);
    expect(bsaDuBois(50.5, 3.45)).toBeCloseTo(0.2088, 4);
  });

  test('flows indexed to it, the formula named, infants included', () => {
    const adult = ok(biv({ ht: 170, wt: 70, ao: 5, mpa: 7.5 }));
    expect(adult.details).toEqual(['Qp 7.50 L/min (main PA), 4.14 L/min/m²', 'Qs 5.00 L/min (ascending aorta), 2.76 L/min/m²', 'BSA 1.81 m² (Du Bois)']);
    expect(adult.report).toContain('Height 170 cm, weight 70 kg, BSA 1.81 m² (Du Bois)');
    const infant = ok(biv({ ht: 50.5, wt: 3.45, ao: 0.6, mpa: 0.9 }));
    expect(infant.details).toEqual(['Qp 0.90 L/min (main PA), 4.31 L/min/m²', 'Qs 0.60 L/min (ascending aorta), 2.87 L/min/m²', 'BSA 0.21 m² (Du Bois)']);
  });

  test('height or weight alone: a request for the other', () =>
    expect(ok(biv({ ht: 170, ao: 5, mpa: 5 })).details).toContain('Enter height and weight for the BSA (Du Bois).'));
});

describe('Fontan: Qp, Qs and collateral flow (B4-flow-4d-14 to -18)', () => {
  // Old case fontan-apc-both-methods: SCMR 2024 Table 4 gives Qp 4.8, Qs 4.0, Qp:Qs 1.20.
  const CASE = { ao: 4.8, svc: 1.5, ivc: 2.5, lpa: 1.7, rpa: 2.3, lpv: 2.1, rpv: 2.7 };

  test('pulmonary veins over SVC + IVC; the aorta is aortic flow, not Qs', () => {
    expect(fontan(CASE)).toEqual({
      status: 'ok',
      subject: 'Fontan: Qp from the pulmonary veins, Qs from SVC + IVC',
      headline: '1.20',
      label: 'Qp:Qs',
      details: [
        'Qp 4.80 L/min (pulmonary veins)',
        'Qs 4.00 L/min (SVC + IVC)',
        'Ascending aorta 4.80 L/min',
        'Collateral flow, pulmonary veins − (RPA + LPA): 0.80 L/min, 20% of systemic flow, 17% of pulmonary venous return',
        'Collateral flow, ascending aorta − (SVC + IVC): 0.80 L/min, 20% of systemic flow, 17% of pulmonary venous return',
        'RPA 57% · LPA 43%',
        'Right veins 56% · left veins 44%',
      ],
      report: [
        'Flow quantification, Fontan',
        'Method: ___ (2D phase contrast or 4D flow); VENC: ___',
        'Heart rate: ___ bpm',
        'Height, weight, BSA (Du Bois): ___',
        'Qp 4.80 L/min (pulmonary veins)',
        'Qs 4.00 L/min (SVC + IVC)',
        'Qp:Qs 1.20',
        'Ascending aorta 4.80 L/min',
        'Collateral flow, pulmonary veins − (RPA + LPA): 0.80 L/min, 20% of systemic flow, 17% of pulmonary venous return',
        'Collateral flow, ascending aorta − (SVC + IVC): 0.80 L/min, 20% of systemic flow, 17% of pulmonary venous return',
        'RPA 57% · LPA 43%',
        'Right veins 56% · left veins 44%',
      ].join('\n'),
    });
  });

  test('no averaged collateral flow, no bands and no 20% shading, whatever the size', () => {
    for (const ao of [4.8, 5.5, 7, 9]) {
      const text = JSON.stringify(fontan({ ...CASE, ao }));
      expect(text).not.toMatch(/avg|average|mean|Mild|Moderate|Severe|Significant|Minimal|% aortic flow/);
    }
  });

  test('aorta − Qs alone (old case fontan-systemic-apc-22: 1.10 L/min, 28% of systemic flow)', () =>
    expect(fontan({ ao: 5, svc: 1.5, ivc: 2.4 })).toMatchObject({
      status: 'ok',
      subject: 'Fontan',
      headline: '1.10 L/min',
      label: 'Collateral flow',
      details: ['Qs 3.90 L/min (SVC + IVC)', 'Ascending aorta 5.00 L/min', 'Collateral flow, ascending aorta − (SVC + IVC): 1.10 L/min, 28% of systemic flow'],
    }));

  test('equal flows: no collateral flow (0.00), both ways', () => {
    const out = ok(fontan({ ao: 4, svc: 1.5, ivc: 2.5, rpa: 2, lpa: 2, rpv: 2, lpv: 2 }));
    expect(out.details).toContain('Collateral flow, pulmonary veins − (RPA + LPA): 0.00 L/min, 0% of systemic flow, 0% of pulmonary venous return');
    expect(out.details).toContain('Collateral flow, ascending aorta − (SVC + IVC): 0.00 L/min, 0% of systemic flow, 0% of pulmonary venous return');
  });

  // Old case fontan-pv-below-pa: the old page showed −0.30 L/min and averaged its absolute value in.
  test('veins under the branch PAs: flagged, never counted', () => {
    const out = ok(fontan({ ao: 4.8, svc: 1.5, ivc: 2.5, lpa: 2, rpa: 2.5, lpv: 2, rpv: 2.2 }));
    expect(out.headline).toBe('1.05');
    expect(out.details.filter((d) => d.startsWith('Collateral flow'))).toEqual([
      'Collateral flow, ascending aorta − (SVC + IVC): 0.80 L/min, 20% of systemic flow, 19% of pulmonary venous return',
    ]);
    expect(out.details).toContain('Pulmonary veins 4.20 L/min are less than RPA + LPA 4.50 L/min: check for pulmonary vein anomalies or measurement error. No collateral flow is worked out from them.');
    expect(out.report).not.toContain('-0.30');
  });

  test('aorta under SVC + IVC: flagged, never counted', () => {
    const out = ok(fontan({ ao: 3.5, svc: 1.5, ivc: 2.5, rpv: 2.2, lpv: 2 }));
    expect(out.details).toContain('Ascending aorta 3.50 L/min is less than SVC + IVC 4.00 L/min: check the measurements. No collateral flow is worked out from them.');
    expect(out.details.some((d) => d.startsWith('Collateral flow'))).toBe(false);
  });

  test('half a pair asks for the other half', () => {
    const out = ok(fontan({ ao: 4, svc: 1.5, rpa: 2, lpa: 2, rpv: 2 }));
    expect(out.details).toEqual(expect.arrayContaining(['Enter SVC and IVC for Qs.', 'Enter right and left pulmonary veins for Qp.']));
  });

  test('fields of the other circulation are not read', () => {
    expect(fontan({ ao: 5, mpa: 7 })).toMatchObject({ status: 'incomplete' });
    expect(biv({ svc: 2, ivc: 2, rpv: 3, lpv: 3 })).toMatchObject({ status: 'incomplete' });
  });
});

describe('regurgitation (B4-flow-4d-12, -13)', () => {
  // Semilunar valves: reverse volume over forward volume, forward = net + reverse (SCMR 2020 p16).
  test.each([
    [4.86, 19, '19%'],
    [4.5, 25, '25%'],
    [4.2, 30, '30%'],
    [3.3, 45, '45%'],
    [3, 50, '50%'],
    [4, 1000 / 60, '20%'], // old case lmin-ar-rf-20: 1 L/min of 4 L/min net, at 60 bpm
  ])('aorta %d L/min, AR %d mL/beat at 60 bpm: RF %s (old-page parity)', (ao, ar, rf) => {
    const out = ok(biv({ hr: 60, ao, ar }));
    expect(out).toMatchObject({ headline: rf, label: 'Aortic RF' });
    expect(out.details).toContain(`Aortic regurgitation ${ar.toFixed(0)} mL/beat, RF ${rf}`);
  });

  test.each([
    [4.86, 19, '19%'],
    [4.8, 20, '20%'],
    [3.6, 40, '40%'],
    [3.54, 41, '41%'],
  ])('main PA %d L/min, PR %d mL/beat at 60 bpm: RF %s (old-page parity)', (mpa, pr, rf) =>
    expect(ok(biv({ hr: 60, mpa, pr }))).toMatchObject({ headline: rf, label: 'Pulmonary RF' }));

  test('mitral, from the LV stroke volume: LVSV − aortic forward flow (old case hr-mr-from-lvsv-50)', () =>
    expect(ok(biv({ hr: 60, ao: 3, lvsv: 100 })).details).toContain('Mitral regurgitation 50 mL/beat (LV stroke volume − aortic forward flow), RF 50%'));

  // ASE/SCMR 2017 p360: with AR, the mitral RF is MR / (LVSV − AR). The old page divided by the
  // LV stroke volume (40%); the volume and the AR RF are as it gave them (hr-mr-from-lvsv-with-ar).
  test('mitral with aortic regurgitation: the RF over the mitral inflow, LVSV − AR', () => {
    const out = ok(biv({ hr: 60, ao: 3, ar: 10, lvsv: 100 }));
    expect(out.details).toEqual([
      'Qs 3.00 L/min (ascending aorta)',
      'Aortic regurgitation 10 mL/beat, RF 17%',
      'Mitral regurgitation 40 mL/beat (LV stroke volume − aortic forward flow), RF 44%',
    ]);
  });

  test('tricuspid, from the RV stroke volume (old case hr-tr-from-rvsv: 45 mL/beat, RF 39%)', () =>
    expect(ok(biv({ hr: 60, mpa: 4.2, rvsv: 115 })).details).toContain('Tricuspid regurgitation 45 mL/beat (RV stroke volume − pulmonary forward flow), RF 39%'));

  test('tricuspid with pulmonary regurgitation: the RF over RVSV − PR', () =>
    expect(ok(biv({ hr: 60, mpa: 4.2, pr: 20, rvsv: 135 })).details).toContain('Tricuspid regurgitation 45 mL/beat (RV stroke volume − pulmonary forward flow), RF 39%'));

  test('a stroke volume equal to the forward flow: 0 mL/beat, RF 0%', () =>
    expect(ok(biv({ hr: 60, ao: 3, lvsv: 50 })).details).toContain('Mitral regurgitation 0 mL/beat (LV stroke volume − aortic forward flow), RF 0%'));

  // Old case hr-mr-lvsv-below-forward: the old page hid it.
  test('a stroke volume under the forward flow is flagged, never clamped to 0', () => {
    expect(biv({ hr: 60, ao: 4.2, lvsv: 60 })).toEqual({
      status: 'invalid',
      message: 'LV stroke volume 60 mL is less than the aortic forward flow, 70 mL/beat: they should balance, so check the measurements.',
    });
    const out = ok(biv({ hr: 60, ao: 4.2, mpa: 4.2, lvsv: 60 }));
    expect(out.details).toContain('LV stroke volume 60 mL is less than the aortic forward flow, 70 mL/beat: they should balance, so check the measurements.');
    expect(out.details.join(' ')).not.toContain('Mitral regurgitation');
    expect(biv({ hr: 60, mpa: 4.2, rvsv: 60 })).toMatchObject({ status: 'invalid', message: expect.stringMatching(/^RV stroke volume 60 mL is less than the pulmonary forward flow, 70 mL\/beat/) });
  });

  test('Fontan: the AV valve from the ventricular stroke volume and the aortic forward flow', () => {
    const out = ok(fontan({ hr: 60, ao: 4, sv: 80 }));
    expect(out).toMatchObject({ headline: '17%', label: 'AV valve RF' });
    expect(out.details).toContain('AV valve regurgitation 13 mL/beat (ventricular stroke volume − aortic forward flow), RF 17%');
    expect(fontan({ hr: 60, ao: 4, sv: 60 })).toMatchObject({ status: 'invalid', message: expect.stringMatching(/^Ventricular stroke volume 60 mL is less than the aortic forward flow/) });
  });

  // Old cases ar-no-heart-rate and tr-no-heart-rate: a red tile with a dash, "NaN%", or nothing.
  test('no heart rate: asked for, the volume still shown, never NaN', () => {
    expect(biv({ ao: 4.2, ar: 30 })).toEqual({ status: 'incomplete', message: HEART_RATE });
    const out = ok(biv({ ao: 4.2, mpa: 5, ar: 30, lvsv: 100, rvsv: 100 }));
    expect(out.details).toEqual(expect.arrayContaining(['Aortic regurgitation 30 mL/beat', HEART_RATE]));
    expect(out.details.filter((d) => d === HEART_RATE)).toHaveLength(1);
    expect(JSON.stringify(out)).not.toMatch(/NaN|undefined|Infinity/);
  });

  test('a regurgitant volume without its vessel asks for the vessel', () => {
    expect(biv({ hr: 60, ar: 20 })).toEqual({ status: 'incomplete', message: 'The aortic RF needs the ascending aorta flow.' });
    expect(biv({ hr: 60, pr: 20 })).toEqual({ status: 'incomplete', message: 'The pulmonary RF needs the main PA flow.' });
    expect(biv({ hr: 60, lvsv: 90 })).toEqual({ status: 'incomplete', message: 'Mitral regurgitation from the LV stroke volume needs the ascending aorta flow.' });
  });

  test('regurgitation is ungraded: the grades are on the valve page', () => {
    const text = JSON.stringify(biv({ hr: 60, ao: 3, ar: 50, mpa: 3, pr: 50, lvsv: 150, rvsv: 150 })).toLowerCase();
    for (const word of ['mild', 'moderate', 'severe', 'trivial']) expect(text).not.toContain(word);
  });
});

describe('invalid input', () => {
  test.each([
    [{ ao: 0, mpa: 5 }, 'Ascending aorta flow must be more than 0 L/min.'],
    [{ ao: -5, mpa: 5 }, 'Ascending aorta flow must be more than 0 L/min.'],
    [{ ao: 70, mpa: 5 }, 'Ascending aorta: over 30 L/min is out of range (flows are net, in L/min).'],
    [{ ao: 5, mpa: 0 }, 'Main PA flow must be more than 0 L/min.'],
    [{ ao: 5, rpa: -1, lpa: 3 }, "RPA flow can't be negative."],
    [{ ao: 5, rpa: 3, lpa: 31 }, 'LPA: over 30 L/min is out of range (flows are net, in L/min).'],
    [{ ao: 5, rpa: 0, lpa: 0 }, 'RPA + LPA must be more than 0 L/min.'],
    [{ hr: 10, ao: 5, mpa: 5 }, 'Heart rate must be between 20 and 300 bpm.'],
    [{ hr: 310, ao: 5, mpa: 5 }, 'Heart rate must be between 20 and 300 bpm.'],
    [{ hr: 0, ao: 5, mpa: 5 }, 'Heart rate must be between 20 and 300 bpm.'],
    [{ ht: 1.7, wt: 70, ao: 5, mpa: 5 }, 'Enter height in cm (170, not 1.70).'],
    [{ ht: 0, wt: 70, ao: 5, mpa: 5 }, 'Height must be more than 0 cm.'],
    [{ ht: 300, wt: 70, ao: 5, mpa: 5 }, 'Height must be 250 cm or less.'],
    [{ ht: 170, wt: 0, ao: 5, mpa: 5 }, 'Weight must be more than 0 kg.'],
    [{ ht: 170, wt: -3, ao: 5, mpa: 5 }, 'Weight must be more than 0 kg.'],
    [{ ht: 170, wt: 400, ao: 5, mpa: 5 }, 'Weight must be 300 kg or less.'],
    [{ ao: 5, ar: -5 }, "Aortic regurgitant volume can't be negative."],
    [{ ao: 5, ar: 400 }, 'Aortic regurgitant volume: over 300 mL/beat is out of range (volumes are per beat).'],
    [{ mpa: 5, pr: -1 }, "Pulmonary regurgitant volume can't be negative."],
    [{ ao: 5, lvsv: 0 }, 'LV stroke volume must be more than 0 mL.'],
    [{ mpa: 5, rvsv: 600 }, 'RV stroke volume: over 500 mL is out of range.'],
  ])('two ventricles %o: %s', (v, message) => expect(biv(v)).toEqual({ status: 'invalid', message }));

  test.each([
    [{ svc: 0, ivc: 2 }, 'SVC flow must be more than 0 L/min.'],
    [{ svc: 1.5, ivc: -2 }, 'IVC flow must be more than 0 L/min.'],
    [{ rpv: 2, lpv: 0 }, 'Left pulmonary veins flow must be more than 0 L/min.'],
    [{ rpv: 40, lpv: 2 }, 'Right pulmonary veins: over 30 L/min is out of range (flows are net, in L/min).'],
    [{ ao: 4, sv: -10 }, 'Ventricular stroke volume must be more than 0 mL.'],
  ])('Fontan %o: %s', (v, message) => expect(fontan(v)).toEqual({ status: 'invalid', message }));

  // Old cases range-*, comma-decimal, letters: anything that isn't one plain number is blank.
  test.each(['4.5-4.9', '4.5 – 4.9', '4.5 to 4.9', '4,7', '4.7-', 'abc', ''])('"%s" is not read as a flow', (typed) => {
    expect(parseField(typed)).toBeUndefined();
    expect(biv({ ao: parseField(typed), mpa: 6.2 })).toMatchObject({ status: 'incomplete' });
  });
});

describe('the copied report (B4-flow-4d-20)', () => {
  test('names the heart rate, BSA formula, vessels, and leaves the method and VENC to fill in', () => {
    const out = ok(biv({ hr: 72, ht: 170, wt: 70, ao: 5, rpa: 4, lpa: 3, ar: 10 }));
    expect(out.report!.split('\n')).toEqual([
      'Flow quantification, two ventricles',
      'Method: ___ (2D phase contrast or 4D flow); VENC: ___',
      'Heart rate: 72 bpm',
      'Height 170 cm, weight 70 kg, BSA 1.81 m² (Du Bois)',
      'Qp 7.00 L/min (RPA + LPA), 3.87 L/min/m²',
      'Qs 5.00 L/min (ascending aorta), 2.76 L/min/m²',
      'Qp:Qs 1.40',
      'RPA 57% · LPA 43%',
      'Aortic regurgitation 10 mL/beat, RF 13%',
    ]);
  });

  test('never claims 4D flow, a shunt direction or NaN', () => {
    const cases: [string, Values][] = [
      ['biv', { ao: 7.5, mpa: 5 }],
      ['biv', { ao: 4.2, mpa: 4.2, ar: 30 }],
      ['fontan', { ao: 4.8, svc: 1.5, ivc: 2.5, lpa: 2, rpa: 2.5, lpv: 2, rpv: 2.2 }],
    ];
    for (const [circ, v] of cases) {
      const report = ok(flow4d.compute(v, undefined, { circ })).report!;
      expect(report).not.toMatch(/estimated via 4D|4D Flow MRI|shunt|R→L|L→R|NaN/);
    }
  });

  test('a flagged Fontan split says so in the report', () =>
    expect(ok(fontan({ rpa: 2.8, lpa: 1.2 })).report).toContain('RPA 70% · LPA 30% (difference over 20%)'));
});

// Parity with the old page where the audit ruled its arithmetic right: the Qp:Qs numbers
// (B4-flow-4d-03: either Qp is accepted; the bands and words around them are gone), the split
// percentages, BSA and indexing (B4-flow-4d-02), the regurgitant volumes and fractions
// (B4-flow-4d-12) and the Fontan collateral formulas (B4-flow-4d-15). Runs whose output the rulings
// changed are tested above under their findings.
describe('old-page parity', () => {
  const QPQS: [name: string, v: Values, ratio: string][] = [
    ['qpqs-equal-1-00', { ao: 5, mpa: 5 }, '1.00'],
    ['qpqs-1-50-edge', { ao: 4, mpa: 6 }, '1.50'],
    ['qpqs-1-52-significant', { ao: 4, mpa: 6.08 }, '1.52'],
    ['qpqs-2-00-edge', { ao: 4, mpa: 8 }, '2.00'],
    ['qpqs-2-02', { ao: 4, mpa: 8.08 }, '2.02'],
    ['qpqs-1-10-edge', { ao: 5, mpa: 5.5 }, '1.10'],
    ['qpqs-0-90-edge', { ao: 5, mpa: 4.5 }, '0.90'],
    ['qpqs-0-70-edge', { ao: 5, mpa: 3.5 }, '0.70'],
    ['qpqs-0-69', { ao: 5, mpa: 3.45 }, '0.69'],
    ['qp-branches-only', { ao: 5, lpa: 3, rpa: 4 }, '1.40'],
    ['qp-mpa-and-branches-disagree', { ao: 5, mpa: 6, lpa: 3, rpa: 4 }, '1.40'],
    ['qp-mpa-one-branch', { ao: 5, mpa: 6, lpa: 3 }, '1.20'],
    ['pda-mpa-vs-aorta', { ao: 7.5, mpa: 5 }, '0.67'],
    ['pda-branches-vs-aorta', { ao: 7.5, lpa: 3.4, rpa: 4.1 }, '1.00'],
    ['split-55-45-normal', { ao: 5, lpa: 2.25, rpa: 2.75 }, '1.00'],
    ['bsa-adult', { ht: 170, wt: 70, ao: 5, mpa: 7.5 }, '1.50'],
    ['bsa-infant', { ht: 50.5, wt: 3.45, ao: 0.6, mpa: 0.9 }, '1.50'],
  ];

  test('17 Qp:Qs runs', () => expect(QPQS).toHaveLength(17));

  test.each(QPQS)('%s: Qp:Qs %s', (_name, v, ratio) => expect(ok(biv(v)).headline).toBe(ratio));

  test('pda-branches-vs-aorta: the split as the old page gave it, 55% / 45%', () =>
    expect(ok(biv({ ao: 7.5, lpa: 3.4, rpa: 4.1 })).details).toContain('RPA 55% · LPA 45%'));

  test('fontan-apc-indexed: the indexed flows the old page gave (4.80 and 4.00 L/min at 1.81 m²)', () => {
    const out = ok(fontan({ ht: 170, wt: 70, ao: 4.8, svc: 1.5, ivc: 2.5, lpa: 1.7, rpa: 2.3, lpv: 2.1, rpv: 2.7 }));
    expect(out.details).toEqual(expect.arrayContaining(['Qp 4.80 L/min (pulmonary veins), 2.65 L/min/m²', 'Ascending aorta 4.80 L/min, 2.65 L/min/m²']));
    expect(out.details).toContain('Qs 4.00 L/min (SVC + IVC), 2.21 L/min/m²');
  });

  test('hr-tr-from-rvsv and hr-mr-from-lvsv-50: the volumes and fractions the old page gave', () => {
    expect(ok(biv({ hr: 60, mpa: 4.2, rvsv: 115 }))).toMatchObject({ headline: '39%', label: 'Tricuspid RF' });
    expect(ok(biv({ hr: 60, ao: 3, lvsv: 100 }))).toMatchObject({ headline: '50%', label: 'Mitral RF' });
  });
});

describe('balances that round away (final review, plan 1f)', () => {
  test('a Fontan whose flows balance shows zero collateral flow, never "-0.00" or "-0%"', () => {
    const aorta = ok(fontan({ ao: 3.3, svc: 2.2, ivc: 1.1 }));
    expect(aorta.headline).toBe('0.00 L/min');
    expect(aorta.details!.join('\n')).not.toMatch(/-0/);
    const veins = ok(fontan({ rpv: 1.8, lpv: 1.5, rpa: 2.2, lpa: 1.1 }));
    expect(veins.details!.join('\n')).toContain('Collateral flow, pulmonary veins − (RPA + LPA): 0.00 L/min');
    expect(veins.details!.join('\n')).not.toMatch(/-0/);
  });

  test('a stroke volume just under its forward flow is flagged with numbers that differ as shown', () => {
    // Aorta 5 L/min at 60 bpm is 83.33 mL/beat forward; an LV stroke volume of 83 mL is below it.
    const o = biv({ hr: 60, ao: 5, lvsv: 83 });
    expect(o.status).toBe('invalid');
    expect(o.status === 'invalid' && o.message).toBe(
      'LV stroke volume 83.0 mL is less than the aortic forward flow, 83.3 mL/beat: they should balance, so check the measurements.',
    );
    // Where whole numbers already differ, they stay whole.
    expect(biv({ hr: 60, ao: 5, lvsv: 60 })).toMatchObject({
      status: 'invalid',
      message: 'LV stroke volume 60 mL is less than the aortic forward flow, 83 mL/beat: they should balance, so check the measurements.',
    });
  });
});
