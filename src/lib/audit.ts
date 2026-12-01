// The audit records the topic pages read at build time: the stage 3 traces (reference
// markers) and the sources (names, citations, links).

import rawSources from '../../docs/audit/sources.json';
import { parseTrace, type Ref, type Trace } from '../../shared/topics/trace.ts';

export type SourceInfo = { id: string; short?: string; citation: string; url: string };

const files = import.meta.glob<unknown>('../../docs/audit/stage-3/*.json', { eager: true, import: 'default' });

export const TRACES: Trace[] = Object.values(files).map(parseTrace);

const REFS = new Map<string, Ref>(TRACES.flatMap((t) => Object.entries(t.refs)));
const SOURCES = new Map<string, SourceInfo>(
  ((Array.isArray(rawSources) ? rawSources : (rawSources as { sources: SourceInfo[] }).sources) as SourceInfo[]).map((s) => [s.id, s]),
);

export function refById(id: string): Ref {
  const ref = REFS.get(id);
  if (!ref) throw new Error(`unknown ref ${id} (docs/audit/stage-3/)`);
  return ref;
}

export function sourceById(id: string): SourceInfo {
  const source = SOURCES.get(id);
  if (!source) throw new Error(`unknown source ${id} (docs/audit/sources.json)`);
  return source;
}

/** The refs a page's statements cite, by source, in trace order: what its Sources list says each source was used for. */
export function pageRefs(page: string): Map<string, { id: string; ref: Ref; section: string }[]> {
  const out = new Map<string, { id: string; ref: Ref; section: string }[]>();
  const seen = new Set<string>();
  for (const t of TRACES) {
    for (const s of t.statements) {
      if (s.page !== page || seen.has(`${s.ref}#${s.section}`)) continue;
      seen.add(`${s.ref}#${s.section}`);
      const ref = refById(s.ref);
      if (!out.has(ref.source)) out.set(ref.source, []);
      out.get(ref.source)!.push({ id: s.ref, ref, section: s.section });
    }
  }
  return out;
}
