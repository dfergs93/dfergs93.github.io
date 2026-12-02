import { describe, expect, it } from 'vitest';
import { gapProblems, needsRecheck, parseBatch, parseGaps, parseSources, reviewProblems } from '../../../scripts/audit/schema.ts';

const SOURCE = {
  id: 'fleischner-2017',
  title: 'Guidelines for management of incidental pulmonary nodules detected on CT images',
  citation: 'MacMahon H, et al. Radiology 2017;284:228–243.',
  version: '2017',
  year: 2017,
  url: 'https://doi.org/10.1148/radiol.2017161659',
  access: 'open',
  reuse: 'unknown',
};
const LOCKED = { ...SOURCE, id: 'locked-2020', access: 'not-readable' };

const FINDING = {
  id: 'B1-fleischner-01',
  page: 'fleischner',
  piece: 'Solid nodule table',
  kind: 'guideline-threshold',
  topic: 'Incidental lung nodules',
  says: 'Single solid nodule <6 mm, low risk: no routine follow-up',
  sources: [{ source: 'fleischner-2017', location: 'Table 1' }],
  verdict: 'correct',
  management: false,
  home: 'Incidental lung nodules › Management',
};

const batch = (...findings: object[]) => ({
  batch: 1,
  title: 'Batch 1',
  startedOn: '2026-11-25',
  oldRepoCommits: { guidelines: '03cc237' },
  pages: [{ id: 'fleischner', url: 'https://dfergs93.github.io/guidelines_manager/pulmonary/fleischner/', title: 'Fleischner' }],
  findings,
  recheckList: [],
});
const sources = parseSources([SOURCE, LOCKED]);

describe('sources', () => {
  it('a source may carry a short name, for the pages that cite it', () => {
    expect(parseSources([{ ...SOURCE, short: 'Fleischner 2017' }])[0]!.short).toBe('Fleischner 2017');
    expect(() => parseSources([{ ...SOURCE, short: '' }])).toThrow(/short/);
  });
  it("may name the owner's local copy when it is not <id>.pdf, as a plain file name only", () => {
    expect(parseSources([{ ...SOURCE, file: 'bc-lung-standards.pdf' }])[0]!.file).toBe('bc-lung-standards.pdf');
    for (const bad of ['../x.pdf', 'sub/x.pdf', 'x.txt', '']) expect(() => parseSources([{ ...SOURCE, file: bad }])).toThrow(/file/);
  });
});
const parse = (...findings: object[]) => parseBatch(batch(...findings), sources);
const wrong = { ...FINDING, verdict: 'wrong', fix: 'Correct the cut-off to 6 mm.' };

describe('parseBatch', () => {
  it('accepts a minimal batch', () => {
    expect(parse(FINDING).findings).toHaveLength(1);
  });

  it('accepts the provenance kind (a page\'s reference box: citation, version, review date)', () => {
    expect(parse({ ...FINDING, kind: 'provenance' }).findings[0]!.kind).toBe('provenance');
  });

  it('rejects a duplicate finding id', () => {
    expect(() => parse(FINDING, FINDING)).toThrow(/B1-fleischner-01.*duplicate finding id/);
  });

  it('rejects an unknown page', () => {
    expect(() => parse({ ...FINDING, page: 'nowhere' })).toThrow(/B1-fleischner-01.*unknown page "nowhere"/);
  });

  it('rejects a source id that is not in sources.json', () => {
    expect(() => parse({ ...FINDING, sources: [{ source: 'missing', location: 'p1' }] })).toThrow(
      /B1-fleischner-01.*unknown source "missing"/,
    );
  });

  it.each(['correct', 'outdated', 'wrong', 'not-lead', 'duplicate'])('rejects verdict %s with no source', (verdict) => {
    const f = { ...FINDING, verdict, sources: [], fix: 'x', duplicateOf: 'B1-fleischner-02' };
    const other = { ...FINDING, id: 'B1-fleischner-02' };
    expect(() => parse(f, other)).toThrow(/B1-fleischner-01.*needs a source/);
  });

  it.each(['unsourced', 'local-practice', 'drop'])('allows verdict %s with no source', (verdict) => {
    expect(() => parse({ ...FINDING, verdict, sources: [], fix: 'x' })).not.toThrow();
  });

  it('rejects a verdict other than correct without a fix', () => {
    expect(() => parse({ ...FINDING, verdict: 'outdated' })).toThrow(/B1-fleischner-01.*needs a fix/);
  });

  it.each(['correct', 'drop'])('rejects the management flag on %s', (verdict) => {
    expect(() => parse({ ...FINDING, verdict, management: true, fix: 'x' })).toThrow(/B1-fleischner-01.*management/);
  });

  it('rejects a duplicate whose duplicateOf is missing or names no other finding', () => {
    const dup = { ...FINDING, verdict: 'duplicate', fix: 'Keep the other copy.' };
    expect(() => parse(dup)).toThrow(/B1-fleischner-01.*duplicateOf/);
    expect(() => parse({ ...dup, duplicateOf: 'B1-fleischner-01' })).toThrow(/B1-fleischner-01.*duplicateOf/);
    expect(() => parse({ ...dup, duplicateOf: 'B1-fleischner-09' })).toThrow(/B1-fleischner-01.*duplicateOf/);
  });

  it('rejects an id that does not follow B<batch>-<page>-<nn>', () => {
    expect(() => parse({ ...FINDING, id: 'fleischner-1' })).toThrow(/fleischner-1.*id/);
  });

  it('rejects a verdict resting only on unreadable sources, unless it says so', () => {
    const locked = { ...wrong, sources: [{ source: 'locked-2020', location: 'Table 2' }] };
    expect(() => parse(locked)).toThrow(/B1-fleischner-01.*not readable/);
    expect(() => parse({ ...locked, verdict: 'source-not-readable', fix: 'Ask the owner for a copy.' })).not.toThrow();
    const mixed = { ...locked, sources: [...locked.sources, { source: 'fleischner-2017', location: 'Table 1' }] };
    expect(() => parse(mixed)).not.toThrow();
  });

  it('reports every problem at once', () => {
    const two = [{ ...FINDING, page: 'nowhere' }, { ...FINDING, id: 'B1-fleischner-02', verdict: 'wrong' }];
    expect(() => parse(...two)).toThrow(/nowhere[\s\S]*B1-fleischner-02.*needs a fix/);
  });
});

describe('calculator usability notes', () => {
  const note = { page: 'fleischner', calculator: 'fleischner', wordsBeforeFirstInput: 120, allOptionsVisible: true, algorithmVisible: false, notes: 'Logic hidden behind Calculate.' };

  it('accepts a note for a page in the batch and rejects one for an unknown page', () => {
    expect(parseBatch({ ...batch(FINDING), usability: [note] }, sources).usability).toHaveLength(1);
    expect(() => parseBatch({ ...batch(FINDING), usability: [{ ...note, page: 'nowhere' }] }, sources)).toThrow(/usability.*unknown page "nowhere"/);
  });
});

describe('parseSources', () => {
  it('rejects a duplicate source id', () => {
    expect(() => parseSources([SOURCE, SOURCE])).toThrow(/fleischner-2017.*duplicate source id/);
  });
});

describe('needsRecheck', () => {
  it('re-checks thresholds even when correct, but not correct teaching', () => {
    expect(needsRecheck(parse(FINDING).findings[0]!)).toBe(true);
    expect(needsRecheck(parse({ ...FINDING, kind: 'teaching' }).findings[0]!)).toBe(false);
    expect(needsRecheck(parse({ ...wrong, kind: 'teaching' }).findings[0]!)).toBe(true);
  });
});

describe('reviewProblems', () => {
  it('lists a finding that needs a re-check and lacks one, and an unresolved disagreement', () => {
    const disagreed = { ...FINDING, id: 'B1-fleischner-02', recheck: { agrees: false, note: 'Table 1 says 6 mm.' } };
    const problems = reviewProblems(parse(wrong, disagreed));
    expect(problems).toEqual([
      'B1-fleischner-01: needs an independent re-check',
      'B1-fleischner-02: re-check disagreed; needs a resolution',
    ]);
  });

  it('is empty once every re-check is in and settled', () => {
    const done = { ...wrong, recheck: { agrees: false, note: 'n', resolution: 'Stands: Table 1, footnote.' } };
    expect(reviewProblems(parse(done))).toEqual([]);
  });
});

describe('parseGaps', () => {
  const GAP = {
    id: 'dvt-svt',
    topic: 'DVT and superficial vein thrombosis',
    raisedBy: 'owner',
    lead: 'to find',
    alternatives: [],
    car: 'unknown',
    today: 'Nothing on the site.',
    home: 'New vascular topic',
  };

  it('accepts a gap and rejects a duplicate id or an unknown raisedBy', () => {
    expect(parseGaps([GAP])).toHaveLength(1);
    expect(() => parseGaps([GAP, GAP])).toThrow(/dvt-svt.*duplicate gap id/);
    expect(() => parseGaps([{ ...GAP, raisedBy: 'resident' }])).toThrow(/raisedBy/);
  });

  it('accepts a lead reference, a proposal and a question', () => {
    const full = { ...GAP, lead: 'Fleischner 2017', leadSource: 'fleischner-2017', proposed: { priority: 'soon', why: 'Owner raised it.' }, question: 'Which?' };
    expect(parseGaps([full])[0]).toMatchObject({ leadSource: 'fleischner-2017', proposed: { priority: 'soon' }, question: 'Which?' });
    expect(parseGaps([{ ...GAP, leadUrl: 'https://doi.org/10.1148/radiol.2017161659' }])[0]!.leadUrl).toMatch(/^https:/);
  });

  it('rejects a lead link that is not https and a proposal outside the four priorities', () => {
    expect(() => parseGaps([{ ...GAP, leadUrl: 'http://example.org/guideline' }])).toThrow(/leadUrl/);
    expect(() => parseGaps([{ ...GAP, proposed: { priority: 'urgent', why: 'x' } }])).toThrow(/proposed.priority/);
  });
});

describe('gapProblems', () => {
  const sources = parseSources([SOURCE]);
  const GAP = {
    id: 'dvt-svt',
    topic: 'DVT and superficial vein thrombosis',
    raisedBy: 'owner',
    lead: 'to find',
    alternatives: [],
    car: 'unknown',
    today: 'Nothing on the site.',
    home: 'New vascular topic',
  };
  const check = (g: object) => gapProblems(parseGaps([g]), sources);

  it('is empty for a gap still to find, and for one whose lead names a read source or a link', () => {
    expect(check(GAP)).toEqual([]);
    expect(check({ ...GAP, lead: 'Fleischner 2017', leadSource: 'fleischner-2017' })).toEqual([]);
    expect(check({ ...GAP, lead: 'Some guideline 2024', leadUrl: 'https://doi.org/10.1000/xyz' })).toEqual([]);
  });

  it('reports a lead source that is not in sources.json', () => {
    expect(check({ ...GAP, lead: 'X', leadSource: 'nowhere-2020' })).toEqual(['dvt-svt: leadSource nowhere-2020 is not in sources.json']);
  });

  it('reports a lead source that could not be read', () => {
    expect(gapProblems(parseGaps([{ ...GAP, lead: 'X', leadSource: 'locked-2020' }]), parseSources([SOURCE, LOCKED]))).toEqual([
      'dvt-svt: leadSource locked-2020 was not readable: give its leadUrl',
    ]);
  });

  it('reports a lead given both as a read source and as a link', () => {
    expect(check({ ...GAP, lead: 'X', leadSource: 'fleischner-2017', leadUrl: 'https://doi.org/10.1000/xyz' })).toEqual([
      'dvt-svt: give leadSource (read) or leadUrl (not yet read), not both',
    ]);
  });

  it('reports a named lead with neither a source nor a link', () => {
    expect(check({ ...GAP, lead: 'Some guideline 2024' })).toEqual(['dvt-svt: lead "Some guideline 2024" needs leadSource or leadUrl']);
  });

  it('reports a gap proposed for a priority whose CAR answer is still unknown', () => {
    expect(check({ ...GAP, proposed: { priority: 'no', why: 'Out of scope.' } })).toEqual([
      'dvt-svt: answer car yes or no before proposing a priority',
    ]);
    expect(check({ ...GAP, car: 'no', proposed: { priority: 'no', why: 'Out of scope.' } })).toEqual([]);
  });

  it('reports a gap to be written whose lead is still to find', () => {
    expect(check({ ...GAP, priority: 'now' })).toEqual(['dvt-svt: priority now needs a lead']);
    expect(check({ ...GAP, priority: 'no' })).toEqual([]);
  });
});
