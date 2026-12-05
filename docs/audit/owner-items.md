# Owner items

Every question, file and go-ahead that waits on the owner, in one place. A page that waits on an
item stays off the site, and its old page stays up. Nothing else waits on these items, so work goes
on around them.

**How to answer:** give the item's id and your answer, in chat or after **Answer:** in this file.
"As recommended" is a complete answer. Ids are never reused.

**How this file is kept:** each batch adds its new items here. An answered item moves to
[Answered](#answered) with the date, the answer, and where it was recorded (a `*.rulings.json`
file or a commit). Held drafts are kept on local branches, so they survive workspace clean-ups.

Last updated 2026-12-05, during plan 3a (rounds 2 and 3).

## At a glance

| Id | Page | What's needed | What waits on it |
|---|---|---|---|
| [Q1](#q1-lung-cancer-screening-five-rows-of-the-bc-table) | Lung cancer screening | 5 rulings | the page (draft fact-checked, 124 of 124 lines) |
| [Q2](#q2-breast-imaging-bi-rads-content-no-v2025-source-states) | Breast imaging (BI-RADS) | 1 ruling | the page (draft fact-checked, 125 of 125) |
| [Q3](#q3-contrast-safety-a-prior-reaction-to-an-unknown-iodinated-agent) | Contrast safety | a PDF (F6) or a ruling | the page (ready on its branch) |
| [Q4](#q4-uterus-scope-and-a-second-source) | Uterus, endometrium and cervix | 2 rulings, F3, F4 | the page (not drafted) |
| [Q5](#q5-venous-thrombosis-the-source-for-superficial-vein-thrombosis) | Venous thrombosis | 1 ruling, F2 | the page (not drafted) |
| [F1–F7](#files-to-supply) | Several | PDFs | F1–F4: held pages; F5: one part of a live page; F6: Q3; F7: optional |
| [F8–F15](#files-to-supply) | Round 2: liver, gallbladder, pancreatic cysts, spleen and nodes, lung cancer staging, incidental MSK, ARVC | PDFs, all free to read | those seven pages (not drafted) |
| [F19–F21](#files-to-supply) | Round 3: incidental pituitary findings, rectal cancer MRI staging, thyroid nodules in children | PDFs (F21 is free to read) | those three pages (not drafted) |
| [C1](#c1-deploy-the-worker) | Sixteen live pages | `npm run worker:deploy` | open counts for those pages |
| [D1–D4](#optional) | Live pages | optional answers | nothing |
| [F16–F18](#files-to-supply) | CT after LAAO, breast screening, thoracic aorta | optional PDFs | a few attributed lines |
| [R1–R20](#calls-i-made-for-you) | Live and held pages | an answer only if you'd change one | nothing |
| [N1](#for-your-information) | | nothing | nothing |

## Rulings that hold a page

### Q1. Lung cancer screening: five rows of the BC table

- **Page:** `lung-rads`, "Lung cancer screening" at /guidelines/lung-rads/. The old Lung-RADS
  page stays up until this goes live.
- **Lead:** BC Cancer Lung Screening Program standards and protocols (April 2026), the category
  table on p15 (`audit-sources/bc-lung-standards.pdf`).
- **State:** drafted and read against the sources (124 of 124 lines agree). The calculator walks
  the table as a flowchart. Asked 2026-12-01.
- **Draft:** branch `held-drafts`, `.superpowers/sdd/2026-12-01-topic-pages-1a-ii/*/lung-rads.*`;
  module `shared/calculators/lung-rads.ts` (on main, not registered).

**Q1a. Overlapping rows at baseline.** Ground-glass, perifissural, fat and popcorn nodules have
rows of their own, but the risk-score rows also name solid, part-solid, cystic and ground-glass
nodules. So a 6 mm ground-glass nodule with a 0.8% score is category 2 by its own row and 1 by its
score. The draft uses the row that names the finding (ground glass under 10 mm: 2; 10 mm or more:
3; whatever the score).
*Recommended:* keep that for calcified, perifissural, fat and popcorn nodules. For ground glass,
ask the program whether a score can raise it (for example ≥ 30% to category 4), and keep the row
until then.
**Answer:**

**Q1b. Perifissural nodules: under 10 mm, or 10 mm or less?** Category 1 gives perifissural
nodules under 10 mm in both columns. Category 2's baseline column gives perifissural nodules of
10 mm or less, which overlaps it; it may be a typo for "10 mm or more". The draft is literal: under
10 mm is 1, exactly 10 mm is 2, over 10 mm goes by the risk score.
*Recommended:* ask the program, and keep the literal reading until then.
**Answer:**

**Q1c. Five holes in the table.** For these the calculator says "Not graded by the protocol's
table" and gives no report line:

1. a new part-solid nodule whose solid part is 113 to 268 mm³ (6 to 8 mm): category 3 ends below
   113 and category 4 starts above 268;
2. a new cystic nodule with a solid part of 268 mm³ or more: category 4 names only solid and
   part-solid nodules;
3. a new ground-glass nodule of exactly 524 mm³ (below 524 is 2; above 10 mm, given as 524 mm³,
   is 3);
4. a new solid part over 34 mm³ in a pure ground-glass nodule (only 34 or less is graded, as 2);
5. a cystic nodule scoring 5% to under 30% at baseline (category 3's row leaves cystic out).

*Recommended:* ask the program for the rows it intends. The likely readings, not applied: (2) is
4, (3) is 3, (5) is 3; (1) and (4) can't be inferred.
**Answer:**

**Q1d. Mediastinal nodes over 15 mm short axis.** The table makes them category 5 (nodes over
15 mm short axis, or clearly enlarging). The incidental-findings table (§5.3) says CT in 3 to 6
months or EBUS, depending on the other lung findings and the history. The draft states both as
written.
*Recommended:* keep both: category 5 when the nodes are suspicious for malignancy, as its row
says, and the incidental row otherwise.
**Answer:**

**Q1e. Several findings in one screen.** The BC document doesn't say how several findings
combine. The draft says the most suspicious finding sets the category (Lung-RADS v2026, note 1),
and the calculator asks for that finding.
*Recommended:* keep.
**Answer:**

*Then I:* apply the answers, register the calculator, retitle the registry row, give the changed
lines a second reading, merge, and redirect the old Lung-RADS page.

### Q2. Breast imaging (BI-RADS): content no v2025 source states

- **Page:** `bi-rads`, "Breast imaging (BI-RADS)" at /guidelines/bi-rads/. The old BI-RADS page
  stays up until this goes live.
- **State:** drafted and read against the sources (125 of 125). Asked 2026-12-02.
- **Draft:** branch `held-drafts`, `.superpowers/sdd/2026-12-02-topic-pages-1b/*/bi-rads.*`.

The v2025 manual isn't openly readable, so the draft says only what the v2025 summaries or CAR
state. These old-page items are left out because no readable source states them:

- simple cyst criteria beyond anechoic with posterior enhancement (circumscribed, imperceptible
  wall; category 2, no biopsy) (B2-bi-rads-35);
- ultrasound category 3: a complicated cyst, or a circumscribed solid mass with benign features
  (B2-bi-rads-12);
- the 4A, 4B and 4C mass examples (B2-bi-rads-16) and the category 5 ultrasound example
  (B2-bi-rads-18);
- wording only: the category 1 sentence on symmetry, the category 2 sentence and its examples,
  and the category 3 sentence on findings not expected to change (B2-bi-rads-07, -08, -09).

Should the clinical items go in, marked "not checked against v2025", as you ruled for the MRI
parts?
*Recommended:* add the first three groups with that label, and leave the wording-only items out.
**Answer:**

*Then I:* add them, give the added lines a fresh reading against the old page's sources, merge,
and redirect the old BI-RADS page.

### Q3. Contrast safety: a prior reaction to an unknown iodinated agent

- **Page:** `contrast-safety`, one page in parts at /guidelines/contrast-safety/.
- **State:** ready on branch `topic-pages-1d` (8de3943): read twice and reviewed, the review's
  fixes in. The branch predates plans 1e to 1i, so I'll bring it up to date with main before
  merging.
- **The one gap:** the layout's gap for a prior reaction to an unknown iodinated agent. Its lead is
  the CAR/CSACI December 2025 update (F6). It isn't openly readable: SAGE refuses automated
  downloads, there's no PMC copy, and car.ca has only the January 2025 guidance.
- **What I can read:** the January 2025 guidance (Rec 4 and Figure 2, p9–10) goes by the
  reaction's date. Before 2000: low-osmolar contrast without premedication. From 2000, a severe
  reaction: consider another test and an allergy referral, no premedication. From 2000, mild or
  moderate: consider a second-generation antihistamine and monitor. The December update may change
  this.

Options:

- **(a)** Send the update's PDF (F6). It's three pages; the line goes beside the switching table.
  *Recommended.*
- **(b)** Write the January 2025 Rec 4 now, labelled with its date, and revisit when the update is
  read.
- **(c)** Defer the gap to a later round, and the page goes live without it.

**Answer:**

### Q4. Uterus: scope and a second source

- **Page:** `uterus`, "Uterus, endometrium and cervix". Not drafted: it also needs F3 and F4.
- **Lead:** SOGC 2024 (No. 451: endometrial thickening without bleeding after menopause; No. 447:
  endometrial polyps).

**Q4a. Scope.** No named source gives management for myometrial cysts or cervical findings. MUSA
and IETA, the gap's other names, are terminology documents.
*Recommended:* cover the endometrium only for now, keep the layout's title, and send myometrial
and cervical findings back to the gap list until a source is named. The alternative is to add
MUSA and IETA terms under a Reporting section, which changes the layout.
**Answer:**

**Q4b. Postmenopausal bleeding.** SOGC 451 is for women without bleeding. If it gives no threshold
for bleeding, should the ACOG 2026 clinical practice update join as a clearly labelled second
source?
*Recommended:* yes, if it's openly readable (not checked yet). I'll decide whether it's needed once
451 is read.
**Answer:**

### Q5. Venous thrombosis: the source for superficial vein thrombosis

- **Page:** `venous-thrombosis`. Not drafted: it also needs F2.
- The page's title promises superficial vein thrombosis (SVT). The only open SVT line among the
  gap's sources is CAR's cardiovascular referral guideline (CV09, rec 3: Doppler ultrasound as the
  first test; a weak recommendation). CHEST 2021's SVT advice is about treatment, and it isn't
  open.

*Recommended:* write SVT only from what SRU 2018 states, plus CAR's line as a one-line referral
note. Leave CHEST's treatment advice out: it is the clinician's decision, not the report's. If
SRU 2018 says nothing on SVT and you want more (for example the distance from the
saphenofemoral junction, or extent), name the source and supply it.
**Answer:**

## Files to supply

Save each one into `audit-sources/` under the name given; that folder is never committed. Pages
are written only from your copy, never from memory or an abstract.

F8 to F15 are all free to read: open the DOI in your browser and save the PDF. Their publishers
refuse automated downloads (SAGE, Elsevier and ScienceDirect answer 403 or a bot check), and none
is in PMC, so I can't fetch them myself. (Checked 2026-12-05.)

| Id | Save as | The paper | What it unblocks |
|---|---|---|---|
| F1 | `sru-soft-tissue-2022.pdf` | Jacobson JA, Middleton WD, et al. Ultrasonography of superficial soft-tissue masses: SRU consensus conference statement. Radiology 2022;304(1):18-30. doi 10.1148/radiol.211101 | the soft-tissue page |
| F2 | `sru-dvt-2018.pdf` | Needleman L, Cronan JJ, et al. Ultrasound for lower extremity deep venous thrombosis: multidisciplinary recommendations from the SRU consensus conference. Circulation 2018;137(14):1505-1515. doi 10.1161/CIRCULATIONAHA.117.030687 | the venous thrombosis page (with Q5) |
| F3 | `sogc-451-2024.pdf` | Wolfman W, Bougie O, et al. Guideline No. 451: asymptomatic endometrial thickening in postmenopausal women. J Obstet Gynaecol Can 2024;46(7):102591. doi 10.1016/j.jogc.2024.102591 | the uterus page (with Q4) |
| F4 | `sogc-447-2024.pdf` | Bougie O, Randle E, et al. Guideline No. 447: diagnosis and management of endometrial polyps. J Obstet Gynaecol Can 2024;46(3):102402. doi 10.1016/j.jogc.2024.102402 | the uterus page (with Q4) |
| F5 | `acr-adnexal-ct-mri-2020.pdf` | Patel MD, Ascher SM, Horrow MM, et al. Management of incidental adnexal findings on CT and MRI: a white paper of the ACR Incidental Findings Committee. J Am Coll Radiol 2020;17(2):248-254 | an "Incidental on CT" part on the live Ovaries and adnexa page |
| F6 | `car-csaci-unknown-2025.pdf` | Byrne A, Macdonald DB, Kirkpatrick IDC, et al. CAR/CSACI practice guidance for contrast media hypersensitivity: update for unknown contrast agents. Can Assoc Radiol J 2026;77(3):429-431. doi 10.1177/08465371251401551 | Q3, option (a) |
| F7 | `ferreira-lake-louise-2018-published.pdf` | Ferreira VM, Schulz-Menger J, Holmvang G, et al. JACC 2018;72(24):3158-3176, the published version | optional: checks the Central Illustration's wording on a single marker (see R13) |
| F8 | `car-hepatobiliary-2020.pdf` | Bird JR, Brahm GL, Fung C, et al. Recommendations for the management of incidental hepatobiliary findings in adults: endorsement and adaptation of the 2017 and 2013 ACR white papers by the CAR Incidental Findings Working Group. Can Assoc Radiol J 2020;71(4):437-447. doi 10.1177/0846537120928349 | Incidental liver lesions (round 2) |
| F9 | `car-gallbladder-2025.pdf` | Fung CI, Kamaya A, Brahm GL, et al. Recommendations for the management of incidentally detected gallbladder polyps: update of the 2020 CAR recommendations. Can Assoc Radiol J 2026;77(1):30-32. doi 10.1177/08465371251346728 | Gallbladder and bile ducts (round 2; also needs F8) |
| F10 | `car-spleen-nodes-2025.pdf` | Bird JR, Brahm GL, Fung CI, et al. CAR recommendations for the management of incidental findings of the spleen and nodes in adults. Can Assoc Radiol J 2026;77(1):40-49. doi 10.1177/08465371251346732 | Incidental splenic and nodal findings (round 2) |
| F11 | `car-pancreatic-2021.pdf` | Fung CI, Bigam DL, Wong CKW, et al. Recommendations for the management of incidental pancreatic findings in adults by the CAR Incidental Findings Working Group. Can Assoc Radiol J 2022;73(2):312-319. doi 10.1177/08465371211021079 | Pancreatic cysts (round 2; with F12) |
| F12 | `kyoto-ipmn-2024.pdf` | Ohtsuka T, Fernandez-del Castillo C, Furukawa T, et al. International evidence-based Kyoto guidelines for the management of intraductal papillary mucinous neoplasm of the pancreas. Pancreatology 2024;24(2):255-270. doi 10.1016/j.pan.2023.12.009 | Pancreatic cysts (round 2; with F11) |
| F13 | `iaslc-tnm9-stage-groups-2024.pdf` | Rami-Porta R, Nishimura KK, Giroux DJ, et al. The IASLC Lung Cancer Staging Project: proposals for revision of the TNM stage groups in the forthcoming (ninth) edition. J Thorac Oncol 2024;19(7):1007-1027. doi 10.1016/j.jtho.2024.02.011 | Lung cancer staging (round 2) |
| F14 | `car-msk-incidental-2023.pdf` | Di Primio G, Boyd GJ, Fung CI, et al. Recommendations for the management of incidental musculoskeletal findings on MRI and CT. Can Assoc Radiol J 2023;74(3):514-525. doi 10.1177/08465371231152151 | Incidental MSK findings (round 2) |
| F15 | `hrs-arvc-2019.pdf` | Towbin JA, McKenna WJ, Abrams DJ, et al. 2019 HRS expert consensus statement on evaluation, risk stratification, and management of arrhythmogenic cardiomyopathy. Heart Rhythm 2019;16(11):e301-e372. doi 10.1016/j.hrthm.2019.05.007 | Arrhythmogenic cardiomyopathy (round 2) |
| F16 | `scai-hrs-laao-2025-corrigendum.pdf` | Goldsweig AM, Glikson M, Joza J, et al. Corrigendum to "2025 SCAI/HRS clinical practice guidelines on transcatheter left atrial appendage occlusion". J Soc Cardiovasc Angiogr Interv 2026;5(2):104164. doi 10.1016/j.jscai.2025.104164 | optional: confirms the corrigendum doesn't touch the two SCAI/HRS 2025 recommendations CT after LAAO cites (6.1, 8.2) |
| F17 | `csbi-density-2026.pdf` | Kellow Z, Kulkarni S, Gordon PB, et al. Canadian Society of Breast Imaging position statement on mammographic breast density and supplemental screening. J Breast Imaging 2026;8(1):1-7. doi 10.1093/jbi/wbaf064 | optional: CSBI's lines beside BC Cancer's on breast screening |
| F18 | `esc-aortic-2024.pdf` | Mazzolai L, Teixido-Tura G, Lanzi S, et al. 2024 ESC guidelines for the management of peripheral arterial and aortic diseases. Eur Heart J 2024;45(36):3538-3700. doi 10.1093/eurheartj/ehae179 | optional: "ESC 2024 differs" lines on the thoracic aorta page |
| F19 | `acr-pituitary-2018.pdf` | Hoang JK, Hoffman AR, González RG, et al. Management of incidental pituitary findings on CT, MRI and 18F-FDG PET: a white paper of the ACR Incidental Findings Committee. J Am Coll Radiol 2018;15(7):966-972. doi 10.1016/j.jacr.2018.03.037 | Incidental pituitary findings (round 3) |
| F20 | `sar-rectal-primary-2022.pdf` and `sar-rectal-primary-2022-correction.pdf` | Kassam Z, Lang R, Bates DDB, et al. SAR user guide to the rectal MR synoptic report (primary staging). Abdom Radiol 2023;48(1):186-199, doi 10.1007/s00261-022-03578-2; and its correction, 48(1):200, doi 10.1007/s00261-022-03656-5 | Rectal cancer MRI staging (round 3; with SAR's 2023 rectal cancer lexicon if you have it) |
| F21 | `ata-paediatric-thyroid-2015.pdf` | Francis GL, Waguespack SG, Bauer AJ, et al. Management guidelines for children with thyroid nodules and differentiated thyroid cancer. Thyroid 2015;25(7):716-759. doi 10.1089/thy.2014.0460 (CC BY; PMC4854274 has no full text, and Europe PMC and the publisher refuse automated downloads) | Thyroid nodules in children (round 3) |

## Commands only you can run

### C1. Deploy the Worker

Run `npm run worker:deploy`. The Worker accepts only the ids it was deployed with, so opens of
these live pages aren't counted until then (nothing else is affected): renal-mass,
breast-biopsy, o-rads, obstetric-ultrasound, ct-after-transcatheter-valves, myocarditis,
hypertrophic-cardiomyopathy, cardiac-amyloidosis, cardiac-iron-overload, shunt-closure,
anomalous-pulmonary-veins, cardiac-sarcoidosis, laao-follow-up-ct (plan 2c), breast-screening,
thoracic-aortic-aneurysm (plan 2b), tpvr-ct (plan 3a).

Held pages with new ids (uterus, soft-tissue-us, venous-thrombosis, and the round 2 and 3 pages
not yet in the registry) will need a later deploy too.
**Answer:** (done, or not yet)

## Optional

Nothing waits on these. Leave them blank if you're happy as things are.

**D1. Cardiac masses: "Steps 3–5: required, at least one in two planes".** This is your local
protocol line, kept word for word. Steps 3 to 5 are the T1-weighted FSE, the T1 FSE with fat
suppression and the T2 FSE with fat suppression, and the table gives each one 2 planes. Which
meaning do you intend?
(a) All three are required, each in two planes.
(b) All three are required, and at least one of them is done in two planes.
(c) At least one of the three is required, in two planes.
I'll reword the line to match.
**Answer:**

**D2. Flow calculator extensions.** Should I add a duct or combined-shunt choice, or a field for
a typed mitral or tricuspid regurgitant volume? Both are left out for now. The calculator works
the AV valves out from stroke volumes, which is ASE/SCMR's preferred CMR method.
**Answer:**

**D3. Two ACC/AHA 2025 rows left off.** These are class 2a, and I judged them optional for
radiology: coarctation rec 6 (coronary disease evaluation with exertional symptoms, p57) and
Ebstein rec 4 (TEE when TTE is inadequate for surgical planning, p60). Should I add them?
**Answer:**

**D4. Stress perfusion: a poor response to regadenoson.** The page gives no remedy, because no
source gives one. Should I add a local rule?
**Answer:**

## Calls I made for you

No answer is needed unless you'd change one. Each call is recorded in its batch's ledger, and in
the trace where it touches a line.

| Id | Page | What I decided | What it costs if wrong |
|---|---|---|---|
| R1 | Ebstein | The audit said ACC/AHA 2025 sets no saturation number, but its supportive text does (PDF p62): below 90% at rest or with exertion, for closing an ASD or PFO in isolation. The page gives it, attributed to the text. | one line |
| R2 | Tetralogy | ACC/AHA prints severe pulmonary regurgitation as "60 mL", with no sign. The page says it is printed without a sign. | one line |
| R3 | DORV, Fontan | Three lines state your batch 5 rulings rather than a single source sentence. On DORV: obstruction is graded by Doppler and RV pressure, and phase-contrast gradients are given only as a minimum (B5-dorv-10). On Fontan: Qp:Qs can be 1 or more with a fenestration (B5-fontan-16). Each points to the nearest source passage. | three lines |
| R4 | Shunt closure, ASD | Pulmonary hypertension limits follow ACC/AHA 2025 §4.1 (> 20 mm Hg, PVR > 2 WU), matching every closure recommendation. A line gives Table 5's ≥ 20 and ≥ 2 beside them. | an edge |
| R5 | Flow calculator | Mitral or tricuspid RF with semilunar regurgitation is RVol / (SV − semilunar RVol), as ASE/SCMR 2017 p360 states. This departs from the audit's formula (B4-flow-4d-12; you hadn't ruled on the formula). | one fraction in combined lesions |
| R6 | Coronary CTA | B3-cardiac-ct-ccta-13 (audited correct, which you kept) was corrected to SCCT 2016: multisegment reconstruction needs an absolutely regular rhythm, so it isn't offered for an irregular one. | one line |
| R7 | Coronary CTA | CAD-RADS P4 is CAC > 1000, as CAD-RADS 2.0 prints it (Table 2); SCCT 2026 doesn't state ≥ 1000. | the 1000 edge |
| R8 | Obstetric ultrasound | Where PSBC gives two edges for one threshold (32w0d, 24 weeks, AFI 25.0 and 35.0, low-lying placenta < 2 or ≤ 2 cm, nuchal fold, TAPS MoM, CPC referral), each line states the edge as written at its place. | a reader meets two edges; you may want to pick one |
| R9 | Ovaries and adnexa | The O-RADS tables restate ACR's tables cell by cell, reworded, as LI-RADS and TI-RADS do. | ACR could ask for rewording or permission (it has a form) |
| R10 | Thyroid nodules | The size field is in cm, and values over 10 are refused. An 8 mm nodule typed as 8 reads as 8 cm. | a wrong level if someone types mm |
| R11 | BI-RADS (held) | Supplemental imaging by density keeps CAR's lines, named as CAR's, until the round 2 breast screening page (BC Cancer lead) is written. They then move there. | BC readers see only CAR's suggestion meanwhile |
| R12 | Contrast safety (held) | The ACR children's hypoglycemia row follows its dose column (D25, 2 mL/kg IV over 2 min), though its heading says Dextrose 50%. | if your children's protocol differs |
| R13 | Myocarditis | The Lake Louise lines come from the accepted manuscript only, because the published paper refused automated download. The single-marker wording uses ESC 2025's line. | a possible single-marker line (F7) |
| R14 | Cardiomyopathy protocol | Labelled Local practice, from your old protocol (SCMR doesn't name them): T2 slices at base, mid and apex; the RV 3-chamber cine; the 3-chamber stack for obstructive HCM. | labels |
| R15 | CT after transcatheter valves | TAVR only this round; TMVR and TTVR join when their gaps come due. | a head label |
| R16 | CT after LAAO | Korsholm 2024 gives the LAA patency ratio as "> 0.25" (Figure 7 and its text) and "≥ 0.25" (the text's brackets). The page gives > 0.25, with a line saying the brackets give ≥. | one note line |
| R17 | Cardiac sarcoidosis | AHA 2024's correction notice (Circulation 2024;150(8):e197) couldn't be read and its PubMed record has no text. Your copy was downloaded in November 2026, after the August 2024 correction, so it is taken to carry the corrected text (as for HCM in 1g). | a corrected line unchecked |
| R18 | Thoracic aorta | EACVI 2023 gives the TTE growth that needs CT or MRI as "≥ 3 mm" (key point 6) and "> 3 mm" (its text). The page gives the key point's ≥ 3 mm. | one edge |
| R19 | Valve disease, Thoracic aorta | Your layout has the thoracic aorta page take over the valve page's aortic thresholds. The valve page's ACC/AHA 2020 bicuspid rows became a link to the thoracic page, which gives ACC/AHA 2022's: ≥ 5.5 cm (not "over 55 mm"), growth ≥ 0.3 cm a year (not > 5 mm), the root phenotype added, and an area/height ≥ 10 cm²/m threshold. The valve page keeps ESC/EACTS 2025's aorta lines and the normal echo values; its checked date is now 2026-12-05. | one table restored |
| R20 | TPVR planning CT | The white paper's report list for a conduit or bioprosthetic valve has no coronary item. The page keeps "Not listed" there (as the paper has it) and adds a line that the coronary compression check still applies before conduit stenting (ACC/AHA 2025, class 1). | one line |

## For your information

**N1.** In plan 1a-ii, a drafting worker once fetched an ACR PDF with a browser User-Agent after a
404, against the rule on bot checks. That copy was deleted, and every saved copy is a plain fetch.
Briefs have forbidden it since.

## Answered

Nothing yet. Each answered item moves here as: id, date, the answer, and where it was recorded.
