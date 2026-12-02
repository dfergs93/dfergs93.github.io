import { describe, expect, test } from 'vitest';
import { inRange, lungRads } from '../../../shared/calculators/lung-rads.ts';
import type { ChartFlow, Choices, FlowBranch, FlowRange, Outcome, Values } from '../../../shared/calculators/types.ts';

const run = (choices: Choices, values: Values = {}): Outcome => lungRads.compute(values, undefined, choices);
const ok = (out: Outcome) => {
  if (out.status !== 'ok') throw new Error(`expected advice, got ${out.status}: ${out.message}`);
  return out;
};
const headline = (choices: Choices, values: Values = {}) => ok(run(choices, values)).headline;
const end = (choices: Choices, values: Values = {}) => {
  const at = ok(run(choices, values)).at;
  if (!at || !('flow' in at)) throw new Error('expected a flow end');
  return at.end;
};

// The ends: the management column of the BC Lung Screening Protocol v2.0 table (BC Cancer
// Lung Screening Program Standards and Protocols, April 2026, p15), as the page words it.
const C1 = 'Category 1: return to screening in 2 years';
const C2 = 'Category 2: return to screening in 1 year';
const C3 = 'Category 3: repeat LDCT in 3 months';
const C4 = 'Category 4: diagnostic referral, arranged by the program';
const C5 = 'Category 5: diagnostic referral, arranged by the program';
const NO_ROW = 'Not graded by the protocol’s table';

const base = (finding: string): Choices => ({ exam: 'baseline', finding });
const follow = (change: string, type?: string): Choices => ({ exam: 'follow-up', change, ...(type ? { type } : {}) });

const chart = lungRads.chart as ChartFlow;
const fields = lungRads.groups.flatMap((g) => g.fields);

describe('BC Lung Screening Protocol v2.0', () => {
  describe("the table's rows, worked by hand (p15)", () => {
    test('baseline: findings named in the table', () => {
      expect(headline(base('none'))).toBe(C1);
      expect(headline(base('calcified'))).toBe(C1);
      expect(headline(base('perifissural'), { size: 8 })).toBe(C1);
      expect(headline(base('perifissural'), { size: 10 })).toBe(C2);
      expect(headline(base('fat'))).toBe(C2);
      expect(headline(base('ground-glass'), { size: 8 })).toBe(C2);
      expect(headline(base('ground-glass'), { size: 12 })).toBe(C3);
      expect(headline(base('inflammatory'))).toBe(C3);
      expect(headline(base('multilocular'))).toBe(C4);
      expect(headline(base('cat5'))).toBe(C5);
    });

    test('baseline: solid and part-solid nodules by the PanCan risk score', () => {
      expect(headline(base('solid'), { risk: 0.8 })).toBe(C1);
      expect(headline(base('solid'), { risk: 2.4 })).toBe(C2);
      expect(headline(base('solid'), { risk: 12 })).toBe(C3);
      expect(headline(base('solid'), { risk: 45 })).toBe(C4);
    });

    test('baseline: a perifissural nodule over 10 mm has no perifissural row, so its score grades it', () => {
      expect(run(base('perifissural'), { size: 12 })).toEqual({ status: 'incomplete', message: 'Still needed: nodule risk score.' });
      expect(headline(base('perifissural'), { size: 12, risk: 3 })).toBe(C2);
      expect(headline(base('perifissural'), { size: 12, risk: 31 })).toBe(C4);
      // Under 10 mm the score is not needed.
      expect(headline(base('perifissural'), { size: 8, risk: 40 })).toBe(C1);
    });

    test('baseline: a cystic nodule follows the score rows that name cystic nodules', () => {
      expect(headline(base('cystic'), { risk: 1 })).toBe(C1);
      expect(headline(base('cystic'), { risk: 3 })).toBe(C2);
      expect(headline(base('cystic'), { risk: 30 })).toBe(C4);
      // The category 3 score row names solid, part-solid and ground-glass nodules only.
      expect(headline(base('cystic'), { risk: 10 })).toBe(NO_ROW);
    });

    test('follow-up: findings named in the table, and stable prevalent nodules (§5.2)', () => {
      expect(headline(follow('none'))).toBe(C1);
      expect(headline(follow('calcified'))).toBe(C1);
      expect(headline(follow('perifissural'))).toBe(C1);
      expect(headline(follow('stable'))).toBe(C2);
      expect(headline(follow('cat5'))).toBe(C5);
    });

    test('follow-up: existing nodules by volume doubling time', () => {
      expect(headline(follow('growing'), { vdt: 300 })).toBe(C4);
      expect(headline(follow('growing'), { vdt: 500 })).toBe(C3);
      expect(headline(follow('growing'), { vdt: 700 })).toBe(C2);
    });

    test('follow-up: new nodules by type and volume (B1-lung-rads-07, -16)', () => {
      expect(headline(follow('new', 'solid'), { vol: 20 })).toBe(C2);
      expect(headline(follow('new', 'solid'), { vol: 100 })).toBe(C3);
      expect(headline(follow('new', 'solid'), { vol: 300 })).toBe(C4);
      expect(headline(follow('new', 'cystic'), { part: 20 })).toBe(C2);
      expect(headline(follow('new', 'cystic'), { part: 100 })).toBe(C3);
      expect(headline(follow('new', 'part-solid'), { part: 20 })).toBe(C2);
      expect(headline(follow('new', 'part-solid'), { part: 60 })).toBe(C3);
      expect(headline(follow('new', 'part-solid'), { part: 300 })).toBe(C4);
      expect(headline(follow('new', 'ground-glass'), { vol: 300 })).toBe(C2);
      expect(headline(follow('new', 'ground-glass'), { vol: 600 })).toBe(C3);
      expect(headline(follow('new', 'ggn-solid'), { part: 20 })).toBe(C2);
    });

    test("the table's holes end at 'not graded', with no report line", () => {
      for (const [choices, values] of [
        [follow('new', 'part-solid'), { part: 150 }],
        [follow('new', 'cystic'), { part: 300 }],
        [follow('new', 'ground-glass'), { vol: 524 }],
        [follow('new', 'ggn-solid'), { part: 40 }],
        [base('cystic'), { risk: 10 }],
      ] as [Choices, Values][]) {
        const out = ok(run(choices, values));
        expect(out.headline).toBe(NO_ROW);
        expect(out.report).toBeUndefined();
        expect(out.notes).toHaveLength(1);
      }
    });

    test('a new ground-glass nodule just under 10 mm (524 mm³) is category 2; the old page gave 4B (B1-lung-rads-07)', () => {
      expect(headline(follow('new', 'ground-glass'), { vol: 523 })).toBe(C2);
    });
  });

  describe('every threshold edge, both sides', () => {
    const cases: [string, Choices, Values, string][] = [
      ['risk 1.49 / 1.5', base('solid'), { risk: 1.49 }, C1],
      ['', base('solid'), { risk: 1.5 }, C2],
      ['risk 4.99 / 5', base('solid'), { risk: 4.99 }, C2],
      ['', base('solid'), { risk: 5 }, C3],
      ['risk 29.99 / 30', base('solid'), { risk: 29.99 }, C3],
      ['', base('solid'), { risk: 30 }, C4],
      ['risk 0 and 100', base('solid'), { risk: 0 }, C1],
      ['', base('solid'), { risk: 100 }, C4],
      ['cystic 4.99 / 5 / 29.99 / 30', base('cystic'), { risk: 4.99 }, C2],
      ['', base('cystic'), { risk: 5 }, NO_ROW],
      ['', base('cystic'), { risk: 29.99 }, NO_ROW],
      ['', base('cystic'), { risk: 30 }, C4],
      ['perifissural 9.9 / 10 / 10.1', base('perifissural'), { size: 9.9 }, C1],
      ['', base('perifissural'), { size: 10 }, C2],
      ['', base('perifissural'), { size: 10.1, risk: 1 }, C1],
      ['ground glass 9.9 / 10', base('ground-glass'), { size: 9.9 }, C2],
      ['', base('ground-glass'), { size: 10 }, C3],
      ['new solid 33.9 / 34', follow('new', 'solid'), { vol: 33.9 }, C2],
      ['', follow('new', 'solid'), { vol: 34 }, C3],
      ['new solid 267.9 / 268', follow('new', 'solid'), { vol: 267.9 }, C3],
      ['', follow('new', 'solid'), { vol: 268 }, C4],
      ['new cystic 33.9 / 34 / 267.9 / 268', follow('new', 'cystic'), { part: 33.9 }, C2],
      ['', follow('new', 'cystic'), { part: 34 }, C3],
      ['', follow('new', 'cystic'), { part: 267.9 }, C3],
      ['', follow('new', 'cystic'), { part: 268 }, NO_ROW],
      ['new part solid 33.9 / 34', follow('new', 'part-solid'), { part: 33.9 }, C2],
      ['', follow('new', 'part-solid'), { part: 34 }, C3],
      ['new part solid 112.9 / 113', follow('new', 'part-solid'), { part: 112.9 }, C3],
      ['', follow('new', 'part-solid'), { part: 113 }, NO_ROW],
      ['new part solid 268 / 268.1', follow('new', 'part-solid'), { part: 268 }, NO_ROW],
      ['', follow('new', 'part-solid'), { part: 268.1 }, C4],
      ['new ground glass 523.9 / 524 / 524.1', follow('new', 'ground-glass'), { vol: 523.9 }, C2],
      ['', follow('new', 'ground-glass'), { vol: 524 }, NO_ROW],
      ['', follow('new', 'ground-glass'), { vol: 524.1 }, C3],
      ['solid part in ground glass 34 / 34.1', follow('new', 'ggn-solid'), { part: 34 }, C2],
      ['', follow('new', 'ggn-solid'), { part: 34.1 }, NO_ROW],
      ['doubling 399.9 / 400', follow('growing'), { vdt: 399.9 }, C4],
      ['', follow('growing'), { vdt: 400 }, C3],
      ['doubling 600 / 600.1', follow('growing'), { vdt: 600 }, C3],
      ['', follow('growing'), { vdt: 600.1 }, C2],
    ];
    test.each(cases)('%s', (_name, choices, values, expected) => {
      expect(headline(choices, values)).toBe(expected);
    });
  });

  describe('what is still needed, and what is refused', () => {
    test('one question at a time, along the path', () => {
      expect(run({})).toEqual({ status: 'incomplete', message: 'Still needed: screen.' });
      expect(run({ exam: 'baseline' })).toEqual({ status: 'incomplete', message: 'Still needed: most suspicious finding.' });
      expect(run(base('solid'))).toEqual({ status: 'incomplete', message: 'Still needed: nodule risk score.' });
      expect(run(base('ground-glass'))).toEqual({ status: 'incomplete', message: 'Still needed: average diameter.' });
      expect(run({ exam: 'follow-up' })).toEqual({ status: 'incomplete', message: 'Still needed: most suspicious finding.' });
      expect(run(follow('new'))).toEqual({ status: 'incomplete', message: 'Still needed: new finding.' });
      expect(run(follow('new', 'solid'))).toEqual({ status: 'incomplete', message: 'Still needed: volume.' });
      expect(run(follow('new', 'part-solid'))).toEqual({ status: 'incomplete', message: 'Still needed: solid part volume.' });
      expect(run(follow('growing'))).toEqual({ status: 'incomplete', message: 'Still needed: doubling time.' });
    });

    test('unknown choices count as unchosen (an address may carry anything)', () => {
      expect(run({ exam: 'annual' })).toEqual({ status: 'incomplete', message: 'Still needed: screen.' });
      expect(run({ exam: 'baseline', finding: 'nodular' }, { risk: 3 })).toEqual({ status: 'incomplete', message: 'Still needed: most suspicious finding.' });
      expect(run({ exam: 'follow-up', change: 'new', type: 'solid-ish' }, { vol: 50 })).toEqual({ status: 'incomplete', message: 'Still needed: new finding.' });
    });

    test('a field for the other screen is ignored', () => {
      expect(headline({ exam: 'baseline', finding: 'solid', change: 'cat5' }, { risk: 2, vdt: 100 })).toBe(C2);
      expect(headline({ exam: 'follow-up', change: 'stable', finding: 'cat5' }, { risk: 50 })).toBe(C2);
    });

    test('blank, zero, negative and absurd numbers', () => {
      expect(run(base('solid'), { risk: -1 })).toEqual({ status: 'invalid', message: 'Nodule risk score must be 0 to 100%.' });
      expect(run(base('solid'), { risk: 150 })).toEqual({ status: 'invalid', message: 'Nodule risk score must be 0 to 100%.' });
      expect(run(base('ground-glass'), { size: 0 })).toEqual({ status: 'invalid', message: 'Size must be greater than 0 mm.' });
      expect(run(base('ground-glass'), { size: -4 })).toEqual({ status: 'invalid', message: 'Size must be greater than 0 mm.' });
      expect(run(follow('new', 'solid'), { vol: 0 })).toEqual({ status: 'invalid', message: 'Volume must be greater than 0 mm³.' });
      expect(run(follow('new', 'part-solid'), { part: -10 })).toEqual({ status: 'invalid', message: 'Solid part volume must be greater than 0 mm³.' });
      expect(run(follow('growing'), { vdt: 0 })).toEqual({
        status: 'invalid',
        message: 'Doubling time must be greater than 0 days. Not growing: choose “Existing nodule, stable”.',
      });
      expect(run(follow('growing'), { vdt: -200 }).status).toBe('invalid');
    });

    test('a diameter typed in centimetres is refused', () => {
      expect(run(base('ground-glass'), { size: 0.8 })).toEqual({ status: 'invalid', message: 'Enter the size in millimetres (e.g. 8, not 0.8).' });
      expect(run(base('perifissural'), { size: 1.2 })).toEqual({ status: 'invalid', message: 'Enter the size in millimetres (e.g. 12, not 1.2).' });
      expect(headline(base('ground-glass'), { size: 3.5 })).toBe(C2);
    });
  });

  describe('notes', () => {
    const notes = (choices: Choices, values: Values = {}) => ok(run(choices, values)).notes ?? [];
    const REVIEW = 'Under 15 mm (1767 mm³) average diameter: the MI lead or designate reviews it before it is signed off as category 4.';
    const INFECTION = 'Over 524 mm³, or in a cluster, a new nodule may be inflammation or infection: consider follow-up in 2 to 3 months before biopsy.';
    const CAD = 'Confirm there is no solid part with the part-solid CAD.';

    test('category 4: the MI lead reviews nodules under 15 mm before sign-off', () => {
      expect(notes(base('solid'), { risk: 40 })).toEqual([REVIEW]);
      expect(notes(base('multilocular'))).toEqual([REVIEW]);
      expect(notes(follow('growing'), { vdt: 200 })).toEqual([REVIEW]);
    });
    test('new nodules on the rows marked e: maybe inflammation or infection', () => {
      expect(notes(follow('new', 'solid'), { vol: 300 })).toEqual([INFECTION, REVIEW]);
      expect(notes(follow('new', 'part-solid'), { part: 300 })).toEqual([INFECTION, REVIEW]);
      expect(notes(follow('new', 'ground-glass'), { vol: 600 })).toEqual([INFECTION]);
      expect(notes(follow('new', 'solid'), { vol: 100 })).toEqual([]);
    });
    test('baseline ground glass: confirm no solid part (note d)', () => {
      expect(notes(base('ground-glass'), { size: 6 })).toEqual([CAD]);
      expect(notes(base('ground-glass'), { size: 14 })).toEqual([CAD]);
    });
    test('categories 1 to 3 otherwise have none', () => {
      expect(notes(base('solid'), { risk: 1 })).toEqual([]);
      expect(notes(base('inflammatory'))).toEqual([]);
      expect(notes(follow('stable'))).toEqual([]);
    });
  });

  test('the subject says what was entered, so a wrong tap shows', () => {
    const subject = (choices: Choices, values: Values = {}) => ok(run(choices, values)).subject;
    expect(subject(base('solid'), { risk: 6.2 })).toBe('Baseline: solid or part-solid nodule, risk score 6.2%');
    expect(subject(base('perifissural'), { size: 12, risk: 3 })).toBe('Baseline: perifissural nodule, 12 mm, risk score 3%');
    expect(subject(base('none'))).toBe('Baseline: no nodules');
    expect(subject(follow('new', 'part-solid'), { part: 80 })).toBe('Follow-up: new part-solid nodule, solid part 80 mm³');
    expect(subject(follow('growing'), { vdt: 450 })).toBe('Follow-up: growing existing nodule, doubling time 450 days');
    expect(subject(follow('stable'))).toBe('Follow-up: stable existing nodule');
  });

  test("the report line carries the program's minimum Impression (p16)", () => {
    const report = (choices: Choices, values: Values = {}) => ok(run(choices, values)).report;
    expect(report(base('none'))).toBe('BC Lung Screening Protocol v2.0, category 1 (baseline, no nodules): Normal findings.');
    expect(report(base('solid'), { risk: 2 })).toBe('BC Lung Screening Protocol v2.0, category 2 (baseline, solid or part-solid nodule, risk score 2%): Low chance of cancer.');
    expect(report(follow('new', 'solid'), { vol: 100 })).toBe(
      'BC Lung Screening Protocol v2.0, category 3 (follow-up, new solid nodule, 100 mm³): Early recall LDCT to be arranged by the screening program.',
    );
    expect(report(follow('growing'), { vdt: 300 })).toBe(
      'BC Lung Screening Protocol v2.0, category 4 (follow-up, growing existing nodule, doubling time 300 days): Abnormal screen. Fast-track diagnostic work-up referral to be arranged by the screening program.',
    );
    expect(report(base('cat5'))).toBe(
      'BC Lung Screening Protocol v2.0, category 5 (baseline, category 5 finding): Abnormal screen. Fast-track diagnostic work-up referral to be arranged by the screening program.',
    );
  });

  test('says what it is; the quick view links to its topic page', () => {
    expect(lungRads).toMatchObject({
      id: 'lung-rads',
      implements: 'BC Lung Screening Protocol v2.0 (January 2026)',
      citation: { short: 'BC Lung Screening 2026' },
    });
    expect(lungRads.link).toBeUndefined();
    expect(ok(run(base('none'))).textHeadline).toBe(true);
    expect(ok(run(base('none'))).details).toEqual([]);
  });

  describe('the chart', () => {
    test('is a flow whose nodes read real fields, with every option of a choice field a branch', () => {
      expect(chart.kind).toBe('flow');
      const nodeIds = new Set(chart.nodes.map((n) => n.id));
      const endIds = new Set(chart.ends.map((e) => e.id));
      expect(nodeIds.has(chart.start)).toBe(true);
      const branchIds = chart.nodes.flatMap((n) => n.branches.map((b) => b.id));
      expect(new Set(branchIds).size, 'branch ids are unique across the flow').toBe(branchIds.length);
      for (const node of chart.nodes) {
        const field = fields.find((f) => f.key === node.key);
        expect(field, node.id).toBeDefined();
        for (const b of node.branches) expect(nodeIds.has(b.next) || endIds.has(b.next), `${b.id} → ${b.next}`).toBe(true);
        if (field!.kind === 'choice') {
          expect(node.branches.map((b) => b.value).sort(), node.id).toEqual(field!.options.map((o) => o.value).sort());
        } else {
          for (const b of node.branches) expect(b.range, b.id).toBeDefined();
        }
      }
    });

    test("a number node's ranges never overlap and leave no gap", () => {
      // Probe each node across its domain in small steps and at every bound.
      for (const node of chart.nodes.filter((n) => n.branches.every((b) => b.range))) {
        const bounds = node.branches.flatMap((b) => Object.values(b.range!) as number[]);
        const top = node.key === 'risk' ? 100 : Math.max(...bounds) * 2;
        const probes = new Set<number>([...bounds, ...bounds.map((v) => v + 0.01), ...bounds.map((v) => v - 0.01)]);
        for (let v = 0.01; v <= top; v += top / 997) probes.add(Number(v.toFixed(3)));
        for (const v of probes) {
          if (v <= 0 && node.key !== 'risk') continue;
          if (v < 0 || (node.key === 'risk' && v > 100)) continue;
          const hits = node.branches.filter((b) => inRange(v, b.range!));
          expect(hits.length, `${node.id} at ${v}`).toBe(1);
        }
      }
    });

    test('every path reaches its end, and the end says what compute says there', () => {
      // Walk every path from the start, choosing each branch in turn; for a number branch use
      // a value inside its range.
      const inside = (r: FlowRange): number => {
        if (r.gte !== undefined && r.lte !== undefined) return (r.gte + r.lte) / 2;
        const low = r.gte ?? r.gt ?? 0;
        const high = r.lt ?? r.lte;
        if (high !== undefined) return (low + high) / 2;
        return low + 7;
      };
      const reached = new Set<string>();
      const taken = new Set<string>();
      const walk = (at: string, choices: Record<string, string>, values: Record<string, number>, path: FlowBranch[]) => {
        const endHere = chart.ends.find((e) => e.id === at);
        if (endHere) {
          const out = ok(run(choices, values));
          const label = path.map((b) => b.id).join(' > ');
          expect(out.headline, label).toBe(endHere.text);
          expect(out.at, label).toEqual({ flow: chart.id, end: endHere.id });
          reached.add(endHere.id);
          for (const b of path) taken.add(b.id);
          return;
        }
        const node = chart.nodes.find((n) => n.id === at)!;
        for (const b of node.branches) {
          const c = b.value !== undefined ? { ...choices, [node.key]: b.value } : choices;
          const v = b.range !== undefined ? { ...values, [node.key]: inside(b.range) } : values;
          walk(b.next, c, v, [...path, b]);
        }
      };
      walk(chart.start, {}, {}, []);
      expect([...reached].sort()).toEqual(chart.ends.map((e) => e.id).sort());
      expect([...taken].sort()).toEqual(chart.nodes.flatMap((n) => n.branches.map((b) => b.id)).sort());
    });

    test('the ends are the five categories and the one for holes in the table', () => {
      expect(chart.ends.map((e) => [e.id, e.text])).toEqual([
        ['c1', C1],
        ['c2', C2],
        ['c3', C3],
        ['c4', C4],
        ['c5', C5],
        ['no-row', NO_ROW],
      ]);
    });
  });
});
