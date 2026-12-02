# Stage 3, topic pages: design

Date: 2026-11-30. Status: approved by the owner 2026-11-30 ("Good"), after the source-reference changes.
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
- **Each table names its source, out of sight until wanted** (the owner: "I wouldn't like the
  clutter, but if it could be a hover or hyperlink or other hidden reference that may be
  acceptable", 2026-11-30).
  - Every table, chart, section and lead-specific part (such as each part of Contrast
    safety's Management) ends its heading or caption with a small muted reference number. It
    is the number of its source in the page's Sources list, as in a journal.
  - Hovering it (after the site's 100 ms wait) or tapping it opens a small pop-up. The pop-up
    holds the source's short name, where in the source (section, table, page) and an "Open"
    link that goes as close to that place as the source allows:
    - an online PDF opens at the page (`#page=`). iPhone may open page 1, so the page number
      is always in the text;
    - a web page jumps to the passage and highlights it (a text fragment);
    - a journal article goes to the article, and the page and table numbers say where to
      look.
  - The pop-up eases in and closes on Escape, a tap elsewhere or leaving the marker. It opens
    from the keyboard, and its label is read aloud.
  - The pop-up gives one line per place in the source, naming each part once ("journal p231:
    Figure 2; Figure 1"), and one "Open" link when every line opens the same address (a
    journal article's DOI). The full labels stay on the review page.
  - Without the script, the number is a plain link to its Sources entry: the citation and its
    link. Sources no longer lists the places that use each source: under the citation they ran
    to a dozen lines (owner: "The reference with subtext gets really long", 2026-12-01).

  The head shows the page's lead as the layout gives it; pages with several leads (LI-RADS,
  PI-RADS) name each. This keeps the kept finding B1-guidelines-site-01: pages "state their
  sources per table and the date the owner signed them off".
- **Checked dates:** the head's "Checked" is the date the owner signed off the page. When a
  later batch adds or changes a section (e.g. Fleischner's Technique in round 2), the head
  reads "Checked <date> · updated <date>". The section's own sign-off date is in its pop-up and
  its Sources entry, so neither the older sections nor the new one is misdated.
- **Local practice is labelled where it appears.** A threshold or rule that is local practice
  rather than the source's carries "Local practice" on its line or table, per the kept finding
  B1-guidelines-site-02.
- **Links between pages** name a registry id and a section, and the build resolves them. A link
  to a page not yet rebuilt goes to that resource's current address (the old page), without the
  section. It switches by itself when the page goes live, and a missing id fails the build.
- **Section pages:** `/guidelines/` lists every resource in the non-cardiac areas by area, and
  `/cardiac/` the cardiac and congenital ones. They use the front page's rows (star,
  calculator mark, version). A row links to the new page once it is live and to its current
  address until then, as the front page does, so neither section page is ever empty. The
  header links Guidelines and Cardiac appear with plan 1a-i.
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

## Reuse terms

`sources.json` records each source's reuse terms (stage 2), and pages follow them:
- **`restate-and-link`** (most sources, Fleischner, Bosniak 2019 and ACR adrenal among them)
  and **`unknown`**: the page restates. Its tables and charts are the site's own drawing, in
  its own words. They keep the guideline's categories, numbers and structure, because those
  are the recommendation. Each links to its source through its reference number. No figure,
  image, or run of the source's sentences is copied. The shorter wording already rewords most
  cells. What stays the same is short clinical fact ("CT at 6–12 months").
- **`reproduce`**: the page may reproduce, but restates anyway, to keep the writing rules.

The trace record notes each table's source.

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
- **Exits outside the table:** some answers are not cells of the guideline's table, such as
  Fleischner's "no follow-up needed" for benign features. They are outcomes of the module
  too, so the page, the quick view and the assistant all give them. The parity test counts
  them as outcomes that are not cells.
- **Fleischner** is the first. Its module takes:
  - the shorter wording from the mockup;
  - its chart;
  - the "no follow-up needed" exit, from the gap
    `nodules-that-need-no-follow-up-benign-calcificat`. It is a new optional choice field,
    `benign`, with one option per benign feature the paper names (benign calcification, fat,
    a typical intrapulmonary lymph node, apical scarring), read from the paper when the
    module is written. On the page it is a row of buttons above the type tabs, headed "No
    follow-up needed if". The quick view shows it too. Choosing one gives "No follow-up"
    with that feature's note, and dims the table. Left unchosen, the calculator works as
    now. Stability over time is not an input: the paper's rules differ by nodule type, so
    they are notes under the table.

  The adrenal page brings the first flowchart (batch 1a, second plan).

## Traceability and checks

- **Trace record:** each batch has `docs/audit/stage-3/<batch>.json`, one entry per clinical
  statement on the batch's pages. Each entry holds:
  - the page, section and the statement as the page words it;
  - the finding or gap it carries out (every finding and gap that `layout.json` places on
    those pages appears; one not carried over says why, with the owner's ruling);
  - the source id and the location, in two forms: a label ("Table, journal p230") and, for
    linking, the PDF page number of the owner's copy. The printed page isn't the PDF page:
    Fleischner's p230 is page 3 of its PDF.
  - the source's own words at that place, kept short, as stage 2 quoted them;
  - for open web sources, the text fragment that highlights the passage.

  The public pages' reference pop-ups are built from the same record.
- **The owner's review page (the owner: "1 for sure", 2026-11-30):** each batch's preview comes
  with a review page, one row per statement:
  - what the page says;
  - the source's own words beside it;
  - the location;
  - a link that opens the owner's own copy of the source at that page, from `audit-sources/`,
    as an image of the page with the pages either side a tap away (rendered with poppler's
    `pdftoppm`): a PDF link downloaded the file on every tap on the owner's phone (2026-12-01).
    A source whose copy isn't named `<id>.pdf` names it in `sources.json` (`file`).

  Shortened lines also show the wording they replace. The review page and the PDFs are served
  only by the preview, from the owner's Mac to their phone over the tailnet. They are never
  built into the public site or committed, since many sources are paywalled or for personal
  use.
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
   as for the Fleischner calculator, with the batch's review page. They sign off:
   - the wording, checked line by line against the sources on the review page, with
     shortened lines shown beside the originals;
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

The owner sees the template on one real page before it is used on five more. Each plan
merges and goes live by itself after the owner's sign-off, so 1a-i takes all the batch
steps for its one page:
- the Fleischner registry row points at the new page, and its calculator row at
  `#calculator`;
- the old Fleischner page redirects;
- the header links and section pages go live.

After 1a, each batch is one plan. The areas Obstetrics and Vascular join `shared/areas.ts` with their first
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
- **Section pages:** list every resource in their areas, with the front page's rows, old
  addresses until rebuilt.
- **Going live:** each plan goes live by itself; 1a-i puts the Fleischner page live alone.
- **Reuse terms:** applied as restating, with the source linked under each table;
  `unknown` treated as `restate-and-link`.
- **Sources on the page:** a reference number per table, section or part, with a hover or tap
  pop-up giving the location and a link as close as the source allows. "Local practice"
  labels stay visible, because they are a clinical caveat, not a reference. From the owner's
  answer and kept findings B1-guidelines-site-01 and -02.
- **The review page:** built from the trace record and served only by the preview, with the
  owner's PDFs.
- **Checked dates:** one per page, "· updated <date>" in the head when a later batch changes it,
  and a section's own date in its pop-up and Sources entry.
- **Fleischner benign exit:** a `benign` choice row above the tabs, also in the quick view;
  stability as notes, not an input.
- **Contract:** a chart (table or flow) added to it.
- **Trace record:** one per batch, plus a fresh-reader check of new statements.
- **Shortened wording:** shown beside the originals at sign-off.
- **Batch 1a:** split into two plans, with Fleischner as the template's first page.
- **The Fleischner layout change:** Reporting dropped; its gap moves to Measurement.
