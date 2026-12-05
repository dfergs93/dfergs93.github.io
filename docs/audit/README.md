# Content audit (stage 2)

The audit of every guideline and cardiac page and calculator on the old sites, before
stage 3 rebuilds them on this site. Design and the owner's decisions:
[`docs/superpowers/specs/2026-11-25-content-audit-design.md`](../superpowers/specs/2026-11-25-content-audit-design.md).
The owner is the clinical authority on every content change.

## Files

- `sources.json`: every source read, with version, link, whether it could be read, and
  its reuse terms (whether its tables may be reproduced or should be restated and linked).
  The documents themselves are kept locally in `audit-sources/`, never committed.
- `batch-N.json`: the findings of one batch, with the owner's rulings once made.
  `batch-N.md` is generated from it for reading on GitHub.
- `batch-N/cases/`: the test cases run through the old calculators, and their results.
- `gaps.json` (`gaps.md`): what the site lacks, with each topic's lead source, whether CAR has
  guidance, a proposed priority with its reason, and the owner's priority once ruled.
  `gaps.rulings.json` holds the owner's answers to the gap list's questions.
- `car-guidance.md`: everything CAR has published, which the gap list's CAR column answers from.
- `layout.json` (`content-plan.md`): the whole layout of the rebuilt site and stage 3's content
  plan: every page, its sections, and the findings and gaps each section is written from (step 7).
- `review/`: the review page's source and the data it shows the owner.
- `owner-items.md`: everything that waits on the owner (questions that hold a page, files to
  supply, commands only the owner runs, optional points, and the calls made on the owner's
  behalf), each with an id, and the answered items with where their rulings were recorded.
- `stage-3/`: the traces of the rebuilt topic pages (every statement, its source and its
  fresh reading).

`batch-N.rulings.json` holds the owner's rulings: batch 1's as saved on the review page,
batches 2 to 5 as given in chat (marked "(In chat.)", with `savedAt` times that only order them;
the latest ruling on a finding wins). Where a note described the owner's own department or
career it is paraphrased (marked "Paraphrased." or "(In chat, paraphrased.)"), so the public
record states the ruling, not whose practice it is.

From batch 2 the owner rules on the questions only (2026-11-25). Once every question has the
owner's ruling, every other finding is kept with its proposed fix ("Kept with the questions
answered"); a question added later is unanswered until the owner rules on it.

Edit the JSON, then run `npm run audit:render`. The unit tests fail if a record breaks
the rules below or a generated file is out of date.

## How a page is audited

Each page is split into pieces (a table, a set of thresholds, a protocol, normal values,
a teaching passage, a calculator, a troubleshooting list or checklist, the reference box with its citation and version (provenance); and the page's
row on this site's front page). Each piece is a finding with its kind, topic, what the
page says (numbers verbatim), its source with the exact location, a verdict, a short
proposed fix, any question for the owner, and its proposed home in the topic layout.

Verdicts:
- **correct**: matches the lead source.
- **outdated**: the page names or claims a version of its source and a newer one exists; the
  differences are listed. A page that claims no version is `wrong` against the lead, even
  where it matches an older document (batch 5).
- **wrong**: contradicts its own source or the lead source.
- **not-lead**: follows a guideline that isn't this topic's lead, and the advice differs.
- **unsourced**: no published source supports it.
- **local-practice**: not in a published source; the owner confirms it and it is labelled.
- **duplicate**: the same content exists elsewhere; names the copy to keep.
- **drop**: no longer useful (proposed; the owner decides).
- **source-not-readable**: the source couldn't be read; the owner is asked for a copy.

**Management** marks a finding where following the page could change what happens to
a patient. Those are fixed on the live pages during the batch, with the smallest safe
fix (corrected in place, a dated notice naming the current version, or a calculator
switched off), each with the owner's OK.

## What counts as a source

- Guideline documents and society consensus or expert statements.
- Original research papers, for the specific numbers they report.
- A named textbook edition, for teaching only, never for a threshold.
- Review articles for teaching; any threshold they give is traced to the paper they cite.
- One exception, the owner's ruling of 2026-11-26: the BI-RADS v2025 manual can't be had, so
  the BI-RADS page is checked against the ACR's own summary of the changes and Radiology
  Assistant's v2025 summaries for mammography and ultrasound. Each such finding names the
  summary it was checked against.

Websites (Radiopaedia included), summaries and memory may help find a source; they never
verify one. Every number is compared with the source and its location recorded. Calculators
are run through their live forms (`npm run audit:calc -- <case file>`), not read. A results
file is the evidence of its run and is not replaced unless `--force` is given. Batch 1's
results were run on 2026-11-25 against the old guidelines site at 03cc237 (Fleischner's at
b29e6ab); all five calculators were switched off afterwards (b29e6ab, and 34cf4eb for
Fleischner), so those results stand as recorded. Batch 2's were run on 2026-11-25 against
34cf4eb; its three calculators (PI-RADS, PSA density, TI-RADS) were switched off afterwards
(85da968), so those results stand as recorded too. Batch 3's Bernoulli runs were on 2026-11-27:
the old cardiac site's page at 84b6118, typed into its form (`"mode": "type"`), and the
front page's Bernoulli module, run in code (`"mode": "module"`).

Before the owner sees a batch, an independent reviewer re-checks against the sources
every finding other than *correct*, and every threshold marked *correct*.

## The gap list

A gap is something the site lacks: a topic the owner raised, an empty placeholder page on the old
guidelines site, or a candidate found while auditing a page.

**The lead.** Each gap names its lead document by the rules below:
- `leadSource`, when it is in `sources.json` and was read;
- otherwise `leadUrl` (a DOI link where there is one), confirmed on Crossref or on the
  publisher's page.

Naming a lead does not verify content: stage 3 reads it before writing. Where a lead names two
documents, the link (and the Crossref check) is the first one's. `car` says whether a CAR
document covers the topic (`car-guidance.md`).

**Priorities.** Each gap carries a proposed priority with its reason. The owner rules on the
questions, and the rest are kept as proposed, as for findings:
- **now:** stage 3's first round of new writing. A gap that is a section of an existing page is
  written with that page's rebuild.
- **soon:** the next round.
- **later:** when time allows.
- **no:** not written as a gap. Either it is already covered (a kept finding's fix writes it in,
  named in the reason), or it is merged into another gap's page (named), a source to read, a
  local value, or outside the site's scope.

The unit tests check that a named lead has a source or a link, that a gap to be written has a
lead, that a proposal comes with a CAR answer, and, once `gaps.rulings.json` exists, that every
gap has a priority and every question the owner's answer. `gaps.md` marks the priorities the
owner set with "(owner)".

## Which guideline leads

The lead guideline comes first and carries the main tables; other bodies get short notes
of where they differ. Pancreatic cysts: Kyoto (for IPMN; CAR 2021 for other cysts).
Obstetric ultrasound: Perinatal Services BC. Otherwise CAR wherever CAR has published
guidance; where it hasn't, the established system (Fleischner; the ACR's LI-RADS, PI-RADS,
BI-RADS, TI-RADS, Lung-RADS, O-RADS); where neither covers a topic, the North American or
Canadian document, with the European one as the "differs" note (batch 6, the owner's agreement
with the recommendation). Judgement calls go to the owner.

The owner's lead rulings so far (batch 1, 2026-11-25):
- Lung cancer screening: the BC Lung Screening Protocol (v2.0, January 2026) leads;
  Lung-RADS v2022 becomes the note on where it differs (B1-lung-rads-01). The window
  setting and the 4B/4X call-the-clinician line are not local practice (B1-lung-rads-22, -37);
  up to six nodules are measured, as the program says (B1-lung-rads-26).
- Cystic renal masses: Bosniak 2019 leads for the classes and for management, ahead of
  CAR 2019, because it is newer (B1-bosniak-01).
- Incidental adrenal mass: ACR 2017 leads, with the CUA 2023 guideline as a short
  "differs" note (B1-adrenal-01); avid enhancement is tested at > 120 HU (B1-adrenal-05) and
  the delayed phase is 15 minutes (B1-adrenal-07).
- LI-RADS: no BCLC table, only a link (B1-li-rads-21).
- Incidental pulmonary nodules: Fleischner 2017 stays the lead (CAR's thoracic referral
  guideline points to it). No age cut-off for risk (B1-fleischner-15); no window numbers,
  just "lung window" (B1-fleischner-17); the front-page summary names who it does not apply
  to (B1-fleischner-24). The owner wants the calculator back, rebuilt with the fixes in
  B1-fleischner-03 to -06 (B1-fleischner-03).
- None of the old guidelines pages was ever institutionally reviewed (B1-guidelines-site-01).

Batch 2 (2026-11-26 and -27):
- Contrast media, per topic: CAR/CSACI 2025 for hypersensitivity and premedication (switch
  agent, no steroid premedication); CAR 2022 for contrast-associated AKI and metformin; CAR
  2018/2019 for gadolinium in kidney disease; the ACR Manual (2026) for reaction treatment,
  extravasation, pregnancy, breast-feeding and the thyroid (B2-contrast-safety-01). Local
  practice: IV hydration is not routinely given (B2-contrast-safety-18).
- Prostate MRI: PI-RADS v2.1, with CAR's prostate MRI white paper where it says more; the
  urology biopsy pathway goes under "Other guidelines differ" (B2-pi-rads-08).
- Thyroid nodules: ACR TI-RADS 2017, adults only (B2-ti-rads-24), with the white paper's
  ranges (B2-ti-rads-10).
- Breast: BI-RADS v2025, checked against the ACR's summary of changes and Radiology
  Assistant's v2025 summaries (above); CAR's 2026 breast guidelines for practice. The MRI
  pieces stay marked not checked (B2-bi-rads-37). Local practice: breast density is stated
  in every report (B2-bi-rads-45).

Batch 3 (2026-11-27):
- Valve grading: ACC/AHA 2020 leads severity stages and intervention thresholds, with
  ESC/EACTS 2025 under "Other guidelines differ"; echo grading follows the ASE/EACVI
  documents (B3-valve-grading-01). So a Vmax of 2.0–2.5 m/s is mild AS (B3-bernoulli-05),
  severe AR by CMR is RF ≥ 50% (B3-valve-grading-10), and the calcium score thresholds are
  ACC/AHA's (B3-valve-grading-06). 3D VCA for severe TR: ≥ 0.75 cm² (ESC 2025, the ACC 2025
  TR pathway and TVARC 2023), replacing ASE 2017's > 0.4 cm² by the owner's later ruling
  (2026-11-29) to follow the most up-to-date documents (B3-valve-grading-40).
- Coronary CTA: CAR/CSTR 2024 leads; the CAD-RADS score may sit beside a written conclusion
  but does not replace it, with SCCT 2026 noted (B3-cardiac-ct-ccta-23).
- Structural heart CT: CAR/CSTR 2024 part 2 where it gives a number; SCCT 2019 for the rest of
  TAVR; the SCAI/HRS 2023 consensus for LAAO until Korsholm 2020 is read (B3-laao-ct-01);
  the ESCR/NASCI 2026 recommendations for TMVR once readable (B3-tmvr-ct-17); Hausleiter
  2025 counts as expert consensus for TTVR (B3-ttvr-ct-14). The LAAO page gives the
  measurements, not device sizing (B3-laao-ct-13).
- Local practice: the LVOT is measured below the annulus (B3-tavr-ct-05); no supplemental
  oxygen for coronary CTA (B3-cardiac-ct-ccta-14). Nothing else asked about was local
  practice, so those numbers go.
- Read after sign-off (2026-11-28), each re-checked independently: SCCT's 2016 coronary CTA
  acquisition guideline (a third party's posted copy, which the owner approved using) supports
  breath-hold coaching, which the owner then kept (2026-11-29), so B3-cardiac-ct-ccta-14 is now
  unsourced only for the oxygen, the shorter breath-hold and the faster table speed. The Malahfji 2023 full text confirms the
  RF, LVESVi and LVEDVi rows (B3-valve-grading-13, -17, -19), until then checked against its
  abstract. Its 47 mL is for a composite outcome, not AVR alone (B3-valve-grading-14).
- Read after sign-off (2026-11-29), each re-checked independently: the owner's copies of the
  last 17 papers, so no batch 3 finding is `source-not-readable` now. TMVR follows ESCR/NASCI
  2026: its annulus sizing (diastole, D-shaped contour) and its neo-LVOT risk table
  (device-specific cut-offs, the skirt neo-LVOT before LAMPOON) were wrong and could change
  management (B3-tmvr-ct-04, -05, -09), as was TTVR's end-systolic sizing rule by the page's own
  reference, Hell 2021 (B3-ttvr-ct-04); both pages now carry dated notices. The aortic
  regurgitation CMR thresholds trace to their primary papers (Faber 2021, Vejpongsa 2022,
  Seldrum 2019, Hashimoto 2022, Myerson 2012, Malahfji 2023), except the CMR strain range and
  the volumes tip (B3-valve-grading-21, -23). Hell 2021, Pulerwitz 2020, Ranard 2023 and Pawar
  2026 are reviews, so their thresholds are traced to the papers they cite; Blanke 2015, Reid
  2021 and Korsholm 2020 and 2024 are treated as expert statements, as Hausleiter 2025 is.

Batch 4 (2026-11-29 and -30):
- CAR has no cardiac MRI guidance, so by the site's rule SCMR's documents lead technique,
  post-processing, mapping and normal values (Kawel-Boehm 2025, which supersedes 2020). The
  owner's lead ruling (2026-11-29): where ACC/AHA and ESC both publish
  criteria, ACC/AHA leads and ESC goes under "Other guidelines differ"; a dedicated imaging
  consensus leads the CMR criteria themselves: Lake Louise 2018 for myocarditis, the 2021
  multisociety consensus for amyloidosis (B4-cmr-cardiomyopathy-01).
- Stress agents: the prescribing information governs safety (contraindications, warnings and
  hold times) and SCMR 2020 the protocol, with the difference stated (B4-cmr-stress-perfusion-06,
  -09). Stress perfusion comes before rest, as SCMR orders it (B4-cmr-stress-perfusion-12).
- The T1, T2 and post-contrast T1 ranges on the old pages are not local values: they go, and
  the pages ask for the scanner's own ranges, with SCMR 2025 as guidance
  (B4-cardiac-mri-sequences-20, -22; B4-ecv-15). T2* for iron is given for 1.5 T only
  (B4-cardiac-mri-sequences-23). The ECV bands (< 30, 30–32, > 32–40, > 40%) are local
  practice, kept in one table on the ECV page and applied to the value as shown
  (B4-cmr-cardiomyopathy-23, B4-ecv-05).
- Local practice: the anaesthetic-risk list, GRE cines after contrast, cine IR and the raw
  MOLLI images when LGE fails, the masses sequence table ("T1 TIRFSE" is a T1-weighted
  triple-inversion-recovery sequence, "T1G" a post-contrast T1 sequence with radial k-space),
  2D phase-contrast planes 1–2 cm from the valve, base, mid and apex mapping slices, and a
  point-of-care hematocrit for ECV. Not local practice, so they go: the long-axis perfusion
  slice, the Qp:Qs and collateral bands, the 20% collateral threshold and the 60:40 split for
  biventricular hearts; the > 20% branch difference stays for Fontan patients, where Alsaied
  2018 defines it (B4-cmr-congenital-4d-flow-17).
- "Macrocyclic preferred" goes from the cardiac dose table, as from the contrast page
  (B4-cmr-protocols-index-04). Once rebuilt, the overview's label names SCMR's 2025 reference
  values and the stress perfusion page's "SCMR 2020" (B4-cardiac-mri-sequences-31,
  B4-cmr-stress-perfusion-23).
- Read after sign-off (2026-11-30), each re-checked independently: the owner's copies of Kim
  2000, Cerqueira 2002, Fussen 2011 and the ACC/AHA 2025 adult congenital guideline, so no
  batch 4 finding is `source-not-readable` now. Kim's data support a 50% transmurality split
  for recovery of segmental function, not "revascularization unlikely to help"
  (B4-cmr-stress-perfusion-21); the masses page's 1 cm traces to no primary data
  (B4-cmr-masses-03); ACC/AHA 2025 draws the significant-shunt line at Qp:Qs ≥ 1.5 where ESC
  2020 says > 1.5 (B4-flow-4d-05); the coronary territory table ties the LCx's inferolateral
  wall to left dominance (B4-cmr-stress-perfusion-19).

Batch 5 (2026-11-30):
- The owner answered the batch's questions with "The errors are all from LLM generation.
  Assume they need to be fixed rather than local practice. Follow guidelines.", taken as
  accepting the recommendations below where it did not name them; the owner confirmed the
  lead, the tabs and the DORV passages before the push.
- Adult congenital heart disease: ACC/AHA 2025 leads, and CCS 2022 and ESC 2020 go under
  "Other guidelines differ" (B5-tof-05). SCMR's congenital documents (Fratz 2013 protocols,
  Grosse-Wortmann 2024 reporting) lead CMR technique and reporting. The textbook
  (Gatzoulis, Webb and Daubeney, 3rd ed., 2018) supports teaching only; nothing from it is
  quoted beyond a short phrase.
- The congenital pages' errors come from language-model generation, so nothing on them is
  local practice: the dark-blood septal-defect stacks, the coarctation 2 m/s bands, the Fontan
  "EF > 40%" and abdominal and inguinal coverage, and the DORV pre-conception CMR and
  1–2-year tunnel interval go to the guidelines (B5-vsd-11, B5-avsd-11, B5-coarctation-08,
  B5-fontan-05, -10, B5-dorv-29, -31).
- Until the rebuild the segmental analysis template's ten lesion tabs are switched off,
  leaving Normal and Copy, since a notice does not travel with copied report text
  (B5-chd-overview-01). The DORV page's four passages that follow the textbook closely come
  down now (B5-cardiac-site-01).
- A segmental-template default that states, unbracketed, a finding the lead uses for a
  decision is marked management: copied reports carry it unedited.

Batch 6, the gap list (2026-11-30):
- The owner answered the gap list's questions with "Agree w recommended no aml rule and
  LIRADS can add US surveillance but not CEUS.", taken as accepting the recommendations it did
  not name (`gaps.rulings.json`). The other 120 gaps keep their proposed priorities: now 45,
  soon 40, later 20, no 22 of 127. CAR guidance covers 64.
- Where neither CAR nor an ACR system covers a topic, the North American or Canadian document
  leads and the European one goes under "Other guidelines differ", as for ACC/AHA over ESC:
  SOGC 2024 for the endometrium, SAR for rectal MRI staging, HRS 2019 for ARVC.
- Breast screening: the BC Cancer screening program leads, as for lung screening, and CAR's
  breast referral guideline differs.
- Pancreatic cysts: Kyoto leads for IPMN, and CAR 2021 applies to cysts not presumed to be
  IPMN, on one page.
- Renal angiomyolipoma under 4 cm: no local rule; the page states CAR 2019's wording.
- LI-RADS may add US surveillance (v2024). CEUS LI-RADS is out of scope.
- Obstetric ultrasound: Perinatal Services BC leads. Its guidance hub refuses automated reading,
  so the owner supplied the document on 2026-11-30: *Obstetrical Ultrasound Standards for
  Radiologists and Sonographers* (November 2025, v.2), `psbc-ob-us-2025`, restated and linked.
- Lead calls made by the auditor, each with its reason in the gap, open to the owner: congenital
  "which test" follows the CAR/CSTR 2024 cardiac CT guideline (CAR's document covers it);
  PI-QUAL stays CAR-led, with PI-QUAL v2 (2024) noted as newer; TAVR valve sizing is "no", as
  device sizing was ruled for LAAO (B3-laao-ct-13); the EASL-ERN 2023 liver document leads
  Fontan liver surveillance method and nodule reading (a dedicated document leads its criteria,
  batch 4), under ACC/AHA 2025's yearly interval.
- Lung-RADS v2026 (ACR, October 2026) replaces v2022 as lung screening's "differs" note
  (`lung-rads-2026`). The ACR contrast manual's 2026-11-18 re-issue changed the CI-AKI chapter
  only, so the contrast page's corrected doses stand (`acr-contrast-2026`).

## Step 7, the content plan and layout

`layout.json` is the layout the rebuilt site takes. `content-plan.md` is rendered from it, and it
is stage 3's input list: page by page, section by section, the findings and gaps each section is
written from. Edit the JSON, then run `npm run audit:render`. The unit tests fail while:
- a kept finding or a gap to be written (now, soon or later) has no place, or has two;
- a section is empty, or its link points at a section that doesn't exist;
- an old page has no new home;
- a current front-page id is missing or on two pages;
- a page is in the wrong round.

**Topic pages, one template.** Every page uses the same sections in this order, and shows only
the ones it has:

1. Applies to
2. Calculator
3. Categories
4. Management
5. Measurement
6. Reporting
7. Technique
8. Other guidelines differ
9. Background
10. Sources

They are the names batches 1–6 used for every finding's home, plus Sources. The order puts the
answer first, then how to measure and report, then acquisition, then differences and teaching.
Sources is on every page, with the page's sign-off date. Stage 3's page design may show the
calculator inside its categories table ("the algorithm is the interface", spec), but the order
of the record stays.

**Shared material is kept once and linked.** A section links to other pages' sections (any
number) instead of repeating them, and a page that others link to is marked "Linked from". The
main shared pages:
- the cardiac MRI technique and normal values;
- the cardiomyopathy and congenital CMR protocols, and the congenital "which test" section;
- flow quantification, with the 4D flow calculator and its Fontan tab;
- shunt closure and pulmonary hypertension: the PVR tiers and the Eisenmenger rule. ASD, VSD
  and AVSD keep only their own closure trigger;
- CT after transcatheter valve replacement (HALT and leaflet motion, for TAVR, TMVR and TTVR);
- the TOF, switch and Fontan criteria, which DORV links to for each repair type.

Contrast is one page, "Contrast safety" (the owner's ruling, below). Its Management section comes
in parts, one per topic, each under its own lead: acute reactions; prior reaction, premedication
and fasting; CA-AKI and metformin; gadolinium in kidney disease; extravasation; pregnancy and
breast-feeding; the thyroid.

A link to a page in a later round is marked with that round, and is written when that page
exists. A gap sits at its main section. Its `home` in `gaps.json` says what else it adds and
where (a report line, a calculator exit, a "differs" note).

**Addresses and front-page ids.** As the site design has it:
- cardiac and congenital pages are at `/cardiac/<slug>/`, and the rest at `/guidelines/<slug>/`;
- a page's slug is its first front-page id, so existing pages keep their ids and addresses
  (`/guidelines/lung-rads/` is now "Lung cancer screening");
- a calculator's id points at its page's Calculator section (`bernoulli` →
  `/cardiac/valve-grading/#calculator`);
- the placeholder ids with a version in them (never on the front page, so no favorites or
  counts) give way to topic slugs: `renal-mass`, `liver-lesions`, `gallbladder`,
  `pancreatic-cysts`, `spleen`, `msk-incidental`;
- every old page redirects to its new page, and the old home pages and the cardiac calculators
  index to the front page. The Bernoulli page's redirect should land on the valve page's
  Calculator section.
- stage 3 adds the two new areas (Obstetrics, Vascular) to `shared/areas.ts`, and the owner
  signs off each retitled row ("Front-page rows" in `content-plan.md`).

**Rounds.** Round 1 rebuilds every existing page with its kept fixes, and writes the "now"
gaps, each on its page. Round 2 writes the "soon" gaps and round 3 the "later" ones, adding
sections to earlier pages where that is their home. Batches within a round are sized for one
sitting.

**The owner's answers (in chat, 2026-11-30):** "Good template . Single page each CMO but only one
contrast page." So:
- the template and its order stand;
- each cardiomyopathy is its own topic page, linking to the shared protocol: myocarditis, HCM,
  amyloidosis and iron overload (round 1), ARVC and sarcoidosis (round 2);
- contrast stays one page.

Everything else in the layout is kept as proposed.

**My calls in the layout** (ledgered, kept with the questions answered):
- Two new areas: Obstetrics, and Vascular (DVT/SVT, thoracic aorta).
- Post-procedure CT has its own pages.
- The cardiac MRI overview stays one page.
- The thoracic aorta page takes over the valve page's root thresholds when it is written.
- Round 1 starts with the guideline pages.

Stage 3 keeps a trace per batch in `stage-3/<batch>.json`: every clinical statement on the
batch's pages, the findings and gaps it carries, and the place in the source it comes from
(with the owner's PDF page and a short quote). The pages' reference pop-ups and the owner's
review page (`npm run review -- <batch>`, local only) are built from it.

Stage 3 (the owner, 2026-11-30, on the page mockup): the Fleischner page has no Reporting section. Its one
specific line, compare with the earliest prior CT, moved to Measurement, with its gap.

