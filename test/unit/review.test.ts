import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { pdfPathFor, reviewHtml } from '../../scripts/review/build.ts';
import { parseTrace } from '../../shared/topics/trace.ts';

const SOURCES = [
  { id: 'fleischner-2017', short: 'Fleischner 2017', citation: 'MacMahon H, et al.', url: 'https://doi.org/10.1148/radiol.2017161659' },
  { id: 'bc-lung-screening-2026', short: 'BC Lung Screening 2026', citation: 'BC Cancer.', url: 'https://example.org/protocol.pdf' },
];
const TRACE = parseTrace({
  batch: '1a-i',
  refs: {
    'fl-table': { source: 'fleischner-2017', label: 'Table, journal p230', pdfPage: 3, quote: 'No routine <follow-up> & more' },
    bc: { source: 'bc-lung-screening-2026', label: '§5.1, p15', pdfPage: 15, quote: 'Pan Can' },
  },
  statements: [
    { page: 'fleischner', section: 'calculator', text: 'Size <6 mm: no "routine" follow-up', items: ['B1-fleischner-07'], ref: 'fl-table', was: 'Old <b>wording</b>', recheck: { agrees: true, note: 'Matches the table.' } },
    { page: 'fleischner', section: 'differs', text: 'Screening CT', items: ['B1-fleischner-22'], ref: 'bc' },
  ],
  dropped: [],
});

describe('reviewHtml', () => {
  const html = reviewHtml(TRACE, SOURCES, { siteUrl: 'http://127.0.0.1:4321', localPdfs: new Set(['fleischner-2017']) });

  it('escapes statements, old wording and quotes', () => {
    expect(html).toContain('Size &lt;6 mm: no &quot;routine&quot; follow-up');
    expect(html).toContain('Old &lt;b&gt;wording&lt;/b&gt;');
    expect(html).toContain('No routine &lt;follow-up&gt; &amp; more');
    expect(html).not.toContain('<b>wording');
  });

  it("has one row per statement, linking the page's section and showing what it replaces and the check", () => {
    expect(html.match(/class="row"/g)).toHaveLength(2);
    expect(html).toContain('href="http://127.0.0.1:4321/guidelines/fleischner/#calculator"');
    expect(html).toContain('Replaces');
    expect(html).toContain('Matches the table.');
  });

  it("opens the owner's PDF at the ref's page", () => {
    expect(html).toContain('href="/pdf/fleischner-2017.pdf#page=3"');
  });

  it('links the source online when there is no local PDF', () => {
    expect(html).toContain('href="https://example.org/protocol.pdf#page=15"');
  });
});

describe('pdfPathFor', () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'radref-review-'));
    writeFileSync(join(dir, 'fleischner-2017.pdf'), '%PDF');
    mkdirSync(join(dir, 'sub'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));
  const ids = new Set(['fleischner-2017', 'missing-2020']);

  it("gives a known source's local PDF", () => {
    expect(pdfPathFor('fleischner-2017', ids, dir)).toBe(join(dir, 'fleischner-2017.pdf'));
  });

  it('refuses unknown ids, missing files and anything that looks like a path', () => {
    expect(pdfPathFor('missing-2020', ids, dir)).toBeUndefined();
    expect(pdfPathFor('nope', ids, dir)).toBeUndefined();
    for (const bad of ['../package', 'sub/x', 'a\\b', '..']) expect(pdfPathFor(bad, new Set([bad]), dir)).toBeUndefined();
  });
});
