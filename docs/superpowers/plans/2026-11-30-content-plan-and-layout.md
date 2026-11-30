# Content audit step 7: the content plan and the whole layout, implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One layout for the rebuilt site, for the owner's approval. It lists every topic page and shared page, each page's sections, and where every kept finding (912 in batches 1–5) and every gap with priority now, soon or later (105) goes. It also gives each old page address its new home and puts stage 3's work in rounds and batches. This is spec step 7. Writing the pages is stage 3.

**Architecture:**
- **The layout is a record:** `docs/audit/layout.json`.
- **A checker:** `scripts/audit/layout.ts` checks it against the batch records, the gap list, the registry and the old sites' page inventory. It renders `docs/audit/content-plan.md`, the stage 3 input list: page by page and section by section, the finding and gap ids each section is written from.
- **One test** fails the suite while anything has no place.
- **The owner sees the layout** on a private read-only review page. Questions are asked in chat.

**Tech Stack:** As batch 6 (TypeScript, zod, vitest). No new dependencies.

**Spec:** `docs/superpowers/specs/2026-11-25-content-audit-design.md`, which covers:
- "Batches", step 7;
- "Considered for how content is organised";
- "Direction recorded for stage 3";
- "Review and record" (`content-plan.md`).

The site-wide URL layout and the registry rules come from `docs/superpowers/specs/2026-11-24-radiology-reference-site-design.md`. The leads as ruled are in `docs/audit/README.md`.

## Global Constraints

- **The repo is public.** Write "lead guideline", never whose department follows it. No owner or institution names, and no email addresses.
- **Organisation (owner's working assumption, confirmed by this approval):**
  - by topic, with the same sections in the same order on every page;
  - material used across topics (protocols, normal values, calculators, shared criteria) kept once and linked, never copied.
- **Leads:** each page has one lead guideline, shown first. Other bodies go under "Other guidelines differ". The leads are as ruled in batches 1–6; the layout records them and does not re-decide them.
- **Section set** (the names batches 1–6 already used for homes, plus Sources), in this order (my call, shown to the owner):

  | # | Section | Slug |
  |---|---|---|
  | 1 | Applies to | `applies-to` |
  | 2 | Calculator | `calculator` |
  | 3 | Categories | `categories` |
  | 4 | Management | `management` |
  | 5 | Measurement | `measurement` |
  | 6 | Reporting | `reporting` |
  | 7 | Technique | `technique` |
  | 8 | Other guidelines differ | `differs` |
  | 9 | Background | `background` |
  | 10 | Sources | `sources` |

  - The answer comes first, then how to measure and report, then acquisition, then differences and teaching.
  - A page shows only the sections it has: no empty headings (B-finding "Not kept: empty headings").
  - Sources is on every page, with its sign-off date ("Each topic page › Background (source and date)" findings).
- **URLs (site spec):**
  - `/guidelines/<slug>/` for every area except Cardiac and Congenital heart, which use `/cardiac/<slug>/`.
  - A page's slug is its primary registry id: `fleischner` stays `/guidelines/fleischner/` (the site spec's own example).
  - Registry ids are permanent, because favorites and counts are keyed by them. Every current id stays on exactly one page, and a page may carry more than one (a calculator row points to its page's Calculator section).
  - Never `/guidelines_manager/`, `/cardiac-imaging-resources/` or `/radiology-protocols/`.
- **Rounds (batch 6's definitions):**
  - Round 1 rebuilds every existing page with its kept fixes, plus the "now" gaps.
  - A "now" gap that is a section of an existing page is written with that page.
  - Round 2 is "soon" and round 3 is "later".
  - Within a round, batches are sized for one sitting of the owner's.
- **No rewriting here.** The layout says where content goes and from which records. The writing is stage 3's.
- **Branch:** `content-plan`. `main` deploys on every push, so merge only on the owner's sign-off. `docs/` is not part of the site.

## Review Focus

1. **A kept finding, or a now/soon/later gap, with no place:** it would be silently lost in stage 3. Expected: `layoutProblems` names it (Task 1 test).
2. **The same material placed on two pages instead of linked:**
   - shunt closure and pulmonary hypertension (ASD, VSD, AVSD);
   - HALT after transcatheter valves (TAVR, TMVR, TTVR);
   - the CMR protocols and normal values.

   Expected: each top-level home belongs to one page only, and shared sections are `linksTo` (Task 1 test).
3. **An old address left without a new home** breaks bookmarks once stage 3 redirects. Expected: every page in the old-site inventory (both repos, placeholders included) maps to exactly one new page or the front page (Task 1 test).
4. **A registry id dropped, renamed or on two pages** loses favorites and counts. Expected: every id in `shared/data/resources.ts`, and every reserved placeholder id the layout uses, sits on exactly one page (Task 1 test).
5. **A `linksTo` pointing at a section the shared page doesn't have**, or a page linking to itself. Expected: a problem naming both ends (Task 1 test).

---

### Task 1: The layout record, its checks and the rendered plan

**Files:**
- Create: `scripts/audit/layout.ts`
- Create: `test/unit/audit/layout.test.ts`
- Modify:
  - `scripts/audit/render.ts` (`renderedFiles` adds `content-plan.md` when `layout.json` exists)
  - `test/unit/audit/records.test.ts` (the committed layout is clean)

Workspace: `.superpowers/sdd/2026-11-30-content-plan-and-layout/` (git-ignored).

**Interfaces (Produces):**
- **`SECTIONS`:** the 10 `{ id, title }` above, in order, with `type SectionId`. `sectionFromHome(name)` maps a home's section name ("Other guidelines differ" → `differs`).
- **`parseLayout(raw): Layout`** (zod; throws listing every problem). `Layout` is:
  - `areas: { id, label }[]`
  - `oldPages: { url, site: 'guidelines' | 'cardiac', note? }[]`: the inventory.
  - `frontPage: { replaces: url[] }`: old home pages and index pages redirect here.
  - `pages: Page[]`
  - `findingMoves: Record<findingId, 'page#section'>`: exceptions to a finding's home.
  - `gapHomes: Record<gapId, 'page#section'>`
- **`Page`:**
  - `id` (slug), `title`, `area`, `site: 'guidelines' | 'cardiac'`, `lead`
  - `shared?: true`
  - `registry: string[]`
  - `replaces: url[]`
  - `homes: string[]`: the top-level finding homes that land here.
  - `sections: { id: SectionId, linksTo?: 'page#section', note? }[]`
  - `round: 1 | 2 | 3`
  - `batch: string`
- **`layoutProblems(layout, ctx): string[]`.** `ctx = { findings: { id, home, management }[], gaps: Gap[], registryIds: string[] }`. It reports:
  - duplicate page ids; an unknown area; a `site` that doesn't match the area (cardiac/congenital ↔ `cardiac`);
  - sections out of `SECTIONS` order or repeated; a page without `sources`;
  - a `linksTo` to an unknown page or section, or to its own page;
  - a top-level home claimed by two pages;
  - a finding that resolves to nowhere, or to a section its page lacks. It resolves through `findingMoves`, then its home: `Page › Section`; "Front page…" → front page; "Not kept: …" → nowhere, allowed; "Each topic page › …" → every page's Sources.
  - a gap with priority now/soon/later and no `gapHomes` entry; one that resolves to a missing page or section; an entry for an unknown gap id;
  - a registry id on no page or on two pages;
  - an old page in no `replaces`, or in two; a `replaces` url not in `oldPages`;
  - a page in round 1 with no batch, or a page whose round is later than its earliest gap's priority round, when it has no existing content.
- **`renderContentPlan(layout, ctx): string`.** The Markdown has, in order:
  - the section template;
  - the areas;
  - then rounds → batches → pages, each page with:
    - its URL, area, lead and registry ids;
    - each section's finding ids (management first, marked) and gap ids with their priorities;
    - its `linksTo` targets;
  - the redirect map (old url → new url);
  - registry changes (new ids, retitled rows, calculator rows pointing at a section).

**Steps:**
- [ ] **Step 1: Write the failing tests** in `layout.test.ts`. Use a two-page fixture, one of them shared, plus 3 findings, 2 gaps and 2 old pages. Cases:
  - **clean:** the fixture gives `[]`;
  - **one test per problem in the list above**, each asserting the exact message, for example:
    - `'B9-x-01: home "Nowhere › Categories" lands on no page'`
    - `'gap dvt: priority soon has no home'`
    - `'old page https://…/coa/ has no new home'`
    - `'registry id ecv is on 2 pages: ecv, valve-disease'`
    - `'valve-disease#calculator links to bernoulli#calculator, which does not exist'`
  - **pseudo homes:** "Front page row: …", "Not kept: …" and "Each topic page › …" resolve as stated;
  - **`findingMoves` beats the home;**
  - **`renderContentPlan`:** puts a management finding first, marked `**M**`; prints `/cardiac/asd/` for a congenital page; prints a redirect row `| https://…/congenital/asd/ | /cardiac/asd/ |`.
- [ ] **Step 2:** Run `npx vitest run -c vitest.unit.config.ts test/unit/audit/layout.test.ts`. Expected: FAIL, because `layout.ts` doesn't exist.
- [ ] **Step 3:** Implement `scripts/audit/layout.ts`:
  - home parsing splits on `' › '`;
  - the old-site URL prefixes are the registry's `G` and `C` constants, not retyped.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5:** Wire up the committed record:
  - `renderedFiles` renders `content-plan.md` only when `layout.json` exists;
  - `records.test.ts` adds `it('the layout places everything')`, expecting `layoutProblems(...)` to equal `[]`, skipped while `layout.json` doesn't exist.
- [ ] **Step 6:** Run `npx vitest run -c vitest.unit.config.ts test/unit/audit` and `npm run typecheck`. Expected: all pass, including the existing 120.
- [ ] **Step 7: Commit:** `feat(audit): layout record, its checks and the rendered content plan`.

### Task 2: Draft the layout

**Files:** Create `docs/audit/layout.json` and generated `docs/audit/content-plan.md`.

- [ ] **Step 1: The old-site inventory.**
  - Sources:
    - every `.md` page under `~/Code/_archive/guidelines_manager/docs` (25, including its home and the 15 placeholders);
    - every nav page in `~/Code/cardiac_imaging_resources/mkdocs.yml` (28, including its home).
  - Each becomes its live URL, with both repos' commits recorded in the ledger.
  - Cross-check: every `pages[].url` in `batch-1..5.json` is in the inventory.
- [ ] **Step 2: Areas.**
  - The current 10 (`shared/areas.ts`), plus new areas only where a "now", "soon" or "later" page has no fitting one: Vascular for DVT/SVT and the thoracic aorta; Obstetrics, or Obstetric ultrasound within GU & pelvis. My calls go to the owner.
  - MSK and Oncology appear once a page is in them.
- [ ] **Step 3: Pages.**
  - **Rule 1:** one page per topic in the topic names the batches already use. Inconsistent spellings merge, e.g. "Double outlet right ventricle" and "Double-outlet right ventricle"; "Extracellular volume (ECV)" and "ECV"; "Congenitally corrected transposition" and "…TGA".
  - **Rule 2:** a shared page for material used by several topics:
    - the CMR technique and normal values;
    - each CMR protocol;
    - flow quantification;
    - "Shunt closure and pulmonary hypertension";
    - "CT after transcatheter valve replacement";
    - each contrast topic.
  - **Rule 3:** the gap list's homes decide new pages. A gap named "X: Y" becomes a section of page X; "(new topic page)" becomes a page.
  - Cardiomyopathy conditions (myocarditis, HCM, amyloid, sarcoid, ARVC, iron) are each a topic page linking to the shared cardiomyopathy protocol (by topic, per the spec). The gap homes put them under the protocol page, so this is a ruling for the ledger and the owner.
  - Each page records its lead from the rulings, the registry ids it carries (current, reserved placeholder or new), and the old pages it replaces.
- [ ] **Step 4: Homes.** Assign every top-level finding home to its page. Use `findingMoves` only where a finding's content belongs on a different page than its home says (e.g. shared criteria). Assign every now/soon/later gap a `page#section`.
- [ ] **Step 5: Rounds and batches.**
  - Existing pages are round 1.
  - Batches follow area groups and are about 5–8 pages each. Each batch carries its pages' calculators (Lung-RADS, LI-RADS, Bosniak, adrenal, PI-RADS, TI-RADS and 4D flow are off today, and each becomes a module to the shared contract).
  - New pages take their earliest gap's round.
- [ ] **Step 6:** Run `npm run audit:render`, then `npx vitest run -c vitest.unit.config.ts test/unit/audit`, until the layout test passes. Expected: PASS, with `content-plan.md` generated.
- [ ] **Step 7: Read `content-plan.md` end to end.** For every page, check that each section's findings and gaps read as one coherent section. Rehome anything that doesn't. Each judgement call is a `Ruling:` line in the ledger.
- [ ] **Step 8: Commit:** `docs(audit): the whole layout and stage 3 content plan`.

### Task 3: README, owner review page and questions

**Files:** Modify `docs/audit/README.md`: a "Step 7, the content plan and layout" section covering the template and order, shared pages, URLs, rounds, and my calls.

- [ ] **Step 1: Write the README section.**
- [ ] **Step 2: Build the review page.**
  - Location: the workspace, as `review-layout.html`, from `layout.json` and the rendered counts.
  - Contents: areas → pages → sections, with finding and gap counts per section (gaps by priority); shared pages and what links to them; the redirect map folded away; and the questions.
  - Requirements: works at 360 px, read-only, no runtime capabilities.
  - Publish it as a private artifact.
- [ ] **Step 3: Questions** are only those whose answer changes what gets built, most important first:
  - approve the template and its order;
  - new areas;
  - cardiomyopathy conditions as their own pages;
  - anything Task 2's rulings flagged.

  Everything else is kept as proposed (the owner's rule).
- [ ] **Step 4: Commit:** `docs(audit): step 7 notes and review`.

### Task 4: Final review, the owner's answers, merge

- [ ] **Step 1: Final review.** Package the range from `git merge-base main HEAD` to HEAD. Then dispatch a fresh reviewer on the most capable model with:
  - the package, this plan and the spec;
  - the Review Focus above;
  - the ledger's `Ruling:` lines;
  - a sense check: sample 60 findings (all management ones among them) and every "now" gap, and confirm each sits where a reader of that topic would look.

  Then re-grade, fix Critical and Important with a failing test first, and ledger minors.
- [ ] **Step 2:** Apply the owner's answers to `layout.json`, re-render, and run the tests. Each answer goes in the README section, quoted.
- [ ] **Step 3: Merge (on the owner's sign-off only).**
  - Run `npm test` and `npm run typecheck`.
  - Merge to `main` with `--no-ff`, run the tests on the merged result, and push.
  - Check that CI and Deploy are green, then delete the branch.
  - Keep the batch 5 and 6 workspaces until stage 3 starts. Record that in the ledger.
