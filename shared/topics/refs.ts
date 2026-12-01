// A reference marker's number and its "Open" link, as close to the place in the source
// as the source allows: an online PDF at its page, a web page at the highlighted passage,
// otherwise the source itself (a journal article: the label names the page and table).

import type { Ref } from './trace.ts';

export function refHref(source: { url: string }, ref: Ref): string {
  const isPdf = /\.pdf$/i.test(new URL(source.url).pathname);
  if (isPdf && ref.pdfPage !== undefined) return `${source.url}#page=${ref.pdfPage}`;
  if (ref.fragment !== undefined) return `${source.url}#:~:text=${encodeURIComponent(ref.fragment)}`;
  return source.url;
}

/** The marker's number: its source's place in the page's Sources list, from 1. */
export function refNumber(pageSources: readonly string[], ref: Ref): number {
  const i = pageSources.indexOf(ref.source);
  if (i < 0) throw new Error(`${ref.source} is not in the page's sources`);
  return i + 1;
}
