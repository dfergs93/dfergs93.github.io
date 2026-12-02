import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { adrenal, adrenalDerived, DERIVED_KEYS, inFlowRange } from '../../../shared/calculators/adrenal.ts';
import type { ChartFlow, ChoiceField, Choices, FlowNode, Outcome, Values } from '../../../shared/calculators/types.ts';

const run = (choices: Choices, values: Values): Outcome => adrenal.compute(values, undefined, choices);
const ok = (out: Outcome) => {
  if (out.status !== 'ok') throw new Error(`expected advice, got ${out.status}: ${out.message}`);
  return out;
};
const endOf = (choices: Choices, values: Values) => {
  const out = ok(run(choices, values));
  if (!out.at || !('flow' in out.at)) throw new Error('expected a flowchart end');
  return out.at.end;
};
const chart = adrenal.chart as ChartFlow;
const fields = adrenal.groups.flatMap((g) => g.fields);

// Figure 1's boxes (in-press PDF p3) and principle 1 (p4), in the page's wording; the owner
// signs it off at the preview.
const BENIGN = 'Benign, no follow-up';
const ADENOMA = 'Benign adenoma, no follow-up';
const SMALL = 'In general, need not be pursued (under 1 cm in short axis)';
const RESECT = 'Consider resection (without biopsy)';
const BIOPSY_OR_PET = 'Consider biopsy or PET/CT';
const GROWING = 'Consider follow-up adrenal CT or resection';
const PROBABLY_BENIGN = 'Probably benign; consider adrenal CT at 12 months';
const ADRENAL_CT_NOW = 'Consider adrenal CT now';
const ADRENAL_CT = 'Adrenal CT';
const CYST = 'Benign (cyst or hemorrhage), no follow-up';
const INDETERMINATE = 'Imaging follow-up, biopsy, PET/CT or resection, depending on the clinical scenario';
const AVID = 'Avid enhancement (over 120 HU): consider pheochromocytoma; serum catecholamines are recommended.';

const mass = (features: string, extra: Choices = {}): Choices => ({ study: 'mass', features, ...extra });
const ct = { study: 'adrenal-ct' };
const noUnenhanced = { study: 'no-unenhanced' };

type AuditCase = { id: string; inputs: Record<string, string> };
const cases = (file: string): AuditCase[] => JSON.parse(readFileSync(`docs/audit/batch-1/cases/${file}`, 'utf8')).cases;

describe('ACR 2017 incidental adrenal mass', () => {
  describe("the audit's washout cases give the paper's answer (docs/audit/batch-1/cases/adrenal_washout.results.md)", () => {
    // Each was checked by eye against the case's expected text. The old calculator took no size;
    // these masses are entered at 2.5 cm, inside the 1 to < 4 cm band that adrenal CT is for.
    const EXPECTED: Record<string, { end: string; avid?: boolean }> = {
      'acr2017-unenhanced-10': { end: 'ct-adenoma' },
      'acr2017-unenhanced-10-1': { end: 'apw-indeterminate' },
      'acr2017-apw-exactly-60': { end: 'apw-adenoma' },
      'acr2017-apw-61-7': { end: 'apw-adenoma' },
      'acr2017-apw-58-3': { end: 'apw-indeterminate' },
      'acr2017-typical-adenoma': { end: 'apw-adenoma' },
      // An unenhanced value is there, so absolute washout decides; relative washout doesn't rescue it (B1-adrenal-04).
      'acr2017-rpw-rescues-failed-apw': { end: 'apw-indeterminate' },
      'acr2017-rpw-exactly-40-apw-50': { end: 'apw-indeterminate' },
      'acr2017-no-unenhanced-rpw-30': { end: 'rpw-indeterminate' },
      'acr2017-no-enhancement-9-9': { end: 'ct-no-enhancement' },
      'acr2017-enhancement-10': { end: 'apw-indeterminate' },
      'acr2017-no-enhancement-high-apw': { end: 'ct-no-enhancement' },
      'acr2017-avid-enhancement-washes-out': { end: 'apw-adenoma', avid: true },
      'acr2017-avid-enhancement-indeterminate': { end: 'apw-indeterminate', avid: true },
    };
    const all = cases('adrenal_washout.json');

    test('all 14 are covered', () => {
      expect(Object.keys(EXPECTED).sort()).toEqual(all.map((c) => c.id).sort());
    });

    for (const c of all) {
      test(c.id, () => {
        const u = c.inputs.washout_unenhanced_hu;
        const choices = u === undefined ? noUnenhanced : ct;
        const values = {
          size: 2.5,
          unenh: u === undefined ? undefined : Number(u),
          enh: Number(c.inputs.washout_venous_hu),
          delayed: Number(c.inputs.washout_delayed_hu),
        };
        const out = ok(run(choices, values));
        expect(out.at).toEqual({ flow: 'acr-2017', end: EXPECTED[c.id]!.end });
        expect(out.note).toBe(EXPECTED[c.id]!.avid ? AVID : undefined);
      });
    }
  });

  describe("the audit's management cases give the paper's answer (docs/audit/batch-1/cases/adrenal_nodule.results.md)", () => {
    // The old calculator had no prior-imaging or benign-feature fields: an unenhanced value
    // ≤ 10 HU is the benign feature, and the two "not enterable" cases are entered as meant.
    const EXPECTED: Record<string, string> = {
      'acr2017-size-0-9-no-cancer': 'small',
      'acr2017-size-0-9-cancer': 'small',
      'acr2017-size-1-0-hu-10': 'adenoma',
      'acr2017-size-1-0-hu-10-1-no-cancer': 'probably-benign',
      'acr2017-size-2-0-no-cancer': 'probably-benign',
      'acr2017-size-2-1-no-cancer': 'adrenal-ct',
      'acr2017-size-3-9-no-cancer': 'adrenal-ct',
      'acr2017-size-4-0-no-cancer': 'resect',
      'acr2017-size-4-1-no-cancer': 'resect',
      'acr2017-size-4-1-cancer': 'large-cancer',
      'acr2017-size-5-hu-5': 'adenoma',
      'acr2017-size-2-5-hu-blank-no-cancer': 'adrenal-ct',
      'acr2017-size-2-hu-10-cancer': 'adenoma',
      'acr2017-size-1-0-cancer': 'adrenal-ct-cancer',
      'acr2017-size-2-5-cancer': 'adrenal-ct-cancer',
      'acr2017-stable-1-year-not-enterable': 'stable',
      'acr2017-enlarging-no-cancer-not-enterable': 'growing',
    };
    const PRIOR: Record<string, string> = {
      'acr2017-stable-1-year-not-enterable': 'stable',
      'acr2017-enlarging-no-cancer-not-enterable': 'growing',
    };
    const all = cases('adrenal_nodule.json');

    test('all 17 are covered', () => {
      expect(Object.keys(EXPECTED).sort()).toEqual(all.map((c) => c.id).sort());
    });

    for (const c of all) {
      test(c.id, () => {
        const hu = c.inputs.unenhanced_hu;
        const benign = hu !== undefined && Number(hu) <= 10;
        const choices = mass(benign ? 'adenoma' : 'none', { prior: PRIOR[c.id] ?? 'none', cancer: c.inputs.cancer_history });
        expect(endOf(choices, { size: Number(c.inputs.size_cm) })).toBe(EXPECTED[c.id]);
      });
    }
  });

  describe('every threshold edge, both sides', () => {
    const none = (extra: Choices) => mass('none', extra);
    test('1 cm (principle 1: in general, < 1 cm in short axis need not be pursued)', () => {
      expect(endOf(none({}), { size: 0.99 })).toBe('small');
      expect(endOf(none({ prior: 'none', cancer: 'no' }), { size: 1 })).toBe('probably-benign');
    });
    test('2 cm: 1–2 cm is probably benign, > 2 cm goes to adrenal CT (Figure 1)', () => {
      const c = none({ prior: 'none', cancer: 'no' });
      expect(endOf(c, { size: 2 })).toBe('probably-benign');
      expect(endOf(c, { size: 2.01 })).toBe('adrenal-ct');
    });
    test('4 cm: 4.0 cm is in the ≥ 4 cm band (B1-adrenal-11)', () => {
      expect(endOf(none({ prior: 'none', cancer: 'no' }), { size: 3.99 })).toBe('adrenal-ct');
      expect(endOf(none({ cancer: 'no' }), { size: 4 })).toBe('resect');
      expect(endOf(none({ cancer: 'yes' }), { size: 4 })).toBe('large-cancer');
    });
    test('10 HU unenhanced: ≤ 10 HU is an adenoma, over 10 HU goes on (B1-adrenal-02, -09)', () => {
      expect(endOf(ct, { unenh: 10, size: 2.5 })).toBe('ct-adenoma');
      expect(endOf(ct, { unenh: 10.1, size: 2.5, enh: 60, delayed: 50 })).toBe('apw-indeterminate');
    });
    test('10 HU enhancement: under 10 HU is no enhancement (B1-adrenal-05)', () => {
      expect(endOf(ct, { unenh: 30, size: 2.5, enh: 39.9, delayed: 30 })).toBe('ct-no-enhancement');
      expect(endOf(ct, { unenh: 30, size: 2.5, enh: 40, delayed: 30 })).toBe('apw-adenoma');
    });
    test('60% absolute washout is an adenoma, inclusive (B1-adrenal-03)', () => {
      expect(adrenalDerived({ unenh: 40, enh: 100, delayed: 64 }).apw).toBe(60);
      expect(endOf(ct, { unenh: 40, size: 2.5, enh: 100, delayed: 64 })).toBe('apw-adenoma');
      // 35.94 / 60 = 59.9%
      expect(endOf(ct, { unenh: 40, size: 2.5, enh: 100, delayed: 64.06 })).toBe('apw-indeterminate');
    });
    test('40% relative washout is an adenoma, inclusive (B1-adrenal-03)', () => {
      expect(endOf(noUnenhanced, { size: 2.5, enh: 100, delayed: 60 })).toBe('rpw-adenoma');
      expect(endOf(noUnenhanced, { size: 2.5, enh: 100, delayed: 60.1 })).toBe('rpw-indeterminate');
    });
    test('washout is for 1 to < 4 cm (principle 3): a 4 cm mass on adrenal CT takes the ≥ 4 cm branch', () => {
      const washesOut = { unenh: 25, enh: 80, delayed: 40 };
      expect(endOf(ct, { ...washesOut, size: 3.9 })).toBe('apw-adenoma');
      expect(endOf({ ...ct, cancer: 'no' }, { ...washesOut, size: 4 })).toBe('resect');
      expect(endOf({ ...noUnenhanced, cancer: 'yes' }, { enh: 80, delayed: 40, size: 4 })).toBe('large-cancer');
      expect(endOf(ct, { ...washesOut, size: 0.9 })).toBe('small');
      // ≤ 10 HU is an adenoma at any size (p4).
      expect(endOf(ct, { unenh: 5, size: 6 })).toBe('ct-adenoma');
    });
    test('avid enhancement is over 120 HU on the enhanced phase (owner, B1-adrenal-05)', () => {
      const at = (e: number) => ok(run(ct, { unenh: 35, size: 2.5, enh: e, delayed: 40 }));
      expect(at(120).note).toBeUndefined();
      expect(at(120.1).note).toBe(AVID);
      expect(at(120.1).notes?.[0]).toBe(AVID);
      expect(at(120.1).report).toMatch(/serum catecholamines are recommended\.$/);
      expect(ok(run({ ...noUnenhanced, cancer: 'yes' }, { size: 5, enh: 150, delayed: 60 })).note).toBe(AVID);
    });
  });

  // The paper gives "60% or greater" and "40% or greater" (p5) and no rounding rule: the
  // thresholds test the unrounded washout, and the number shown is rounded down to 0.1, so it
  // never crosses a threshold the test didn't.
  describe('washout is tested unrounded and shown rounded down to 0.1%', () => {
    const subject = (c: Choices, v: Values) => ok(run(c, v)).subject;
    test('absolute 59.97% is under 60%: indeterminate, shown as 59.9%', () => {
      // 40 / 66.7 = 59.97% (unenhanced 20 HU, not 0: ≤ 10 HU would end at the adenoma before washout).
      const v = { unenh: 20, size: 2.5, enh: 86.7, delayed: 46.7 };
      expect(adrenalDerived(v).apw).toBeCloseTo(59.97, 2);
      expect(endOf(ct, v)).toBe('apw-indeterminate');
      expect(subject(ct, v)).toContain('absolute washout 59.9%');
    });
    test('absolute 60.04% is an adenoma, shown as 60.0%', () => {
      const v = { unenh: 20, size: 2.5, enh: 120, delayed: 59.96 };
      expect(endOf(ct, v)).toBe('apw-adenoma');
      expect(subject(ct, v)).toContain('absolute washout 60.0%');
    });
    test('an exact 60% stays an adenoma, even when floating point lands just under it', () => {
      expect(endOf(ct, { unenh: 40, size: 2.5, enh: 100, delayed: 64 })).toBe('apw-adenoma');
      // 33 / 55 = 60% exactly; in floating point 59.99999999999999.
      const v = { unenh: 10.1, size: 2.5, enh: 65.1, delayed: 32.1 };
      expect(adrenalDerived(v).apw).toBe(60);
      expect(endOf(ct, v)).toBe('apw-adenoma');
      expect(subject(ct, v)).toContain('absolute washout 60.0%');
    });
    test('relative 39.96% is under 40%: indeterminate, shown as 39.9%', () => {
      const v = { size: 2.5, enh: 100, delayed: 60.04 };
      expect(adrenalDerived(v).rpw).toBeCloseTo(39.96, 6);
      expect(endOf(noUnenhanced, v)).toBe('rpw-indeterminate');
      expect(subject(noUnenhanced, v)).toContain('relative washout 39.9%');
    });
    test('an exact 40% relative washout stays an adenoma, even when floating point lands just under it', () => {
      expect(endOf(noUnenhanced, { size: 2.5, enh: 100, delayed: 60 })).toBe('rpw-adenoma');
      // 10.2 / 25.5 = 40% exactly; in floating point 39.99999999999999.
      const v = { size: 2.5, enh: 25.5, delayed: 15.3 };
      expect(adrenalDerived(v).rpw).toBe(40);
      expect(endOf(noUnenhanced, v)).toBe('rpw-adenoma');
      expect(subject(noUnenhanced, v)).toContain('relative washout 40.0%');
    });
    test('an exact 10 HU enhancement is enhancement, even when floating point lands just under it', () => {
      // 20.4 − 10.4 = 10 HU; in floating point 9.999999999999998.
      const v = { unenh: 10.4, size: 2.5, enh: 20.4, delayed: 20 };
      expect(adrenalDerived(v).rise).toBe(10);
      expect(endOf(ct, v)).toBe('apw-indeterminate');
    });
    test('an enhancement under 10 HU is shown rounded down too', () => {
      expect(subject(ct, { unenh: 30, size: 2.5, enh: 39.99, delayed: 30 })).toContain('enhancement 9.9 HU');
    });
  });

  describe('benign features come first, at any size (B1-adrenal-10, -21)', () => {
    test('fat, no enhancement and calcification: benign, no follow-up, with no size needed', () => {
      for (const f of ['fat', 'no-enhancement', 'calcified']) {
        const out = ok(run(mass(f), {}));
        expect(out.headline).toBe(BENIGN);
        expect(out.at).toEqual({ flow: 'acr-2017', end: 'benign' });
        expect(out.notes).toHaveLength(1);
      }
    });
    test('≤ 10 HU or chemical-shift signal loss: benign adenoma, even at 6 cm with a cancer history', () => {
      expect(ok(run(mass('adenoma', { cancer: 'yes' }), { size: 6 })).headline).toBe(ADENOMA);
    });
  });

  describe('prior imaging comes before cancer history (B1-adrenal-16, -23)', () => {
    test('stable ≥ 1 year is benign with or without a cancer history', () => {
      for (const cancer of ['no', 'yes']) expect(endOf(mass('none', { prior: 'stable', cancer }), { size: 3 })).toBe('stable');
    });
    test('new or enlarging splits by cancer history', () => {
      expect(ok(run(mass('none', { prior: 'growing', cancer: 'no' }), { size: 3 })).headline).toBe(GROWING);
      expect(ok(run(mass('none', { prior: 'growing', cancer: 'yes' }), { size: 3 })).headline).toBe(BIOPSY_OR_PET);
    });
    test('under 1 cm makes no exception for a cancer history (B1-adrenal-08)', () => {
      expect(ok(run(mass('none', { cancer: 'yes' }), { size: 0.5 })).headline).toBe(SMALL);
    });
  });

  describe('relative washout only without an unenhanced value (B1-adrenal-04)', () => {
    test('with an unenhanced value, a relative washout over 40% does not make an adenoma', () => {
      const d = adrenalDerived({ unenh: 20, enh: 90, delayed: 50 });
      expect(d.rise).toBe(70);
      expect(d.apw).toBeCloseTo(57.142857, 6);
      expect(d.rpw).toBeCloseTo(44.444444, 6);
      expect(endOf(ct, { unenh: 20, size: 2.5, enh: 90, delayed: 50 })).toBe('apw-indeterminate');
    });
    test('a blank unenhanced value is never read as 0 HU', () => {
      expect(run(ct, { size: 2.5, enh: 100, delayed: 70 })).toEqual({ status: 'incomplete', message: 'Still needed: unenhanced.' });
    });
    test('the relative-washout study has no unenhanced field, and ignores one in the address', () => {
      const unenhField = fields.find((f) => f.key === 'unenh')!;
      expect(unenhField.when).toEqual({ study: ['adrenal-ct'] });
      expect(endOf(noUnenhanced, { unenh: 5, size: 2.5, enh: 100, delayed: 70 })).toBe('rpw-indeterminate');
    });
  });

  test('washout values: the hand-worked examples (p5 formulas)', () => {
    // Unrounded: the result shows them rounded down to 0.1.
    const a = adrenalDerived({ unenh: 40, enh: 100, delayed: 63 });
    expect(a.rise).toBe(60);
    expect(a.apw).toBeCloseTo(61.666667, 6);
    expect(a.rpw).toBe(37);
    const b = adrenalDerived({ unenh: 25, enh: 80, delayed: 40 });
    expect(b.rise).toBe(55);
    expect(b.apw).toBeCloseTo(72.727273, 6);
    expect(b.rpw).toBe(50);
    expect(adrenalDerived({ enh: 100, delayed: 70 })).toEqual({ rpw: 30 });
    expect(Object.keys(adrenalDerived({ unenh: 30, enh: 39.9 }))).toEqual(['rise']);
    expect(adrenalDerived({ unenh: 30, enh: 39.9 }).rise).toBeCloseTo(9.9, 9);
  });

  describe('what is still needed, one question at a time along the path', () => {
    test.each([
      [{}, {}, 'Still needed: study.'],
      [{ study: 'mass' }, {}, 'Still needed: benign features.'],
      [mass('none'), {}, 'Still needed: size.'],
      [mass('none'), { size: 2.5 }, 'Still needed: prior imaging.'],
      [mass('none', { prior: 'none' }), { size: 2.5 }, 'Still needed: cancer history.'],
      [mass('none'), { size: 5 }, 'Still needed: cancer history.'],
      [ct, {}, 'Still needed: unenhanced.'],
      [ct, { unenh: 25 }, 'Still needed: size.'],
      [ct, { unenh: 25, size: 2.5 }, 'Still needed: enhanced (60–90 s).'],
      [ct, { unenh: 25, size: 2.5, enh: 80 }, 'Still needed: delayed (15 min).'],
      [noUnenhanced, { size: 2.5 }, 'Still needed: enhanced (60–90 s), delayed (15 min).'],
      [noUnenhanced, { size: 2.5, enh: 80 }, 'Still needed: delayed (15 min).'],
      [{ ...ct, cancer: undefined }, { unenh: 25, size: 4.5 }, 'Still needed: cancer history.'],
    ] as [Choices, Values, string][])('%j %j', (choices, values, message) => {
      expect(run(choices, values)).toEqual({ status: 'incomplete', message });
    });

    test('a choice that is not one of the options counts as not chosen (address junk)', () => {
      expect(run({ study: 'foo' }, { size: 2 })).toEqual({ status: 'incomplete', message: 'Still needed: study.' });
      expect(run({ study: 'mass', features: 'abc' }, { size: 2 })).toEqual({ status: 'incomplete', message: 'Still needed: benign features.' });
      expect(run(mass('none', { prior: 'sometimes', cancer: 'no' }), { size: 2 })).toEqual({ status: 'incomplete', message: 'Still needed: prior imaging.' });
    });

    test('numbers that do not apply to the study are ignored', () => {
      expect(endOf(mass('fat'), { unenh: 5000 })).toBe('benign');
    });
  });

  describe('invalid numbers', () => {
    test.each([
      [mass('none'), { size: 0 }, 'Size must be greater than 0 cm.'],
      [mass('none'), { size: -2 }, 'Size must be greater than 0 cm.'],
      [mass('none'), { size: 31 }, 'Enter the size in centimetres (e.g. 3.1, not 31).'],
      [mass('none'), { size: 45 }, 'Enter the size in centimetres (e.g. 4.5, not 45).'],
      [ct, { unenh: -1001 }, 'The unenhanced value must be between −1000 and 1000 HU.'],
      [ct, { unenh: 25, size: 2.5, enh: 1500 }, 'The enhanced value must be between −1000 and 1000 HU.'],
      [ct, { unenh: 25, size: 2.5, enh: 80, delayed: 4000 }, 'The delayed value must be between −1000 and 1000 HU.'],
      [noUnenhanced, { size: 2.5, enh: 0, delayed: 0 }, 'For relative washout the enhanced value must be above 0 HU.'],
      [noUnenhanced, { size: 2.5, enh: -20, delayed: -30 }, 'For relative washout the enhanced value must be above 0 HU.'],
      // A fall of 10 HU or more after contrast is a typing slip, not "no enhancement" (final review).
      [ct, { unenh: 80, size: 2, enh: 30, delayed: 40 }, 'The enhanced value is 10 HU or more below the unenhanced value: check the numbers.'],
      [ct, { unenh: 40, size: 2, enh: 30 }, 'The enhanced value is 10 HU or more below the unenhanced value: check the numbers.'],
    ] as [Choices, Values, string][])('%j %j', (choices, values, message) => {
      expect(run(choices, values)).toEqual({ status: 'invalid', message });
    });

    test('a fall under 10 HU is still no enhancement (the source: < 10 HU change)', () => {
      expect(endOf(ct, { unenh: 40, size: 2, enh: 31 })).toBe('ct-no-enhancement');
    });

    test('30 cm is the largest size taken as centimetres', () => {
      expect(endOf(mass('none', { cancer: 'no' }), { size: 30 })).toBe('resect');
    });

    test('a benign feature still refuses a nonsense size', () => {
      expect(run(mass('fat'), { size: -1 })).toEqual({ status: 'invalid', message: 'Size must be greater than 0 cm.' });
    });
  });

  describe('the result', () => {
    test('says what was entered, so a wrong tap or entry shows', () => {
      const subject = (c: Choices, v: Values) => ok(run(c, v)).subject;
      expect(subject(mass('none', { prior: 'none', cancer: 'no' }), { size: 2.5 })).toBe('No benign features, 2.5 cm, no prior imaging, no cancer history');
      expect(subject(mass('fat'), {})).toBe('Macroscopic fat');
      expect(subject(mass('none', { prior: 'stable' }), { size: 3 })).toBe('No benign features, 3 cm, stable ≥ 1 year');
      expect(subject(ct, { unenh: 25, size: 2.5, enh: 80, delayed: 40 })).toBe(
        'Adrenal CT: unenhanced 25 HU, 2.5 cm, enhanced 80 HU, delayed 40 HU, absolute washout 72.7%',
      );
      expect(subject(ct, { unenh: 30, size: 2.5, enh: 36, delayed: 31 })).toBe('Adrenal CT: unenhanced 30 HU, 2.5 cm, enhanced 36 HU, enhancement 6 HU');
      expect(subject(ct, { unenh: -5 })).toBe('Adrenal CT: unenhanced −5 HU');
      expect(subject(noUnenhanced, { size: 2.5, enh: 100, delayed: 70 })).toBe(
        'Enhanced and delayed CT: 2.5 cm, enhanced 100 HU, delayed 70 HU, relative washout 30.0%',
      );
    });

    test('the report line', () => {
      const report = (c: Choices, v: Values) => ok(run(c, v)).report;
      expect(report(mass('none', { prior: 'none', cancer: 'no' }), { size: 2.5 })).toBe(
        'ACR 2017 incidental adrenal mass (no benign features, 2.5 cm, no prior imaging, no cancer history): Consider adrenal CT now.',
      );
      expect(report(ct, { unenh: 25, size: 2.5, enh: 80, delayed: 40 })).toBe(
        'ACR 2017 incidental adrenal mass (adrenal CT: unenhanced 25 HU, 2.5 cm, enhanced 80 HU, delayed 40 HU, absolute washout 72.7%): Benign adenoma, no follow-up.',
      );
      expect(report(ct, { unenh: 35, size: 2.5, enh: 150, delayed: 60 })).toBe(
        `ACR 2017 incidental adrenal mass (adrenal CT: unenhanced 35 HU, 2.5 cm, enhanced 150 HU, delayed 60 HU, absolute washout 78.2%): Benign adenoma, no follow-up. ${AVID}`,
      );
    });

    test('notes qualify the advice (page only), from the footnotes and text', () => {
      const notes = (c: Choices, v: Values) => ok(run(c, v)).notes;
      expect(notes(mass('none', { cancer: 'no' }), { size: 5 })).toEqual([
        'To treat possible adrenal cortical carcinoma.',
        'Before biopsy or resection, consider biochemical tests of function and exclude pheochromocytoma.',
      ]);
      expect(notes(mass('none', { prior: 'none', cancer: 'yes' }), { size: 2 })).toEqual([
        'Isolated: no other metastatic disease.',
        'Central necrosis: biopsy or PET/CT may be considered.',
        'Indeterminate on adrenal CT: PET/CT or biopsy.',
        'Chemical-shift MRI may be considered instead of adrenal CT.',
      ]);
      expect(notes(ct, { unenh: 40, size: 2.5, enh: 100, delayed: 65 })).toEqual([
        'No cancer history: CT at 6–12 months or resection may be considered, depending on the clinical context.',
        'Cancer history: PET/CT or biopsy; the presumed diagnosis is metastasis.',
        'Before biopsy or resection, consider biochemical tests of function and exclude pheochromocytoma.',
      ]);
      expect(notes(mass('adenoma'), {})).toEqual([
        '≤ 10 HU unenhanced, or signal loss against the spleen on chemical-shift MRI: a lipid-rich adenoma, at any size.',
        'Consider biochemical tests of function.',
      ]);
    });

    test('no working lines; the headline is advice', () => {
      const out = ok(run(ct, { unenh: 25, size: 2.5, enh: 80, delayed: 40 }));
      expect(out.details).toEqual([]);
      expect(out.textHeadline).toBe(true);
      expect(out.exit).toBeUndefined();
    });
  });

  test('says what it is; the quick view links to its topic page (stage 3)', () => {
    expect(adrenal).toMatchObject({
      id: 'adrenal',
      implements: 'ACR Incidental Findings Committee white paper, 2017',
      citation: { short: 'Mayo-Smith et al., J Am Coll Radiol 2017' },
    });
    expect(adrenal.link).toBeUndefined();
  });

  test('the phase labels say 60–90 s and 15 min (owner, B1-adrenal-07)', () => {
    expect(fields.find((f) => f.key === 'enh')?.label).toBe('Enhanced (60–90 s)');
    expect(fields.find((f) => f.key === 'delayed')?.label).toBe('Delayed (15 min)');
  });

  describe('the flowchart', () => {
    const nodes = new Map(chart.nodes.map((n) => [n.id, n]));
    const ends = new Map(chart.ends.map((e) => [e.id, e]));
    const fieldKeys = new Set(fields.map((f) => f.key));

    test('is well formed: every next resolves, ids are unique, every node and end is reachable, no loops', () => {
      const ids = [...chart.nodes.map((n) => n.id), ...chart.ends.map((e) => e.id)];
      expect(new Set(ids).size).toBe(ids.length);
      const branchIds = chart.nodes.flatMap((n) => n.branches.map((b) => b.id));
      expect(new Set(branchIds).size).toBe(branchIds.length);
      const reached = new Set<string>();
      const visit = (id: string, path: string[]) => {
        expect(path, `loop at ${id}`).not.toContain(id);
        reached.add(id);
        const node = nodes.get(id);
        if (!node) {
          expect(ends.has(id), `${id} is neither a node nor an end`).toBe(true);
          return;
        }
        for (const b of node.branches) visit(b.next, [...path, id]);
      };
      visit(chart.start, []);
      expect([...reached].sort()).toEqual(ids.sort());
    });

    test('each node reads a field, or a value worked out from fields', () => {
      for (const n of chart.nodes) expect(fieldKeys.has(n.key) || n.key in DERIVED_KEYS, n.id).toBe(true);
      for (const inputs of Object.values(DERIVED_KEYS)) for (const k of inputs) expect(fieldKeys.has(k)).toBe(true);
    });

    test("a choice question has one branch per option of its field, and nothing else", () => {
      for (const n of chart.nodes) {
        const field = fields.find((f) => f.key === n.key);
        if (field?.kind !== 'choice') continue;
        expect(n.branches.map((b) => b.value).sort(), n.id).toEqual((field as ChoiceField).options.map((o) => o.value).sort());
        for (const b of n.branches) expect(b.range, b.id).toBeUndefined();
      }
    });

    test('a number question has exactly one branch for every value it can be asked about, edges included', () => {
      for (const n of chart.nodes.filter((n) => n.branches.some((b) => b.range))) {
        const bounds = n.branches.flatMap((b) => [b.range!.gt, b.range!.gte, b.range!.lt, b.range!.lte]).filter((x): x is number => x !== undefined);
        const lo = Math.min(...bounds) - 1;
        const hi = Math.max(...bounds) + 1;
        // size-small is asked only of 1 to < 4 cm; every other number question of any value.
        const domain = n.id === 'size-small' ? (v: number) => v >= 1 && v < 4 : () => true;
        const probes = [lo, hi, ...bounds.flatMap((b) => [b - 0.01, b, b + 0.01])].filter(domain);
        for (const v of probes) expect(n.branches.filter((b) => inFlowRange(v, b.range!)).length, `${n.id} at ${v}`).toBe(1);
      }
    });

    test('ends reached through a worked-out value have one way in, so the page can light the path from `at`', () => {
      const incoming = new Map<string, number>();
      for (const n of chart.nodes) for (const b of n.branches) incoming.set(b.next, (incoming.get(b.next) ?? 0) + 1);
      for (const n of chart.nodes.filter((n) => n.key in DERIVED_KEYS)) {
        for (const b of n.branches) expect(incoming.get(b.next), `${b.next}`).toBe(1);
      }
    });

    test("number ranges are the paper's edges, as worded", () => {
      const branch = (id: string) => chart.nodes.flatMap((n) => n.branches).find((b) => b.id === id)!;
      expect(branch('unenh-le10')).toMatchObject({ label: '≤ 10 HU', range: { lte: 10 } });
      expect(branch('unenh-gt10')).toMatchObject({ label: '> 10 HU', range: { gt: 10 } });
      expect(branch('rise-lt10').range).toEqual({ lt: 10 });
      expect(branch('apw-ge60')).toMatchObject({ label: '≥ 60%', range: { gte: 60 } });
      expect(branch('rpw-ge40')).toMatchObject({ label: '≥ 40%', range: { gte: 40 } });
      expect(branch('size-1-4')).toMatchObject({ label: '1 to < 4 cm', range: { gte: 1, lt: 4 } });
      expect(branch('size-ge4')).toMatchObject({ label: '≥ 4 cm', range: { gte: 4 } });
      expect(branch('size-small-1-2')).toMatchObject({ label: '1–2 cm', range: { gte: 1, lte: 2 } });
      expect(branch('size-small-2-4')).toMatchObject({ label: '> 2 to < 4 cm', range: { gt: 2, lt: 4 } });
    });

    // One input set per end, each walked by hand through Figure 1.
    const REACH: Record<string, [Choices, Values]> = {
      benign: [mass('calcified'), {}],
      adenoma: [mass('adenoma'), {}],
      small: [mass('none'), { size: 0.8 }],
      resect: [mass('none', { cancer: 'no' }), { size: 4.5 }],
      'large-cancer': [mass('none', { cancer: 'yes' }), { size: 4.5 }],
      stable: [mass('none', { prior: 'stable' }), { size: 2 }],
      growing: [mass('none', { prior: 'growing', cancer: 'no' }), { size: 2 }],
      'growing-cancer': [mass('none', { prior: 'growing', cancer: 'yes' }), { size: 2 }],
      'probably-benign': [mass('none', { prior: 'none', cancer: 'no' }), { size: 1.5 }],
      'adrenal-ct': [mass('none', { prior: 'none', cancer: 'no' }), { size: 3 }],
      'adrenal-ct-cancer': [mass('none', { prior: 'none', cancer: 'yes' }), { size: 3 }],
      'ct-adenoma': [ct, { unenh: 5 }],
      'ct-no-enhancement': [ct, { unenh: 30, size: 2.5, enh: 35, delayed: 32 }],
      'apw-adenoma': [ct, { unenh: 25, size: 2.5, enh: 80, delayed: 40 }],
      'apw-indeterminate': [ct, { unenh: 40, size: 2.5, enh: 100, delayed: 80 }],
      'rpw-adenoma': [noUnenhanced, { size: 2.5, enh: 100, delayed: 50 }],
      'rpw-indeterminate': [noUnenhanced, { size: 2.5, enh: 100, delayed: 80 }],
    };
    const HEADLINES: Record<string, string> = {
      benign: BENIGN,
      adenoma: ADENOMA,
      small: SMALL,
      resect: RESECT,
      'large-cancer': BIOPSY_OR_PET,
      stable: BENIGN,
      growing: GROWING,
      'growing-cancer': BIOPSY_OR_PET,
      'probably-benign': PROBABLY_BENIGN,
      'adrenal-ct': ADRENAL_CT_NOW,
      'adrenal-ct-cancer': ADRENAL_CT,
      'ct-adenoma': ADENOMA,
      'ct-no-enhancement': CYST,
      'apw-adenoma': ADENOMA,
      'apw-indeterminate': INDETERMINATE,
      'rpw-adenoma': ADENOMA,
      'rpw-indeterminate': INDETERMINATE,
    };

    test('every end is reachable and says what compute says there, with `at` naming it', () => {
      expect(Object.keys(REACH).sort()).toEqual(chart.ends.map((e) => e.id).sort());
      for (const end of chart.ends) {
        const [choices, values] = REACH[end.id]!;
        const out = ok(run(choices, values));
        expect(out.at, end.id).toEqual({ flow: chart.id, end: end.id });
        expect(out.headline, end.id).toBe(end.text);
        expect(end.text, end.id).toBe(HEADLINES[end.id]);
      }
    });

    // An independent walk of the drawn flowchart (choices, entered numbers, worked-out values):
    // for many inputs, compute ends where the drawing ends, or asks for the question it stops at.
    function walkDrawn(choices: Choices, values: Values): { end?: string; stop?: FlowNode } {
      const derived: Record<string, number | undefined> = adrenalDerived(values);
      let id = chart.start;
      for (;;) {
        if (ends.has(id)) return { end: id };
        const node = nodes.get(id)!;
        const isChoice = fields.find((f) => f.key === node.key)?.kind === 'choice';
        const v = isChoice ? choices[node.key] : fieldKeys.has(node.key) ? values[node.key] : derived[node.key];
        const b = node.branches.find((br) => (isChoice ? br.value === v : v !== undefined && typeof v === 'number' && inFlowRange(v, br.range!)));
        if (!b) return { stop: node };
        id = b.next;
      }
    }

    test('compute and the drawn flowchart agree on a grid of inputs', () => {
      let compared = 0;
      for (const study of ['mass', 'adrenal-ct', 'no-unenhanced']) {
        for (const features of ['fat', 'adenoma', 'none', undefined]) {
          for (const prior of ['none', 'stable', 'growing', undefined]) {
            for (const cancer of ['no', 'yes', undefined]) {
              for (const size of [0.5, 1, 2, 2.5, 3.99, 4, 7, undefined]) {
                for (const [unenh, enh, delayed] of [
                  [10, 60, 50],
                  [10.1, 60, 50],
                  [30, 39.9, 38],
                  [40, 100, 64],
                  [40, 100, 65],
                  [undefined, 100, 60],
                  [undefined, 100, 70],
                  [25, undefined, undefined],
                  [25, 80, undefined],
                ] as (number | undefined)[][]) {
                  const choices: Choices = { study, features, prior, cancer };
                  const applicable = (key: string, v: number | undefined) => {
                    const f = fields.find((x) => x.key === key)!;
                    return f.when && !f.when.study!.includes(study) ? undefined : v;
                  };
                  const values: Values = {
                    size: applicable('size', size),
                    unenh: applicable('unenh', unenh),
                    enh: applicable('enh', enh),
                    delayed: applicable('delayed', delayed),
                  };
                  const out = run(choices, values);
                  const drawn = walkDrawn(choices, values);
                  if (drawn.end) {
                    expect(out.status, JSON.stringify([choices, values])).toBe('ok');
                    if (out.status === 'ok') expect(out.at).toEqual({ flow: chart.id, end: drawn.end });
                  } else {
                    expect(out.status, JSON.stringify([choices, values])).toBe('incomplete');
                  }
                  compared++;
                }
              }
            }
          }
        }
      }
      expect(compared).toBeGreaterThan(1000);
    });
  });
});
