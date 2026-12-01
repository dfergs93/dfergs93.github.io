# Stage 3, plan 1a-i: the topic-page template and the Fleischner page

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The first rebuilt topic page, "Incidental pulmonary nodules" at `/guidelines/fleischner/`. It is built on the stage 3 template, and the Fleischner table is its calculator. It goes live with section pages, header links, the registry switch and a redirect from the old page. Everything waits for the owner's sign-off.

**Architecture:**
- **Pages:** an Astro content collection of MDX topic pages, rendered by one route per section with shared components (Section, Scope, Link, ChartCalculator). Reference markers read a per-batch trace record in `docs/audit/stage-3/`.
- **Calculators:** the contract gains a plain-data chart (tables, with bands) and optional choice fields. The page draws the chart, a pure helper says what to light, and a page script drives it from the same module the front page's quick view uses.
- **Review page:** a git-ignored local server serves the owner's review page and PDFs, only for the preview.

**Tech Stack:** Astro 7.4.13 + `@astrojs/mdx` 8.1.6 (new, pinned exact), TypeScript, zod 4, Vitest 5, Playwright 1.65. The old guidelines site is MkDocs Material, with `mkdocs-redirects` added there.

**Spec:** `docs/superpowers/specs/2026-11-30-topic-pages-design.md` (approved 2026-11-30). Approved look:
`docs/superpowers/mockups/2026-11-30-topic-page-b.html`.

## Global Constraints

- Work on branch `topic-pages` (main checkout, not a worktree, as on earlier plans). `main` is live, so nothing merges without the owner's go.
- ORCA pages byte-identical; never create `/guidelines_manager/`, `/cardiac-imaging-resources/` or `/radiology-protocols/`.
- Public repo: no secrets, patient information or the owner's details. `audit-sources/` PDFs are never committed or served by the public site.
- Raw colours only in `src/styles/tokens.css`; every text colour ≥ 4.5:1 on the backgrounds it sits on (tested). No gradients, box-shadows, `backdrop-filter`, emoji or card grids. Dark by default, light only via `[data-theme="light"]`; never `prefers-color-scheme`.
- One accent colour, for the calculator mark, the selected item (the lit cell, pressed buttons) and focus only. Hover effects wait `--hover-delay` (100 ms); leaving is immediate. Pop-ups ease in.
- No horizontal page scroll at 320 px. e2e runs desktop and a 360 px phone.
- Writing rules (spec): short lines, one fact each; categories, thresholds and intervals in tables; Applies to is "Use for" / "Not for"; a section only when it says something specific to this guideline; shortening never drops a condition, number or hedge ("consider", "optional", "may").
- Every clinical statement on the page has a trace entry; new statements (from gaps) and shortened lines get a fresh-reader check before the owner sees them.
- Reuse terms (spec): tables and charts restate the source in the site's own words, keeping its categories, numbers and structure. No figure, image or run of the source's sentences is copied. Trace quotes stay short, as in stage 2.
- Dependencies pinned to exact versions.
- Owner-gated (stop and ask): the preview review, the merge to `main`, the push of the old site's redirect, any Worker deploy (none expected: no new registry ids in 1a-i).

## Decisions this plan makes (from the spec's "left to the builder", or settling a gap in it)

- **Sections in MDX** are `<Section id="…">` components, one per section, `id` first on the tag, in template order. A joined section is named in `also`: `<Section id="calculator" also={['management']}>`.
- **The page's sources** are listed in frontmatter (`sources`, in Sources-list order). A marker's number is its source's position in that list.
- **Sign-off date:** `checked` is `'pending'` until the owner signs off. A pending page shows "Checked: pending" and carries `data-checked="pending"`. `check:dist`, which CI and the deploy run, fails on it, so an unsigned page can't go live.
- **The benign exit** is an optional choice field. The page shows toggle buttons headed "No follow-up needed if". The quick view, whose radios can't be unticked, adds a leading "None" option, ticked by default.
- **Section pages** reuse `ResourceRow` without the front page's script. Stars and quick views stay on the front page for now. A row's title, version, calc mark and summary show, and its link goes to the topic page or to the old page. This is narrower than the spec's "(star, calculator mark, version)", so it is stated at the owner's review and the owner can ask for stars there.
- **Only `tables` charts now.** The `flow` kind arrives with the adrenal page (plan 1a-ii), when it has a first user. Likewise, a `<LocalPractice>` label arrives with the first page that has a local-practice line; Fleischner has none.
- **The link check:** `check:links` checks this site's own topic pages in the build (`dist/`), not on the live network. On the merge commit, CI would otherwise fetch the new address before the deploy has published it.

## Review Focus

1. **A pasted address with junk** (`?type=foo&size=abc`, `?size=0.7`, `?benign=x`): the page shows the module's "Still needed" or "invalid" message, lights nothing it shouldn't, and never throws. Test: Task 6, `address prefill ignores unknown values and shows the module's message`.
2. **Tap a cell, then type a size in another column:** the typed size wins, the lit cell moves to its column and Copy turns on. Test: Task 6, `a typed size overrides a tapped column`.
3. **A benign feature chosen, then the type changed or the benign choice cleared:** the answer stays "No follow-up" while benign is chosen, and returns to the table's advice when cleared. Test: Task 4 (module) and Task 6 (page).
4. **A reference pop-up near the right edge on a 320 px phone:** it opens inside the viewport, and closes on Escape, an outside tap or a second tap. Test: Task 5, `reference pop-up stays on screen at 320 px and closes`.
5. **No JavaScript:** the page still shows every table, the inputs and result are hidden, and markers are links to the Sources list. Test: Task 6, `without JavaScript the tables show and markers link to Sources`.

---

### Task 1: Layout record: Fleischner's Reporting dropped, sections due by round, shared section list

**Files:**
- Create: `shared/topics/sections.ts`
- Modify: `scripts/audit/layout.ts` (import SECTIONS from shared; add `dueSections`), `docs/audit/layout.json`, `docs/audit/gaps.json` (the reporting gap's `home` text), `docs/audit/README.md` (one line under step 7)
- Regenerate: `docs/audit/content-plan.md`, `docs/audit/gaps.md` (`npm run audit:render`)
- Test: `test/unit/audit/layout.test.ts`, `test/unit/audit/records.test.ts`

**Interfaces:**
- Produces: `shared/topics/sections.ts` exports `SECTIONS` (the same ten `{ id, title }` in template order, moved from layout.ts), `type SectionId`, `sectionTitle(id: SectionId): string`.
- Produces: `dueSections(layout: Layout, ctx: LayoutContext, pageId: string, round: 1 | 2 | 3): { id: SectionId; findings: string[]; gaps: string[] }[]`. The result is in template order. A section is due when it has a finding, a gap whose priority round ≤ `round`, a `linksTo` or a `note`; `sources` is always due. An unknown page throws `unknown page <id>`.

- [ ] **Step 1: Write the failing tests.** In `layout.test.ts`:
  - `dueSections lists a page's sections for a round`: on a fixture of one page with a finding in Applies to, a "soon" gap in Technique and a `linksTo` in Differs, round 1 → `['applies-to','differs','sources']` and round 2 adds `technique`.
  - `dueSections throws for an unknown page`.

  In `records.test.ts`:
  - `fleischner's round 1 sections` against the real records: `['applies-to','calculator','categories','management','measurement','differs','background','sources']`, with `reporting-incidental-nodules-always-give-a-recom` among the Measurement gaps.
- [ ] **Step 2: Run** `npx vitest run -c vitest.unit.config.ts test/unit/audit`. Expected: FAIL (`dueSections` not exported; the records test sees Reporting).
- [ ] **Step 3: Implement.**
  - Move SECTIONS to `shared/topics/sections.ts` and import it in layout.ts.
  - Add `dueSections`, reusing `place()`.
  - In `layout.json`: remove `{ "id": "reporting" }` from the fleischner page and set `gapHomes["reporting-incidental-nodules-always-give-a-recom"]` to `"fleischner#measurement"`.
  - In `gaps.json`, set that gap's `home` to `"Incidental pulmonary nodules › Measurement (compare with the earliest prior CT)"`.
  - Add a README line under step 7: "Stage 3 (2026-11-30, owner): the Fleischner page has no Reporting section; its one specific line moved to Measurement."
  - Run `npm run audit:render`.
- [ ] **Step 4: Run** `npm run test:unit`. Expected: PASS; `content-plan.md` shows Fleischner with no Reporting row and the gap under Measurement.
- [ ] **Step 5: Commit** `feat(audit): sections due by round; Fleischner's Reporting moves to Measurement (owner, 2026-11-30)`.

### Task 2: Trace record and source short names

**Files:**
- Create: `shared/topics/trace.ts`, `docs/audit/stage-3/1a-i.json` (empty shell: `{"batch":"1a-i","refs":{},"statements":[],"dropped":[]}`), `test/unit/topics/trace.test.ts`
- Modify: `scripts/audit/schema.ts` (sources gain optional `short`), `test/unit/audit/schema.test.ts`

**Interfaces:**
- Produces, in `shared/topics/trace.ts` (zod, strict objects):
  - `type Ref = { source: string; label: string; pdfPage?: number; quote: string; fragment?: string }`
  - `type Statement = { page: string; section: SectionId; text: string; items: string[]; ref: string; was?: string; recheck?: { agrees: boolean; note: string } }`
  - `type Trace = { batch: string; refs: Record<string, Ref>; statements: Statement[]; dropped: { item: string; why: string; ruling: string }[] }`
  - `parseTrace(raw: unknown): Trace` throws with every issue listed;
  - `traceProblems(traces: Trace[], sources: { id: string; short?: string }[]): string[]`.

  The problems it reports:
  - a ref id used in two traces;
  - a statement's ref missing;
  - a ref's source unknown;
  - a cited source with no `short`;
  - `pdfPage` not a positive integer;
  - an empty `quote`;
  - a `recheck` with `agrees: false` (one that disagrees must be settled before review).
- Produces: `sources.json` entries may carry `short` (e.g. `"Fleischner 2017"`). `scripts/audit/schema.ts` accepts it as an optional non-empty string.

- [ ] **Step 1: Write the failing tests** in `trace.test.ts`:
  - `parseTrace accepts the shell and rejects unknown keys`;
  - `traceProblems reports a missing ref, an unknown source, a source without a short name, a duplicate ref id across traces, a bad pdfPage, an empty quote and a disagreeing recheck`, one assertion per message;
  - `the repo's traces have no problems`, which reads every `docs/audit/stage-3/*.json` with `sources.json` and expects `[]`.

  In `schema.test.ts`: `a source may carry a short name`.
- [ ] **Step 2: Run** `npx vitest run -c vitest.unit.config.ts test/unit/topics test/unit/audit/schema.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `shared/topics/trace.ts` and the schema change.
- [ ] **Step 4: Run** the same. Expected: PASS.
- [ ] **Step 5: Commit** `feat(topics): the stage 3 trace record and source short names`.

### Task 3: Calculator contract: charts, optional choices, what to light

**Files:**
- Create: `shared/calculators/chart.ts`, `shared/calculators/address.ts`, `test/unit/calculators/chart.test.ts`, `test/unit/calculators/address.test.ts`
- Modify: `shared/calculators/types.ts`, `src/scripts/quick-calc.ts`, `test/unit/calculators/contract.test.ts`

**Interfaces:**
- Produces, in `types.ts`:
  ```ts
  export type ChartColumn = { id: string; label: string; sub?: string; minMm?: number; maxMm?: number };
  export type ChartBand = { id: string; label: string; text: string; minMm?: number; maxMm?: number };
  export type ChartCell = { column: string; text: string; bands?: readonly ChartBand[] };
  export type ChartRow = { id: string; label: string; choices: Readonly<Record<string, string>>; cells: readonly ChartCell[] };
  export type ChartTable = { id: string; label: string; when: When; sizeKey: string; bandKey?: string; columns: readonly ChartColumn[]; rows: readonly ChartRow[] };
  export type Chart = { kind: 'tables'; tabs?: string; tables: readonly ChartTable[] };
  ```
  The other contract changes:
  - `Calculator.chart?: Chart`;
  - `ChoiceField.optional?: boolean` (it may be left unchosen);
  - the `ok` outcome gains `at?: { table: string; row: string; column: string; band?: string }` and `exit?: string`.

  `minMm` and `maxMm` are inclusive whole millimetres after rounding, and a missing bound is open.
- Produces, in `chart.ts`: `chartTarget(chart: Chart, choices: Choices, values: Values): { table?: string; rows: string[]; column?: string; band?: string }`.
  - **table:** the first table whose `when` holds; undefined while the `tabs` choice is unset.
  - **rows:** those whose `choices` don't contradict any choice made.
  - **column:** from `Math.round(values[sizeKey])` when the value is > 0.
  - **band:** only when exactly one row is left and its cell in that column has bands, from `values[bandKey]`.
- Produces, in `address.ts`: `fromAddress(calc: Calculator, search: string): { choices: Choices; raw: Record<string, string> }`. Choice keys keep only listed option values; number keys keep their raw text; other keys are dropped.

- [ ] **Step 1: Write the failing tests.** In `chart.test.ts`, on a two-table fixture:
  - `no table until the tab choice is made`;
  - `rows narrow as choices are made`;
  - `the column follows the rounded size (5.4 → lt6, 5.5 → 6-8, 8.4 → 6-8, 8.5 → gt8)`;
  - `bands only when one row is left`;
  - `a size of 0, a negative or a blank lights no column`.

  In `address.test.ts`:
  - `known choices and numbers are read`;
  - `unknown keys and option values are dropped (?type=foo&x=1 → {})`;
  - `number text is kept raw so the module can refuse it (?size=0.7 → raw.size '0.7')`.

  In `contract.test.ts`: `an optional choice field is allowed to stay unchosen` (type-level fixture compiles and `applies` is unchanged).
- [ ] **Step 2: Run** `npx vitest run -c vitest.unit.config.ts test/unit/calculators`. Expected: FAIL (modules missing).
- [ ] **Step 3: Implement.**
  - The types, `chartTarget` and `fromAddress`.
  - In `quick-calc.ts`, an `optional` choice field gets a first radio labelled "None" with value `''`, checked at start. `choices()` maps `''` to `undefined`.
  - Leave the quick view's link as it is (`calc.link?.href ?? fullUrl`). Task 7 swaps in `calculatorLink` (from Task 5).
- [ ] **Step 4: Run** `npm run test:unit && npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(calculators): charts, optional choices and what to light`.

### Task 4: The Fleischner module: shorter wording, benign exit, chart

**Files:**
- Modify: `shared/calculators/fleischner.ts`, `test/unit/calculators/fleischner.test.ts`, `e2e/quick-calc.spec.ts` (wording and the benign row)
- Read first: `audit-sources/fleischner-2017.pdf`/`.txt`, for the benign features:
  - Figures 1–2 (journal p231): fat, and the calcification patterns;
  - the stability text (p233);
  - "Additional Considerations" (p240): apical scarring, perifissural nodules, incomplete thoracic CT.

**Interfaces:**
- Consumes: Task 3's types.
- Produces:
  - `fleischner.chart`: tables `solid` (when `type: ['solid']`) and `subsolid` (when `type: ['ground-glass','part-solid']`), with `tabs: 'type'`, `sizeKey: 'size'` and `bandKey: 'solid'`.
  - **Solid table:** rows `single-low`, `single-high`, `multiple-low`, `multiple-high`, each choosing `{count, risk}`. Columns `lt6` (max 5), `6-8` (6–8) and `gt8` (min 9), with the labels and subs from the mockup ("< 6 mm" / "< 100 mm³", …).
  - **Subsolid table:** rows `ggn` `{type:'ground-glass',count:'single'}`, `ps` `{type:'part-solid',count:'single'}` and `multi` `{count:'multiple'}`. Columns `lt6` (max 5) and `ge6` (min 6). The `ps|ge6` cell has bands `c-lt6` (max 5), `c-6-8` (6–8) and `c-gt8` (min 9).
  - Every `ok` outcome from the table carries `at`.
  - A new field `benign`: `{ kind: 'choice', key: 'benign', label: 'No follow-up needed if', optional: true }`, placed first in `FIELDS`, with options `calcified` 'Benign calcification', `fat` 'Fat', `lymph-node` 'Typical lymph node' and `apical-scar` 'Apical scarring'. Confirm each against the paper; any change is a ledgered ruling.
  - Choosing `benign` returns, whatever else is set, `{ status: 'ok', subject: <option label>, headline: 'No follow-up', notes: [<that feature's note, drafted from the paper>], exit: 'benign', report: 'Fleischner 2017 (<option label, lower case>): No follow-up.' }`.
  - `link` is removed, so the quick view goes to the page (Task 7).
  - The `solid` field's label becomes 'Solid part' and its hint 'Part solid only'. "solid component" becomes "solid part" in the subject, the report and the messages.

- [ ] **Step 1: Write the failing tests.**
  - Change the wording constants in `fleischner.test.ts` to the mockup's exact strings:
    - `GGN_SINGLE_6_UP = 'CT at 6–12 months; if it persists, CT every 2 years to 5 years'`
    - `PART_SOLID_COMPONENT_UNDER_6 = 'CT at 3–6 months; if unchanged, yearly CT for 5 years'`
    - `PART_SOLID_COMPONENT_6_8 = 'Consider CT at 3–6 months; if it persists, highly suspicious'`
    - `PART_SOLID_COMPONENT_OVER_8 = 'PET/CT, biopsy or resection'`
    - `SUBSOLID_MULTIPLE_UNDER_6 = 'CT at 3–6 months; if stable, consider CT at 2 and 4 years'`
    - `SUBSOLID_MULTIPLE_6_UP = 'CT at 3–6 months, then manage by the most suspicious nodule'`
  - The notes take the mockup's exact strings. `perifissural`: 'Perifissural or juxtapleural with lymph-node morphology: no follow-up, even over 6 mm. Consider CT at 6–12 months if spiculated, displacing the fissure, or with a cancer history.' The others (`highRiskSmall`, `mostSuspicious`, `groundGlassSmall`, `groundGlassFirstScan`, `groundGlassResection`, `partSolidSuspicious`, `partSolidLargeComponent`, `partSolidSmall`, `partSolidSmallLikeGroundGlass`, `subsolidMultipleSmall`) are copied from `docs/superpowers/mockups/2026-11-30-topic-page-b.html`'s `NOTE` object.
  - New tests:
    - `a benign feature gives no follow-up whatever else is set`;
    - `clearing the benign choice gives the table's advice again`;
    - `the chart's every cell and band is reachable and says what compute says there`. For each table, row, column and band, compute with the row's choices and a size inside the column (and a solid part inside the band). Expect `headline === cell.text` (or `band.text`) and `at` to name that cell.
    - `the solid part field is labelled 'Solid part'`.
  - In `e2e/quick-calc.spec.ts`: update the Fleischner wording, and add `the quick view's benign row starts on None and gives No follow-up`.
- [ ] **Step 2: Run** `npx vitest run -c vitest.unit.config.ts test/unit/calculators/fleischner.test.ts`. Expected: FAIL on the new wording and the missing chart and benign field.
- [ ] **Step 3: Implement** the wording, the `benign` field and its exit, the chart (cell texts are the advice constants, so parity holds by construction), `at` on outcomes, and the label changes. Record every shortened line's old wording for the trace (Task 6) in the ledger.
- [ ] **Step 4: Run** `npm run test:unit && npm run typecheck`. Expected: PASS. The 40 audit cases pass with the new wording.
- [ ] **Step 5: Commit** `feat(fleischner): shorter wording, a no-follow-up exit for benign features, the table as a chart`.

### Task 5: The topic-page frame: collection, route, sections, Applies to, references, Sources

**Files:**
- Create:
  - `src/content.config.ts`
  - `src/content/topics/fleischner.mdx`
  - `src/pages/guidelines/[slug].astro`, `src/pages/cardiac/[slug].astro`
  - `src/layouts/Topic.astro`
  - components in `src/components/topic/`: `Section.astro`, `Scope.astro`, `Use.astro`, `NotFor.astro`, `Link.astro`, `RefMarker.astro`, `Sources.astro`
  - `src/scripts/refs.ts`, `src/styles/topic.css`, `src/lib/traces.ts`
  - `shared/topics/urls.ts`, `shared/topics/refs.ts`
  - `test/unit/topics/urls.test.ts`, `test/unit/topics/refs.test.ts`, `e2e/topic.spec.ts`
- Modify: `package.json`/`package-lock.json` (`@astrojs/mdx` 8.1.6 exact), `astro.config.mjs` (mdx integration), `src/styles/tokens.css`, `test/unit/style-rules.test.ts`, `docs/audit/sources.json` (`short` on cited sources), `docs/audit/stage-3/1a-i.json`

**Interfaces:**
- Produces: the collection `topics`. Frontmatter schema, strict:
  ```ts
  {
    title: string,
    area: AreaId,
    lead: string,
    version: string,
    sources: string[],
    checked: 'pending' | /^\d{4}-\d{2}-\d{2}$/,
    updated?: /^\d{4}-\d{2}-\d{2}$/,
    description: string, // max 160
  }
  ```
  The file name is the slug (the layout page id).
- Produces, in `shared/topics/urls.ts`:
  - `isTopicPageUrl(url: string): boolean`: true when the path is under `/guidelines/<slug>/` or `/cardiac/<slug>/` on `SITE.origin`;
  - `topicHref(resources: Resource[], id: string, section?: string): string`: the registry url, plus `#section` only when it is a topic page; throws `unknown registry id <id>`;
  - `calculatorLink(url: string): string`: `url + '#calculator'` for a topic page, else `url`.
- Produces, in `shared/topics/refs.ts`:
  - `refHref(source: { url: string }, ref: Ref): string`. A `.pdf` url with `pdfPage` gives `url#page=N`; a `fragment` gives `url#:~:text=<encodeURIComponent(fragment)>`; otherwise the url.
  - `refNumber(pageSources: string[], ref: Ref): number`: 1-based; throws when the source isn't listed.
- Produces the components:
  - `<Section id refs? also?>`: renders `<section id={id}>`, an `<h2>` with the fixed title (`sectionTitle`) and one `RefMarker` per ref.
  - `<RefMarker ref>`: without the script, `<a class="ref" href="#source-N">N</a>`. The pop-up content is rendered beside it, hidden: the source's `short`, the ref's `label`, and an "Open" link to `refHref`.
  - `<Scope>` holds `<Use>` and `<NotFor>`: the two tinted panels, each with its `h3` and list.
  - `<Link to section?>`: an `<a>` to `topicHref`.
  - `<Sources>`: rendered by the layout, not authored. Each `sources` entry gets an `id="source-N"`, its `citation`, its url as a link, and the labels of the page's refs that cite it.
- Produces, in `src/scripts/refs.ts`: `initRefs(root: HTMLElement): void`.
  - Hover after `--hover-delay`, focus or click opens a pop-up; Escape, an outside click, a second click, or the pointer leaving (hover-opened only) closes it.
  - Only one is open at a time, and it is clamped inside the viewport.
- Produces new tokens in both themes: `--hit`, `--yes-bg`, `--yes-ink`, `--no-bg`, `--no-ink`. Start from the mockup's values:
  - dark: `#173a36`, `#12302b`, `#7fd3c3`, `#36201d`, `#f0a596`;
  - light: `#d3ebe7`, `#dcefeb`, `#0b5e54`, `#f7e1dc`, `#9b2c1c`.

  Adjust them only if a contrast test fails, and ledger any change.

- [ ] **Step 1: Write the failing tests.**
  - `urls.test.ts`: `topicHref adds the section only for rebuilt pages`, `topicHref throws for an unknown id`, `calculatorLink`.
  - `refs.test.ts`: `refHref opens a PDF at its page`, `refHref highlights a web passage`, `refHref falls back to the url`, `refNumber follows the page's source order and throws for an unlisted source`.
  - `style-rules.test.ts`: add the five tokens to `ALL` and check these pairs at ≥ 4.5:1:
    - `ink` on `hit`, `yes-bg` and `no-bg`;
    - `yes-ink` on `yes-bg`;
    - `no-ink` on `no-bg`;
    - `accent` on `yes-bg` and `no-bg`.
  - `e2e/topic.spec.ts`:
    - `the Fleischner page shows its head, its sections in order and both Applies to panels`;
    - `reference pop-up stays on screen at 320 px and closes` (Review Focus 4), at viewport 320 × 740: open the last marker, its box's right edge ≤ 320; Escape closes it, and so does a click on the page;
    - `no horizontal scroll at 320 px`: `scrollWidth ≤ clientWidth`.
- [ ] **Step 2: Run** `npx vitest run -c vitest.unit.config.ts test/unit/topics test/unit/style-rules.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the frame. Write `fleischner.mdx`'s frontmatter and its non-calculator sections: Applies to, Categories (a table: Low risk / High risk by cancer risk, patient and nodule, with "Solid nodules only…" under it), Measurement, Other guidelines differ, Background. Draft them from the audit findings each section's `dueSections` entry names, in the mockup's wording.
  - Set `checked: 'pending'`.
  - For each statement, add a trace entry to `1a-i.json`: its `items`, a `ref` (source, label, PDF page = journal page − 227 for Fleischner, short quote) and `was` where the old page's wording is shortened.
  - Fill `short` on every cited source.
  - The route reads `getCollection('topics')` and renders `Topic.astro`, which holds:
    - the head: the area crumb, the title, then the lead with its version in mono and "Checked <date>" (with " · updated <date>" when `updated` is set; "Checked: pending" with `data-checked="pending"` until sign-off);
    - the "On this page" row;
    - `<Content components={{ Section, Scope, Use, NotFor, Link }} />` (Task 6 adds `ChartCalculator`);
    - the Sources list.

    The route `cardiac/[slug]` serves pages whose area is cardiac or congenital, and `guidelines/[slug]` serves the rest.
  - In `topic.css`, a topic table's row labels become bands across it under 600 px, as in the mockup.
- [ ] **Step 4: Run** `npm run test:unit && npm run typecheck && npm run e2e -- topic.spec.ts`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(topics): the topic-page frame and the Fleischner page's text sections`.

### Task 6: The chart calculator on the page

**Files:**
- Create: `src/components/topic/ChartCalculator.astro`, `src/scripts/topic-calc.ts`
- Modify: `src/layouts/Topic.astro` (add `ChartCalculator` to the components map), `src/content/topics/fleischner.mdx` (Calculator section with `also={['management']}`), `src/styles/topic.css`, `docs/audit/stage-3/1a-i.json`, `e2e/topic.spec.ts`

**Interfaces:**
- Consumes: Tasks 3–5 (`chartTarget`, `fromAddress`, `fleischner.chart`, Section).
- Produces: `<ChartCalculator id>`, rendered at build. In order:
  1. the optional choice fields as toggle buttons (`aria-pressed`) under their label;
  2. the `tabs` field as tabs;
  3. the other fields on one grid: four across, two by two under 600 px, one column under 360 px;
  4. every chart table as a grid of cell `<button>`s with `data-table`, `data-row`, `data-column` (and `data-band` on bands);
  5. the result: subject, headline, notes and "Copy report line", with `aria-live="polite"`.
- Produces: `initTopicCalc(root: HTMLElement, calc: Calculator): void`.
  - **State:** choices, raw number text, and a tapped column or band used when no size is typed.
  - **On every change,** it runs `calc.compute`, `chartTarget` and the lighting, as the mockup does: `on-row`, `on-col`, then `hit` with a 2 px accent outline and `--hit`, never a box-shadow.
  - **A tapped cell** sets its row's choices. If the typed size isn't in that column, it clears the size and shows the cell's text as the answer, with Copy off and "Enter the size for a report line.".
  - **A benign choice** dims the tables (`is-dim`).
  - **On load,** it reads `fromAddress(calc, location.search)`.
- The Calculator section also carries, as Markdown under the widget:
  - the table's notes (perifissural; multiple nodules; first ground-glass scan);
  - the "now" gaps, drafted from the paper with trace entries and refs: nodules needing no follow-up, including stability per nodule type, and nodules on an incomplete chest CT (p240).

- [ ] **Step 1: Write the failing e2e tests** in `topic.spec.ts`, on `/guidelines/fleischner/`:
  - `the table is the calculator`: choose Solid, Single, High, type 7, then the `single-high|6-8` cell has class `hit` and the headline reads 'CT at 6–12 months, then CT at 18–24 months'.
  - `a typed size overrides a tapped column` (Review Focus 2): tap `multiple-low|gt8`, then the size is blank and Copy is disabled; type 7 → `hit` moves to `multiple-low|6-8` and Copy is enabled.
  - `benign stays no follow-up until cleared` (Review Focus 3): press 'Benign calcification' → headline 'No follow-up' and the tables have `is-dim`; switch to the Part solid tab → still 'No follow-up'; press it again → the table's advice returns.
  - `address prefill fills the calculator`: `?type=solid&count=single&risk=high&size=7` → the hit cell shows as above.
  - `address prefill ignores unknown values and shows the module's message` (Review Focus 1): `?type=foo&size=abc` → the headline is the module's "Still needed: …" text and nothing has `hit`. `?type=solid&count=single&risk=low&size=0.7` → the module's centimetre message.
  - `Copy puts the report line on the clipboard` (grant clipboard permissions; expect the module's report text).
  - `without JavaScript the tables show and markers link to Sources` (Review Focus 5): with `javaScriptEnabled: false`, both tables are visible, the inputs and result are hidden, and the first marker's `href` is `#source-1`.
  - `no horizontal scroll at 320 px with the calculator open`.
- [ ] **Step 2: Run** `npm run e2e -- topic.spec.ts`. Expected: FAIL (no calculator yet).
- [ ] **Step 3: Implement** the component, the script and the Calculator section (with trace entries for every statement in it).
- [ ] **Step 4: Run** `npm run e2e -- topic.spec.ts && npm run test:unit`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(topics): the Fleischner table is the calculator on its page`.

### Task 7: Section pages, header links, the registry switch, the quick view's link

**Files:**
- Create: `src/pages/guidelines/index.astro`, `src/pages/cardiac/index.astro`
- Modify:
  - `src/components/Header.astro`: Guidelines and Cardiac links before About.
  - `shared/data/resources.ts`, the `fleischner` row: `title: 'Incidental pulmonary nodules'`, `url: 'https://dfergs93.github.io/guidelines/fleischner/'`, with `'fleischner'` and `'fleischner society'` added to `aliases`. Version and summary are unchanged.
  - `src/scripts/quick-calc.ts`: use `calculatorLink`.
  - `scripts/check-links.ts`: add `splitUrls(urls: string[]): { network: string[]; local: string[] }`, where `local` are the urls for which `isTopicPageUrl` is true. Local urls pass when `dist/<path>/index.html` exists; the rest are fetched as now. Test it in `test/unit/check-links.test.ts`: `own topic pages are checked in the build, not on the network`.
  - `scripts/check-dist.ts`:
    - `REQUIRED_PAGES` gains `guidelines/index.html`, `cardiac/index.html` and `guidelines/fleischner/index.html`;
    - a problem `<path> is not signed off (checked: pending)` for any built page with `data-checked="pending"`;
    - a problem if a `review/` path exists.
  - Tests: `test/unit/check-dist.test.ts`, `test/unit/search.test.ts`, `test/unit/registry.test.ts`, `e2e/front.spec.ts`, `e2e/quick-calc.spec.ts`.

**Interfaces:**
- Consumes: `calculatorLink` and `isTopicPageUrl` (Task 5), and `ResourceRow`.
- Produces: `/guidelines/` lists every non-cardiac area's resources, by area, in `areaList` order. `/cardiac/` does the same for the cardiac and congenital areas. Both use `ResourceRow`, with no page script.

- [ ] **Step 1: Write the failing tests.**
  - `check-dist.test.ts`: `a pending page fails the check`, `a review folder fails the check`, `the section and Fleischner pages are required`.
  - `search.test.ts`: `"fleischner" finds Incidental pulmonary nodules first`.
  - `registry.test.ts`: `fleischner points at its topic page`.
  - `front.spec.ts`: `the header links to Guidelines and Cardiac, and each section page lists its areas`. `/cardiac/` shows a `li.row[data-id="ecv"]`, and `/guidelines/` shows `fleischner` with the href `/guidelines/fleischner/`.
  - `quick-calc.spec.ts`: `the Fleischner quick view's link goes to the page's calculator` (`href` ends `/guidelines/fleischner/#calculator`).
- [ ] **Step 2: Run** `npm run test:unit`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test && npm run typecheck && npm run build && npm run check:dist; npm run e2e`.
  - Expected: unit, typecheck and e2e PASS.
  - `check:dist` reports exactly one problem, `guidelines/fleischner/index.html is not signed off (checked: pending)`. That is the check doing its job until the owner signs off.
- [ ] **Step 5: Commit** `feat(site): Guidelines and Cardiac pages and header links; Fleischner's row points at its topic page`.

### Task 8: The page matches the layout and the trace is complete

**Files:**
- Create: `test/unit/topics/conformance.test.ts`
- Modify: `docs/audit/stage-3/1a-i.json` (fill any gaps the test finds)

**Interfaces:**
- Consumes: `dueSections` (Task 1), `parseTrace` and `traceProblems` (Task 2), the MDX files and the registry.

- [ ] **Step 1: Write the tests.** For every `src/content/topics/*.mdx`:
  - `its sections are the layout's round-1 sections`: the `<Section id … also>` tags in order, joined ids counted as present, equal `dueSections(…, 1)` ids, in template order.
  - `title and area match layout.json`.
  - `every source listed in frontmatter is in sources.json with a short name, and every Section ref's source is listed`.
  - `every Link names a registry id`.
  - `every finding and gap due on the page is in a statement's items or in dropped`.
  - `every statement from a gap, or with was, has a recheck`. It fails until Task 9.
- [ ] **Step 2: Run** `npx vitest run -c vitest.unit.config.ts test/unit/topics/conformance.test.ts`. Expected: only the recheck test fails. Anything else that fails is a missing trace entry or section: fix the content, not the test.
- [ ] **Step 3: Commit** the test with the recheck case marked `test.fails` and a comment pointing to Task 9. Commit message: `test(topics): pages match the layout and every planned item is traced`.

### Task 9: Fresh-reader check of new and shortened statements

**Files:**
- Modify: `docs/audit/stage-3/1a-i.json` (`recheck` on each checked statement), `test/unit/topics/conformance.test.ts` (drop `test.fails`)

- [ ] **Step 1: Dispatch one fresh reader** (subagent, most capable model). Its inputs:
  - every statement whose items include a gap or that has `was`;
  - each statement's ref (label, PDF page, quote) and its `was`;
  - the source text in `audit-sources/<source>.txt` and the PDF.

  For each statement it answers: does it say what the source says at that place, with no condition, number or hedge lost? Answer `agrees` with a one-line note.
- [ ] **Step 2:** Write each verdict into `recheck`. Where the reader disagrees, settle it by re-reading the source: either fix the statement (and its trace) or keep it with a ledgered ruling and `agrees: true` plus the reason. No `agrees: false` stays.
- [ ] **Step 3: Run** `npm run test:unit`. Expected: PASS, with `test.fails` removed.
- [ ] **Step 4: Commit** `content(fleischner): fresh-reader check of new and shortened statements`.

### Task 10: The owner's review page (local only)

**Files:**
- Create: `scripts/review/build.ts`, `scripts/review/serve.ts`, `test/unit/review.test.ts`
- Modify: `package.json` (`"review": "node scripts/review/serve.ts"`), `.gitignore` (`review/`)

**Interfaces:**
- Produces: `reviewHtml(trace: Trace, sources: Source[], opts: { siteUrl: string }): string`. It is one escaped HTML page, in the site's dark look with tokens inlined. Each row shows:
  - page and section, with a link to `siteUrl + pageUrl + '#' + section`;
  - the statement;
  - `was`, when present, labelled "Replaces";
  - the source's short name and the ref's label;
  - the quote;
  - "Open", to `/pdf/<source>.pdf#page=N`, or to the source's url when there is no local PDF;
  - the recheck note.
- Produces: `pdfPathFor(id: string, sourceIds: ReadonlySet<string>, dir: string): string | undefined`. It returns `<dir>/<id>.pdf` only for a known id whose file exists, and never for a path with `/`, `\` or `..`.
- Produces `serve.ts`: `npm run review -- 1a-i [--port 4330] [--site http://127.0.0.1:4321]`. It serves `GET /` (the review page) and `GET /pdf/<id>.pdf`, bound to `127.0.0.1` only. Everything else is 404.

- [ ] **Step 1: Write the failing tests:**
  - `reviewHtml escapes statements and quotes`;
  - `rows link the owner's PDF at the ref's page`;
  - `a source without a local PDF links its url`;
  - `pdfPathFor refuses unknown ids and traversal`.
- [ ] **Step 2: Run** `npx vitest run -c vitest.unit.config.ts test/unit/review.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the same, then a smoke check: start `npm run review -- 1a-i` in the background, `curl -s 127.0.0.1:4330/ | grep -c 'class="row"'` ≥ the trace's statement count, and `curl -s -o /dev/null -w '%{http_code}' 127.0.0.1:4330/pdf/..%2Fpackage.json.pdf` is 404. Then stop it. Expected: PASS.
- [ ] **Step 5: Commit** `feat(review): the owner's per-statement review page, served locally with their PDFs`.

### Task 11: The old Fleischner page redirects (old repo, branch only)

**Files** (in `~/Code/_archive/guidelines_manager`, branch `redirect-fleischner`):
- Modify: `mkdocs.yml`: add `- redirects: { redirect_maps: { 'pulmonary/fleischner.md': 'https://dfergs93.github.io/guidelines/fleischner/' } }` to `plugins`.
- Modify: `.github/workflows/ci.yml`: add `mkdocs-redirects` to the `pip install` line.
- Delete: `docs/pulmonary/fleischner.md`.
- Modify: any `.pages` nav file or sitemap script entry naming it.

- [ ] **Step 1:** Read the repo's `CLAUDE.md` and check `git status` is clean.
- [ ] **Step 2:** Make the changes. In a throwaway `python3.13` venv under the scratchpad, install the CI's packages plus `mkdocs-redirects`, then run `mkdocs build -d <scratch>/site`.
  - Expected: `<scratch>/site/pulmonary/fleischner/index.html` exists and holds a meta refresh, a `canonical` link and a visible link to `https://dfergs93.github.io/guidelines/fleischner/`.
  - Other pages that linked to it still build.
- [ ] **Step 3:** Commit on `redirect-fleischner`: `redirect: Fleischner moved to dfergs93.github.io/guidelines/fleischner/`. **Do not push:** the push follows the site's merge, on the owner's go.

### Task 12: Docs

**Files:**
- Modify: `CLAUDE.md`
- Modify: `docs/audit/README.md`, with a short "Stage 3" note: the trace records in `docs/audit/stage-3/`, and how the review page is run.

The `CLAUDE.md` changes:
- **New section, "Adding a topic page":**
  - the MDX file and its frontmatter;
  - Section tags in template order;
  - the trace entries;
  - `checked: 'pending'` until sign-off;
  - `npm run review`;
  - redirects in the old repo.
- **"Adding a quick calculator":** add the chart, optional choices and `at`.
- **"Look and behaviour rules":** add the tints and the lit cell.
- **"Running things":** add `npm run review -- <batch>`.
- **"Where things live":** add the stage 3 design and this plan.

- [ ] **Step 1:** Write them.
- [ ] **Step 2: Run** `npm test && npm run typecheck`. Expected: PASS.
- [ ] **Step 3: Commit** `docs: adding a topic page; the review page; charts in the calculator contract`.

### After the tasks (owner-gated, not part of the executor's run)

1. **Final whole-branch review** (fresh reviewer, most capable model), then the fix pass.
2. **Owner's preview** on desktop and phone:
   - `npm run build`, then `npx astro preview --host 127.0.0.1 --allowed-hosts <tailnet host> --ignore-lock`;
   - `npm run review -- 1a-i`, reached the same way;
   - the page is shown at `checked: pending`.

   The owner signs off:
   - the wording, with shortened lines beside the originals;
   - the retitled row "Incidental pulmonary nodules";
   - the benign row;
   - the section pages without stars.

   Then set `checked` to the sign-off date, so `check:dist` passes, and commit `content: owner's sign-off of the Fleischner page`.
3. **Merge to `main`** on the owner's go, then check the live site on desktop and a 360 px phone, with the Worker stubbed.
4. **Push `redirect-fleischner`** in the old repo on the owner's go, merge it there, and check that the old address lands on the new page.
