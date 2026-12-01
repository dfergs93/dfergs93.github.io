// Content audit step 7: the whole layout the rebuilt site takes, and stage 3's content plan.
// docs/audit/layout.json is hand-written. These checks hold it to the audit's record: every
// kept finding and every gap still to be written has exactly one place, every old page has a
// new home, and every front-page id stays on exactly one page. renderContentPlan writes
// content-plan.md, the list stage 3 writes each page from.

import { z } from 'zod';
import { OLD_CARDIAC_URL, OLD_GUIDELINES_URL } from '../../shared/data/resources.ts';

import { SECTIONS, type SectionId } from '../../shared/topics/sections.ts';

export { SECTIONS, type SectionId };

const SECTION_IDS = SECTIONS.map((s) => s.id) as [SectionId, ...SectionId[]];
const ORDER = new Map<string, number>(SECTIONS.map((s, i) => [s.id, i]));
const TITLES = new Map<string, string>(SECTIONS.map((s) => [s.id, s.title]));
const BY_TITLE = new Map<string, SectionId>(SECTIONS.map((s) => [s.title, s.id]));

/** The template section a finding's home names ("Other guidelines differ" → differs). */
export function sectionFromHome(name: string): SectionId | undefined {
  return BY_TITLE.get(name);
}

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const text = z.string().trim().min(1);
const ref = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*#[a-z]+(-[a-z]+)*$/, 'expected page#section');

const sectionSchema = z.strictObject({
  id: z.enum(SECTION_IDS),
  /** Shared pages' sections this one links to instead of repeating them. */
  linksTo: z.array(ref).min(1).optional(),
  /** What fills the section beyond the findings and gaps placed in it. */
  note: text.optional(),
});

const pageSchema = z.strictObject({
  /** The page's slug and its first front-page id. */
  id: slug,
  title: text,
  area: slug,
  lead: text,
  /** Front-page ids on this page: the first is the page; a calculator id points at its Calculator section. */
  registry: z.array(slug).min(1),
  /** Old pages that redirect here. */
  replaces: z.array(z.url()),
  /** The top-level finding homes (the part before " › ") that land here. */
  homes: z.array(text),
  sections: z.array(sectionSchema).min(1),
  round: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  batch: text,
});

const layoutSchema = z.strictObject({
  areas: z.array(z.strictObject({ id: slug, label: text })).min(1),
  /** Every page on the two old sites. */
  oldPages: z.array(z.url()),
  /** Old pages (home pages, indexes) that redirect to the front page. */
  frontPage: z.strictObject({ replaces: z.array(z.url()) }),
  pages: z.array(pageSchema),
  /** A finding whose content belongs somewhere other than its home. */
  findingMoves: z.record(z.string(), ref),
  /** Where each gap to be written goes. */
  gapHomes: z.record(z.string(), ref),
});

export type Layout = z.infer<typeof layoutSchema>;
export type Page = Layout['pages'][number];
type Priority = 'now' | 'soon' | 'later' | 'no';

export type LayoutContext = {
  findings: { id: string; home: string; management: boolean }[];
  gaps: { id: string; priority?: Priority | undefined }[];
  /** The current registry's rows (shared/data/resources.ts). */
  registry: { id: string; title: string }[];
};

export function parseLayout(raw: unknown): Layout {
  const parsed = layoutSchema.safeParse(raw);
  if (parsed.success) return parsed.data;
  const problems = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
  throw new Error(`layout.json has ${problems.length} problem(s):\n${problems.map((p) => `  - ${p}`).join('\n')}`);
}

const CARDIAC_AREAS = new Set(['cardiac', 'congenital']);

/** The page's address on the rebuilt site: cardiac and congenital under /cardiac/, the rest under /guidelines/. */
export function pageUrl(p: Pick<Page, 'id' | 'area'>): string {
  return `/${CARDIAC_AREAS.has(p.area) ? 'cardiac' : 'guidelines'}/${p.id}/`;
}

const ROUND_OF: Record<Exclude<Priority, 'no'>, 1 | 2 | 3> = { now: 1, soon: 2, later: 3 };

type Placement = {
  problems: string[];
  /** 'page#section' → what is written there. */
  bySection: Map<string, { findings: LayoutContext['findings']; gaps: LayoutContext['gaps'] }>;
  front: string[];
  everyPage: string[];
  notKept: string[];
  pagesWithFindings: Set<string>;
};

/** Where every finding and gap goes, and what cannot be placed. */
function place(layout: Layout, ctx: LayoutContext): Placement {
  const problems: string[] = [];
  const sections = new Map(layout.pages.map((p) => [p.id, new Set<string>(p.sections.map((s) => s.id))]));
  const homeOwner = new Map<string, string>();
  for (const p of layout.pages) for (const h of p.homes) if (!homeOwner.has(h)) homeOwner.set(h, p.id);
  const out: Placement = { problems, bySection: new Map(), front: [], everyPage: [], notKept: [], pagesWithFindings: new Set() };
  const slot = (key: string) => {
    if (!out.bySection.has(key)) out.bySection.set(key, { findings: [], gaps: [] });
    return out.bySection.get(key)!;
  };
  const exists = (page: string, section: string) => sections.get(page)?.has(section) ?? false;

  for (const f of ctx.findings) {
    const move = layout.findingMoves[f.id];
    let page: string;
    let section: string;
    if (move) [page, section] = move.split('#') as [string, string];
    else {
      if (f.home.startsWith('Front page')) {
        out.front.push(f.id);
        continue;
      }
      if (f.home.startsWith('Not kept:')) {
        out.notKept.push(f.id);
        continue;
      }
      const [top, name] = f.home.split(' › ') as [string, string | undefined];
      if (top === 'Each topic page') {
        out.everyPage.push(f.id);
        continue;
      }
      const owner = homeOwner.get(top);
      if (!owner) {
        problems.push(`${f.id}: home "${f.home}" lands on no page`);
        continue;
      }
      const id = name === undefined ? undefined : sectionFromHome(name);
      if (!id) {
        problems.push(`${f.id}: home "${f.home}" names no section`);
        continue;
      }
      [page, section] = [owner, id];
    }
    if (!exists(page, section)) {
      problems.push(sections.has(page) ? `${f.id}: ${page} has no ${section} section` : `${f.id}: ${page} is not a page`);
      continue;
    }
    slot(`${page}#${section}`).findings.push(f);
    out.pagesWithFindings.add(page);
  }

  const findingIds = new Set(ctx.findings.map((f) => f.id));
  for (const id of Object.keys(layout.findingMoves)) if (!findingIds.has(id)) problems.push(`findingMoves names unknown finding ${id}`);

  const gapIds = new Set(ctx.gaps.map((g) => g.id));
  for (const id of Object.keys(layout.gapHomes)) if (!gapIds.has(id)) problems.push(`gapHomes names unknown gap ${id}`);
  for (const g of ctx.gaps) {
    const home = layout.gapHomes[g.id];
    if (g.priority === undefined) {
      problems.push(`gap ${g.id}: has no priority`);
      continue;
    }
    if (g.priority === 'no') {
      if (home) problems.push(`gap ${g.id}: priority no is cut but has a home`);
      continue;
    }
    if (!home) {
      problems.push(`gap ${g.id}: priority ${g.priority} has no home`);
      continue;
    }
    const [page, section] = home.split('#') as [string, string];
    if (!exists(page, section)) {
      problems.push(`gap ${g.id}: ${home} does not exist`);
      continue;
    }
    slot(home).gaps.push(g);
  }
  return out;
}

/**
 * The sections a page has by a given round, in template order, and what each is written
 * from. A section is due when it holds a finding, a gap whose priority falls in this round
 * or an earlier one, a link or a note; Sources is always due.
 */
export function dueSections(
  layout: Layout,
  ctx: LayoutContext,
  pageId: string,
  round: 1 | 2 | 3,
): { id: SectionId; findings: string[]; gaps: string[] }[] {
  const page = layout.pages.find((p) => p.id === pageId);
  if (!page) throw new Error(`unknown page ${pageId}`);
  const placed = place(layout, ctx);
  const due: { id: SectionId; findings: string[]; gaps: string[] }[] = [];
  for (const s of page.sections) {
    const slot = placed.bySection.get(`${page.id}#${s.id}`);
    const findings = (slot?.findings ?? []).map((f) => f.id);
    const gaps = (slot?.gaps ?? []).filter((g) => g.priority !== undefined && g.priority !== 'no' && ROUND_OF[g.priority] <= round).map((g) => g.id);
    const linked = (s.linksTo?.length ?? 0) > 0 || s.note !== undefined;
    if (s.id === 'sources' || findings.length || gaps.length || linked) due.push({ id: s.id, findings, gaps });
  }
  return due.sort((a, b) => ORDER.get(a.id)! - ORDER.get(b.id)!);
}

const sortedList = (xs: string[]) => [...xs].sort().join(', ');

/** Everything that keeps the layout from being stage 3's complete input; empty when it is. */
export function layoutProblems(layout: Layout, ctx: LayoutContext): string[] {
  const placed = place(layout, ctx);
  const problems = [...placed.problems];
  const areas = new Set(layout.areas.map((a) => a.id));
  const sectionsOf = new Map(layout.pages.map((p) => [p.id, new Set<string>(p.sections.map((s) => s.id))]));

  const seenPages = new Set<string>();
  const homeClaims = new Map<string, string[]>();
  const registryOn = new Map<string, string[]>();
  const batchRounds = new Map<string, Set<number>>();

  for (const p of layout.pages) {
    if (seenPages.has(p.id)) problems.push(`duplicate page id ${p.id}`);
    seenPages.add(p.id);
    if (!areas.has(p.area)) problems.push(`${p.id}: unknown area "${p.area}"`);
    if (p.registry[0] !== p.id) problems.push(`${p.id}: its first registry id must be its slug`);
    for (const id of p.registry) registryOn.set(id, [...(registryOn.get(id) ?? []), p.id]);
    for (const h of p.homes) homeClaims.set(h, [...(homeClaims.get(h) ?? []), p.id]);
    batchRounds.set(p.batch, (batchRounds.get(p.batch) ?? new Set()).add(p.round));

    let last = -1;
    for (const s of p.sections) {
      const at = ORDER.get(s.id)!;
      if (at <= last) problems.push(`${p.id}: section ${s.id} is out of order or repeated`);
      else last = at;
      const here = `${p.id}#${s.id}`;
      for (const link of s.linksTo ?? []) {
        const [target, section] = link.split('#') as [string, string];
        if (target === p.id) problems.push(`${here} links to its own page`);
        else if (!sectionsOf.get(target)?.has(section)) problems.push(`${here} links to ${link}, which does not exist`);
      }
      const filled = placed.bySection.get(here);
      if (s.id !== 'sources' && !s.linksTo?.length && !s.note && !filled?.findings.length && !filled?.gaps.length) problems.push(`${here} has nothing in it`);
    }
    if (!p.sections.some((s) => s.id === 'sources')) problems.push(`${p.id}: has no sources section`);

    const gaps = p.sections.flatMap((s) => placed.bySection.get(`${p.id}#${s.id}`)?.gaps ?? []);
    if (placed.pagesWithFindings.has(p.id)) {
      if (p.round !== 1) problems.push(`${p.id}: has existing content, so it belongs in round 1`);
    } else if (!gaps.length) problems.push(`${p.id}: has nothing to write`);
    else {
      const earliest = Math.min(...gaps.map((g) => ROUND_OF[g.priority as Exclude<Priority, 'no'>]));
      if (p.round !== earliest) problems.push(`${p.id}: is new, so it belongs in round ${earliest}, with its earliest gap`);
    }
  }

  for (const [home, pages] of homeClaims) if (pages.length > 1) problems.push(`home "${home}" is claimed by ${pages.length} pages: ${pages.join(', ')}`);
  for (const [batch, rounds] of batchRounds) if (rounds.size > 1) problems.push(`batch "${batch}" spans rounds ${[...rounds].sort().join(', ')}`);
  for (const [id, pages] of registryOn) if (pages.length > 1) problems.push(`registry id ${id} is on ${pages.length} pages: ${sortedList(pages)}`);
  for (const { id } of ctx.registry) if (!registryOn.has(id)) problems.push(`registry id ${id} is on no page`);

  const old = new Set(layout.oldPages);
  const replacedBy = new Map<string, string[]>();
  const claim = (who: string, urls: string[]) => {
    for (const u of urls) {
      if (!old.has(u)) problems.push(`${who} replaces ${u}, which is not an old page`);
      replacedBy.set(u, [...(replacedBy.get(u) ?? []), who]);
    }
  };
  claim('front page', layout.frontPage.replaces);
  for (const p of layout.pages) claim(p.id, p.replaces);
  const listed = new Set<string>();
  for (const u of layout.oldPages) {
    if (listed.has(u)) {
      problems.push(`old page ${u} is listed twice`);
      continue;
    }
    listed.add(u);
    if (!u.startsWith(OLD_GUIDELINES_URL) && !u.startsWith(OLD_CARDIAC_URL)) {
      problems.push(`old page ${u} is not on either old site`);
      continue;
    }
    const by = replacedBy.get(u) ?? [];
    if (!by.length) problems.push(`old page ${u} has no new home`);
    else if (by.length > 1) problems.push(`old page ${u} is replaced by ${by.length}: ${by.join(', ')}`);
  }
  return problems;
}

const cell = (s: string) => s.replaceAll('|', '\\|');

function sectionRow(layout: Layout, p: Page, s: Page['sections'][number], placed: Placement): string {
  const filled = placed.bySection.get(`${p.id}#${s.id}`);
  const findings = [...(filled?.findings ?? [])].sort((a, b) => Number(b.management) - Number(a.management));
  const parts: string[] = [];
  if (findings.length) parts.push(findings.map((f) => (f.management ? `**M** ${f.id}` : f.id)).join(', '));
  if (filled?.gaps.length) parts.push(filled.gaps.map((g) => `${g.id} (${g.priority})`).join(', '));
  for (const link of s.linksTo ?? []) {
    const [target, section] = link.split('#') as [string, string];
    const page = layout.pages.find((x) => x.id === target);
    const later = page && page.round > p.round ? ` (round ${page.round})` : '';
    parts.push(`→ ${page ? pageUrl(page) : `/${target}/`}#${section}${later}`);
  }
  if (s.note) parts.push(cell(s.note));
  if (!parts.length && s.id === 'sources') parts.push("the page's sources, with its sign-off date");
  return `| ${TITLES.get(s.id)} | ${parts.join('; ')} |`;
}

/** content-plan.md: the template, the areas, then every page by round and batch with what each section is written from. */
export function renderContentPlan(layout: Layout, ctx: LayoutContext): string {
  const placed = place(layout, ctx);
  const areaLabel = new Map(layout.areas.map((a) => [a.id, a.label]));
  const current = new Map(ctx.registry.map((r) => [r.id, r.title]));
  const linkedFrom = new Map<string, string[]>();
  for (const p of layout.pages)
    for (const s of p.sections)
      for (const link of s.linksTo ?? []) {
        const target = link.split('#')[0]!;
        if (!linkedFrom.get(target)?.includes(p.id)) linkedFrom.set(target, [...(linkedFrom.get(target) ?? []), p.id]);
      }

  const lines = [
    '# Content plan and layout',
    '',
    'Generated from `layout.json` by `npm run audit:render`: edit the JSON, not this file.',
    'How the layout was decided, and the owner\'s approval, are in `README.md` under "Step 7".',
    '',
    'Each section lists what stage 3 writes it from: finding ids (**M**: could change management),',
    'gap ids with their priority, and → a shared page\'s section it links to instead of repeating it',
    '(marked with its round when that page is written later).',
    'A gap sits at its main section; its `home` in gaps.json says what else it adds and where.',
    '',
    '## Page template',
    '',
    'Every page uses these sections in this order and shows only the ones it has.',
    '',
    '| # | Section |',
    '|---|---|',
    ...SECTIONS.map((s, i) => `| ${i + 1} | ${s.title} |`),
    '',
  ];
  if (placed.everyPage.length) lines.push(`Every page's Sources section also follows: ${placed.everyPage.join(', ')}.`, '');

  lines.push('## Areas', '', '| Area | Pages |', '|---|---|');
  for (const a of layout.areas) lines.push(`| ${cell(a.label)} | ${layout.pages.filter((p) => p.area === a.id).length} |`);
  lines.push('');

  for (const round of [1, 2, 3] as const) {
    const pages = layout.pages.filter((p) => p.round === round);
    const additions = layout.pages
      .filter((p) => p.round < round)
      .map((p) => ({ page: p.id, gaps: p.sections.flatMap((s) => placed.bySection.get(`${p.id}#${s.id}`)?.gaps ?? []).filter((g) => g.priority !== 'no' && g.priority !== undefined && ROUND_OF[g.priority] === round) }))
      .filter((a) => a.gaps.length);
    if (!pages.length && !additions.length) continue;
    lines.push(`## Round ${round}`, '');
    if (additions.length) lines.push(`Also in this round, on pages written earlier: ${additions.map((a) => `${a.page} (${a.gaps.map((g) => g.id).join(', ')})`).join('; ')}.`, '');
    const batches = [...new Set(pages.map((p) => p.batch))];
    for (const batch of batches) {
      lines.push(`### ${cell(batch)}`, '');
      for (const p of pages.filter((x) => x.batch === batch)) {
        const meta = [
          `Area: ${areaLabel.get(p.area) ?? p.area}`,
          `Lead: ${cell(p.lead)}`,
          `Front-page ids: ${p.registry.join(', ')}`,
          p.replaces.length ? `Replaces ${p.replaces.length} old page${p.replaces.length > 1 ? 's' : ''}` : 'New address',
        ];
        if (linkedFrom.has(p.id)) meta.push(`Linked from ${linkedFrom.get(p.id)!.join(', ')}`);
        lines.push(`#### ${cell(p.title)} · \`${pageUrl(p)}\``, '', meta.join(' · '), '', '| Section | Written from |', '|---|---|');
        for (const s of p.sections) lines.push(sectionRow(layout, p, s, placed));
        lines.push('');
      }
    }
  }

  if (placed.front.length) lines.push('## Front page', '', `Findings about the front page's rows and areas, applied when the rows change: ${placed.front.join(', ')}.`, '');
  if (placed.notKept.length) lines.push('## Not kept', '', `Findings recorded as not carried into any page: ${placed.notKept.join(', ')}.`, '');

  lines.push('## Front-page rows', '', '| Id | Page | Address | |', '|---|---|---|---|');
  for (const p of layout.pages) {
    p.registry.forEach((id, i) => {
      const toCalc = i > 0 && p.sections.some((s) => s.id === 'calculator');
      // A page's own row takes the page's title; a calculator row keeps its own.
      const was = current.get(id);
      const title = i > 0 && was ? was : p.title;
      const status = was === undefined ? 'new' : was === title ? 'current' : `current, retitled from "${cell(was)}"`;
      lines.push(`| ${id} | ${cell(title)} | ${pageUrl(p)}${toCalc ? '#calculator' : ''} | ${status} |`);
    });
  }
  lines.push('');

  const target = new Map<string, string>();
  for (const u of layout.frontPage.replaces) target.set(u, '/');
  for (const p of layout.pages) for (const u of p.replaces) target.set(u, pageUrl(p));
  lines.push('## Redirect map', '', '| Old page | New page |', '|---|---|');
  for (const u of layout.oldPages) lines.push(`| ${u} | ${target.get(u) ?? '(none)'} |`);
  lines.push('');
  return lines.join('\n');
}
