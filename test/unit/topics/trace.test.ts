import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseTrace, traceProblems, type Trace } from '../../../shared/topics/trace.ts';

const SOURCES = [
  { id: 'fleischner-2017', short: 'Fleischner 2017' },
  { id: 'car-2024' },
];

const REF = { source: 'fleischner-2017', label: 'Table, journal p230', pdfPage: 3, quote: 'No routine follow-up' };
const STATEMENT = {
  page: 'fleischner',
  section: 'calculator' as const,
  text: 'No routine follow-up',
  items: ['B1-fleischner-03'],
  ref: 'fl-table',
};
const trace = (over: Partial<Trace> = {}): Trace =>
  parseTrace({ batch: '1a-i', refs: { 'fl-table': REF }, statements: [STATEMENT], dropped: [], ...over });

describe('parseTrace', () => {
  it('accepts the empty shell', () => {
    expect(parseTrace({ batch: '1a-i', refs: {}, statements: [], dropped: [] }).batch).toBe('1a-i');
  });

  it('rejects unknown keys and an unknown section', () => {
    expect(() => parseTrace({ batch: '1a-i', refs: {}, statements: [], dropped: [], extra: 1 })).toThrow(/extra/);
    expect(() => trace({ statements: [{ ...STATEMENT, section: 'nowhere' as never }] })).toThrow(/section/);
  });
});

describe('traceProblems', () => {
  it('finds nothing wrong with a sound trace', () => {
    expect(traceProblems([trace()], SOURCES)).toEqual([]);
  });

  it("reports a statement whose ref doesn't exist", () => {
    expect(traceProblems([trace({ statements: [{ ...STATEMENT, ref: 'missing' }] })], SOURCES)).toEqual([
      '1a-i: statement "No routine follow-up" (fleischner#calculator) names missing ref missing',
    ]);
  });

  it('reports an unknown source and a cited source with no short name', () => {
    const t = trace({ refs: { 'fl-table': REF, a: { ...REF, source: 'nope' }, b: { ...REF, source: 'car-2024' } } });
    expect(traceProblems([t], SOURCES)).toEqual(['1a-i: ref a cites unknown source nope', '1a-i: ref b cites car-2024, which has no short name']);
  });

  it('reports a ref id used in two traces', () => {
    expect(traceProblems([trace(), trace({ batch: '1a-ii' })], SOURCES)).toEqual(['ref fl-table is in two traces: 1a-i and 1a-ii']);
  });

  it('refuses a page number that is not a positive whole number, and an empty quote', () => {
    expect(() => trace({ refs: { 'fl-table': { ...REF, pdfPage: 0 } } })).toThrow(/pdfPage/);
    expect(() => trace({ refs: { 'fl-table': { ...REF, pdfPage: 2.5 } } })).toThrow(/pdfPage/);
    expect(() => trace({ refs: { 'fl-table': { ...REF, quote: '' } } })).toThrow(/quote/);
  });

  it('reports a fresh-reader check that disagrees', () => {
    const t = trace({ statements: [{ ...STATEMENT, recheck: { agrees: false, note: 'drops "consider"' } }] });
    expect(traceProblems([t], SOURCES)).toEqual([
      '1a-i: statement "No routine follow-up" (fleischner#calculator): the fresh reader disagrees: drops "consider"',
    ]);
  });
});

describe("the repo's traces", () => {
  it('have no problems', () => {
    const dir = new URL('../../../docs/audit/stage-3/', import.meta.url);
    const traces = readdirSync(dir)
      .filter((f) => f.endsWith('.json'))
      .map((f) => parseTrace(JSON.parse(readFileSync(new URL(f, dir), 'utf8'))));
    const sources = JSON.parse(readFileSync(new URL('../sources.json', dir), 'utf8'));
    expect(traceProblems(traces, Array.isArray(sources) ? sources : sources.sources)).toEqual([]);
  });
});
