import { describe, expect, test } from 'vitest';
import { flowProblems } from '../../../shared/calculators/chart.ts';
import { CALCULATORS } from '../../../shared/calculators/index.ts';
import { applies, type Calculator, type ChartFlow, type Field, type FlowBranch } from '../../../shared/calculators/types.ts';

const risk: Field = {
  kind: 'choice',
  key: 'risk',
  label: 'Risk',
  options: [
    { value: 'low', label: 'Low' },
    { value: 'high', label: 'High' },
  ],
  when: { type: ['solid'] },
};

test('a field with no condition always applies', () => expect(applies({ ...risk, when: undefined }, {})).toBe(true));

test('a field applies when its choice holds a listed value', () => expect(applies(risk, { type: 'solid' })).toBe(true));

test('a field does not apply for another value or no choice yet', () => {
  expect(applies(risk, { type: 'ground-glass' })).toBe(false);
  expect(applies(risk, {})).toBe(false);
});

test('every condition must hold', () => {
  const solid: Field = { ...risk, key: 'solid', when: { type: ['part-solid'], count: ['single'] } };
  expect(applies(solid, { type: 'part-solid', count: 'single' })).toBe(true);
  expect(applies(solid, { type: 'part-solid', count: 'multiple' })).toBe(false);
});

test('an optional choice field may stay unchosen; it applies like any other', () => {
  const benign: Field = { kind: 'choice', key: 'benign', label: 'No follow-up needed if', optional: true, options: [{ value: 'fat', label: 'Fat' }] };
  expect(applies(benign, {})).toBe(true);
});

// A malformed flowchart fails quietly on the page (a branch with neither a choice nor a range
// never matches), so every registered flow is checked here (plan 1a-ii).
describe('flowchart shape', () => {
  const flow = (nodes: ChartFlow['nodes'], ends: ChartFlow['ends'] = [{ id: 'a', text: 'A' }]): ChartFlow => ({
    kind: 'flow', id: 'f', label: 'F', start: 'q1', nodes, ends,
  });
  const q = (id: string, branches: FlowBranch[]) => ({ id, text: id, key: id, branches });

  test('a sound flow has no problems', () =>
    expect(flowProblems(flow([q('q1', [{ id: 'y', label: 'Yes', value: 'y', next: 'a' }, { id: 'n', label: 'No', range: { lt: 1 }, next: 'a' }])]))).toEqual([]));

  test('a branch needs exactly one of a choice value or a range', () => {
    expect(flowProblems(flow([q('q1', [{ id: 'x', label: 'X', next: 'a' }])]))).toEqual(['q1/x has neither a value nor a range']);
    expect(flowProblems(flow([q('q1', [{ id: 'x', label: 'X', value: 'x', range: { gt: 1 }, next: 'a' }])]))).toEqual(['q1/x has both a value and a range']);
  });

  test('every next exists, the start exists, no loops, every node and end is reachable', () => {
    expect(flowProblems(flow([q('q1', [{ id: 'x', label: 'X', value: 'x', next: 'zz' }])]))).toContain('q1/x leads to unknown zz');
    expect(flowProblems({ ...flow([q('q1', [{ id: 'x', label: 'X', value: 'x', next: 'a' }])]), start: 'nope' })).toContain('start nope is not a node');
    expect(flowProblems(flow([q('q1', [{ id: 'x', label: 'X', value: 'x', next: 'q2' }]), q('q2', [{ id: 'y', label: 'Y', value: 'y', next: 'q1' }])]))).toContain('loop at q1');
    expect(flowProblems(flow([q('q1', [{ id: 'x', label: 'X', value: 'x', next: 'a' }])], [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }]))).toContain('b is never reached');
  });

  test.each([...CALCULATORS.values()].filter((c) => c.chart?.kind === 'flow'))('$id: its flowchart is sound', (calc) =>
    expect(flowProblems(calc.chart as ChartFlow)).toEqual([]));
});

// A "choose all that apply" field's value is a comma list, so anything that compares a choice
// with one value (`applies`, a table's `when`, the tabs, what a row or column stands for, a
// flow question) would never match it. Such a field is read by its module only.
describe('choose-all-that-apply fields', () => {
  const misuse = (calc: Calculator): string[] => {
    const fields = calc.groups.flatMap((g) => g.fields);
    const many = new Set(fields.filter((f) => f.kind === 'choice' && f.multiple).map((f) => f.key));
    const out: string[] = [];
    for (const f of fields) for (const k of Object.keys(f.when ?? {})) if (many.has(k)) out.push(`${f.key} applies by ${k}`);
    const chart = calc.chart;
    if (chart?.kind === 'tables') {
      if (chart.tabs !== undefined && many.has(chart.tabs)) out.push(`tabs ${chart.tabs}`);
      for (const t of chart.tables) {
        for (const k of Object.keys(t.when)) if (many.has(k)) out.push(`table ${t.id} by ${k}`);
        for (const x of [...t.rows, ...t.columns]) for (const k of Object.keys(x.choices ?? {})) if (many.has(k)) out.push(`${t.id}/${x.id} stands for ${k}`);
      }
    }
    if (chart?.kind === 'flow') for (const n of chart.nodes) if (many.has(n.key)) out.push(`question ${n.id} asks ${n.key}`);
    return out;
  };

  test('the check finds each misuse', () => {
    const foci: Field = { kind: 'choice', key: 'foci', label: 'Foci', multiple: true, options: [{ value: 'a', label: 'A' }] };
    const bad: Calculator = {
      id: 'bad', title: 'Bad', implements: 'none', citation: { full: 'x', short: 'x' },
      groups: [{ fields: [foci, { ...risk, when: { foci: ['a'] } }] }],
      chart: {
        kind: 'tables', tabs: 'foci',
        tables: [{ id: 't', label: 'T', when: { foci: ['a'] }, columns: [{ id: 'c', label: 'C', choices: { foci: 'a' } }], rows: [{ id: 'r', label: 'R', choices: { foci: 'a' }, cells: [] }] }],
      },
      compute: () => ({ status: 'incomplete', message: 'x' }),
    };
    expect(misuse(bad)).toEqual(['risk applies by foci', 'tabs foci', 'table t by foci', 't/r stands for foci', 't/c stands for foci']);
  });

  test.each([...CALCULATORS.values()])('$id: none is a tab, a condition, or what a row, column or question stands for', (calc) =>
    expect(misuse(calc)).toEqual([]));
});
