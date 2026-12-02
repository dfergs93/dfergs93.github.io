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

/**
 * A ref label is "<part>, <where>": the part of the source (a table, figure or heading, with
 * any detail after commas) and where it is ("journal p230", "p15"). The review page keeps the
 * whole label; the page's pop-up names the part only.
 */
export function splitLabel(label: string): { part: string; where: string } {
  const m = /^(.+),\s*((?:journal\s+)?pp?\d.*)$/.exec(label);
  return m ? { part: m[1]!, where: m[2]! } : { part: label, where: '' };
}

export type RefLine = { text: string; href: string };

/**
 * A marker's pop-up, kept short (owner, 2026-12-01): one line per place in the source, each
 * part named once ("journal p231: Figure 2; Figure 1"). `href` is set when every line opens the
 * same address (a journal article's DOI), so the pop-up shows one Open link, not one per line.
 */
export function refLines(source: { url: string }, refs: readonly Ref[]): { lines: RefLine[]; href: string | undefined } {
  const groups = new Map<string, { where: string; href: string; parts: string[] }>();
  for (const ref of refs) {
    const { part, where } = splitLabel(ref.label);
    const href = refHref(source, ref);
    const key = `${where}\n${href}`;
    if (!groups.has(key)) groups.set(key, { where, href, parts: [] });
    const parts = groups.get(key)!.parts;
    const head = part.split(',')[0]!.trim();
    if (!parts.includes(head)) parts.push(head);
  }
  const lines = [...groups.values()].map((g) => ({ text: g.where ? `${g.where}: ${g.parts.join('; ')}` : g.parts.join('; '), href: g.href }));
  return { lines, href: new Set(lines.map((l) => l.href)).size === 1 ? lines[0]!.href : undefined };
}

/** The marker's number: its source's place in the page's Sources list, from 1. */
export function refNumber(pageSources: readonly string[], ref: Ref): number {
  const i = pageSources.indexOf(ref.source);
  if (i < 0) throw new Error(`${ref.source} is not in the page's sources`);
  return i + 1;
}
