// The stage 3 trace record (docs/audit/stage-3/<batch>.json): one entry per clinical
// statement on a batch's pages, with the audit finding or gap it carries out and the place
// in the source it comes from. The pages' reference pop-ups and the owner's review page are
// both built from it. Design: docs/superpowers/specs/2026-11-30-topic-pages-design.md.

import { z } from 'zod';
import { SECTIONS, type SectionId } from './sections.ts';

const text = z.string().trim().min(1);
const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be lowercase words joined by hyphens');

const refSchema = z.strictObject({
  /** A source id in docs/audit/sources.json. */
  source: id,
  /** Where in the source, for people: "Table, journal p230". */
  label: text,
  /** The page in the owner's PDF (not the printed page), for links that open at it. */
  pdfPage: z.number().int().positive().optional(),
  /** The source's own words at that place, kept short. */
  quote: text,
  /** For web sources: the passage a text-fragment link highlights. */
  fragment: text.optional(),
});

const statementSchema = z.strictObject({
  page: id,
  section: z.enum(SECTIONS.map((s) => s.id) as [SectionId, ...SectionId[]]),
  /** The statement as the page words it. */
  text,
  /** The audit findings and gaps it carries out. */
  items: z.array(text),
  ref: id,
  /** The wording it replaces, when it shortens the old page's or the module's text. */
  was: text.optional(),
  /** The fresh reader's check against the source (new and shortened statements). */
  recheck: z.strictObject({ agrees: z.boolean(), note: text }).optional(),
});

const traceSchema = z.strictObject({
  batch: text,
  refs: z.record(id, refSchema),
  statements: z.array(statementSchema),
  /** Planned items not carried over, each with the owner's ruling. */
  dropped: z.array(z.strictObject({ item: text, why: text, ruling: text })),
});

export type Ref = z.infer<typeof refSchema>;
export type Statement = z.infer<typeof statementSchema>;
export type Trace = z.infer<typeof traceSchema>;

export function parseTrace(raw: unknown): Trace {
  const parsed = traceSchema.safeParse(raw);
  if (parsed.success) return parsed.data;
  const problems = parsed.error.issues.map((i) => {
    const where = i.path.join('.');
    const keys = i.code === 'unrecognized_keys' ? ` (${i.keys.join(', ')})` : '';
    return `${where || 'trace'}: ${i.message}${keys}`;
  });
  throw new Error(`trace has ${problems.length} problem(s):\n${problems.map((p) => `  - ${p}`).join('\n')}`);
}

/** Problems across all batches' traces, given the audit's sources; empty when sound. */
export function traceProblems(traces: Trace[], sources: { id: string; short?: string | undefined }[]): string[] {
  const problems: string[] = [];
  const byId = new Map(sources.map((s) => [s.id, s]));
  const refOwner = new Map<string, string>();
  for (const t of traces) {
    for (const [refId, ref] of Object.entries(t.refs)) {
      const owner = refOwner.get(refId);
      if (owner) problems.push(`ref ${refId} is in two traces: ${owner} and ${t.batch}`);
      else refOwner.set(refId, t.batch);
      const source = byId.get(ref.source);
      if (!source) problems.push(`${t.batch}: ref ${refId} cites unknown source ${ref.source}`);
      else if (!source.short) problems.push(`${t.batch}: ref ${refId} cites ${ref.source}, which has no short name`);
    }
  }
  for (const t of traces) {
    for (const s of t.statements) {
      const where = `${t.batch}: statement "${s.text}" (${s.page}#${s.section})`;
      if (!refOwner.has(s.ref)) problems.push(`${where} names missing ref ${s.ref}`);
      if (s.recheck && !s.recheck.agrees) problems.push(`${where}: the fresh reader disagrees: ${s.recheck.note}`);
    }
  }
  return problems;
}
