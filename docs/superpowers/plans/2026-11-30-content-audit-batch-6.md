# Content audit: batch 6 (the gap list), implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** All 127 gaps in `docs/audit/gaps.json` (7 raised by the owner, 15 placeholder pages, 105 candidates found in batches 1–5) get a named, checked lead source, a correct "CAR guidance" answer, a current "today", a proposed home and a proposed priority with its reason. The owner is asked only the questions; every other proposal is kept once those are answered. This is spec step 6. Step 7 (the content plan and layout) is a later plan.

**Architecture:** Same record and tooling as batches 1–5 (`scripts/audit/`, `docs/audit/`). The gap record gains what the batches already have: a proposal, an optional question, the owner's rulings in a rulings file, and checks in the unit tests. Four auditors draft the gaps by area against one shared list of CAR's published guidance. A script checks every new lead's DOI against Crossref. Then a fresh re-checker reviews each group without seeing the drafts' reasoning, and I settle any disagreement.

**Tech Stack:** As in batch 5. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-11-25-content-audit-design.md`: "The gap list" and "Batches" step 6. The rules as they stand after batch 5 are in `docs/audit/README.md`, under "Which guideline leads".

## Global Constraints

- The repo is public. Write "lead guideline", never whose department follows it. No owner or institution names, no email addresses, and never quote a PDF's "Downloaded … by" stamp.
- **What each gap carries (spec):** topic, who raised it, the lead source and alternatives, whether CAR has guidance, what the site has today, the proposed home, and the owner's priority (now / soon / later / no).
- **How leads are chosen:**
  - Pancreatic cysts: Kyoto.
  - Obstetric ultrasound: Perinatal Services BC.
  - Everything else: CAR, wherever CAR has published guidance.
  - Where CAR hasn't published: the established system (Fleischner, or the ACR's RADS).
  - Cardiac: ACC/AHA where ACC/AHA and ESC both publish, with ESC under "Other guidelines differ". A dedicated imaging consensus leads imaging criteria, and SCMR leads CMR technique.
  - Adult congenital heart disease: ACC/AHA 2025.
  - Judgement calls go to the owner.
- **Naming a lead is not verifying content.** A lead is a document confirmed to exist (title, body, year, DOI or official link, from Crossref or the publisher's own record) and confirmed to be its body's newest version on that topic. Its text is read in stage 3. Websites, summaries and memory never name a lead.
- **Don't get around paywalls or bot checks.** A lead whose record can't be reached is marked so, and the owner is told.
- **Priorities** are proposals until the owner rules:
  - now: stage 3's first round of new writing (when the gap is a section of an existing page, it is written with that page's rebuild);
  - soon: the next round;
  - later: when time allows;
  - no: cut.
- Branch `audit-batch-6`. `main` deploys on every push; merge only on the owner's sign-off.

## Review Focus

1. **A lead that doesn't exist, is mis-cited or has been superseded** (batch 5 found invented references). Expected: every lead DOI is checked against Crossref by a script, and every lead's version is re-checked for a newer one (Task 3).
2. **A wrong CAR yes/no.** Expected: every answer comes from the one CAR list built in Task 2, and the re-check samples it (Task 3).
3. **A "today" overtaken by batches 1–5.** For example, batch 5's ASD notice now states the PVR tiers. Expected: "today" is re-read against the old sites at their current commits and against this site's quick calculators (Task 3).
4. **Duplicates and non-gaps.** The same topic appears on three pages (PAH and PVR before shunt closure). Some items are sources to read, not content: the AATS Ebstein consensus, "the endocarditis prophylaxis source". Expected: duplicates share one home and name each other. A source-to-read gets a proposed "no", and the reason points to where the reading is recorded (Task 3).
5. **A gap that names or implies a department.** For example, "local reference ranges for the site's scanners". Expected: neutral wording, and the department's own values asked about as a question, never assumed (Task 3).

---

### Task 1: The gap record, its rulings and checks

**Files:** Modify:
- `scripts/audit/schema.ts`
- `scripts/audit/rulings.ts`
- `scripts/audit/render.ts`
- `test/unit/audit/schema.test.ts`
- `test/unit/audit/render.test.ts`
- `test/unit/audit/records.test.ts`

Workspace: `.superpowers/sdd/2026-11-30-content-audit-batch-6/` (git-ignored).

**Interfaces (Produces):**
- **Gap fields** (all optional):
  - `leadSource: slug` (an id in `sources.json`, for a lead already read)
  - `leadUrl: url` (`https://`, a DOI link where there is one, for a lead not yet read)
  - `proposed: { priority: 'now'|'soon'|'later'|'no', why: text }`
  - `question: text`
- **`gapProblems(gaps: Gap[], sources: Source[]): string[]`** returns:
  - an unknown `leadSource`;
  - both `leadSource` and `leadUrl`;
  - a lead other than "to find" with neither;
  - a `priority` of now/soon/later whose lead is still "to find".
- **`SavedGapRuling = { id, priority, note, date, savedAt }`**
- **`applyGapRulings(gaps, saved): Gap[]`** (the latest `savedAt` wins; throws on an unknown id)
- **`keepProposed(gaps): Gap[]`** (built without the `date` this line first gave: gaps carry no ruling record to date):
  - throws, naming them, while a gap with a `question` has no ruled priority;
  - otherwise sets `priority = proposed.priority` on every unruled gap;
  - throws on a gap with neither.
- **`renderGaps`**: the Lead cell shows the lead with its source id or link; a "Why" column follows Priority (the proposal's reason).

Steps:
- [ ] **Step 1:** Write the failing tests:
  - **`parseGaps`:** accepts the new fields and rejects a non-https `leadUrl` and an unknown `proposed.priority`.
  - **`gapProblems`:** one case per problem above, plus an empty result for a clean gap.
  - **`applyGapRulings`:** the latest `savedAt` wins, and an unknown id throws.
  - **`keepProposed`:** an open question throws, naming its id; unruled gaps take the proposed priority; a gap with no proposal throws.
  - **`renderGaps`:** the Lead cell shows the source id, and the Why column is present.
  - **records:**
    - `gapProblems` is empty for the committed `gaps.json`;
    - once `gaps.rulings.json` exists, every gap has a priority, and every question's priority equals its latest ruling.

  Run `npx vitest run -c vitest.unit.config.ts test/unit/audit`. Expected: FAIL (missing exports and fields).
- [ ] **Step 2:** Implement in `schema.ts`, `rulings.ts` and `render.ts`, then `npm run audit:render`. Expected: PASS (the committed `gaps.json` already passes: no gap has a priority yet, and the leads that are not "to find" get their `leadSource` in this step). Commit `feat(audit): gap proposals, questions and rulings, checked`.
- [ ] **Step 3:** Workspace with:
  - `progress.md`;
  - the gaps split into four group files: (a) abdomen, pelvis, women's, MSK, vascular, neuro, rectal staging (32); (b) chest, breast, thyroid, contrast (20); (c) cardiac CT, valves, CMR, ARVC, thoracic aorta (37); (d) congenital (38);
  - `check-group.ts` (parses a group draft with `parseGaps` + `gapProblems`, and checks every id is the group's own and none is dropped).

### Task 2: CAR's published guidance, and leads already read

**Files:** workspace `car-list.md`, `known-leads.md`.

- [ ] **Step 1:**
  - **`car-list.md`:** every CAR guideline, practice guideline, referral guideline and incidental-findings paper published, each with title, year, DOI or car.ca link, and the gaps it bears on.
  - **Where it comes from:** CAR's own practice-guidelines and referral-guideline pages, plus a Crossref search of the *Canadian Association of Radiologists Journal* for "Canadian Association of Radiologists" guideline/recommendations titles.
  - **If car.ca refuses automated reading:** stop and open it in the owner's Chrome tab for them.
- [ ] **Step 2:** `known-leads.md`: for each group, the `sources.json` entries already read that are leads under the rules (for example Bosniak 2019, the LI-RADS v2018 manual, CAD-RADS 2.0, Lake Louise 2018, the 2021 amyloid consensus, ACC/AHA 2025).

### Task 3: Gap drafts, the lead check and the blind re-check

**Files:** workspace drafts, `check-leads.mjs`, `recheck/`; modify `docs/audit/gaps.json` (rendered `gaps.md`).

- [ ] **Step 1: Four auditors in parallel** (Agent, one per group), each given the brief, its group file, `car-list.md`, `known-leads.md` and the README's lead rules. For each gap they:
  - **lead and alternatives:** fill `lead` plus `leadSource` or `leadUrl`, and `alternatives`;
  - **CAR:** answer `car` yes/no from the list (never `unknown`);
  - **today:** re-read it at the old repos' current commits and on this site;
  - **home:** set `home` (duplicates share one and say so in `today`);
  - **proposal:** set `proposed` (priority + why, one line);
  - **question:** add one only where the answer is the owner's (scope, local practice, a lead call outside the rules).

  Each validates with `check-group.ts`. Expected: `OK`.
- [ ] **Step 2: Lead check:** `node <workspace>/check-leads.mjs` fetches `https://api.crossref.org/works/<doi>` for every DOI `leadUrl` (generic User-Agent, no contact details) and compares title and year with the draft's lead. A non-DOI link gets a HEAD request. Expected: every DOI resolves to the named document. A mismatch goes back to its auditor.
- [ ] **Step 3: Blind re-check** (`fable`, one per group, given the gaps' topics, the rules and `car-list.md`, not the drafts). For each, it gives the lead it would name and its newest version, CAR yes/no, and what the site has today.
- [ ] **Step 4: Settle** every disagreement against the record (Crossref, CAR's page, the old page). Ledger each ruling. Merge the drafts into `gaps.json`, `npm run audit:render`, and run `npx vitest run -c vitest.unit.config.ts test/unit/audit`. Expected: PASS. Commit `docs(audit): batch 6 gap list: leads checked, priorities proposed`.

### Task 4: The owner's questions (owner-gated)

- [ ] **Step 1: Ask the owner** in chat:
  - the questions only, most important first, each with my recommendation;
  - the counts by proposed priority, and where the full list is (`docs/audit/gaps.md` on the branch);
  - any lead whose record couldn't be reached.

  **Stop: the owner answers.**

### Task 5: Rulings and sign-off (owner-gated)

- [ ] **Step 1:**
  - The answers go into `docs/audit/gaps.rulings.json` ("(In chat.)", paraphrased where needed), then through `applyGapRulings` and `keepProposed`.
  - Add a batch 6 section to the README (what the priorities mean, the owner's answers, the counts).
  - Render, run the tests, commit.
- [ ] **Step 2:** Final whole-branch review by a fresh `fable` reviewer. Fix anything Critical or Important.
- [ ] **Step 3:** On the owner's OK: merge to `main`, check CI and Deploy pass, delete the branch, and update memory. The batch 5 workspace (kept as templates) goes when stage 2 closes, after step 7.
