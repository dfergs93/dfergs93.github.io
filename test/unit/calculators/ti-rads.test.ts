import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { levelFor, tiRads, tiRadsPoints } from '../../../shared/calculators/ti-rads.ts';
import type { ChartBand, ChartRow, ChoiceField, Choices, FlowRange, Outcome, Values } from '../../../shared/calculators/types.ts';

// ACR TI-RADS 2017 (Tessler et al., J Am Coll Radiol 2017;14:587–595), Fig 1 (journal p589),
// with the stage 2 audit's fixes (docs/audit/batch-2.md, B2-ti-rads-02 to -07).

const run = (choices: Choices, values: Values = {}): Outcome => tiRads.compute(values, undefined, choices);
const ok = (out: Outcome) => {
  if (out.status !== 'ok') throw new Error(`expected advice, got ${out.status}: ${out.message}`);
  return out;
};
const headline = (choices: Choices, values: Values = {}) => ok(run(choices, values)).headline;

// The chart's points, typed again from Fig 1 (journal p589), so the module is checked against
// the chart and not against itself.
const FIG1: Record<string, Record<string, number>> = {
  comp: { cystic: 0, spongiform: 0, mixed: 1, solid: 2 },
  echo: { anechoic: 0, iso: 1, hypo: 2, very: 3 },
  shape: { wider: 0, taller: 3 },
  margin: { smooth: 0, ill: 0, lobulated: 2, ete: 3 },
  foci: { none: 0, macro: 1, rim: 2, punctate: 3 },
};

// The advice as the page words it (cell and band texts).
const NO_FNA = 'No FNA';
const FNA = 'FNA recommended';
const FOLLOW_TR3 = 'Ultrasound may be done at 1, 3 and 5 years';
const FOLLOW_TR4 = 'Ultrasound at 1, 2, 3 and 5 years';
const FOLLOW_TR5 = 'Ultrasound every year for up to 5 years';
const BELOW = 'No FNA or follow-up';

// Nodules by level, for the size tests.
const TR3: Choices = { comp: 'solid', echo: 'iso', shape: 'wider', margin: 'smooth', foci: 'none' }; // 2+1 = 3
const TR4: Choices = { comp: 'solid', echo: 'hypo', shape: 'wider', margin: 'smooth', foci: 'none' }; // 2+2 = 4
const TR5: Choices = { comp: 'solid', echo: 'hypo', shape: 'taller', margin: 'smooth', foci: 'none' }; // 2+2+3 = 7
const TR2: Choices = { comp: 'mixed', echo: 'iso', shape: 'wider', margin: 'smooth', foci: 'none' }; // 1+1 = 2
const TR1: Choices = { comp: 'cystic', echo: 'anechoic', shape: 'wider', margin: 'smooth', foci: 'none' }; // 0

/** Every choice of echogenic foci: None alone, or any non-empty set of the other three. */
const FOCI_SETS = ['none', 'macro', 'rim', 'punctate', 'macro,rim', 'macro,punctate', 'rim,punctate', 'macro,rim,punctate'];

/** Every valid nodule that isn't spongiform (anechoic only with a cystic composition). */
function* nodules(): Generator<Choices> {
  for (const comp of ['cystic', 'mixed', 'solid'])
    for (const echo of Object.keys(FIG1.echo!))
      for (const shape of Object.keys(FIG1.shape!))
        for (const margin of Object.keys(FIG1.margin!))
          for (const foci of FOCI_SETS) {
            if (echo === 'anechoic' && comp !== 'cystic') continue;
            yield { comp, echo, shape, margin, foci };
          }
}
const fig1Points = (c: Choices) =>
  FIG1.comp![c.comp!]! + FIG1.echo![c.echo!]! + FIG1.shape![c.shape!]! + FIG1.margin![c.margin!]! + c.foci!.split(',').reduce((s, f) => s + FIG1.foci![f]!, 0);
const fig1Level = (p: number) => (p === 0 ? 'TR1' : p <= 2 ? 'TR2' : p === 3 ? 'TR3' : p <= 6 ? 'TR4' : 'TR5');

describe('ACR TI-RADS 2017', () => {
  test('the fields: five feature categories as on the chart, then the size in cm', () => {
    const fields = tiRads.groups.flatMap((g) => g.fields);
    expect(fields.map((f) => [f.key, f.label])).toEqual([
      ['comp', 'Composition'],
      ['echo', 'Echogenicity'],
      ['shape', 'Shape'],
      ['margin', 'Margin'],
      ['foci', 'Echogenic foci'],
      ['size', 'Maximum diameter'],
    ]);
    for (const f of fields.slice(0, 5)) {
      const c = f as ChoiceField;
      expect(c.kind).toBe('choice');
      expect(c.options.map((o) => o.value).sort(), c.key).toEqual(Object.keys(FIG1[c.key]!).sort());
      expect(c.optional, c.key).toBeUndefined();
    }
    expect(fields[5]).toMatchObject({ unit: 'cm', hint: 'Largest of the three axes, halo included' });
  });

  test('echogenic foci: choose all that apply; None is chosen alone (B2-ti-rads-05; CONTRACT, proposed 3)', () => {
    const foci = tiRads.groups.flatMap((g) => g.fields).find((f) => f.key === 'foci') as unknown as { multiple?: true; options: readonly { value: string; alone?: true }[] };
    expect(foci.multiple).toBe(true);
    expect(foci.options.filter((o) => o.alone).map((o) => o.value)).toEqual(['none']);
  });

  describe('points and level (review focus 1)', () => {
    test('every valid combination adds up as on the chart, and its level is the chart’s', () => {
      let n = 0;
      for (const c of nodules()) {
        const p = fig1Points(c);
        expect(tiRadsPoints(c), JSON.stringify(c)).toBe(p);
        expect(ok(run(c, { size: 3 })).subject, JSON.stringify(c)).toMatch(new RegExp(`^${fig1Level(p)} `));
        n++;
      }
      // 3 compositions × 4 echogenicities × 2 shapes × 4 margins × 8 foci sets, less anechoic with mixed or solid.
      expect(n).toBe(3 * 4 * 2 * 4 * 8 - 2 * 1 * 2 * 4 * 8);
    });

    test('each level edge: 0 TR1, 2 TR2, 3 TR3, 4 and 6 TR4, 7 TR5; 1 is counted as TR2 (owner, B2-ti-rads-02)', () => {
      expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 17].map(levelFor)).toEqual(['TR1', 'TR2', 'TR2', 'TR3', 'TR4', 'TR4', 'TR4', 'TR5', 'TR5', 'TR5']);
      const at = (c: Choices) => ok(run(c, { size: 3 })).at;
      expect(at(TR1)).toEqual({ table: 'levels', row: 'tr1', column: 'advice' });
      expect(at({ ...TR1, foci: 'macro' })).toEqual({ table: 'levels', row: 'tr2', column: 'advice' }); // 1
      expect(at(TR2)).toEqual({ table: 'levels', row: 'tr2', column: 'advice' }); // 2
      expect(at(TR3)).toMatchObject({ row: 'tr3' }); // 3
      expect(at(TR4)).toMatchObject({ row: 'tr4' }); // 4
      expect(at({ ...TR4, margin: 'lobulated' })).toMatchObject({ row: 'tr4' }); // 6
      expect(at(TR5)).toMatchObject({ row: 'tr5' }); // 7
      expect(at({ comp: 'solid', echo: 'very', shape: 'taller', margin: 'ete', foci: 'macro,rim,punctate' })).toMatchObject({ row: 'tr5' }); // 17, the most
    });

    test('echogenic foci add: macrocalcifications with punctate foci is 4 (B2-ti-rads-05)', () => {
      const nodule = { comp: 'solid', echo: 'iso', shape: 'wider', margin: 'smooth' };
      expect(tiRadsPoints({ ...nodule, foci: 'macro,punctate' })).toBe(7);
      expect(tiRadsPoints({ ...nodule, foci: 'punctate,macro' })).toBe(7); // order doesn't matter
      expect(tiRadsPoints({ ...nodule, foci: 'rim,punctate' })).toBe(8);
      expect(tiRadsPoints({ ...nodule, foci: 'macro,rim,punctate' })).toBe(9);
    });

    test('spongiform is 0 points whatever else is chosen, or not chosen (B2-ti-rads-06)', () => {
      expect(tiRadsPoints({ comp: 'spongiform' })).toBe(0);
      expect(tiRadsPoints({ comp: 'spongiform', echo: 'very', shape: 'taller', margin: 'ete', foci: 'macro,rim,punctate' })).toBe(0);
      expect(tiRadsPoints({ comp: 'spongiform', echo: 'anechoic' })).toBe(0);
    });

    test('no total until every category is chosen and the combination is valid', () => {
      expect(tiRadsPoints({})).toBeUndefined();
      expect(tiRadsPoints({ ...TR4, foci: undefined })).toBeUndefined();
      expect(tiRadsPoints({ ...TR4, echo: 'anechoic' })).toBeUndefined();
    });
  });

  describe('sizes (Fig 1: at or above, in cm, as entered)', () => {
    test.each([
      ['TR3', TR3, [[1.49, BELOW, 'below'], [1.5, FOLLOW_TR3, 'follow'], [2.49, FOLLOW_TR3, 'follow'], [2.5, FNA, 'fna']]],
      ['TR4', TR4, [[0.99, BELOW, 'below'], [1, FOLLOW_TR4, 'follow'], [1.49, FOLLOW_TR4, 'follow'], [1.5, FNA, 'fna']]],
      ['TR5', TR5, [[0.49, BELOW, 'below'], [0.5, FOLLOW_TR5, 'follow'], [0.99, FOLLOW_TR5, 'follow'], [1, FNA, 'fna']]],
    ] as const)('%s: both sides of each edge', (level, choices, runs) => {
      for (const [size, text, band] of runs) {
        const out = ok(run(choices, { size }));
        expect(out.headline, `${level} ${size} cm`).toBe(text);
        expect(out.at, `${level} ${size} cm`).toEqual({ table: 'levels', row: level.toLowerCase(), column: 'advice', band });
      }
    });

    test('sizes are not rounded: 2.45 cm is under 2.5, 0.96 cm under 1 (no rounding rule in the paper)', () => {
      expect(headline(TR3, { size: 2.45 })).toBe(FOLLOW_TR3);
      expect(headline(TR3, { size: 1.46 })).toBe(BELOW);
      expect(headline(TR5, { size: 0.96 })).toBe(FOLLOW_TR5);
    });

    test('TR1 and TR2: no FNA at any size, and no size needed', () => {
      for (const c of [TR1, TR2]) {
        expect(headline(c)).toBe(NO_FNA);
        expect(headline(c, { size: 5 })).toBe(NO_FNA);
        expect(headline(c, { size: 0.3 })).toBe(NO_FNA);
      }
    });
  });

  describe("the audit's 32 runs of the old calculator (docs/audit/batch-2/cases/tirads.json)", () => {
    type Case = { id: string; inputs: Record<string, string> };
    const CASES: Case[] = JSON.parse(readFileSync('docs/audit/batch-2/cases/tirads.json', 'utf8')).cases;

    // The old form took points per category; these are the features that score them. A foci total
    // of 4 or 5 was two kinds of focus, which the old form couldn't take.
    const BY_POINTS: Record<string, Record<string, string>> = {
      composition_pts: { 0: 'cystic', 1: 'mixed', 2: 'solid' },
      echogenicity_pts: { 0: 'anechoic', 1: 'iso', 2: 'hypo', 3: 'very' },
      shape_pts: { 0: 'wider', 3: 'taller' },
      margin_pts: { 0: 'smooth', 2: 'lobulated', 3: 'ete' },
      echogenic_foci_pts: { 0: 'none', 1: 'macro', 2: 'rim', 3: 'punctate', 4: 'macro,punctate', 5: 'rim,punctate' },
    };
    const KEY: Record<string, string> = { composition_pts: 'comp', echogenicity_pts: 'echo', shape_pts: 'shape', margin_pts: 'margin', echogenic_foci_pts: 'foci' };
    // The nodule the case describes, where the old form couldn't enter it.
    const AS_MEANT: Record<string, Choices> = {
      'spongiform-adds-points': { comp: 'spongiform' },
      'foci-one-choice-only': { foci: 'macro,punctate' },
      'invalid-composition-value': { comp: 'five' },
    };
    const ANECHOIC = 'Anechoic is only for cystic or almost completely cystic nodules. Score a mixed or solid nodule’s solid part (hyperechoic or isoechoic if it can’t be determined).';

    // Each entry checked by eye against the case's expected text (tirads.results.md).
    const EXPECTED: Record<string, [string, string] | Outcome> = {
      'level-0pts-tr1': [NO_FNA, 'tr1'],
      'level-1pt-cystic-macrocalc': [NO_FNA, 'tr2'],
      'level-2pts-tr2': [NO_FNA, 'tr2'],
      'level-3pts-tr3': [FNA, 'tr3/fna'],
      'level-4pts-tr4': [FNA, 'tr4/fna'],
      'level-6pts-tr4': [FOLLOW_TR4, 'tr4/follow'],
      'level-7pts-tr5': [FNA, 'tr5/fna'],
      'level-14pts-tr5-small': [BELOW, 'tr5/below'],
      'tr2-large-no-fna': [NO_FNA, 'tr2'],
      'tr3-size-1-4': [BELOW, 'tr3/below'],
      'tr3-size-1-5': [FOLLOW_TR3, 'tr3/follow'],
      'tr3-size-2-4': [FOLLOW_TR3, 'tr3/follow'],
      'tr3-size-2-5': [FNA, 'tr3/fna'],
      'tr4-size-0-9': [BELOW, 'tr4/below'],
      'tr4-size-1-0': [FOLLOW_TR4, 'tr4/follow'],
      'tr4-size-1-4': [FOLLOW_TR4, 'tr4/follow'],
      'tr4-size-1-5': [FNA, 'tr4/fna'],
      'tr5-size-0-4': [BELOW, 'tr5/below'],
      'tr5-size-0-5': [FOLLOW_TR5, 'tr5/follow'],
      'tr5-size-0-9': [FOLLOW_TR5, 'tr5/follow'],
      'tr5-size-1-0': [FNA, 'tr5/fna'],
      'foci-macro-plus-punctate': [FNA, 'tr5/fna'],
      'foci-rim-plus-punctate': [FNA, 'tr5/fna'],
      'foci-one-choice-only': [FNA, 'tr5/fna'],
      'spongiform-adds-points': [NO_FNA, 'tr1'],
      'anechoic-with-solid': { status: 'invalid', message: ANECHOIC },
      'anechoic-with-mixed': { status: 'invalid', message: ANECHOIC },
      'invalid-size-blank': { status: 'incomplete', message: 'Still needed: maximum diameter.' },
      'invalid-size-zero': { status: 'invalid', message: 'Size must be greater than 0 cm.' },
      'invalid-size-negative': { status: 'invalid', message: 'Size must be greater than 0 cm.' },
      'invalid-size-text': { status: 'incomplete', message: 'Still needed: maximum diameter.' },
      'invalid-composition-value': { status: 'incomplete', message: 'Still needed: composition.' },
    };

    test('each case gives the paper’s answer (B2-ti-rads-02 to -07)', () => {
      expect(CASES).toHaveLength(32);
      expect(Object.keys(EXPECTED).sort()).toEqual(CASES.map((c) => c.id).sort());
      for (const c of CASES) {
        const choices: Record<string, string> = {};
        for (const [k, v] of Object.entries(c.inputs)) if (KEY[k]) choices[KEY[k]!] = BY_POINTS[k]![v] ?? 'unknown';
        Object.assign(choices, AS_MEANT[c.id]);
        const text = c.inputs.size_cm!.trim();
        const size = text === '' || !Number.isFinite(Number(text)) ? undefined : Number(text);
        const out = run(choices, { size });
        const want = EXPECTED[c.id]!;
        if (!Array.isArray(want)) {
          expect(out, c.id).toEqual(want);
          continue;
        }
        const [row, band] = want[1].split('/');
        expect(ok(out).headline, c.id).toBe(want[0]);
        expect(ok(out).at, c.id).toEqual({ table: 'levels', row, column: 'advice', ...(band ? { band } : {}) });
      }
    });

    // The old calculator's decisions, transcribed from guideline_calculators.js (tirads_calculator);
    // the audit ruled its point bands and size cut-offs correct (B2-ti-rads-02, -03).
    const oldDecision = (total: number, cm: number) => {
      const level = total === 0 ? 'TR1' : total <= 2 ? 'TR2' : total === 3 ? 'TR3' : total <= 6 ? 'TR4' : 'TR5';
      if (level === 'TR1' || level === 'TR2') return 'no-fna';
      const [follow, fna] = level === 'TR3' ? [1.5, 2.5] : level === 'TR4' ? [1.0, 1.5] : [0.5, 1.0];
      return cm < follow ? 'below' : cm < fna ? 'follow' : 'fna';
    };
    const decision = (out: Outcome) => {
      const at = ok(out).at as { band?: string };
      return at.band ?? 'no-fna';
    };

    test('parity with the old calculator on every point total it could reach (0 to 14) and sizes 0.1 to 5.0 cm', () => {
      const byTotal = new Map<number, Choices>();
      for (const c of nodules()) if (!c.foci!.includes(',') && !byTotal.has(fig1Points(c))) byTotal.set(fig1Points(c), c);
      for (let total = 0; total <= 14; total++) {
        const c = byTotal.get(total)!;
        expect(c, `a nodule scoring ${total}`).toBeDefined();
        for (let tenths = 1; tenths <= 50; tenths++) {
          const cm = tenths / 10;
          expect(decision(run(c, { size: cm })), `${total} points, ${cm} cm`).toBe(oldDecision(total, cm));
        }
      }
    });
  });

  describe('invalid and missing entries', () => {
    test('what is still needed, in the chart’s order', () => {
      expect(run({})).toEqual({ status: 'incomplete', message: 'Still needed: composition, echogenicity, shape, margin, echogenic foci.' });
      expect(run({ comp: 'solid', margin: 'smooth' })).toEqual({ status: 'incomplete', message: 'Still needed: echogenicity, shape, echogenic foci.' });
      expect(run({ ...TR4, foci: undefined })).toEqual({ status: 'incomplete', message: 'Still needed: echogenic foci.' });
      expect(run(TR4)).toEqual({ status: 'incomplete', message: 'Still needed: maximum diameter.' });
    });

    test('values that are not options count as not chosen (an address may carry anything)', () => {
      expect(run({ ...TR4, comp: 'nodular' }, { size: 2 })).toEqual({ status: 'incomplete', message: 'Still needed: composition.' });
      expect(run({ ...TR4, foci: 'sparkles' }, { size: 2 })).toEqual({ status: 'incomplete', message: 'Still needed: echogenic foci.' });
      // Unknown members of a foci list are ignored; known ones still count.
      expect(headline({ ...TR4, foci: 'punctate,sparkles' }, { size: 2 })).toBe(FNA);
      expect(ok(run({ ...TR4, foci: 'punctate,sparkles' }, { size: 2 })).subject).toBe('TR5 highly suspicious, 7 points, 2 cm');
    });

    test('None with another kind of focus counts the other (an address may carry both)', () => {
      expect(tiRadsPoints({ ...TR4, foci: 'none,macro' })).toBe(5);
      expect(ok(run({ ...TR4, foci: 'none,macro' }, { size: 2 })).report).toBe(
        'ACR TI-RADS 2017 (2 cm; solid or almost completely solid 2, hypoechoic 2, wider-than-tall 0, smooth margin 0, macrocalcifications 1): TR4, 5 points. FNA recommended.',
      );
    });

    test('anechoic only with a cystic or almost completely cystic nodule (B2-ti-rads-06)', () => {
      for (const comp of ['mixed', 'solid']) {
        const out = run({ ...TR1, comp }, { size: 3 });
        expect(out.status, comp).toBe('invalid');
      }
      expect(headline({ ...TR1, comp: 'cystic' }, { size: 3 })).toBe(NO_FNA);
    });

    test('a blank, zero, negative or absurd size is refused, never read as small (B2-ti-rads-07)', () => {
      expect(run(TR4, {})).toEqual({ status: 'incomplete', message: 'Still needed: maximum diameter.' });
      expect(run(TR4, { size: 0 })).toEqual({ status: 'invalid', message: 'Size must be greater than 0 cm.' });
      expect(run(TR4, { size: -1 })).toEqual({ status: 'invalid', message: 'Size must be greater than 0 cm.' });
      expect(run(TR4, { size: 15 })).toEqual({ status: 'invalid', message: 'Enter the size in centimetres (e.g. 1.5, not 15).' });
      expect(run(TR4, { size: 25 })).toEqual({ status: 'invalid', message: 'Enter the size in centimetres (e.g. 2.5, not 25).' });
      expect(run(TR4, { size: 10.3 })).toEqual({ status: 'invalid', message: 'Enter the size in centimetres (e.g. 1.03, not 10.3).' });
      expect(headline(TR4, { size: 10 })).toBe(FNA);
      expect(run(TR4, { size: 10.1 }).status).toBe('invalid');
    });

    test('a bad size is refused first, even where the level needs none', () => {
      expect(run(TR1, { size: 0 })).toEqual({ status: 'invalid', message: 'Size must be greater than 0 cm.' });
      expect(run({ comp: 'spongiform' }, { size: -2 })).toEqual({ status: 'invalid', message: 'Size must be greater than 0 cm.' });
      expect(run({}, { size: 30 }).status).toBe('invalid');
    });
  });

  describe('the advice and its notes', () => {
    const notes = (c: Choices, v: Values = {}) => ok(run(c, v)).notes ?? [];
    const AFTER_FNA = 'Follow-up after FNA isn’t addressed by TI-RADS; repeat biopsy is typically guided by the advice for the cytology result (Bethesda).';
    const STOP = 'Imaging can stop at 5 years if the size hasn’t changed. Significant growth while still under the FNA size at 5 years: continued follow-up is probably warranted.';
    const RISES = 'If the level rises on follow-up, the next scan is in 1 year, whatever the first level.';
    const MICRO_FNA = 'TR5 at 5–9 mm: FNA may be appropriate in some circumstances, by shared decision between the referring physician and the patient.';
    const MICRO_REPORT = 'Report whether it can be measured reproducibly, and whether it abuts the trachea or lies next to the tracheoesophageal groove.';
    const NO_FOLLOW_SIZES = 'TI-RADS sets follow-up sizes and intervals for TR3 to TR5 only.';

    test('at or above the FNA size: FNA, and no follow-up schedule (B2-ti-rads-04)', () => {
      for (const [c, size] of [[TR3, 2.5], [TR4, 1.5], [TR5, 1]] as const) {
        const out = ok(run(c, { size }));
        expect(out.headline).toBe(FNA);
        expect(out.notes).toEqual([AFTER_FNA]);
        expect(out.report).not.toMatch(/years/);
      }
    });

    test('follow-up: the level’s interval; TR5 every year for up to 5 years (B2-ti-rads-04, -09)', () => {
      expect(notes(TR3, { size: 2 })).toEqual([STOP, RISES]);
      expect(notes(TR4, { size: 1.2 })).toEqual([STOP, RISES]);
      expect(headline(TR5, { size: 0.7 })).toBe(FOLLOW_TR5);
    });

    test('TR5 at 5–9 mm: FNA may be appropriate by shared decision, and what to report (B2-ti-rads-04, -15)', () => {
      expect(notes(TR5, { size: 0.5 })).toEqual([MICRO_FNA, MICRO_REPORT, STOP, RISES]);
      expect(ok(run(TR5, { size: 0.9 })).note).toBe(MICRO_FNA);
      expect(notes(TR5, { size: 0.4 })).toEqual([]);
      expect(notes(TR5, { size: 1 })).toEqual([AFTER_FNA]);
    });

    test('below the follow-up size: neither, with no notes', () => {
      expect(ok(run(TR3, { size: 1 }))).toMatchObject({ headline: BELOW, notes: [] });
    });

    test('TR1 and TR2: no FNA; follow-up is set for TR3 to TR5 only', () => {
      expect(notes(TR1)).toEqual([NO_FOLLOW_SIZES]);
      expect(notes(TR2)).toEqual([NO_FOLLOW_SIZES]);
      expect(ok(run(TR2)).note).toBeUndefined();
    });

    test('1 point: not on the chart, counted as TR2 (owner, B2-ti-rads-02)', () => {
      const one = { ...TR1, foci: 'macro' };
      const out = ok(run(one));
      expect(out.headline).toBe(NO_FNA);
      expect(out.subject).toBe('TR2 not suspicious, 1 point');
      expect(out.notes).toEqual(['1 point isn’t on the chart: counted here as TR2. No FNA either way.', NO_FOLLOW_SIZES]);
      expect(out.report).toBe(
        'ACR TI-RADS 2017 (cystic or almost completely cystic 0, anechoic 0, wider-than-tall 0, smooth margin 0, macrocalcifications 1): TR2, 1 point (not on the chart; counted as TR2). No FNA.',
      );
      expect(ok(run({ ...TR1, echo: 'iso' })).subject).toBe('TR2 not suspicious, 1 point');
    });

    test('spongiform: TR1 whatever else is chosen, with the prompt to reconsider (B2-ti-rads-06)', () => {
      const out = ok(run({ comp: 'spongiform', echo: 'hypo', shape: 'wider', margin: 'smooth', foci: 'punctate' }, { size: 2 }));
      expect(out).toMatchObject({ headline: NO_FNA, subject: 'TR1 benign, 0 points, 2 cm', at: { table: 'levels', row: 'tr1', column: 'advice' } });
      expect(out.notes).toEqual([
        'Spongiform: no points from the other categories.',
        'Spongiform needs mostly (over 50%) small cystic spaces, not a few scattered ones in an otherwise solid nodule.',
        'If the margin is irregular or the echogenic foci look suspicious, reconsider spongiform.',
        NO_FOLLOW_SIZES,
      ]);
      expect(out.report).toBe('ACR TI-RADS 2017 (2 cm; spongiform, no other points added): TR1, 0 points. No FNA.');
      expect(headline({ comp: 'spongiform' })).toBe(NO_FNA);
    });

    test('the subject says the level, the points and the size, so a wrong tap shows', () => {
      expect(ok(run(TR4, { size: 1.2 })).subject).toBe('TR4 moderately suspicious, 4 points, 1.2 cm');
      expect(ok(run(TR2)).subject).toBe('TR2 not suspicious, 2 points');
      expect(ok(run(TR2, { size: 3 })).subject).toBe('TR2 not suspicious, 2 points, 3 cm');
    });

    test('the report line lists each feature with its points (the old page’s example, B2-ti-rads-31)', () => {
      const example = { comp: 'solid', echo: 'hypo', shape: 'wider', margin: 'lobulated', foci: 'punctate' };
      expect(ok(run(example, { size: 1.8 })).report).toBe(
        'ACR TI-RADS 2017 (1.8 cm; solid or almost completely solid 2, hypoechoic 2, wider-than-tall 0, lobulated or irregular margin 2, punctate echogenic foci 3): TR5, 9 points. FNA recommended.',
      );
      expect(ok(run({ ...TR4, foci: 'macro,punctate' }, { size: 1.2 })).report).toBe(
        'ACR TI-RADS 2017 (1.2 cm; solid or almost completely solid 2, hypoechoic 2, wider-than-tall 0, smooth margin 0, macrocalcifications 1, punctate echogenic foci 3): TR5, 8 points. FNA recommended.',
      );
      expect(ok(run(TR2)).report).toBe(
        'ACR TI-RADS 2017 (mixed cystic and solid 1, hyperechoic or isoechoic 1, wider-than-tall 0, smooth margin 0, no echogenic foci other than large comet-tail artifacts 0): TR2, 2 points. No FNA.',
      );
    });

    test('no working lines; sentences as headlines', () => {
      const out = ok(run(TR4, { size: 1.2 }));
      expect(out.details).toEqual([]);
      expect(out.textHeadline).toBe(true);
    });
  });

  test('says what it is; the quick view links to its topic page (stage 3)', () => {
    expect(tiRads).toMatchObject({ id: 'ti-rads', implements: 'ACR TI-RADS 2017', citation: { short: 'Tessler et al., JACR 2017' } });
    expect(tiRads.citation.full).toContain('J Am Coll Radiol 2017;14:587–595');
    expect(tiRads.link).toBeUndefined();
  });

  test('derive gives the point total the chart’s rows read (CONTRACT, proposed 1)', () => {
    expect(tiRads.derive!({}, {})).toEqual({});
    expect(tiRads.derive!({}, TR4)).toEqual({ points: 4 });
    expect(tiRads.derive!({}, { comp: 'spongiform' })).toEqual({ points: 0 });
    expect(tiRads.derive!({}, { ...TR4, echo: 'anechoic' })).toEqual({});
  });

  describe('the chart (review focus 1)', () => {
    const chart = tiRads.chart!;
    if (chart.kind !== 'tables') throw new Error('TI-RADS is a table chart');
    const table = chart.tables[0]!;
    // CONTRACT (proposed 1 and 2): rows carry a range over a number, bands a range in cm.
    type Row = ChartRow & { range: FlowRange & { key: string } };
    type Band = ChartBand & { range: FlowRange };
    const rows = table.rows as readonly Row[];
    const within = (x: number, r: FlowRange) =>
      (r.gt === undefined || x > r.gt) && (r.gte === undefined || x >= r.gte) && (r.lt === undefined || x < r.lt) && (r.lte === undefined || x <= r.lte);

    test('one table of the five levels, one column, sized by the band field', () => {
      expect(chart.tables).toHaveLength(1);
      expect(table).toMatchObject({ id: 'levels', when: {}, bandKey: 'size' });
      expect(table.sizeKey).toBeUndefined();
      expect(table.columns.map((c) => c.id)).toEqual(['advice']);
      expect(rows.map((r) => [r.id, r.label])).toEqual([
        ['tr1', 'TR1 Benign (0 points)'],
        ['tr2', 'TR2 Not suspicious (2 points)'],
        ['tr3', 'TR3 Mildly suspicious (3 points)'],
        ['tr4', 'TR4 Moderately suspicious (4 to 6 points)'],
        ['tr5', 'TR5 Highly suspicious (7 points or more)'],
      ]);
    });

    test('every point total from 0 to 17 falls in exactly one row, the level’s', () => {
      for (const r of rows) expect(r.range.key).toBe('points');
      for (let p = 0; p <= 17; p++) {
        const hits = rows.filter((r) => within(p, r.range)).map((r) => r.id);
        expect(hits, `${p} points`).toEqual([levelFor(p).toLowerCase()]);
      }
    });

    test('each level’s bands cover every size once, edges as the chart words them (≥)', () => {
      for (const r of rows.slice(2)) {
        const bands = r.cells[0]!.bands as readonly Band[];
        for (const cm of [0.01, 0.49, 0.5, 0.99, 1, 1.49, 1.5, 2.49, 2.5, 10]) {
          expect(bands.filter((b) => within(cm, b.range)).length, `${r.id} ${cm} cm`).toBe(1);
        }
      }
    });

    test('every cell and band is reachable and says what compute says there', () => {
      const all = [...nodules(), { comp: 'spongiform' }];
      let checked = 0;
      for (const r of rows) {
        const nodule = all.find((c) => within(tiRadsPoints(c)!, r.range))!;
        expect(nodule, r.id).toBeDefined();
        const cell = r.cells[0]!;
        if (!cell.bands) {
          const out = ok(run(nodule));
          expect(out.headline, r.id).toBe(cell.text);
          expect(out.at).toEqual({ table: 'levels', row: r.id, column: 'advice' });
          checked++;
          continue;
        }
        for (const b of cell.bands as readonly Band[]) {
          const size = b.range.gte ?? b.range.lt! - 0.1;
          const out = ok(run(nodule, { size }));
          expect(out.headline, `${r.id}|${b.id}`).toBe(b.text);
          expect(out.at).toEqual({ table: 'levels', row: r.id, column: 'advice', band: b.id });
          checked++;
        }
      }
      // TR1 and TR2 one cell each; TR3 to TR5 three bands each.
      expect(checked).toBe(2 + 3 * 3);
    });

    test('band labels as the chart words them, with its asterisk on TR5’s follow-up size', () => {
      const labels = rows.slice(2).map((r) => r.cells[0]!.bands!.map((b) => b.label));
      expect(labels).toEqual([
        ['≥ 2.5 cm', '1.5 to < 2.5 cm', '< 1.5 cm'],
        ['≥ 1.5 cm', '1 to < 1.5 cm', '< 1 cm'],
        ['≥ 1 cm', '0.5 to < 1 cm*', '< 0.5 cm'],
      ]);
    });
  });
});
