// Each topic page against the approved layout (docs/audit/layout.json) and the stage 3
// trace: the right sections in the right order, every planned finding and gap written or
// ruled out, every reference and link resolvable.

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { dueSections, parseLayout } from '../../../scripts/audit/layout.ts';
import { AUDIT_DIR, layoutContext } from '../../../scripts/audit/render.ts';
import { RESOURCES } from '../../../shared/registry.ts';
import { sectionTags } from '../../../shared/topics/mdx.ts';
import { parseTrace } from '../../../shared/topics/trace.ts';

// The round being written. Pages from earlier rounds gain this round's sections too.
const CURRENT_ROUND = 1;

const TOPICS = new URL('../../../src/content/topics/', import.meta.url);
const STAGE3 = new URL('stage-3/', AUDIT_DIR);
const layout = parseLayout(JSON.parse(readFileSync(new URL('layout.json', AUDIT_DIR), 'utf8')));
const ctx = layoutContext(AUDIT_DIR);
const rawSources = JSON.parse(readFileSync(new URL('sources.json', AUDIT_DIR), 'utf8'));
const sources = new Map<string, { id: string; short?: string }>(
  (Array.isArray(rawSources) ? rawSources : rawSources.sources).map((s: { id: string }) => [s.id, s]),
);
const traces = readdirSync(STAGE3)
  .filter((f) => f.endsWith('.json'))
  .map((f) => parseTrace(JSON.parse(readFileSync(new URL(f, STAGE3), 'utf8'))));
const refs = new Map(traces.flatMap((t) => Object.entries(t.refs)));
const statements = traces.flatMap((t) => t.statements);
const dropped = traces.flatMap((t) => t.dropped);

/** The frontmatter fields the checks need (simple YAML: `key: value`, lists as `[a, b]`). */
function frontmatter(source: string): Record<string, string | string[]> {
  const block = /^---\n([\s\S]*?)\n---/.exec(source)?.[1] ?? '';
  return Object.fromEntries(
    block.split('\n').map((line) => {
      const [key, ...rest] = line.split(':');
      const value = rest.join(':').trim().replace(/^'(.*)'$/, '$1');
      return [key!.trim(), value.startsWith('[') ? value.slice(1, -1).split(',').map((s) => s.trim()) : value];
    }),
  );
}

const pages = readdirSync(TOPICS)
  .filter((f) => f.endsWith('.mdx'))
  .map((f) => ({ id: f.replace(/\.mdx$/, ''), source: readFileSync(new URL(f, TOPICS), 'utf8') }));

test('there is at least one topic page', () => expect(pages.length).toBeGreaterThan(0));

describe.each(pages)('$id', ({ id, source }) => {
  const plan = layout.pages.find((p) => p.id === id);
  const fm = frontmatter(source);
  const tags = sectionTags(source);
  const due = plan ? dueSections(layout, ctx, id, Math.max(plan.round, CURRENT_ROUND) as 1 | 2 | 3) : [];
  const mine = statements.filter((s) => s.page === id);

  test('is a page in layout.json, with its title and area', () => {
    expect(plan, `${id} is not in layout.json`).toBeDefined();
    expect({ title: fm.title, area: fm.area }).toEqual({ title: plan!.title, area: plan!.area });
  });

  test("its sections are the layout's due sections, in template order (joined ones count as present)", () => {
    const present = tags.flatMap((t) => [t.id, ...t.also]);
    expect([...present, 'sources'].sort()).toEqual(due.map((s) => s.id).sort());
    expect(tags.map((t) => t.id)).toEqual(due.map((s) => s.id).filter((s) => tags.some((t) => t.id === s)));
  });

  test('every source it lists is in sources.json with a short name, and every reference cites a listed source', () => {
    const listed = fm.sources as string[];
    for (const s of listed) expect(sources.get(s)?.short, `${s} needs a short name in sources.json`).toBeTruthy();
    for (const t of tags) for (const r of t.refs) expect(listed, `${t.id}: ref ${r}`).toContain(refs.get(r)?.source);
  });

  test('every link names a registry id', () => {
    const ids = [...source.matchAll(/<Link to="([^"]+)"/g)].map((m) => m[1]);
    for (const to of ids) expect(RESOURCES.some((r) => r.id === to), `unknown registry id ${to}`).toBe(true);
  });

  test("each section's markers list every reference its statements use", () => {
    for (const t of tags) {
      const used = new Set(mine.filter((s) => s.section === t.id || t.also.includes(s.section)).map((s) => s.ref));
      for (const r of used) expect(t.refs, `${t.id} uses ${r}`).toContain(r);
    }
  });

  test('every finding and gap planned for it is written (in a statement) or ruled out (dropped)', () => {
    const written = new Set([...mine.flatMap((s) => s.items), ...dropped.map((d) => d.item)]);
    const planned = due.flatMap((s) => [...s.findings, ...s.gaps]);
    expect(planned.filter((item) => !written.has(item))).toEqual([]);
  });

  // Task 9 adds the fresh reader's checks; until then this is expected to fail.
  test.fails('every statement from a gap, or that shortens older wording, has a fresh-reader check', () => {
    const gapIds = new Set(ctx.gaps.map((g) => g.id));
    const needing = mine.filter((s) => s.was !== undefined || s.items.some((i) => gapIds.has(i)));
    expect(needing.filter((s) => !s.recheck).map((s) => s.text)).toEqual([]);
  });
});
