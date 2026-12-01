import { describe, expect, it } from 'vitest';
import { refHref, refNumber } from '../../../shared/topics/refs.ts';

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
