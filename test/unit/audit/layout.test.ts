import { describe, expect, it } from 'vitest';
import { dueSections, layoutProblems, parseLayout, renderContentPlan, sectionFromHome, type LayoutContext } from '../../../scripts/audit/layout.ts';

const G = 'https://dfergs93.github.io/guidelines_manager/';
const C = 'https://dfergs93.github.io/cardiac-imaging-resources/';

type RawPage = {
  id: string;
  title: string;
  area: string;
  lead: string;
  registry: string[];
  replaces: string[];
  homes: string[];
  sections: { id: string; linksTo?: string[]; note?: string }[];
  round: number;
  batch: string;
};
type Raw = {
  areas: { id: string; label: string }[];
  oldPages: string[];
  frontPage: { replaces: string[] };
  pages: RawPage[];
  findingMoves: Record<string, string>;
  gapHomes: Record<string, string>;
};

const LAYOUT: Raw = {
  areas: [
    { id: 'cardiac', label: 'Cardiac' },
    { id: 'congenital', label: 'Congenital heart' },
  ],
  oldPages: [`${C}congenital/asd/`, `${C}valves/`, C],
  frontPage: { replaces: [C] },
  pages: [
    {
      id: 'asd',
      title: 'Atrial septal defect',
      area: 'congenital',
      lead: 'ACC/AHA 2025',
      registry: ['asd'],
      replaces: [`${C}congenital/asd/`],
      homes: ['Atrial septal defect'],
      sections: [{ id: 'management', linksTo: ['shunt-closure#management'] }, { id: 'measurement' }, { id: 'sources' }],
      round: 1,
      batch: 'Congenital',
    },
    {
      id: 'valve-grading',
      title: 'Valve disease',
      area: 'cardiac',
      lead: 'ACC/AHA 2020',
      registry: ['valve-grading', 'bernoulli'],
      replaces: [`${C}valves/`],
      homes: ['Valvular heart disease', 'Simplified Bernoulli'],
      sections: [{ id: 'calculator' }, { id: 'categories' }, { id: 'sources' }],
      round: 1,
      batch: 'Cardiac',
    },
    {
      id: 'shunt-closure',
      title: 'Shunt closure and pulmonary hypertension',
      area: 'congenital',
      lead: 'ACC/AHA 2025',
      registry: ['shunt-closure'],
      replaces: [],
      homes: [],
      sections: [{ id: 'management' }, { id: 'sources' }],
      round: 2,
      batch: 'Congenital, soon',
    },
  ],
  findingMoves: {},
  gapHomes: { 'shunt-pah': 'shunt-closure#management' },
};

const CTX: LayoutContext = {
  findings: [
    { id: 'B5-asd-01', home: 'Atrial septal defect › Measurement', management: false },
    { id: 'B5-asd-02', home: 'Atrial septal defect › Measurement', management: true },
    { id: 'B3-valve-grading-01', home: 'Valvular heart disease › Categories', management: false },
    { id: 'B3-bernoulli-01', home: 'Simplified Bernoulli › Calculator', management: false },
  ],
  gaps: [
    { id: 'shunt-pah', priority: 'soon' },
    { id: 'cut', priority: 'no' },
  ],
  registry: [
    { id: 'asd', title: 'Atrial septal defect' },
    { id: 'valve-grading', title: 'Valve grading' },
    { id: 'bernoulli', title: 'Simplified Bernoulli' },
  ],
};

const page = (raw: Raw, id: string): RawPage => raw.pages.find((p) => p.id === id)!;

/** Problems after editing a copy of the fixture. */
function check(edit: (raw: Raw, ctx: LayoutContext) => void = () => {}): string[] {
  const raw = structuredClone(LAYOUT) as Raw;
  const ctx = structuredClone(CTX);
  edit(raw, ctx);
  return layoutProblems(parseLayout(raw), ctx);
}

describe('sectionFromHome', () => {
  it('maps the section names the batches used to the template', () => {
    expect(sectionFromHome('Other guidelines differ')).toBe('differs');
    expect(sectionFromHome('Applies to')).toBe('applies-to');
    expect(sectionFromHome('Miscellany')).toBeUndefined();
  });
});

describe('dueSections', () => {
  const layout = parseLayout(structuredClone(LAYOUT));
  const ids = (pageId: string, round: 1 | 2 | 3) => dueSections(layout, CTX, pageId, round).map((s) => s.id);

  it("lists a page's sections for a round: findings and links now, a gap in its priority's round, Sources always", () => {
    expect(ids('asd', 1)).toEqual(['management', 'measurement', 'sources']);
    expect(ids('shunt-closure', 1)).toEqual(['sources']);
    expect(ids('shunt-closure', 2)).toEqual(['management', 'sources']);
  });

  it('says what each section is written from', () => {
    const measurement = dueSections(layout, CTX, 'asd', 1).find((s) => s.id === 'measurement')!;
    expect(measurement.findings).toEqual(['B5-asd-01', 'B5-asd-02']);
    expect(dueSections(layout, CTX, 'shunt-closure', 2)[0]!.gaps).toEqual(['shunt-pah']);
  });

  it('throws for an unknown page', () => {
    expect(() => dueSections(layout, CTX, 'nope', 1)).toThrow('unknown page nope');
  });
});

describe('parseLayout', () => {
  it('rejects a section outside the template and a link that is not page#section', () => {
    const raw = structuredClone(LAYOUT) as Raw;
    page(raw, 'asd').sections = [{ id: 'miscellany' }, { id: 'management', linksTo: ['shunt-closure'] }, { id: 'sources' }];
    expect(() => parseLayout(raw)).toThrow(/sections\.0\.id[\s\S]*sections\.1\.linksTo\.0/);
  });
});

describe('layoutProblems', () => {
  it('is empty for a clean layout', () => {
    expect(check()).toEqual([]);
  });

  describe('pages', () => {
    it('reports a duplicate page id and an unknown area', () => {
      expect(check((r) => void r.pages.push({ ...page(r, 'asd'), registry: ['asd-2'], replaces: [], homes: [] }))).toContain('duplicate page id asd');
      expect(check((r) => void (page(r, 'asd').area = 'heart'))).toEqual(['asd: unknown area "heart"']);
    });

    it('reports sections out of the template order, and a page without sources', () => {
      expect(check((r) => void page(r, 'asd').sections.reverse())).toContain('asd: section management is out of order or repeated');
      expect(check((r) => void page(r, 'shunt-closure').sections.pop())).toEqual(['shunt-closure: has no sources section']);
    });

    it('reports a section with nothing in it, unless a note says what fills it', () => {
      expect(check((r) => void page(r, 'valve-grading').sections.splice(2, 0, { id: 'differs' }))).toEqual(['valve-grading#differs has nothing in it']);
      expect(check((r) => void page(r, 'valve-grading').sections.splice(2, 0, { id: 'differs', note: 'ESC/EACTS 2025.' }))).toEqual([]);
    });

    it('reports a link to a section that does not exist, and a link to its own page', () => {
      expect(check((r) => void Object.assign(page(r, 'valve-grading').sections[0]!, { linksTo: ['bernoulli#calculator'] }))).toEqual([
        'valve-grading#calculator links to bernoulli#calculator, which does not exist',
      ]);
      expect(check((r) => void Object.assign(page(r, 'asd').sections[0]!, { linksTo: ['asd#measurement'] }))).toEqual(['asd#management links to its own page']);
    });

    it('checks every link in a section, and accepts several', () => {
      expect(check((r) => void (page(r, 'asd').sections[0]!.linksTo = ['shunt-closure#management', 'valve-grading#categories']))).toEqual([]);
      expect(check((r) => void (page(r, 'asd').sections[0]!.linksTo = ['shunt-closure#management', 'valve-grading#reporting']))).toEqual([
        'asd#management links to valve-grading#reporting, which does not exist',
      ]);
    });

    it('reports a page whose first registry id is not its slug', () => {
      expect(check((r) => void page(r, 'valve-grading').registry.reverse())).toEqual(['valve-grading: its first registry id must be its slug']);
    });
  });

  describe('findings', () => {
    it('reports a home claimed by two pages', () => {
      expect(check((r) => void page(r, 'shunt-closure').homes.push('Atrial septal defect'))).toContain(
        'home "Atrial septal defect" is claimed by 2 pages: asd, shunt-closure',
      );
    });

    it('reports a finding whose home lands on no page, names no section, or a section the page lacks', () => {
      expect(check((_r, c) => void c.findings.push({ id: 'B9-x-01', home: 'Nowhere › Categories', management: false }))).toEqual([
        'B9-x-01: home "Nowhere › Categories" lands on no page',
      ]);
      expect(check((_r, c) => void c.findings.push({ id: 'B9-x-02', home: 'Atrial septal defect › Miscellany', management: false }))).toEqual([
        'B9-x-02: home "Atrial septal defect › Miscellany" names no section',
      ]);
      expect(check((_r, c) => void c.findings.push({ id: 'B9-x-03', home: 'Valvular heart disease › Management', management: false }))).toEqual([
        'B9-x-03: valve-grading has no management section',
      ]);
    });

    it('accepts the front page, not-kept and every-page homes', () => {
      const pseudo = ['Front page row: Atrial septal defect', 'Front page (Cardiac area)', 'Not kept: empty headings', 'Each topic page › Background (source and date)'];
      expect(check((_r, c) => pseudo.forEach((home, i) => c.findings.push({ id: `B9-x-0${i}`, home, management: false })))).toEqual([]);
    });

    it('lets a move override the home, and checks the move', () => {
      const add = (c: LayoutContext) => c.findings.push({ id: 'B9-x-01', home: 'Nowhere › Categories', management: false });
      expect(check((r, c) => (add(c), void (r.findingMoves = { 'B9-x-01': 'valve-grading#categories' })))).toEqual([]);
      expect(check((r, c) => (add(c), void (r.findingMoves = { 'B9-x-01': 'valve-grading#technique' })))).toEqual(['B9-x-01: valve-grading has no technique section']);
      expect(check((r) => void (r.findingMoves = { 'B9-nowhere-01': 'asd#measurement' }))).toEqual(['findingMoves names unknown finding B9-nowhere-01']);
    });
  });

  describe('gaps', () => {
    it('reports a gap to be written with no home, or a home that does not exist', () => {
      expect(check((r, c) => void c.gaps.push({ id: 'dvt', priority: 'soon' }))).toEqual(['gap dvt: priority soon has no home']);
      expect(check((r) => void (r.gapHomes['shunt-pah'] = 'shunt-closure#reporting'))).toContain('gap shunt-pah: shunt-closure#reporting does not exist');
    });

    it('reports a home for an unknown gap and for a cut one', () => {
      expect(check((r) => void (r.gapHomes['nowhere'] = 'asd#measurement'))).toEqual(['gapHomes names unknown gap nowhere']);
      expect(check((r) => void (r.gapHomes['cut'] = 'asd#measurement'))).toEqual(['gap cut: priority no is cut but has a home']);
    });
  });

  describe('registry ids', () => {
    it('reports a current id on no page, and an id on two pages', () => {
      expect(check((_r, c) => void c.registry.push({ id: 'ecv', title: 'Extracellular volume (ECV)' }))).toEqual(['registry id ecv is on no page']);
      expect(check((r) => void page(r, 'asd').registry.push('bernoulli'))).toEqual(['registry id bernoulli is on 2 pages: asd, valve-grading']);
    });
  });

  describe('old pages', () => {
    it('reports an old page listed twice', () => {
      expect(check((r) => void r.oldPages.push(`${C}valves/`))).toEqual([`old page ${C}valves/ is listed twice`]);
    });

    it('reports an old page with no new home, and one replaced twice', () => {
      expect(check((r) => void r.oldPages.push(`${C}congenital/coa/`))).toEqual([`old page ${C}congenital/coa/ has no new home`]);
      expect(check((r) => void r.frontPage.replaces.push(`${C}valves/`))).toEqual([`old page ${C}valves/ is replaced by 2: front page, valve-grading`]);
    });

    it('reports a replaced address that is not an old page, or not on either old site', () => {
      expect(check((r) => void page(r, 'asd').replaces.push(`${G}nowhere/`))).toEqual([`asd replaces ${G}nowhere/, which is not an old page`]);
      expect(check((r) => (r.oldPages.push('https://example.org/x/'), void r.frontPage.replaces.push('https://example.org/x/')))).toEqual([
        'old page https://example.org/x/ is not on either old site',
      ]);
    });
  });

  describe('rounds', () => {
    it('reports a batch that spans rounds', () => {
      expect(check((r) => void (page(r, 'shunt-closure').batch = 'Cardiac'))).toEqual(['batch "Cardiac" spans rounds 1, 2']);
    });

    it('puts a page with existing content in round 1, and a new page in its earliest gap round', () => {
      expect(check((r) => (page(r, 'valve-grading').round = 2, void (page(r, 'valve-grading').batch = 'Congenital, soon')))).toEqual([
        'valve-grading: has existing content, so it belongs in round 1',
      ]);
      expect(check((_r, c) => void (c.gaps[0]!.priority = 'now'))).toEqual(['shunt-closure: is new, so it belongs in round 1, with its earliest gap']);
    });

    it('reports a page with nothing to write', () => {
      expect(check((r) => void delete r.gapHomes['shunt-pah'])).toContain('shunt-closure: has nothing to write');
    });
  });
});

describe('renderContentPlan', () => {
  const md = renderContentPlan(parseLayout(structuredClone(LAYOUT)), CTX);

  it('lists each section with its management findings first, then gaps, and links as addresses', () => {
    expect(md).toContain('| Measurement | **M** B5-asd-02, B5-asd-01 |');
    expect(md).toContain('| Management | → /cardiac/shunt-closure/#management (round 2) |');
    expect(md).toContain('| Management | shunt-pah (soon) |');
  });

  it('puts cardiac and congenital pages under /cardiac/ and maps every old page', () => {
    expect(md).toContain('`/cardiac/asd/`');
    expect(md).toContain(`| ${C}congenital/asd/ | /cardiac/asd/ |`);
    expect(md).toContain(`| ${C} | / |`);
  });

  it("marks a page's own front-page row retitled when its title changes, and keeps a calculator row's title", () => {
    expect(md).toContain('| valve-grading | Valve disease | /cardiac/valve-grading/ | current, retitled from "Valve grading" |');
    expect(md).toContain('| asd | Atrial septal defect | /cardiac/asd/ | current |');
  });

  it('lists every link of a section', () => {
    const raw = structuredClone(LAYOUT);
    page(raw, 'asd').sections[0]!.linksTo = ['shunt-closure#management', 'valve-grading#categories'];
    expect(renderContentPlan(parseLayout(raw), CTX)).toContain('| Management | → /cardiac/shunt-closure/#management (round 2); → /cardiac/valve-grading/#categories |');
  });

  it("says a gap's home text decides how it divides across sections", () => {
    expect(md).toContain("A gap sits at its main section; its `home` in gaps.json says what else it adds and where.");
  });

  it('points a second registry id at its section', () => {
    expect(md).toContain('| bernoulli | Simplified Bernoulli | /cardiac/valve-grading/#calculator | current |');
    expect(md).toContain('| shunt-closure | Shunt closure and pulmonary hypertension | /cardiac/shunt-closure/ | new |');
  });

  it("lists, under each later round, the sections it adds to an earlier round's pages", () => {
    const ctx = structuredClone(CTX);
    ctx.gaps.push({ id: 'asd-extra', priority: 'soon' });
    const raw = structuredClone(LAYOUT);
    raw.gapHomes['asd-extra'] = 'asd#measurement';
    const out = renderContentPlan(parseLayout(raw), ctx);
    expect(out).toMatch(/## Round 2\n\nAlso in this round, on pages written earlier: asd \(asd-extra\)\.\n/);
  });

  it('says a page that replaces no old page has a new address, since its content may come from one', () => {
    expect(md).toContain('Front-page ids: shunt-closure · New address · Linked from asd');
  });
});
