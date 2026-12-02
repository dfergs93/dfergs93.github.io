// The owner's review page for a batch (stage 3): one row per clinical statement, with the
// source's own words beside it and a link that opens the owner's copy of the source at
// that page. It is served only by scripts/review/serve.ts, from the owner's Mac; it is
// never built into the site or committed (check:dist refuses a review/ folder).

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { refHref } from '../../shared/topics/refs.ts';
import { sectionTitle } from '../../shared/topics/sections.ts';
import type { Trace } from '../../shared/topics/trace.ts';

export type ReviewSource = { id: string; short?: string | undefined; citation: string; url: string; file?: string | undefined };

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const PLAIN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * The owner's local PDF for a source id, or undefined: only known ids, only plain names.
 * `files` maps each source id to its file name (`file` in sources.json, else <id>.pdf).
 */
export function pdfPathFor(id: string, files: ReadonlyMap<string, string>, dir: string): string | undefined {
  const name = files.get(id);
  if (!PLAIN.test(id) || name === undefined || !PLAIN.test(name.replace(/\.pdf$/, '')) || !name.endsWith('.pdf')) return undefined;
  const path = join(dir, name);
  return existsSync(path) ? path : undefined;
}

/**
 * One page of the owner's copy, as an image the review server renders (pdftoppm), with the
 * pages either side a tap away. A PDF link downloaded the file on every tap on the owner's
 * phone (owner, 2026-12-01); an image reads the same on any browser.
 */
export function viewerHtml(v: { id: string; name: string; page: number; pages: number }): string {
  const view = (n: number) => `/view/${v.id}/${n}`;
  const prev = v.page > 1 ? `<a href="${view(v.page - 1)}">‹ Page ${v.page - 1}</a>` : '<span></span>';
  const next = v.page < v.pages ? `<a href="${view(v.page + 1)}">Page ${v.page + 1} ›</a>` : '<span></span>';
  const title = `${esc(v.name)} · page ${v.page} of ${v.pages}`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
  :root { --ground: #0c0f14; --line: #202733; --ink: #e6eaf0; --muted: #8a94a3; --accent: #5fc2b0; color-scheme: dark; }
  body { margin: 0; background: var(--ground); color: var(--ink); font: 15px/1.5 system-ui, -apple-system, sans-serif; }
  main { max-width: 980px; margin: 0 auto; padding: 12px 16px 32px; }
  h1 { font-size: 1rem; margin: 0 0 8px; } a { color: var(--accent); }
  nav { display: flex; justify-content: space-between; gap: 12px; margin: 8px 0; font-size: 0.95rem; }
  img { display: block; width: 100%; height: auto; border-radius: 4px; }
  .whole { font-size: 0.85rem; color: var(--muted); }
</style></head>
<body><main>
<h1>${title}</h1>
<nav>${prev}${next}</nav>
<img src="/page/${v.id}/${v.page}.png" alt="Page ${v.page} of ${esc(v.name)}">
<nav>${prev}${next}</nav>
<p class="whole"><a href="/pdf/${v.id}.pdf#page=${v.page}">Whole PDF</a> (may download on a phone)</p>
</main></body></html>`;
}

export function reviewHtml(
  trace: Trace,
  sources: readonly ReviewSource[],
  opts: { siteUrl: string; localPdfs: ReadonlySet<string>; pageUrl?: (page: string) => string },
): string {
  const byId = new Map(sources.map((s) => [s.id, s]));
  const pageUrl = opts.pageUrl ?? ((page: string) => `/guidelines/${page}/`);
  const rows = trace.statements.map((s, i) => {
    const ref = trace.refs[s.ref]!;
    const source = byId.get(ref.source);
    const open = opts.localPdfs.has(ref.source)
      ? `/view/${ref.source}/${ref.pdfPage ?? 1}`
      : source
        ? refHref(source, ref)
        : '#';
    const check = s.recheck
      ? `<p class="check ${s.recheck.agrees ? 'ok' : 'no'}">Fresh reader: ${s.recheck.agrees ? 'agrees' : 'disagrees'}. ${esc(s.recheck.note)}</p>`
      : '';
    return `<li class="row" id="s${i}">
  <p class="where"><a href="${esc(`${opts.siteUrl}${pageUrl(s.page)}#${s.section}`)}">${esc(s.page)} · ${esc(sectionTitle(s.section))}</a> <span class="items">${esc(s.items.join(', '))}</span></p>
  <p class="says">${esc(s.text)}</p>
  ${s.was ? `<p class="was"><span>Replaces</span> ${esc(s.was)}</p>` : ''}
  <blockquote>${esc(ref.quote)}</blockquote>
  <p class="src">${esc(source?.short ?? ref.source)} · ${esc(ref.label)} · <a href="${esc(open)}" target="_blank" rel="noopener">Open</a></p>
  ${check}
</li>`;
  });
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Review · ${esc(trace.batch)}</title>
<style>
  :root { --ground: #0c0f14; --panel: #12161d; --line: #202733; --ink: #e6eaf0; --muted: #8a94a3; --accent: #5fc2b0; --no: #f0a596; color-scheme: dark; }
  body { margin: 0; background: var(--ground); color: var(--ink); font: 15px/1.5 system-ui, -apple-system, sans-serif; }
  main { max-width: 760px; margin: 0 auto; padding: 16px; }
  h1 { font-size: 1.3rem; } .intro { color: var(--muted); font-size: 0.9rem; }
  ol { list-style: none; padding: 0; margin: 0; }
  .row { padding: 14px 0; border-top: 1px solid var(--line); }
  .row p { margin: 0 0 6px; } a { color: var(--accent); }
  .where { font-size: 0.8rem; color: var(--muted); } .items { font-family: ui-monospace, monospace; font-size: 0.75rem; }
  .says { font-weight: 600; }
  .was { font-size: 0.88rem; color: var(--muted); } .was span { font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.08em; margin-right: 6px; }
  blockquote { margin: 6px 0; padding: 8px 10px; background: var(--panel); border-radius: 6px; font-size: 0.9rem; }
  .src { font-size: 0.85rem; color: var(--muted); }
  .check { font-size: 0.85rem; } .check.ok { color: var(--accent); } .check.no { color: var(--no); }
</style></head>
<body><main>
<h1>Review: batch ${esc(trace.batch)}</h1>
<p class="intro">${trace.statements.length} statements. Each shows what the page says, what it replaces when shortened, the source's own words, and where to check them. "Open" opens your copy at that page.</p>
<ol>
${rows.join('\n')}
</ol>
</main></body></html>`;
}
