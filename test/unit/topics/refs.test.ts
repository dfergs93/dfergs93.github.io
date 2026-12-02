import { describe, expect, it } from 'vitest';
import { refHref, refLines, refNumber, splitLabel } from '../../../shared/topics/refs.ts';

const REF = { source: 'bc-lung-screening-2026', label: 'p15, §5.1', pdfPage: 15, quote: 'Pan Can Lung nodule management protocol' };

describe('refHref', () => {
  it('opens an online PDF at its page', () => {
    expect(refHref({ url: 'https://example.org/doc.pdf' }, REF)).toBe('https://example.org/doc.pdf#page=15');
  });
  it('highlights the passage on a web page', () => {
    expect(refHref({ url: 'https://example.org/page' }, { ...REF, pdfPage: undefined, fragment: 'Pan Can Lung' })).toBe(
      'https://example.org/page#:~:text=Pan%20Can%20Lung',
    );
  });
  it('falls back to the url for a journal article', () => {
    expect(refHref({ url: 'https://doi.org/10.1148/radiol.2017161659' }, { ...REF, source: 'fleischner-2017', pdfPage: 3 })).toBe(
      'https://doi.org/10.1148/radiol.2017161659',
    );
  });
});

describe('refNumber', () => {
  it("follows the page's source order", () => {
    expect(refNumber(['fleischner-2017', 'bc-lung-screening-2026'], REF)).toBe(2);
  });
  it('throws for a source the page does not list', () => {
    expect(() => refNumber(['fleischner-2017'], REF)).toThrow('bc-lung-screening-2026 is not in the page\'s sources');
  });
});

describe('splitLabel', () => {
  it('splits the part of the source from where it is', () => {
    expect(splitLabel('Table, multiple solid rows, journal p230')).toEqual({ part: 'Table, multiple solid rows', where: 'journal p230' });
    expect(splitLabel('General Recommendations and Nodule Growth Rate, journal pp232 and 238')).toEqual({
      part: 'General Recommendations and Nodule Growth Rate',
      where: 'journal pp232 and 238',
    });
    expect(splitLabel('§5.1, p15')).toEqual({ part: '§5.1', where: 'p15' });
  });
  it('keeps a label without a page whole', () => {
    expect(splitLabel('Summary table')).toEqual({ part: 'Summary table', where: '' });
  });
});

describe('refLines: a short pop-up (owner, 2026-12-01: "gets really long")', () => {
  const ref = (label: string, pdfPage: number) => ({ source: 'fleischner-2017', label, pdfPage, quote: 'q' });
  it('gives one line per place, names each part once, and one link when the source has one address', () => {
    const doi = { url: 'https://doi.org/10.1148/radiol.2017161659' };
    const out = refLines(doi, [
      ref('Table, journal p230', 3),
      ref('Table, multiple solid rows, journal p230', 3),
      ref('Recommendation 4, journal p237', 10),
      ref('Recommendation 4, journal p237', 10),
      ref('Figure 2, journal p231', 4),
      ref('Figure 1, journal p231', 4),
    ]);
    expect(out.lines.map((l) => l.text)).toEqual(['journal p230: Table', 'journal p237: Recommendation 4', 'journal p231: Figure 2; Figure 1']);
    expect(out.href).toBe(doi.url);
  });
  it('links each page of an online PDF', () => {
    const pdf = { url: 'https://example.org/doc.pdf' };
    const out = refLines(pdf, [ref('§5.1, p15', 15), ref('§6.2, p18', 18), ref('§5.1, p15', 15)]);
    expect(out.href).toBeUndefined();
    expect(out.lines).toEqual([
      { text: 'p15: §5.1', href: 'https://example.org/doc.pdf#page=15' },
      { text: 'p18: §6.2', href: 'https://example.org/doc.pdf#page=18' },
    ]);
  });
});
