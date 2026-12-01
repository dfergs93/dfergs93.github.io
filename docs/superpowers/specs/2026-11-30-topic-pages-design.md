# Stage 3, topic pages: design

Date: 2026-11-30. Status: draft for the owner's review.
Builds on: the site design (`2026-11-24-radiology-reference-site-design.md`, stage 3 outline),
the calculator contract (`shared/calculators/types.ts`, from the quick-calculators pilot and the
Fleischner rebuild), and the stage 2 audit, whose step 7 layout (`docs/audit/layout.json`,
rendered as `docs/audit/content-plan.md`, notes in `docs/audit/README.md`) is this stage's input.
Approved look: mockup B, second draft (`docs/superpowers/mockups/2026-11-30-topic-page-b.html`;
the owner's private copy at claude.ai/artifact/MvyG71ssFcu9iG7UPb4NgK).

## Intent

Stage 3 moves the guidelines and cardiac content onto this site as topic pages, written from
the audit's content plan: 62 pages in three rounds, batch by batch. The readers are residents
and radiologists at a workstation or on a phone, with a finding in front of them. Success: the
reader opens a topic page and sees at once whether it applies. They work the guideline's own
table or flowchart to an answer and copy the report line. They can trust it because the page
names the lead guideline and its version, its sources and the date the owner checked it.

The page design follows "the algorithm is the interface": where a guideline is a table or a
flowchart, that table or flowchart is the calculator, lit as the reader chooses.

## Goals, non-goals, anti-goals

Goals
- Every page in `layout.json` written to one template, in its round and batch, with every
  kept finding and every gap to be written placed where the layout puts it (tested).
- Calculators on their pages, from the shared modules, with the guideline's table or flowchart
  as the interface.
- The front page's rows point at the new pages as each goes live; the header gains Guidelines
  and Cardiac.
- Every old page address redirects to its new page once that page is live.

Non-goals
- The assistant (stage 4), protocols, editing through the website.
- Topics that are not in `layout.json`. A new topic goes through the audit records first (a gap
  in `gaps.json`, a place in `layout.json`).
- Changing what the owner ruled in stage 2. Shortening wording is in scope only when the
  meaning stays the same.

Anti-goals (failure even if it works)
- Wordy pages: sentences a radiologist doesn't need, general practice restated, bullet points
  where a table or two lists say it better.
- A page, its quick view and (later) the assistant giving different answers.
- A clinical statement that traces to no source.
- An old address that lands nowhere.

## Decided by the owner

- **Version B** of three mockups ("i agree B", 2026-11-30): the guideline's table is the
  calculator.
- **Applies to** made "more clear of inclusion/exclusion"; **Categories** not as bullets ("the
  bullet point view isnt exactly clear"); wordy or unnecessary text cut ("see: the entire
  reporting section") (2026-11-30).
- **Inputs aligned**; in Applies to, "get rid of the check marks and xs … color the background
  instead" (2026-11-30). Then "good" to the result.
- From step 7: the template and its section order; a page per cardiomyopathy; one contrast page.
- Standing: the owner signs off all clinical wording, version labels and summaries; merges,
  pushes and the Worker's deploys happen on the owner's go-ahead; dark by default.

## Approaches

Page layout (shown as mockups, owner chose B):
- A: a form with the answer beside it, the full tables lower down with the matching cell lit.
- **B: the table is the calculator.** Tabs for the nodule type, the inputs above the guideline's
  own table, the row, column and cell lit, the answer under the table.
- C: a numbered step path with a section index beside the page, the tables folded away.

How pages are written (my call; the owner handed over the how):
1. **MDX pages in an Astro content collection, chosen.** One file per topic page: a validated
   frontmatter (title, area, lead, sources, sign-off date, Applies to lists) and a body of
   sections with fixed headings, plus components where plain Markdown can't do it (the
   calculator, links to other pages). Wording stays readable and diffable, and the build checks
   each page against its `layout.json` entry.
2. Fully structured data, one typed object per page. Strongest validation, but tables, lists
   and prose become nested data, and editing clinical wording gets clumsy.
3. A hand-written `.astro` file per page. Most freedom and the least consistency; the template
   would drift over 62 pages.

## The topic page

From the approved mockup:

- **Head:** the area as a small crumb, the page title (from `layout.json`), then one line: the
  lead guideline with its version in mono, and "Checked" with the owner's sign-off date.
- **"On this page":** a scrolling row of links to the sections the page has.
- **Sections** in the template order (Applies to, Calculator, Categories, Management,
  Measurement, Reporting, Technique, Other guidelines differ, Background, Sources). A page shows
  only the sections its layout entry has, under these fixed headings.
- **Applies to:** two tinted panels, "Use for" (green tint) and "Not for" (red tint), side by
  side on wide screens and stacked on phones. Plain lists in each, no ticks or crosses. A "Not
  for" line may link where to go instead (screening CT → Lung cancer screening).
- **Calculator:** when the guideline splits into separate tables (Fleischner's solid and
  subsolid), tabs choose the table. The inputs sit on one grid: labels on one line, buttons
  and boxes on the next, hints under. Four across on wide screens, two by two on phones, one
  column under 360 px. Under them is the guideline's own table with the matching row, column
  and cell lit (or a flowchart with its path lit). Tapping a cell or branch sets the choices
  it stands for. Under the table, the result:
  - a subject line (what was entered);
  - the advice;
  - the notes for this case;
  - "Copy report line", which waits until the numbers it needs are typed.

  Notes that qualify the whole table follow it.
- **Calculator and Management together:** when the calculator *is* the guideline's management
  table, the page shows one section, headed Calculator. That section carries the Management
  material (the table's notes, exits such as "no follow-up needed"). The layout record keeps
  them as separate sections; only the page joins them. Without a calculator, Management shows
  the guideline's table or flowchart, static.
- **Categories:** tables, never bullets. Rows are the categories, columns what defines them, and
  a one-line note for scope (e.g. "Solid nodules only").
- **Measurement, Reporting, Technique:** short lists, one line each, and only what is specific
  to this guideline.
- **Other guidelines differ:** one line per guideline, with its link.
- **Background:** a few sentences at most.
- **Sources:** the citations, from `docs/audit/sources.json` by id, with DOI or web links. Then
  "Checked <date>" and the site's Report an error link.
- **Links between pages** name a registry id and a section, and the build resolves them. A link
  to a page not yet rebuilt goes to that resource's current address (the old page), without the
  section. It switches by itself when the page goes live, and a missing id fails the build.
- **Section pages** `/guidelines/` and `/cardiac/` list their live topic pages by area, with the
  front page's rows (star, calculator mark, version). The header links Guidelines and Cardiac
  appear with the first batch.
- **Look and behaviour:** the site's tokens and rules (CLAUDE.md "Look and behaviour rules").
  - New tokens for the two panel tints and their heading colours, in both themes. Every text
    colour on them is at least 4.5:1 (tested).
  - The two tints are the owner's request (2026-11-30), not a second accent colour.
  - The lit cell takes the accent colour as the "selected item". It is marked with a 2 px
    accent outline and the `--hit` tint. The mockup's inset box-shadow is not used, because
    the rules ban box-shadows.
  - The table's cells are buttons (keyboard and screen reader), and the result is announced.
  - No horizontal page scroll at 320 px. On phones, a table's row labels become bands across
    it.

## Writing rules (every page)

From the owner's feedback on the mockup:
- Short lines, one fact each. Cut any sentence a radiologist doesn't need to act on.
- Categories, thresholds and intervals go in tables.
- Applies to is always "Use for" and "Not for".
- A section appears only when it says something specific to this guideline. General practice is
  not restated. The Fleischner page's Reporting section was cut for this reason, and its one
  specific line (compare with the earliest prior CT) moved to Measurement.
- The calculator's wording is the page's wording: the module holds the table's text, and the
  page and the quick view show it.
- Shortening keeps the meaning: no condition, number or hedge ("consider", "optional",
  "may") is dropped. Each shortened clinical line is shown to the owner beside the text it
  replaces.

## Calculators

- One module per calculator, to the contract in `shared/calculators/types.ts`, shared by its
  page, its front-page quick view and (stage 4) the assistant.
- The contract gains a **chart**, declared as plain data:
  - **table:** columns, rows and cells, each with an id, its text and the choices and size
    band it stands for. A cell may hold sub-bands, such as Fleischner's solid-part bands.
  - **flow:** questions whose answers lead to further questions or to outcomes.

  An `ok` outcome names what to light: the cell (and sub-band) or the path. The page draws the
  chart from this data. The quick view ignores it, and the assistant can cite it.
- **Address prefill:** each field's key is its address parameter
  (`/guidelines/fleischner/?type=solid&count=single&risk=high&size=7`), as the site design set.
- **Quick view:** works as now. Its "Full calculator →" link goes to the page's `#calculator`.
- **Tests:** each calculator gets:
  - hand-worked examples, every band edge and every invalid case;
  - a chart parity test: every cell or outcome is reachable, and its text equals the advice the
    module gives there.
- **Fleischner** is the first. Its module takes:
  - the shorter wording from the mockup;
  - the "no follow-up needed" exit for benign features, from the gap
    `nodules-that-need-no-follow-up-benign-calcificat`;
  - its chart.

  The adrenal page brings the first flowchart (batch 1a, second plan).

## Traceability and checks

- **Trace record:** each batch has `docs/audit/stage-3/<batch>.json`. For every finding and gap
  that `layout.json` places on the batch's pages, it says where it was written (page and
  section). For each new clinical statement (from a gap, or re-read from a source), it gives the
  source id and location. A finding not carried over says why, with the owner's ruling.
- **Tests:**
  - every layout item on a live page has a trace entry;
  - each page's sections match its layout entry in presence and order;
  - every source id resolves in `sources.json`;
  - every in-page link resolves.
- **Fresh-reader check:** new clinical statements (written from gaps, not from an audited
  finding) are checked by a fresh reader against the source location before the owner sees
  them, as stage 2's re-checks were.
- **Layout changes** go through `layout.json` and `npm run audit:render`, never only in a page.
  First of these: the Fleischner page drops Reporting, and the gap
  `reporting-incidental-nodules-always-give-a-recom` moves to its Measurement section.

## How a batch runs

1. A branch from `main`.
2. Write the pages, the calculator modules and the trace. Unit tests, plus e2e on desktop and
   a 360 px phone.
3. The fresh-reader check of new statements, then a final review of the branch.
4. The owner reviews a preview on desktop and phone: the built site, served over the tailnet,
   as for the Fleischner calculator. They sign off:
   - the wording, with shortened lines shown beside the originals;
   - the retitled front-page rows;
   - new summaries and version labels.
5. Merge to `main` on the owner's go, which makes it live. Each page's "Checked" date is the
   sign-off date.
6. The redirects for the batch's old pages, in the old sites' repos, on the owner's go.
7. The Worker's redeploy, when the batch adds registry ids (e.g. `renal-mass`), on the owner's
   go.

Batch 1a is two plans:
- **1a-i:** the template, the section pages and header links, the chart calculator, and the
  Fleischner page.
- **1a-ii:** Lung cancer screening, LI-RADS, adrenal (the first flowchart), Bosniak and the
  renal mass page.

The owner sees the template on one real page before it is used on five more. After 1a, each
batch is one plan. The areas Obstetrics and Vascular join `shared/areas.ts` with their first
pages (batch 1c).

## Redirects

- Every old page in `layout.json`'s `replaces` gets a redirect page at its old address, in its
  own repo (`guidelines_manager`, `cardiac_imaging_resources`). The redirect page has:
  - a meta refresh to the new address;
  - a canonical link;
  - a visible link for browsers that block the refresh.

  The map is `content-plan.md`'s "Redirect map".
- The old home pages and the cardiac calculators index go to the front page once their last
  page has moved. The Bernoulli page goes to `/cardiac/valve-grading/#calculator`.
- Old pages not yet rebuilt stay as they are, with their stage 2 notices.

## Constraints (carried)

- The ORCA pages stay byte-identical.
- Never create `/guidelines_manager/`, `/cardiac-imaging-resources/` or `/radiology-protocols/`
  here.
- The repo is public: no secrets, patient information or the owner's details.
- `main` deploys on every push.
- Dark by default, with no `prefers-color-scheme`.
- Raw colours live only in `tokens.css`.
- No cookies; storage only as now.
- Source PDFs in `audit-sources/` are read locally and never committed.

## Left to the builder

- The component split, the collection schema's details, and how sections are marked in MDX.
- The exact chart data shape and how a flowchart is drawn.
- The trace record's exact format.
- The redirect mechanics in each old repo (a MkDocs plugin or static pages).
- Spacing and type within the approved look.

## My calls (marked above, listed here for checking)

- **Content format:** MDX in a content collection.
- **Calculator and Management:** joined on the page when the chart is the management table;
  separate in the record.
- **Links:** by registry id, falling back to old pages until they're rebuilt.
- **Section pages:** list live topic pages by area, with the front page's rows.
- **Contract:** a chart (table or flow) added to it.
- **Trace record:** one per batch, plus a fresh-reader check of new statements.
- **Shortened wording:** shown beside the originals at sign-off.
- **Batch 1a:** split into two plans, with Fleischner as the template's first page.
- **The Fleischner layout change:** Reporting dropped; its gap moves to Measurement.
