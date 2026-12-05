# Radiology reference (dfergs93.github.io)

One public site for residents and radiologists: a front page that finds any
guideline, calculator or cardiac imaging reference in a click or two. Astro
builds static pages for GitHub Pages; one Cloudflare Worker (`radref`) counts
opens anonymously.

## Publishing

- This repo is the GitHub user site, so it is served at `https://dfergs93.github.io/`.
- `main` is live: every push to `main` deploys (`.github/workflows/deploy.yml`).
  Work on a branch; merge only what is ready to publish.
- The repo is public. Never commit secrets, patient information or the owner's email.
- Pages builds from GitHub Actions; only `main` may deploy (the github-pages environment's
  branch rule). Stage 1 went live on 2026-11-24.
- To undo a bad deploy: `git revert` the change on `main` and push, or re-run an earlier
  successful Deploy run (`gh run list --workflow deploy.yml`, then `gh run rerun <id>`).
  Never switch Pages back to the legacy branch build: `main`'s root is the site's source,
  not a site, and the ORCA pages would disappear from `/orca-website-docs/`.

## The ORCA pages are immutable

`public/orca-website-docs/privacy-policy.html` and `orca-usage-guide.html` are linked
from the ORCA Chrome Web Store listing and must ship byte-identical at
`/orca-website-docs/`. Their sha256 hashes are pinned in `scripts/check-dist.ts` and
`test/unit/orca-pages.test.ts`; CI fails on any change. Do not edit, reformat or move them.

Never create `/guidelines_manager/`, `/cardiac-imaging-resources/` or
`/radiology-protocols/` here: other repos' Pages sites serve those paths.

## The registry

`shared/data/resources.ts` is the single source of truth: every list, the search,
Popular, favorites and the Worker read from it. `shared/schema.ts` validates it when
it is imported, so a bad entry fails `npm run build` and every test.

To add a resource:
1. Add an entry with a new permanent `id` (favorites and counts are keyed by it; never
   rename one), exactly one `area` (`shared/areas.ts`), `version` as the linked page
   states it (`'none'` written out if it follows no versioned guideline), a summary of at
   most 110 characters, at least two `aliases` (everyday words, abbreviations,
   misspellings) and the page `url`.
2. `npm test`; add a search test in `test/unit/search.test.ts` if people will look for it
   by a word that isn't in its title.
3. Version labels and summaries are clinical statements: the owner signs them off.
4. Redeploy the Worker (`npm run worker:deploy`, owner's go-ahead) when ids are added:
   it accepts only the ids it was deployed with, so opens of a new resource are
   dropped until then. A push to `main` deploys the site, not the Worker.

### Adding a quick calculator

A calculator with a module in `shared/calculators/` gets a `calc` button on its row
that opens a quick view under it (`src/scripts/quick-calc.ts` builds it from the
module's fields). To add one:
1. Write the module to the contract in `shared/calculators/types.ts`: fields with
   address-ready keys (`hct`, `pre_myo`), a pure `compute`, `implements`, and a
   `citation` that is always filled in (say "local practice" where a threshold isn't
   published). Copy clinical wording from the page it replaces; the owner signs it off.
2. Register it in `shared/calculators/index.ts`.
3. Test it with a hand-worked example, every band edge, every invalid case, and a
   parity table against the page it replaces (`test/unit/calculators/`).
A guideline whose table or flowchart is the calculator on its topic page also declares a
`chart` (plain data: tables, rows that stand for choices, size columns, bands), and each
`ok` outcome names the cell it comes from in `at`, or an `exit` for answers outside the
table. Test that every cell is reachable and says what `compute` says there (see
`fleischner.test.ts`). A choice that may stay unchosen is `optional` (the quick view adds
"None"; the page draws toggle buttons).
A guideline drawn as a flowchart declares `kind: 'flow'` instead (adrenal, Bosniak): nodes
ask one field each; a branch stands for a choice `value` or an explicit `range`
(`gt`/`gte`/`lt`/`lte`, edges as the source words them); ends hold the advice, and `at` is
`{ flow, end }`. The contract test runs `flowProblems` on every flow (one of value or range,
no dangling `next`, no loops, all reachable). A choice a flow asks is drawn only as its
branches. Values a flow asks about that the module works out (adrenal washout) come from
`derive`. A table counts sizes to whole mm by `round` unless it says `sizeCount: 'floor'`
(LI-RADS, which sets no rounding rule).

## Adding a topic page (stage 3)

Design: `docs/superpowers/specs/2026-11-30-topic-pages-design.md`; approved look:
`docs/superpowers/mockups/2026-11-30-topic-page-b.html`. The plan of record is
`docs/audit/layout.json` (rendered as `content-plan.md`): which pages, which sections, and
which audit findings and gaps each section is written from.
1. Write `src/content/topics/<slug>.mdx` (the slug is the page's first registry id). The
   frontmatter: `title` and `area` as in layout.json, `lead`, `version`, `sources` (ids in
   `docs/audit/sources.json`, each with a `short` name; a marker's number is its place in
   this list), `checked: pending`, `description`.
2. One `<Section id="…" refs={[…]}>` per section the layout gives the page this round, one
   per line with `id` first, in template order (`shared/topics/sections.ts`). A Calculator
   that is the guideline's management table names it: `also={['management']}`. Use
   `<Scope><Use>…</Use><NotFor>…</NotFor></Scope>` for Applies to, `<Link to="id">` for
   other pages, `<ChartCalculator id="…" />` for the calculator.
3. Writing rules (owner, 2026-11-30): short lines, one fact each; tables for categories,
   thresholds and intervals; only what is specific to this guideline; shortening never
   drops a condition, number or hedge.
4. Trace every clinical statement in `docs/audit/stage-3/<batch>.json`: the findings and
   gaps it carries, the ref (source, label, the owner's PDF page, a short quote), `was`
   when it shortens older wording. New and shortened statements get a fresh reader's
   `recheck` against the source before the owner sees them.
   `test/unit/topics/conformance.test.ts` fails until the page matches its layout and
   every planned item is written or ruled out.
5. Point the registry row at the new page (and its title, if the layout retitles it).
   Redeploy the Worker only if ids were added.
6. The owner reviews a preview on desktop and phone with `npm run review -- <batch>`, signs
   off, and the page's `checked` becomes the sign-off date, quoted (`checked: '2026-12-01'`;
   YAML turns a bare date into a Date, which the schema refuses). `check:dist` (run by CI and
   the deploy) refuses a page still at `pending`.
7. After the merge, redirect each replaced old page in its own repo (`guidelines_manager`
   uses `mkdocs-redirects`), on the owner's go.
8. Anything that waits on the owner (a ruling, a PDF, a go-ahead) goes in
   `docs/audit/owner-items.md` with a new id, the page it holds and a recommendation; an
   answered item moves to its Answered list with where the ruling was recorded. Drafts of
   held pages are kept on the local branch `held-drafts` (their plan workspaces are
   git-ignored).

Popular is `shared/data/popular.ts`, chosen and ordered by the owner. Within an area,
entries with `areaRank` come first, then the rest alphabetically. Areas with no entries
are not shown. Old guideline pages that are empty placeholders are not listed; see
`docs/audit-notes.md`.

## Running things

```sh
npm run dev                # site on localhost:4321
npm test                   # unit tests + Worker tests (workerd + D1)
npm run e2e                # Playwright, desktop + 360 px phone (builds first)
npm run typecheck          # astro check + the Worker's tsconfig
npm run check:dist         # after a build: ORCA hashes, required pages, foreign paths
npm run check:links        # every registry url answers 200 (live network; own topic pages in dist/)
npm run review -- <batch>  # the owner's review page, 127.0.0.1:4330 (local only; pages as images need poppler)
npm run worker:dev         # Worker on localhost:8787 (after npm run db:migrate:local)
npm run worker:deploy      # deploy the Worker (owner's go-ahead)
npm run db:migrate:remote  # apply D1 migrations in Cloudflare (owner's go-ahead)
npm run counts             # opens per resource over 7, 30 and 90 days
```

Node 26 (`.nvmrc`). Dependencies are pinned to exact versions.

Astro 7 backgrounds `astro preview` when it detects an AI agent; Playwright starts it
with `--ignore-lock`, which keeps it in the foreground. Stop a stray background preview
with `npx astro preview stop`.

## Where things live

- Design: `docs/superpowers/specs/2026-11-24-radiology-reference-site-design.md` (stages 1–4).
- Stage 1 plan: `docs/superpowers/plans/2026-11-24-radiology-site-stage-1.md`.
- Stage 2 input: `docs/audit-notes.md` (version gaps, inconsistencies, placeholder pages).
- Stage 3: design `docs/superpowers/specs/2026-11-30-topic-pages-design.md`, plans in
  `docs/superpowers/plans/` (first: `2026-11-30-topic-pages-1a-i.md`), traces in
  `docs/audit/stage-3/`, pages in `src/content/topics/`.
- Waiting on the owner: `docs/audit/owner-items.md` (questions, files, commands).
- `shared/`: registry, areas, ordering, search (used by pages, browser and Worker).
- `src/`: Astro pages, components, styles and the browser scripts (`src/scripts/front.ts`).
- `worker/`: the `radref` Worker, its D1 migrations and `sql/counts.sql`.

## Look and behaviour rules

- Dark for every visitor by default, whatever the device setting; light only via the
  header switch (`radref:theme`). Never use `prefers-color-scheme`.
- Raw colours only in `src/styles/tokens.css`; every text colour ≥ 4.5:1 on `--ground`
  and `--panel` (tested). No gradients, box-shadows, `backdrop-filter`, emoji or card grids.
- One accent colour, for the calculator mark, the selected item and focus only. On topic
  pages the lit table cell is the selected item: `--hit` with a 2 px accent outline.
- Applies to panels are tinted (`--yes-bg`/`--no-bg`, headings `--yes-ink`/`--no-ink`; owner,
  2026-11-30): colour, not ticks or crosses.
- Topic-page headings step down by at least 1.2 each level, as on the old guidelines site
  (owner, 2026-12-01): title 2rem, section 1.5rem, sub-heading 1.2rem in the text colour,
  text 1rem, with room above each sub-heading. No small grey capitals for headings (tested).
- Hover effects wait 100 ms (`--hover-delay`); leaving is immediate. No coloured edge stripes.
- IBM Plex Sans 400/600 and Plex Mono 400, self-hosted; tabular numerals on counts and versions.
- No cookies or accounts. Local storage holds only `radref:favorites` and `radref:theme`
  (plus a probe key written and removed at once). Everything works when storage is blocked.
- Opening a resource sends its id with `navigator.sendBeacon`; it never delays navigation.
  The Worker stores resource id, day and count only.
