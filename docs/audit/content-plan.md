# Content plan and layout

Generated from `layout.json` by `npm run audit:render`: edit the JSON, not this file.
How the layout was decided, and the owner's approval, are in `README.md` under "Step 7".

Each section lists what stage 3 writes it from: finding ids (**M**: could change management),
gap ids with their priority, and → a shared page's section it links to instead of repeating it
(marked with its round when that page is written later).
A gap sits at its main section; its `home` in gaps.json says what else it adds and where.

## Page template

Every page uses these sections in this order and shows only the ones it has.

| # | Section |
|---|---|
| 1 | Applies to |
| 2 | Calculator |
| 3 | Categories |
| 4 | Management |
| 5 | Measurement |
| 6 | Reporting |
| 7 | Technique |
| 8 | Other guidelines differ |
| 9 | Background |
| 10 | Sources |

Every page's Sources section also follows: B2-guidelines-site-01, B2-guidelines-site-02.

## Areas

| Area | Pages |
|---|---|
| Chest | 2 |
| Cardiac | 21 |
| Congenital heart | 14 |
| Abdomen | 6 |
| GU & pelvis | 5 |
| Obstetrics | 1 |
| Head & neck · Neuro | 3 |
| MSK | 2 |
| Breast | 3 |
| Vascular | 2 |
| Oncology | 2 |
| Contrast | 7 |

## Round 1

### 1a · Chest, liver, adrenal and kidney

#### Incidental pulmonary nodules · `/guidelines/fleischner/`

Area: Chest · Lead: Fleischner Society 2017 · Front-page ids: fleischner · Replaces 1 old page

| Section | Written from |
|---|---|
| Applies to | **M** B1-fleischner-06, **M** B1-fleischner-21, B1-fleischner-20 |
| Calculator | **M** B1-fleischner-03, **M** B1-fleischner-04, **M** B1-fleischner-05, B1-fleischner-02 |
| Categories | **M** B1-fleischner-15 |
| Management | **M** B1-fleischner-08, **M** B1-fleischner-10, **M** B1-fleischner-11, **M** B1-fleischner-13, **M** B1-fleischner-14, B1-fleischner-07, B1-fleischner-09, B1-fleischner-12; nodules-that-need-no-follow-up-benign-calcificat (now), nodules-on-incomplete-thoracic-ct-neck-cardiac-a (now) |
| Measurement | **M** B1-fleischner-16, **M** B1-fleischner-18, B1-fleischner-17, B1-fleischner-19 |
| Reporting | reporting-incidental-nodules-always-give-a-recom (now) |
| Technique | ct-technique-for-nodules-thin-sections-reformats (soon) |
| Other guidelines differ | B1-fleischner-22; → /guidelines/lung-rads/#calculator |
| Background | B1-fleischner-01, B1-fleischner-23, B1-fleischner-24 |
| Sources | the page's sources, with its sign-off date |

#### Lung cancer screening · `/guidelines/lung-rads/`

Area: Chest · Lead: BC Lung Screening Protocol v2.0 (Lung-RADS v2026 differs) · Front-page ids: lung-rads · Replaces 1 old page · Linked from fleischner

| Section | Written from |
|---|---|
| Applies to | **M** B1-lung-rads-01, **M** B1-lung-rads-33 |
| Calculator | **M** B1-lung-rads-07, **M** B1-lung-rads-08, **M** B1-lung-rads-09, B1-lung-rads-06; pancan-brock-mcwilliams-nodule-malignancy-risk-c (soon) |
| Categories | **M** B1-lung-rads-10, **M** B1-lung-rads-12, **M** B1-lung-rads-16, **M** B1-lung-rads-17, **M** B1-lung-rads-18, **M** B1-lung-rads-19, **M** B1-lung-rads-20, B1-lung-rads-02, B1-lung-rads-11, B1-lung-rads-13, B1-lung-rads-14, B1-lung-rads-15; bc-cancer-lung-screening-program-reporting-bc-lu (now) |
| Management | **M** B1-lung-rads-03, **M** B1-lung-rads-04, **M** B1-lung-rads-30, **M** B1-lung-rads-31, B1-lung-rads-29; incidental-findings-on-screening-ct (now) |
| Measurement | **M** B1-lung-rads-21, **M** B1-lung-rads-23, **M** B1-lung-rads-24, **M** B1-lung-rads-36, B1-lung-rads-22, B1-lung-rads-25 |
| Reporting | B1-lung-rads-26, B1-lung-rads-27, B1-lung-rads-28, B1-lung-rads-35, B1-lung-rads-37 |
| Other guidelines differ | **M** B1-lung-rads-32 |
| Background | B1-lung-rads-05, B1-lung-rads-34, B1-lung-rads-38 |
| Sources | the page's sources, with its sign-off date |

#### LI-RADS · `/guidelines/li-rads/`

Area: Abdomen · Lead: LI-RADS CT/MRI v2018, treatment response v2024, US surveillance v2024 · Front-page ids: li-rads · Replaces 1 old page

| Section | Written from |
|---|---|
| Applies to | **M** B1-li-rads-03; path-proven-observations (now) |
| Calculator | **M** B1-li-rads-04, **M** B1-li-rads-05, **M** B1-li-rads-06 |
| Categories | **M** B1-li-rads-08, **M** B1-li-rads-12, **M** B1-li-rads-13, **M** B1-li-rads-14, **M** B1-li-rads-16, **M** B1-li-rads-20, **M** B1-li-rads-22, B1-li-rads-07, B1-li-rads-09, B1-li-rads-11, B1-li-rads-15, B1-li-rads-19; lr-nc-noncategorizable (now), treatment-response-lr-tr-categories (now), tiebreaking-rules-and-if-unsure-characterize-a-m (now), distinctive-nodules-20-mm-lr-2-vs-lr-3 (now), us-and-ceus-li-rads (later) |
| Management | **M** B1-li-rads-17, **M** B1-li-rads-21, B1-li-rads-18 |
| Measurement | **M** B1-li-rads-10; how-to-measure-size-and-when-threshold-growth-ap (now) |
| Technique | **M** B1-li-rads-23 |
| Background | B1-li-rads-01, B1-li-rads-02, B1-li-rads-24 |
| Sources | the page's sources, with its sign-off date |

#### Incidental adrenal mass · `/guidelines/adrenal/`

Area: Abdomen · Lead: ACR 2017 white paper (CUA 2023 differs) · Front-page ids: adrenal · Replaces 1 old page

| Section | Written from |
|---|---|
| Applies to | B1-adrenal-17 |
| Calculator | **M** B1-adrenal-03, **M** B1-adrenal-04, **M** B1-adrenal-05, **M** B1-adrenal-08, **M** B1-adrenal-10, **M** B1-adrenal-11, **M** B1-adrenal-12, **M** B1-adrenal-13, **M** B1-adrenal-15, **M** B1-adrenal-16, B1-adrenal-02, B1-adrenal-06, B1-adrenal-09, B1-adrenal-14 |
| Categories | **M** B1-adrenal-19, **M** B1-adrenal-20, **M** B1-adrenal-21 |
| Management | **M** B1-adrenal-18, **M** B1-adrenal-22, **M** B1-adrenal-24, **M** B1-adrenal-25, B1-adrenal-23, B1-adrenal-26, B1-adrenal-27, B1-adrenal-28 |
| Technique | **M** B1-adrenal-07; adrenal-ct-washout-protocol (now) |
| Background | B1-adrenal-01, B1-adrenal-29 |
| Sources | the page's sources, with its sign-off date |

#### Cystic renal masses · `/guidelines/bosniak/`

Area: GU & pelvis · Lead: Bosniak classification v2019 (CAR 2019 differs) · Front-page ids: bosniak · Replaces 1 old page · Linked from renal-mass

| Section | Written from |
|---|---|
| Applies to | B1-bosniak-23 |
| Calculator | **M** B1-bosniak-03, **M** B1-bosniak-04, **M** B1-bosniak-05, **M** B1-bosniak-06, **M** B1-bosniak-07, **M** B1-bosniak-08, **M** B1-bosniak-09 |
| Categories | **M** B1-bosniak-11, **M** B1-bosniak-13, **M** B1-bosniak-14, **M** B1-bosniak-16, **M** B1-bosniak-19, B1-bosniak-01, B1-bosniak-10, B1-bosniak-12, B1-bosniak-18; bosniak-2019-mri-criteria-and-term-definitions-t (now) |
| Management | **M** B1-bosniak-15, **M** B1-bosniak-17, **M** B1-bosniak-24; ultrasound-for-cystic-renal-masses-car-2019-flow (soon) |
| Measurement | **M** B1-bosniak-22, B1-bosniak-20, B1-bosniak-21 |
| Reporting | reporting-phrases-for-each-bosniak-class-bosniak (soon) |
| Background | B1-bosniak-02, B1-bosniak-25, B1-bosniak-26 |
| Sources | the page's sources, with its sign-off date |

#### Incidental renal mass · `/guidelines/renal-mass/`

Area: GU & pelvis · Lead: CAR 2019 incidental renal mass recommendations · Front-page ids: renal-mass · Replaces 2 old pages

| Section | Written from |
|---|---|
| Categories | → /guidelines/bosniak/#categories |
| Management | renal-aml-follow-up (now), renal-mass-car-2019 (now) |
| Sources | the page's sources, with its sign-off date |

### 1b · Prostate, thyroid and breast

#### Prostate MRI · `/guidelines/pi-rads/`

Area: GU & pelvis · Lead: PI-RADS v2.1, with the CAR prostate MRI white paper · Front-page ids: pi-rads · Replaces 1 old page

| Section | Written from |
|---|---|
| Applies to | **M** B2-pi-rads-34, B2-pi-rads-01 |
| Calculator | **M** B2-pi-rads-04, **M** B2-pi-rads-05, **M** B2-pi-rads-25, B2-pi-rads-03 |
| Categories | **M** B2-pi-rads-10, **M** B2-pi-rads-11, **M** B2-pi-rads-13, **M** B2-pi-rads-15, **M** B2-pi-rads-17, **M** B2-pi-rads-18, B2-pi-rads-06, B2-pi-rads-09, B2-pi-rads-12, B2-pi-rads-14, B2-pi-rads-16, B2-pi-rads-32; prostate-mri-after-treatment-suspected-local-rec (later) |
| Management | **M** B2-pi-rads-08, **M** B2-pi-rads-23, B2-pi-rads-07; prostate-mri-in-active-surveillance (soon) |
| Measurement | B2-pi-rads-22, B2-pi-rads-24 |
| Reporting | B2-pi-rads-20, B2-pi-rads-21, B2-pi-rads-30, B2-pi-rads-31, B2-pi-rads-33 |
| Technique | **M** B2-pi-rads-27, B2-pi-rads-26, B2-pi-rads-28, B2-pi-rads-29; prostate-mri-image-quality-pi-qual (soon) |
| Background | B2-pi-rads-02, B2-pi-rads-19, B2-pi-rads-35, B2-pi-rads-36 |
| Sources | the page's sources, with its sign-off date |

#### Thyroid nodules · `/guidelines/ti-rads/`

Area: Head & neck · Neuro · Lead: ACR TI-RADS 2017 (adults) · Front-page ids: ti-rads · Replaces 1 old page

| Section | Written from |
|---|---|
| Applies to | **M** B2-ti-rads-24, **M** B2-ti-rads-25, B2-ti-rads-26, B2-ti-rads-27, B2-ti-rads-29; → /guidelines/thyroid-nodules-children/#management (round 3) |
| Calculator | **M** B2-ti-rads-04, **M** B2-ti-rads-05, **M** B2-ti-rads-06, **M** B2-ti-rads-07, B2-ti-rads-02, B2-ti-rads-03 |
| Categories | **M** B2-ti-rads-12, **M** B2-ti-rads-16, **M** B2-ti-rads-18, **M** B2-ti-rads-20, B2-ti-rads-11, B2-ti-rads-17, B2-ti-rads-19 |
| Management | **M** B2-ti-rads-09, **M** B2-ti-rads-15, **M** B2-ti-rads-23, **M** B2-ti-rads-28, B2-ti-rads-08, B2-ti-rads-13, B2-ti-rads-14, B2-ti-rads-34; incidental-thyroid-nodules-on-ct-mri-and-pet-ct (soon) |
| Measurement | **M** B2-ti-rads-22, **M** B2-ti-rads-33, B2-ti-rads-21 |
| Reporting | **M** B2-ti-rads-32, B2-ti-rads-30, B2-ti-rads-31 |
| Other guidelines differ | B2-ti-rads-35 |
| Background | B2-ti-rads-01, B2-ti-rads-10, B2-ti-rads-36 |
| Sources | the page's sources, with its sign-off date |

#### Breast imaging (BI-RADS) · `/guidelines/bi-rads/`

Area: Breast · Lead: BI-RADS v2025, with CAR 2026 breast guidelines for practice · Front-page ids: bi-rads · Replaces 1 old page

| Section | Written from |
|---|---|
| Applies to | B2-bi-rads-01 |
| Categories | **M** B2-bi-rads-11, **M** B2-bi-rads-12, **M** B2-bi-rads-15, B2-bi-rads-02, B2-bi-rads-03, B2-bi-rads-04, B2-bi-rads-06, B2-bi-rads-07, B2-bi-rads-08, B2-bi-rads-09, B2-bi-rads-13, B2-bi-rads-14, B2-bi-rads-16, B2-bi-rads-17, B2-bi-rads-18, B2-bi-rads-35, B2-bi-rads-46 |
| Management | **M** B2-bi-rads-10, B2-bi-rads-05, B2-bi-rads-19, B2-bi-rads-44 |
| Reporting | **M** B2-bi-rads-28, **M** B2-bi-rads-32, **M** B2-bi-rads-33, **M** B2-bi-rads-34, B2-bi-rads-20, B2-bi-rads-21, B2-bi-rads-22, B2-bi-rads-23, B2-bi-rads-24, B2-bi-rads-25, B2-bi-rads-26, B2-bi-rads-27, B2-bi-rads-29, B2-bi-rads-30, B2-bi-rads-31, B2-bi-rads-36, B2-bi-rads-37, B2-bi-rads-38, B2-bi-rads-39, B2-bi-rads-40, B2-bi-rads-41, B2-bi-rads-43, B2-bi-rads-47, B2-bi-rads-48 |
| Technique | B2-bi-rads-42; contrast-enhanced-mammography-cem (later) |
| Other guidelines differ | B2-bi-rads-45 |
| Background | B2-bi-rads-49, B2-bi-rads-50 |
| Sources | the page's sources, with its sign-off date |

#### Breast biopsy: rad-path correlation and follow-up · `/guidelines/breast-biopsy/`

Area: Breast · Lead: CAR 2026 breast intervention and biopsy guideline · Front-page ids: breast-biopsy · New address

| Section | Written from |
|---|---|
| Management | breast-rad-path (now) |
| Sources | the page's sources, with its sign-off date |

### 1c · Pelvis, obstetrics and everyday ultrasound

#### Ovaries and adnexa · `/guidelines/o-rads/`

Area: GU & pelvis · Lead: ACR O-RADS US v2022 and O-RADS MRI · Front-page ids: o-rads · Replaces 1 old page

| Section | Written from |
|---|---|
| Categories | o-rads (now) |
| Management | adnexal-nonspecific (now) |
| Sources | the page's sources, with its sign-off date |

#### Uterus, endometrium and cervix · `/guidelines/uterus/`

Area: GU & pelvis · Lead: SOGC 2024 (European documents differ) · Front-page ids: uterus · New address

| Section | Written from |
|---|---|
| Management | uterine-endometrial-cervical (now) |
| Sources | the page's sources, with its sign-off date |

#### Obstetric ultrasound findings · `/guidelines/obstetric-ultrasound/`

Area: Obstetrics · Lead: Perinatal Services BC (document to be named) · Front-page ids: obstetric-ultrasound · New address

| Section | Written from |
|---|---|
| Management | ob-us-findings (now) |
| Sources | the page's sources, with its sign-off date |

#### Superficial soft-tissue lesions on ultrasound · `/guidelines/soft-tissue-us/`

Area: MSK · Lead: SRU 2022 consensus statement · Front-page ids: soft-tissue-us · New address

| Section | Written from |
|---|---|
| Management | superficial-soft-tissue-us (now) |
| Sources | the page's sources, with its sign-off date |

#### Venous thrombosis: DVT and superficial vein thrombosis · `/guidelines/venous-thrombosis/`

Area: Vascular · Lead: SRU 2018 consensus on lower extremity DVT · Front-page ids: venous-thrombosis · New address

| Section | Written from |
|---|---|
| Management | dvt-svt (now) |
| Sources | the page's sources, with its sign-off date |

### 1d · Contrast

#### Contrast reactions · `/guidelines/contrast-safety/`

Area: Contrast · Lead: ACR Manual on Contrast Media 2026 (treatment) · Front-page ids: contrast-safety · Replaces 1 old page

| Section | Written from |
|---|---|
| Applies to | B2-contrast-safety-01; → /guidelines/prior-contrast-reaction/#management; → /guidelines/contrast-aki/#management; → /guidelines/gadolinium/#management; → /guidelines/contrast-extravasation/#management; → /guidelines/contrast-pregnancy/#management; → /guidelines/contrast-thyroid/#management; The old Contrast safety page's id and address land here, so this section points to the other six contrast pages. |
| Categories | **M** B2-contrast-safety-02, B2-contrast-safety-04, B2-contrast-safety-05 |
| Management | **M** B2-contrast-safety-03, **M** B2-contrast-safety-06, **M** B2-contrast-safety-07, **M** B2-contrast-safety-09, B2-contrast-safety-08, B2-contrast-safety-10, B2-contrast-safety-35, B2-contrast-safety-38, B2-contrast-safety-39; delayed-and-severe-reactions-premedication-aller (soon), other-acute-reactions-in-acr-table-3-and-childre (now), fasting-before-intravascular-contrast (soon) |
| Sources | the page's sources, with its sign-off date |

#### Prior contrast reaction · `/guidelines/prior-contrast-reaction/`

Area: Contrast · Lead: CAR/CSACI 2025 hypersensitivity guidance · Front-page ids: prior-contrast-reaction · New address · Linked from contrast-safety

| Section | Written from |
|---|---|
| Applies to | **M** B2-contrast-safety-12 |
| Management | **M** B3-cardiac-ct-ccta-19; contrast-switching-after-a-hypersensitivity-reac (now), prior-reaction-to-an-unknown-iodinated-agent (now) |
| Other guidelines differ | **M** B2-contrast-safety-11, **M** B2-contrast-safety-13, **M** B2-contrast-safety-14, **M** B2-contrast-safety-15 |
| Background | B2-contrast-safety-34 |
| Sources | the page's sources, with its sign-off date |

#### Contrast-associated AKI and metformin · `/guidelines/contrast-aki/`

Area: Contrast · Lead: CAR 2022 contrast-associated AKI guidance · Front-page ids: contrast-aki · New address · Linked from contrast-safety

| Section | Written from |
|---|---|
| Management | **M** B2-contrast-safety-17, **M** B2-contrast-safety-18, **M** B2-contrast-safety-19, **M** B2-contrast-safety-20, **M** B2-contrast-safety-22, **M** B2-contrast-safety-23, **M** B2-contrast-safety-37, B2-contrast-safety-16, B2-contrast-safety-21; ca-aki-screening-repeat-contrast-and-follow-up-c (now) |
| Sources | the page's sources, with its sign-off date |

#### Gadolinium in kidney disease · `/guidelines/gadolinium/`

Area: Contrast · Lead: CAR 2018/2019 gadolinium guidance · Front-page ids: gadolinium · New address · Linked from contrast-safety

| Section | Written from |
|---|---|
| Categories | **M** B2-contrast-safety-24 |
| Management | **M** B2-contrast-safety-25, **M** B2-contrast-safety-36, **M** B4-cmr-protocols-index-07 |
| Background | gadolinium-retention-and-gbca-hypersensitivity (later) |
| Sources | the page's sources, with its sign-off date |

#### Contrast extravasation · `/guidelines/contrast-extravasation/`

Area: Contrast · Lead: ACR Manual on Contrast Media 2026 · Front-page ids: contrast-extravasation · New address · Linked from contrast-safety

| Section | Written from |
|---|---|
| Management | **M** B2-contrast-safety-30, **M** B3-cardiac-ct-ccta-18, B2-contrast-safety-31 |
| Sources | the page's sources, with its sign-off date |

#### Contrast in pregnancy and breast-feeding · `/guidelines/contrast-pregnancy/`

Area: Contrast · Lead: ACR Manual on Contrast Media 2026 · Front-page ids: contrast-pregnancy · New address · Linked from contrast-safety

| Section | Written from |
|---|---|
| Management | **M** B2-contrast-safety-28, B2-contrast-safety-26, B2-contrast-safety-27, B2-contrast-safety-29 |
| Sources | the page's sources, with its sign-off date |

#### Iodinated contrast and the thyroid · `/guidelines/contrast-thyroid/`

Area: Contrast · Lead: ACR Manual on Contrast Media 2026 · Front-page ids: contrast-thyroid · New address · Linked from contrast-safety

| Section | Written from |
|---|---|
| Management | **M** B2-contrast-safety-32, **M** B2-contrast-safety-33 |
| Sources | the page's sources, with its sign-off date |

### 1e · Cardiac CT and valves

#### Coronary CT angiography · `/cardiac/cardiac-ct-ccta/`

Area: Cardiac · Lead: CAR/CSTR 2024 part 1, with CAD-RADS 2.0 · Front-page ids: cardiac-ct-ccta · Replaces 1 old page

| Section | Written from |
|---|---|
| Categories | **M** B3-cardiac-ct-ccta-02, **M** B3-cardiac-ct-ccta-03, **M** B3-cardiac-ct-ccta-07, **M** B3-cardiac-ct-ccta-09, **M** B3-cardiac-ct-ccta-11, B3-cardiac-ct-ccta-04; ct-ffr-and-ct-perfusion-the-i-modifier (soon), stents-and-bypass-grafts-on-ccta (soon) |
| Management | **M** B3-cardiac-ct-ccta-05, **M** B3-cardiac-ct-ccta-06, B3-cardiac-ct-ccta-08; cad-rads-2-0-for-acute-chest-pain-table (now) |
| Measurement | coronary-calcium-score-and-cac-drs (soon) |
| Reporting | B3-cardiac-ct-ccta-10, B3-cardiac-ct-ccta-23 |
| Technique | B3-cardiac-ct-ccta-12, B3-cardiac-ct-ccta-13, B3-cardiac-ct-ccta-14, B3-cardiac-ct-ccta-15, B3-cardiac-ct-ccta-17, B3-cardiac-ct-ccta-20, B3-cardiac-ct-ccta-21, B3-cardiac-ct-ccta-22, B3-cardiac-site-01; ccta-patient-preparation-and-acquisition (now) |
| Background | B3-cardiac-ct-ccta-01 |
| Sources | the page's sources, with its sign-off date |

#### TAVR planning CT · `/cardiac/tavr-ct/`

Area: Cardiac · Lead: SCCT 2019, with CAR/CSTR 2024 part 2 where it gives a number · Front-page ids: tavr-ct · Replaces 1 old page

| Section | Written from |
|---|---|
| Applies to | B3-tavr-ct-24 |
| Management | **M** B3-tavr-ct-13; → /cardiac/ct-after-transcatheter-valves/#categories |
| Measurement | **M** B3-tavr-ct-03, **M** B3-tavr-ct-05, **M** B3-tavr-ct-08, **M** B3-tavr-ct-17, **M** B3-tavr-ct-20, B3-tavr-ct-02, B3-tavr-ct-04, B3-tavr-ct-06, B3-tavr-ct-07, B3-tavr-ct-09, B3-tavr-ct-10, B3-tavr-ct-11, B3-tavr-ct-12, B3-tavr-ct-14, B3-tavr-ct-15, B3-tavr-ct-16, B3-tavr-ct-18, B3-tavr-ct-19, B3-tavr-ct-23; landing-zone-and-sub-annular-calcium (now) |
| Reporting | B3-cardiac-ct-ccta-24, B3-tavr-ct-21; structured-pre-tavr-report (soon) |
| Technique | tavr-ct-acquisition (now) |
| Background | B3-tavr-ct-01 |
| Sources | the page's sources, with its sign-off date |

#### TMVR planning CT · `/cardiac/tmvr-ct/`

Area: Cardiac · Lead: ESCR/NASCI 2026 · Front-page ids: tmvr-ct · Replaces 1 old page

| Section | Written from |
|---|---|
| Applies to | B3-tmvr-ct-17 |
| Categories | B3-tmvr-ct-07 |
| Management | **M** B3-tmvr-ct-09; → /cardiac/ct-after-transcatheter-valves/#categories |
| Measurement | **M** B3-tmvr-ct-04, **M** B3-tmvr-ct-05, B3-tmvr-ct-08, B3-tmvr-ct-11, B3-tmvr-ct-12, B3-tmvr-ct-13, B3-tmvr-ct-14, B3-tmvr-ct-15; transapical-access-planning-for-tmvr (later) |
| Reporting | B3-tmvr-ct-16 |
| Technique | B3-tmvr-ct-02, B3-tmvr-ct-03 |
| Background | B3-tmvr-ct-01, B3-tmvr-ct-06, B3-tmvr-ct-10 |
| Sources | the page's sources, with its sign-off date |

#### TTVR planning CT · `/cardiac/ttvr-ct/`

Area: Cardiac · Lead: Hausleiter 2025 expert consensus · Front-page ids: ttvr-ct · Replaces 1 old page

| Section | Written from |
|---|---|
| Management | → /cardiac/ct-after-transcatheter-valves/#categories |
| Measurement | **M** B3-ttvr-ct-04, B3-ttvr-ct-05, B3-ttvr-ct-06, B3-ttvr-ct-07, B3-ttvr-ct-08, B3-ttvr-ct-09, B3-ttvr-ct-10, B3-ttvr-ct-11 |
| Reporting | B3-ttvr-ct-12 |
| Technique | B3-cardiac-ct-ccta-16, B3-ttvr-ct-02, B3-ttvr-ct-03 |
| Background | B3-ttvr-ct-01, B3-ttvr-ct-13, B3-ttvr-ct-14, B3-ttvr-ct-15 |
| Sources | the page's sources, with its sign-off date |

#### LAAO planning CT · `/cardiac/laao-ct/`

Area: Cardiac · Lead: Korsholm 2020 (SCAI/HRS 2023 differs) · Front-page ids: laao-ct · Replaces 1 old page

| Section | Written from |
|---|---|
| Applies to | B3-laao-ct-01 |
| Management | **M** B3-laao-ct-11, **M** B3-laao-ct-13, B3-laao-ct-10, B3-laao-ct-12; → /cardiac/laao-follow-up-ct/#categories (round 2) |
| Measurement | **M** B3-laao-ct-06, **M** B3-laao-ct-07, B3-laao-ct-04, B3-laao-ct-05 |
| Reporting | **M** B3-laao-ct-09 |
| Technique | B3-laao-ct-08; laao-ct-acquisition-and-the-sizing-phase (now) |
| Background | B3-laao-ct-02, B3-laao-ct-03 |
| Sources | the page's sources, with its sign-off date |

#### Valve disease · `/cardiac/valve-grading/`

Area: Cardiac · Lead: ACC/AHA 2020 stages; ASE/EACVI echo grading (ESC/EACTS 2025 differs) · Front-page ids: valve-grading, bernoulli · Replaces 2 old pages

| Section | Written from |
|---|---|
| Calculator | **M** B3-bernoulli-03, B3-bernoulli-02, B3-bernoulli-15; rvsp-from-the-tricuspid-regurgitant-jet (later) |
| Categories | **M** B3-valve-grading-02, **M** B3-valve-grading-04, **M** B3-valve-grading-09, **M** B3-valve-grading-10, **M** B3-valve-grading-29, **M** B3-valve-grading-32, **M** B3-valve-grading-34, **M** B3-valve-grading-40, **M** B3-valve-grading-48, **M** B3-bernoulli-05, **M** B3-bernoulli-06, **M** B3-bernoulli-08, **M** B3-bernoulli-09, **M** B3-bernoulli-10, **M** B3-bernoulli-14, **M** B4-flow-4d-09, B3-valve-grading-03, B3-valve-grading-05, B3-valve-grading-08, B3-valve-grading-31, B3-valve-grading-38, B3-valve-grading-39, B3-valve-grading-47, B3-valve-grading-50, B3-bernoulli-04, B3-bernoulli-07, B3-bernoulli-11, B3-bernoulli-12, B3-bernoulli-13, B4-flow-4d-10, B4-flow-4d-11; tricuspid-stenosis-grading (later) |
| Management | **M** B3-valve-grading-27, **M** B3-valve-grading-30, **M** B3-valve-grading-33, B3-valve-grading-24, B3-valve-grading-25, B3-valve-grading-44 |
| Measurement | **M** B3-valve-grading-35, B3-valve-grading-07, B3-valve-grading-26, B3-valve-grading-45, B3-valve-grading-46; → /guidelines/thoracic-aortic-aneurysm/#management (round 2); The aortic root thresholds (B3-valve-grading-26, -27) move to Thoracic aorta when it is written in round 2. |
| Technique | **M** B3-valve-grading-06, B3-valve-grading-49 |
| Background | B3-valve-grading-01, B3-valve-grading-11, B3-valve-grading-12, B3-valve-grading-13, B3-valve-grading-14, B3-valve-grading-15, B3-valve-grading-16, B3-valve-grading-17, B3-valve-grading-18, B3-valve-grading-19, B3-valve-grading-20, B3-valve-grading-21, B3-valve-grading-22, B3-valve-grading-23, B3-valve-grading-28, B3-valve-grading-36, B3-valve-grading-37, B3-valve-grading-41, B3-valve-grading-42, B3-valve-grading-43, B3-bernoulli-01 |
| Sources | the page's sources, with its sign-off date |

#### CT after transcatheter valve replacement · `/cardiac/ct-after-transcatheter-valves/`

Area: Cardiac · Lead: SCCT 2019/2025 (TAVR), ESCR/NASCI 2026 (TMVR), Hausleiter 2025 (TTVR) · Front-page ids: ct-after-transcatheter-valves · New address · Linked from tavr-ct, tmvr-ct, ttvr-ct

| Section | Written from |
|---|---|
| Categories | B3-tavr-ct-22; follow-up-after-tmvr (later), post-ttvr-ct-device-position-leaflet-thi (later) |
| Sources | the page's sources, with its sign-off date |

### 1f · Cardiac MRI

#### Cardiac MRI technique and normal values · `/cardiac/cardiac-mri-sequences/`

Area: Cardiac · Lead: SCMR (Kawel-Boehm 2025 reference values) · Front-page ids: cardiac-mri-sequences · Replaces 2 old pages · Linked from ecv, tof, dorv

| Section | Written from |
|---|---|
| Applies to | B4-cmr-protocols-index-02, B4-cmr-protocols-index-03 |
| Measurement | **M** B4-cardiac-mri-sequences-07, **M** B4-cardiac-mri-sequences-18, **M** B4-cardiac-mri-sequences-19, **M** B4-cardiac-mri-sequences-20, **M** B4-cardiac-mri-sequences-22, B4-cardiac-mri-sequences-16, B4-cardiac-mri-sequences-21; paediatric-cmr-reference-values (later), feature-tracking-strain-reference-values (later) |
| Technique | B4-cardiac-mri-sequences-02, B4-cardiac-mri-sequences-03, B4-cardiac-mri-sequences-04, B4-cardiac-mri-sequences-05, B4-cardiac-mri-sequences-06, B4-cardiac-mri-sequences-08, B4-cardiac-mri-sequences-14, B4-cardiac-mri-sequences-15, B4-cardiac-mri-sequences-17, B4-cardiac-mri-sequences-25, B4-cardiac-mri-sequences-26, B4-cardiac-mri-sequences-27, B4-cardiac-mri-sequences-29, B4-cardiac-mri-sequences-30, B4-cmr-protocols-index-04, B4-cmr-protocols-index-06 |
| Background | B4-cardiac-mri-sequences-01, B4-cardiac-mri-sequences-24, B4-cmr-protocols-index-01 |
| Sources | the page's sources, with its sign-off date |

#### Stress perfusion CMR · `/cardiac/cmr-stress-perfusion/`

Area: Cardiac · Lead: SCMR 2020 protocol; prescribing information for agent safety · Front-page ids: cmr-stress-perfusion · Replaces 1 old page

| Section | Written from |
|---|---|
| Applies to | B4-cmr-stress-perfusion-02 |
| Measurement | quantitative-perfusion-mbf-and-mpr (later) |
| Reporting | **M** B4-cmr-stress-perfusion-18, **M** B4-cmr-stress-perfusion-20, **M** B4-cmr-stress-perfusion-21, B4-cmr-stress-perfusion-17, B4-cmr-stress-perfusion-19, B4-cmr-stress-perfusion-22 |
| Technique | **M** B4-cmr-protocols-index-05, **M** B4-cmr-stress-perfusion-03, **M** B4-cmr-stress-perfusion-06, **M** B4-cmr-stress-perfusion-09, **M** B4-cmr-stress-perfusion-10, **M** B4-cmr-stress-perfusion-11, **M** B4-cmr-stress-perfusion-14, B4-cardiac-mri-sequences-12, B4-cardiac-mri-sequences-13, B4-cmr-stress-perfusion-04, B4-cmr-stress-perfusion-05, B4-cmr-stress-perfusion-07, B4-cmr-stress-perfusion-08, B4-cmr-stress-perfusion-12, B4-cmr-stress-perfusion-13, B4-cmr-stress-perfusion-15, B4-cmr-stress-perfusion-16; stress-adequacy-and-dose-escalation (now), reversal-and-emergency-drugs-for-vasodilator-stress (now) |
| Background | B4-cmr-stress-perfusion-01 |
| Sources | the page's sources, with its sign-off date |

#### Cardiac masses · `/cardiac/cmr-masses/`

Area: Cardiac · Lead: SCMR 2020 protocols and 2022 reporting guideline · Front-page ids: cmr-masses · Replaces 1 old page

| Section | Written from |
|---|---|
| Applies to | B4-cmr-masses-02 |
| Categories | B4-cmr-masses-08, B4-cmr-masses-09, B4-cmr-masses-10, B4-cmr-masses-11, B4-cmr-masses-12, B4-cmr-masses-13, B4-cmr-masses-14, B4-cmr-masses-15, B4-cmr-masses-16, B4-cmr-masses-17; criteria-for-malignancy (soon) |
| Management | histology-when-a-neoplasm-is-suspected (soon) |
| Technique | B4-cmr-masses-03, B4-cmr-masses-04, B4-cmr-masses-05, B4-cmr-masses-06, B4-cmr-masses-07 |
| Background | B4-cmr-masses-01 |
| Sources | the page's sources, with its sign-off date |

#### Flow quantification (phase contrast and 4D flow) · `/cardiac/flow-4d/`

Area: Cardiac · Lead: 4D flow CMR consensus 2023; SCMR 2024 congenital reporting · Front-page ids: flow-4d · Replaces 1 old page · Linked from shunt-closure, fontan

| Section | Written from |
|---|---|
| Calculator | **M** B4-flow-4d-04, **M** B4-flow-4d-07, **M** B4-flow-4d-08, **M** B4-flow-4d-13, **M** B4-flow-4d-14, **M** B4-flow-4d-16, **M** B4-flow-4d-17, **M** B4-flow-4d-18, **M** B4-flow-4d-19, B4-flow-4d-02, B4-flow-4d-03, B4-flow-4d-12, B4-flow-4d-15; lesion-specific-shunt-calculator-pda-avsd-mapcas-single-vent (later) |
| Categories | **M** B4-flow-4d-06, B4-flow-4d-05, B5-chd-overview-10 |
| Measurement | **M** B4-cmr-congenital-4d-flow-11, **M** B4-cmr-congenital-4d-flow-17 |
| Reporting | **M** B4-cmr-congenital-4d-flow-16, B4-cmr-congenital-4d-flow-13, B4-cmr-congenital-4d-flow-15, B4-flow-4d-20 |
| Technique | B4-cardiac-mri-sequences-10, B4-cardiac-mri-sequences-11, B4-cardiac-mri-sequences-28, B4-cmr-congenital-4d-flow-06, B4-cmr-congenital-4d-flow-07, B4-cmr-congenital-4d-flow-08, B4-cmr-congenital-4d-flow-09, B4-cmr-congenital-4d-flow-10; phase-contrast-and-4d-flow-quality-checks-internal-consisten (soon) |
| Background | B4-flow-4d-01 |
| Sources | the page's sources, with its sign-off date |

#### Extracellular volume (ECV) · `/cardiac/ecv/`

Area: Cardiac · Lead: SCMR/EACVI 2017 mapping consensus (bands: local practice) · Front-page ids: ecv · Replaces 1 old page

| Section | Written from |
|---|---|
| Calculator | **M** B4-ecv-04, B4-cmr-cardiomyopathy-22, B4-ecv-03, B4-ecv-05, B4-ecv-06, B4-ecv-16; synthetic-ecv-hematocrit-estimated-from-blood-pool-t1 (later) |
| Categories | **M** B4-cmr-cardiomyopathy-23, B4-cmr-cardiomyopathy-24, B4-ecv-08, B4-ecv-09, B4-ecv-10 |
| Measurement | B4-ecv-12, B4-ecv-15 |
| Reporting | B4-ecv-07 |
| Technique | B4-ecv-11, B4-ecv-13, B4-ecv-14; → /cardiac/cardiac-mri-sequences/#technique |
| Background | B4-ecv-01, B4-ecv-02 |
| Sources | the page's sources, with its sign-off date |

### 1g · Cardiomyopathies

#### Cardiomyopathy CMR protocol · `/cardiac/cmr-cardiomyopathy/`

Area: Cardiac · Lead: SCMR 2020 protocols · Front-page ids: cmr-cardiomyopathy · Replaces 1 old page · Linked from myocarditis, hypertrophic-cardiomyopathy, cardiac-amyloidosis, cardiac-iron-overload, arvc, cardiac-sarcoidosis

| Section | Written from |
|---|---|
| Applies to | B4-cmr-cardiomyopathy-01 |
| Categories | **M** B4-cmr-cardiomyopathy-15, **M** B4-cmr-cardiomyopathy-21, B4-cmr-cardiomyopathy-14, B4-cmr-cardiomyopathy-16, B4-cmr-cardiomyopathy-17, B4-cmr-cardiomyopathy-18, B4-cmr-cardiomyopathy-19, B4-cmr-cardiomyopathy-20 |
| Technique | **M** B4-cmr-cardiomyopathy-06, B4-cmr-cardiomyopathy-02, B4-cmr-cardiomyopathy-03, B4-cmr-cardiomyopathy-04, B4-cmr-cardiomyopathy-05, B4-cmr-cardiomyopathy-07, B4-cmr-cardiomyopathy-08, B4-cmr-cardiomyopathy-09, B4-cmr-cardiomyopathy-10, B4-cmr-cardiomyopathy-11, B4-cmr-cardiomyopathy-12, B4-cmr-cardiomyopathy-13 |
| Sources | the page's sources, with its sign-off date |

#### Myocarditis · `/cardiac/myocarditis/`

Area: Cardiac · Lead: Lake Louise 2018 CMR criteria · Front-page ids: myocarditis · New address

| Section | Written from |
|---|---|
| Categories | myocarditis-by-cmr (now); → /cardiac/cmr-cardiomyopathy/#categories |
| Technique | → /cardiac/cmr-cardiomyopathy/#technique |
| Sources | the page's sources, with its sign-off date |

#### Hypertrophic cardiomyopathy · `/cardiac/hypertrophic-cardiomyopathy/`

Area: Cardiac · Lead: AHA/ACC 2024 HCM guideline · Front-page ids: hypertrophic-cardiomyopathy · New address

| Section | Written from |
|---|---|
| Categories | hypertrophic-cardiomyopathy-by-cmr (now); → /cardiac/cmr-cardiomyopathy/#categories |
| Technique | → /cardiac/cmr-cardiomyopathy/#technique |
| Sources | the page's sources, with its sign-off date |

#### Cardiac amyloidosis · `/cardiac/cardiac-amyloidosis/`

Area: Cardiac · Lead: 2021 multisociety amyloidosis imaging consensus · Front-page ids: cardiac-amyloidosis · New address

| Section | Written from |
|---|---|
| Categories | B4-cmr-cardiomyopathy-25; cardiac-amyloidosis (now); → /cardiac/cmr-cardiomyopathy/#categories |
| Technique | → /cardiac/cmr-cardiomyopathy/#technique |
| Sources | the page's sources, with its sign-off date |

#### Cardiac iron overload · `/cardiac/cardiac-iron-overload/`

Area: Cardiac · Lead: SCMR (T2* at 1.5 T) · Front-page ids: cardiac-iron-overload · New address

| Section | Written from |
|---|---|
| Categories | **M** B4-cardiac-mri-sequences-23, B4-cardiac-mri-sequences-09 |
| Technique | → /cardiac/cmr-cardiomyopathy/#technique |
| Sources | the page's sources, with its sign-off date |

### 1h · Congenital: overview, CMR and shunt closure

#### Congenital heart disease CMR · `/cardiac/cmr-congenital-4d-flow/`

Area: Congenital heart · Lead: SCMR (Fratz 2013 protocols, Grosse-Wortmann 2024 reporting) · Front-page ids: cmr-congenital-4d-flow · Replaces 1 old page · Linked from asd, vsd, avsd, tof, tga, cctga, dorv, fontan, coarctation, ebstein, anomalous-pulmonary-veins

| Section | Written from |
|---|---|
| Applies to | B4-cmr-congenital-4d-flow-02 |
| Reporting | B4-cmr-congenital-4d-flow-12, B4-cmr-congenital-4d-flow-14, B5-chd-overview-02, B5-chd-overview-03; reporting-templates-for-pda-anomalous-pulmonary-veins-papvc (soon); → /cardiac/anomalous-pulmonary-veins/#categories (round 2) |
| Technique | B4-cmr-congenital-4d-flow-03, B4-cmr-congenital-4d-flow-04, B4-cmr-congenital-4d-flow-05, B5-chd-overview-19, B5-chd-overview-20, B5-chd-overview-21, B5-chd-overview-22 |
| Background | B4-cmr-congenital-4d-flow-01, B5-chd-overview-01 |
| Sources | the page's sources, with its sign-off date |

#### Shunt closure and pulmonary hypertension · `/cardiac/shunt-closure/`

Area: Congenital heart · Lead: ACC/AHA 2025 ACHD guideline · Front-page ids: shunt-closure · New address · Linked from asd, vsd, avsd

| Section | Written from |
|---|---|
| Management | **M** B5-vsd-16, B5-vsd-08, B5-vsd-17; pah-assessment-and-pvr-tiers-before-asd-closure (now), pah-assessment-and-specialist-care (now), pvr-tiers-and-eisenmenger (now); → /cardiac/flow-4d/#categories |
| Sources | the page's sources, with its sign-off date |

#### Atrial septal defect · `/cardiac/asd/`

Area: Congenital heart · Lead: ACC/AHA 2025 ACHD guideline · Front-page ids: asd · Replaces 1 old page

| Section | Written from |
|---|---|
| Categories | B5-asd-02, B5-asd-03; → /cardiac/anomalous-pulmonary-veins/#categories (round 2) |
| Management | **M** B5-asd-05, **M** B5-asd-06, **M** B5-asd-15, B5-asd-04, B5-asd-14; → /cardiac/shunt-closure/#management; Keeps ASD's own closure trigger (Qp:Qs ≥ 1.5 with RV dilation); the PVR tiers and the Eisenmenger rule are written once on Shunt closure. |
| Measurement | B5-asd-07, B5-asd-11, B5-asd-13 |
| Reporting | **M** B5-chd-overview-09, B5-asd-10 |
| Technique | B5-asd-08, B5-asd-09, B5-asd-12; → /cardiac/cmr-congenital-4d-flow/#technique; → /cardiac/chd-overview/#technique (round 2) |
| Background | B5-asd-01 |
| Sources | the page's sources, with its sign-off date |

#### Ventricular septal defect · `/cardiac/vsd/`

Area: Congenital heart · Lead: ACC/AHA 2025 ACHD guideline · Front-page ids: vsd · Replaces 1 old page

| Section | Written from |
|---|---|
| Categories | B5-vsd-02, B5-vsd-03, B5-vsd-04 |
| Management | **M** B5-chd-overview-12, **M** B5-vsd-06, **M** B5-vsd-07, **M** B5-vsd-14, **M** B5-vsd-15, B5-vsd-05; → /cardiac/shunt-closure/#management; Keeps VSD's own closure trigger (Qp:Qs ≥ 1.5 with LV dilation); the PVR tiers and the Eisenmenger rule are written once on Shunt closure. |
| Measurement | B5-vsd-13 |
| Reporting | **M** B5-chd-overview-11, B5-vsd-09 |
| Technique | B5-vsd-11, B5-vsd-12; → /cardiac/cmr-congenital-4d-flow/#technique; → /cardiac/chd-overview/#technique (round 2) |
| Background | B5-vsd-01, B5-vsd-10 |
| Sources | the page's sources, with its sign-off date |

#### Atrioventricular septal defect · `/cardiac/avsd/`

Area: Congenital heart · Lead: ACC/AHA 2025 ACHD guideline · Front-page ids: avsd · Replaces 1 old page

| Section | Written from |
|---|---|
| Categories | B5-avsd-05, B5-avsd-06, B5-avsd-07 |
| Management | **M** B5-avsd-22, B5-avsd-23, B5-avsd-28; lvot-obstruction-thresholds (soon); → /cardiac/shunt-closure/#management; Keeps AVSD's own closure trigger (Qp:Qs ≥ 1.5 or chamber dilation); the PVR tiers and the Eisenmenger rule are written once on Shunt closure. |
| Measurement | B5-avsd-14, B5-avsd-15, B5-avsd-16, B5-avsd-17 |
| Reporting | **M** B5-chd-overview-18, B5-avsd-12, B5-avsd-18 |
| Technique | B5-avsd-11, B5-avsd-13, B5-avsd-19; → /cardiac/cmr-congenital-4d-flow/#technique; → /cardiac/chd-overview/#technique (round 2) |
| Background | B5-avsd-01, B5-avsd-02, B5-avsd-03, B5-avsd-04, B5-avsd-08, B5-avsd-09, B5-avsd-10, B5-avsd-20, B5-avsd-21, B5-avsd-24, B5-avsd-25, B5-avsd-26, B5-avsd-27 |
| Sources | the page's sources, with its sign-off date |

### 1i · Congenital lesions

#### Tetralogy of Fallot · `/cardiac/tof/`

Area: Congenital heart · Lead: ACC/AHA 2025 ACHD guideline · Front-page ids: tof · Replaces 1 old page · Linked from dorv

| Section | Written from |
|---|---|
| Categories | B5-tof-07 |
| Management | **M** B5-tof-05, **M** B5-tof-06, **M** B5-tof-14, B5-tof-09, B5-tof-15; cmr-surveillance-intervals-after-tof-repair (now), scd-risk-factors-and-scores (soon); → /cardiac/tpvr-ct/#measurement (round 3); → /cardiac/cardiac-mri-sequences/#measurement |
| Measurement | B5-tof-04, B5-tof-08, B5-tof-13 |
| Reporting | **M** B5-chd-overview-04, B5-chd-overview-05; lge-residual-vsd-collaterals-and-the-lvot-on-cmr (now) |
| Technique | **M** B5-tof-11, B5-tof-10, B5-tof-12; → /cardiac/cmr-congenital-4d-flow/#technique; → /cardiac/chd-overview/#technique (round 2) |
| Background | B5-tof-01, B5-tof-02, B5-tof-03, B5-tof-16, B5-tof-17 |
| Sources | the page's sources, with its sign-off date |

#### Transposition of the great arteries · `/cardiac/tga/`

Area: Congenital heart · Lead: ACC/AHA 2025 ACHD guideline · Front-page ids: tga · Replaces 1 old page · Linked from dorv

| Section | Written from |
|---|---|
| Categories | B5-tga-09; rastelli-repair (soon) |
| Management | B5-tga-03; cmr-intervals-after-atrial-and-arterial-switch (now), imaging-before-pacemaker-or-icd-after-atrial-switch (soon), branch-pa-stenosis-and-differential-flow-after-arterial-swit (soon) |
| Reporting | **M** B5-chd-overview-06 |
| Technique | **M** B5-tga-05, B5-tga-06, B5-tga-13; → /cardiac/cmr-congenital-4d-flow/#technique; → /cardiac/chd-overview/#technique (round 2) |
| Background | **M** B5-tga-10, B5-tga-01, B5-tga-02, B5-tga-04, B5-tga-07, B5-tga-08, B5-tga-11, B5-tga-12, B5-tga-14 |
| Sources | the page's sources, with its sign-off date |

#### Congenitally corrected TGA · `/cardiac/cctga/`

Area: Congenital heart · Lead: ACC/AHA 2025 ACHD guideline · Front-page ids: cctga · Replaces 1 old page

| Section | Written from |
|---|---|
| Management | **M** B5-cctga-29, **M** B5-cctga-30, **M** B5-cctga-31; cctga-follow-up-and-cmr-intervals (now) |
| Reporting | **M** B5-chd-overview-07 |
| Technique | **M** B5-cctga-21, B5-cctga-18, B5-cctga-19, B5-cctga-20, B5-cctga-22, B5-cctga-23; → /cardiac/cmr-congenital-4d-flow/#technique; → /cardiac/chd-overview/#technique (round 2) |
| Background | B5-cctga-01, B5-cctga-02, B5-cctga-03, B5-cctga-04, B5-cctga-05, B5-cctga-06, B5-cctga-07, B5-cctga-08, B5-cctga-09, B5-cctga-10, B5-cctga-11, B5-cctga-12, B5-cctga-13, B5-cctga-14, B5-cctga-15, B5-cctga-16, B5-cctga-17, B5-cctga-24, B5-cctga-25, B5-cctga-26, B5-cctga-27, B5-cctga-28, B5-cctga-32, B5-cctga-33 |
| Sources | the page's sources, with its sign-off date |

#### Double-outlet right ventricle · `/cardiac/dorv/`

Area: Congenital heart · Lead: ACC/AHA 2025 ACHD guideline · Front-page ids: dorv · Replaces 1 old page

| Section | Written from |
|---|---|
| Categories | B5-dorv-03, B5-dorv-11; complex-dorv-anatomy (later); → /cardiac/tga/#categories |
| Management | **M** B5-dorv-08, **M** B5-dorv-09, **M** B5-dorv-15, **M** B5-dorv-23, **M** B5-dorv-26, **M** B5-dorv-29, **M** B5-dorv-30, **M** B5-dorv-31, **M** B5-dorv-32, **M** B5-dorv-33, **M** B5-dorv-34, B5-dorv-13, B5-dorv-22, B5-dorv-24, B5-dorv-25, B5-dorv-35; → /cardiac/tof/#management; → /cardiac/tga/#management; → /cardiac/fontan/#management; → /cardiac/cardiac-mri-sequences/#measurement; States which repair-type criteria apply and links to them instead of restating them (B5-dorv-15, -30, -33, -34). |
| Measurement | B5-dorv-07 |
| Reporting | B5-chd-overview-08 |
| Technique | **M** B5-dorv-10, B5-dorv-06, B5-dorv-14, B5-dorv-16, B5-dorv-17, B5-dorv-19, B5-dorv-20, B5-dorv-21; → /cardiac/cmr-congenital-4d-flow/#technique; → /cardiac/chd-overview/#technique (round 2) |
| Background | B5-dorv-01, B5-dorv-02, B5-dorv-04, B5-dorv-05, B5-dorv-12, B5-dorv-18, B5-dorv-27, B5-dorv-28, B5-dorv-36, B5-cardiac-site-01 |
| Sources | the page's sources, with its sign-off date |

#### Fontan circulation · `/cardiac/fontan/`

Area: Congenital heart · Lead: ACC/AHA 2025 ACHD guideline · Front-page ids: fontan · Replaces 1 old page · Linked from dorv, liver-lesions

| Section | Written from |
|---|---|
| Calculator | → /cardiac/flow-4d/#calculator |
| Management | **M** B5-fontan-19, **M** B5-fontan-20; fontan-liver-surveillance-fald-hepatocellular-carcinoma (soon), fontan-pathway-stenosis-and-collateral-closure-criteria (soon) |
| Measurement | **M** B4-cmr-congenital-4d-flow-18, **M** B4-cmr-congenital-4d-flow-19, **M** B5-chd-overview-14, **M** B5-fontan-05, **M** B5-fontan-06, **M** B5-fontan-07, **M** B5-fontan-09, B5-fontan-04, B5-fontan-11, B5-fontan-12, B5-fontan-13, B5-fontan-16 |
| Reporting | **M** B5-chd-overview-13 |
| Technique | B5-fontan-10; fontan-ct-angiography-technique-pathway-thrombus (now); → /cardiac/cmr-congenital-4d-flow/#technique; → /cardiac/chd-overview/#technique (round 2) |
| Background | B5-fontan-01, B5-fontan-02, B5-fontan-03, B5-fontan-08, B5-fontan-14, B5-fontan-15, B5-fontan-17, B5-fontan-18 |
| Sources | the page's sources, with its sign-off date |

#### Coarctation of the aorta · `/cardiac/coarctation/`

Area: Congenital heart · Lead: ACC/AHA 2025 ACHD guideline · Front-page ids: coarctation · Replaces 1 old page

| Section | Written from |
|---|---|
| Categories | **M** B5-coarctation-08 |
| Management | B5-coarctation-15, B5-coarctation-16, B5-coarctation-17; coarctation-intervention-criteria (now), intracranial-aneurysm-screening-in-coarctation (soon) |
| Measurement | **M** B5-coarctation-05, B5-coarctation-09, B5-coarctation-10 |
| Reporting | **M** B5-chd-overview-15 |
| Technique | B5-coarctation-06; → /cardiac/cmr-congenital-4d-flow/#technique; → /cardiac/chd-overview/#technique (round 2) |
| Background | B5-chd-overview-16, B5-coarctation-01, B5-coarctation-02, B5-coarctation-03, B5-coarctation-04, B5-coarctation-07, B5-coarctation-11, B5-coarctation-12, B5-coarctation-13, B5-coarctation-14; pseudocoarctation (later) |
| Sources | the page's sources, with its sign-off date |

#### Ebstein anomaly · `/cardiac/ebstein/`

Area: Congenital heart · Lead: ACC/AHA 2025 ACHD guideline · Front-page ids: ebstein · Replaces 1 old page

| Section | Written from |
|---|---|
| Management | **M** B5-ebstein-16, **M** B5-ebstein-18, **M** B5-ebstein-19, **M** B5-ebstein-20, B5-ebstein-13, B5-ebstein-21, B5-ebstein-22, B5-ebstein-23 |
| Measurement | B5-ebstein-03, B5-ebstein-10, B5-ebstein-11; ebstein-cmr-severity-measures (soon) |
| Reporting | **M** B5-chd-overview-17, B5-ebstein-12 |
| Technique | → /cardiac/cmr-congenital-4d-flow/#technique; → /cardiac/chd-overview/#technique (round 2) |
| Other guidelines differ | **M** B5-ebstein-17 |
| Background | B5-ebstein-01, B5-ebstein-02, B5-ebstein-04, B5-ebstein-05, B5-ebstein-06, B5-ebstein-07, B5-ebstein-08, B5-ebstein-09, B5-ebstein-14, B5-ebstein-15 |
| Sources | the page's sources, with its sign-off date |

## Round 2

Also in this round, on pages written earlier: fleischner (ct-technique-for-nodules-thin-sections-reformats); lung-rads (pancan-brock-mcwilliams-nodule-malignancy-risk-c); bosniak (ultrasound-for-cystic-renal-masses-car-2019-flow, reporting-phrases-for-each-bosniak-class-bosniak); pi-rads (prostate-mri-in-active-surveillance, prostate-mri-image-quality-pi-qual); ti-rads (incidental-thyroid-nodules-on-ct-mri-and-pet-ct); contrast-safety (delayed-and-severe-reactions-premedication-aller, fasting-before-intravascular-contrast); cardiac-ct-ccta (ct-ffr-and-ct-perfusion-the-i-modifier, stents-and-bypass-grafts-on-ccta, coronary-calcium-score-and-cac-drs); tavr-ct (structured-pre-tavr-report); cmr-masses (criteria-for-malignancy, histology-when-a-neoplasm-is-suspected); flow-4d (phase-contrast-and-4d-flow-quality-checks-internal-consisten); cmr-congenital-4d-flow (reporting-templates-for-pda-anomalous-pulmonary-veins-papvc); avsd (lvot-obstruction-thresholds); tof (scd-risk-factors-and-scores); tga (rastelli-repair, imaging-before-pacemaker-or-icd-after-atrial-switch, branch-pa-stenosis-and-differential-flow-after-arterial-swit); fontan (fontan-liver-surveillance-fald-hepatocellular-carcinoma, fontan-pathway-stenosis-and-collateral-closure-criteria); coarctation (intracranial-aneurysm-screening-in-coarctation); ebstein (ebstein-cmr-severity-measures).

### 2c · Cardiac

#### Adult congenital heart disease: overview · `/cardiac/chd-overview/`

Area: Congenital heart · Lead: ACC/AHA 2025 ACHD guideline (CCS 2022 and ESC 2020 differ) · Front-page ids: chd-overview · Replaces 1 old page · Linked from asd, vsd, avsd, tof, tga, cctga, dorv, fontan, coarctation, ebstein, anomalous-pulmonary-veins

| Section | Written from |
|---|---|
| Technique | which-test-in-adult-congenital-heart-disease-echo-cmr-ct (soon), which-test-after-echo (soon) |
| Sources | the page's sources, with its sign-off date |

#### Arrhythmogenic cardiomyopathy (ARVC) · `/cardiac/arvc/`

Area: Cardiac · Lead: HRS 2019 expert consensus (2024 European criteria differ) · Front-page ids: arvc · Replaces 1 old page

| Section | Written from |
|---|---|
| Categories | arvc (soon); → /cardiac/cmr-cardiomyopathy/#categories |
| Technique | → /cardiac/cmr-cardiomyopathy/#technique |
| Sources | the page's sources, with its sign-off date |

#### Cardiac sarcoidosis · `/cardiac/cardiac-sarcoidosis/`

Area: Cardiac · Lead: AHA 2024 scientific statement · Front-page ids: cardiac-sarcoidosis · New address

| Section | Written from |
|---|---|
| Categories | cardiac-sarcoidosis-by-cmr-lge-patterns-oedema-when-fdg-pet (soon); → /cardiac/cmr-cardiomyopathy/#categories |
| Technique | → /cardiac/cmr-cardiomyopathy/#technique |
| Sources | the page's sources, with its sign-off date |

#### CT after LAAO · `/cardiac/laao-follow-up-ct/`

Area: Cardiac · Lead: Korsholm 2024 position statement · Front-page ids: laao-follow-up-ct · New address · Linked from laao-ct

| Section | Written from |
|---|---|
| Categories | post-laao-ct-peri-device-leak-device-rel (soon) |
| Sources | the page's sources, with its sign-off date |

#### Anomalous pulmonary venous connections · `/cardiac/anomalous-pulmonary-veins/`

Area: Congenital heart · Lead: ACC/AHA 2025 ACHD guideline · Front-page ids: anomalous-pulmonary-veins · New address · Linked from cmr-congenital-4d-flow, asd

| Section | Written from |
|---|---|
| Categories | anomalous-pulmonary-venous-connections (soon) |
| Technique | → /cardiac/cmr-congenital-4d-flow/#technique; → /cardiac/chd-overview/#technique |
| Sources | the page's sources, with its sign-off date |

### 2a · Abdominal incidental findings

#### Incidental liver lesions · `/guidelines/liver-lesions/`

Area: Abdomen · Lead: CAR 2020 incidental hepatobiliary findings · Front-page ids: liver-lesions · Replaces 1 old page

| Section | Written from |
|---|---|
| Management | hepatobiliary-car-2020 (soon); → /cardiac/fontan/#management |
| Sources | the page's sources, with its sign-off date |

#### Gallbladder and bile ducts · `/guidelines/gallbladder/`

Area: Abdomen · Lead: CAR 2025 gallbladder polyp recommendations · Front-page ids: gallbladder · Replaces 2 old pages

| Section | Written from |
|---|---|
| Management | gallbladder-car-2025 (soon) |
| Sources | the page's sources, with its sign-off date |

#### Pancreatic cysts · `/guidelines/pancreatic-cysts/`

Area: Abdomen · Lead: Kyoto 2023 for IPMN; CAR 2021 for other cysts · Front-page ids: pancreatic-cysts · Replaces 2 old pages

| Section | Written from |
|---|---|
| Management | pancreatic-cyst-car-2021 (soon) |
| Sources | the page's sources, with its sign-off date |

#### Incidental splenic and nodal findings · `/guidelines/spleen/`

Area: Abdomen · Lead: CAR 2025 spleen and lymph node recommendations · Front-page ids: spleen · Replaces 1 old page

| Section | Written from |
|---|---|
| Management | splenic-car-2025 (soon) |
| Sources | the page's sources, with its sign-off date |

### 2b · Screening, staging, aorta and MSK

#### Breast cancer screening · `/guidelines/breast-screening/`

Area: Breast · Lead: BC Cancer Screening Guidelines (May 2026), breast · Front-page ids: breast-screening · New address

| Section | Written from |
|---|---|
| Management | breast-screening-risk-density (soon) |
| Sources | the page's sources, with its sign-off date |

#### Lung cancer staging · `/guidelines/lung-cancer-staging/`

Area: Oncology · Lead: IASLC TNM 9th edition (2024) · Front-page ids: lung-cancer-staging · Replaces 1 old page

| Section | Written from |
|---|---|
| Categories | lung-cancer-staging (soon) |
| Sources | the page's sources, with its sign-off date |

#### Thoracic aorta · `/guidelines/thoracic-aortic-aneurysm/`

Area: Vascular · Lead: ACC/AHA 2022 aortic disease guideline · Front-page ids: thoracic-aortic-aneurysm · Replaces 1 old page · Linked from valve-grading

| Section | Written from |
|---|---|
| Management | thoracic-aortic-aneurysm (soon); Takes over the valve page's aortic root thresholds (B3-valve-grading-26, -27) when written. |
| Sources | the page's sources, with its sign-off date |

#### Incidental MSK findings on CT and MRI · `/guidelines/msk-incidental/`

Area: MSK · Lead: CAR 2023 incidental MSK findings · Front-page ids: msk-incidental · Replaces 1 old page

| Section | Written from |
|---|---|
| Management | msk-car-2023 (soon) |
| Sources | the page's sources, with its sign-off date |

## Round 3

Also in this round, on pages written earlier: li-rads (us-and-ceus-li-rads); pi-rads (prostate-mri-after-treatment-suspected-local-rec); bi-rads (contrast-enhanced-mammography-cem); gadolinium (gadolinium-retention-and-gbca-hypersensitivity); tmvr-ct (transapical-access-planning-for-tmvr); valve-grading (rvsp-from-the-tricuspid-regurgitant-jet, tricuspid-stenosis-grading); cardiac-mri-sequences (paediatric-cmr-reference-values, feature-tracking-strain-reference-values); cmr-stress-perfusion (quantitative-perfusion-mbf-and-mpr); flow-4d (lesion-specific-shunt-calculator-pda-avsd-mapcas-single-vent); ecv (synthetic-ecv-hematocrit-estimated-from-blood-pool-t1); dorv (complex-dorv-anatomy); coarctation (pseudocoarctation); ct-after-transcatheter-valves (follow-up-after-tmvr, post-ttvr-ct-device-position-leaflet-thi).

### 3a · Later

#### Incidental pituitary findings · `/guidelines/pituitary/`

Area: Head & neck · Neuro · Lead: ACR 2018 white paper · Front-page ids: pituitary · Replaces 1 old page

| Section | Written from |
|---|---|
| Management | pituitary (later) |
| Sources | the page's sources, with its sign-off date |

#### Rectal cancer MRI staging · `/guidelines/rectal-cancer-staging/`

Area: Oncology · Lead: SAR primary-staging report guide (ESGAR 2026 differs) · Front-page ids: rectal-cancer-staging · Replaces 1 old page

| Section | Written from |
|---|---|
| Reporting | rectal-cancer-staging (later) |
| Sources | the page's sources, with its sign-off date |

#### Thyroid nodules in children · `/guidelines/thyroid-nodules-children/`

Area: Head & neck · Neuro · Lead: ATA 2015 paediatric guidelines · Front-page ids: thyroid-nodules-children · New address · Linked from ti-rads

| Section | Written from |
|---|---|
| Management | thyroid-nodules-in-children-and-adolescents (later) |
| Sources | the page's sources, with its sign-off date |

#### Transcatheter pulmonary valve planning CT · `/cardiac/tpvr-ct/`

Area: Cardiac · Lead: SCCT/CHSS/SCAI 2023 white paper · Front-page ids: tpvr-ct · New address · Linked from tof

| Section | Written from |
|---|---|
| Measurement | ct-before-transcatheter-pvr-and-coronary-compression (later) |
| Sources | the page's sources, with its sign-off date |

## Front page

Findings about the front page's rows and areas, applied when the rows change: B1-lung-rads-40, B1-adrenal-30, B1-bosniak-27, B1-li-rads-25, B1-guidelines-home-01, B1-guidelines-home-02, B2-pi-rads-37, B2-ti-rads-38, B2-bi-rads-51, B2-contrast-safety-40, B2-guidelines-home-01, B2-guidelines-home-02, B2-guidelines-home-03, B2-guidelines-home-04, B2-guidelines-home-05, B3-cardiac-ct-ccta-25, B3-tavr-ct-25, B3-tmvr-ct-18, B3-ttvr-ct-16, B3-laao-ct-14, B3-valve-grading-51, B3-bernoulli-16, B4-cardiac-mri-sequences-31, B4-cmr-cardiomyopathy-26, B4-cmr-stress-perfusion-23, B4-cmr-masses-18, B4-cmr-congenital-4d-flow-20, B4-flow-4d-21, B4-ecv-17, B4-cardiac-calculators-index-01, B4-cardiac-calculators-index-02, B4-cardiac-calculators-index-03, B4-cardiac-calculators-index-04, B5-cardiac-home-01, B5-cardiac-home-02, B5-cardiac-home-03, B5-cardiac-home-04, B5-cardiac-home-05, B5-cardiac-home-06, B5-chd-overview-23, B5-asd-16, B5-vsd-18, B5-avsd-29, B5-fontan-21, B5-coarctation-18, B5-ebstein-24.

## Not kept

Findings recorded as not carried into any page: B1-lung-rads-39, B1-guidelines-site-01, B1-guidelines-site-02, B2-ti-rads-37.

## Front-page rows

| Id | Page | Address | |
|---|---|---|---|
| fleischner | Incidental pulmonary nodules | /guidelines/fleischner/ | current, retitled from "Fleischner Society" |
| lung-rads | Lung cancer screening | /guidelines/lung-rads/ | current, retitled from "Lung-RADS" |
| li-rads | LI-RADS | /guidelines/li-rads/ | current |
| adrenal | Incidental adrenal mass | /guidelines/adrenal/ | current, retitled from "Adrenal nodule" |
| bosniak | Cystic renal masses | /guidelines/bosniak/ | current, retitled from "Bosniak" |
| renal-mass | Incidental renal mass | /guidelines/renal-mass/ | new |
| pi-rads | Prostate MRI | /guidelines/pi-rads/ | current, retitled from "PI-RADS" |
| ti-rads | Thyroid nodules | /guidelines/ti-rads/ | current, retitled from "TI-RADS" |
| bi-rads | Breast imaging (BI-RADS) | /guidelines/bi-rads/ | current, retitled from "BI-RADS" |
| breast-biopsy | Breast biopsy: rad-path correlation and follow-up | /guidelines/breast-biopsy/ | new |
| o-rads | Ovaries and adnexa | /guidelines/o-rads/ | new |
| uterus | Uterus, endometrium and cervix | /guidelines/uterus/ | new |
| obstetric-ultrasound | Obstetric ultrasound findings | /guidelines/obstetric-ultrasound/ | new |
| soft-tissue-us | Superficial soft-tissue lesions on ultrasound | /guidelines/soft-tissue-us/ | new |
| venous-thrombosis | Venous thrombosis: DVT and superficial vein thrombosis | /guidelines/venous-thrombosis/ | new |
| contrast-safety | Contrast reactions | /guidelines/contrast-safety/ | current, retitled from "Contrast safety" |
| prior-contrast-reaction | Prior contrast reaction | /guidelines/prior-contrast-reaction/ | new |
| contrast-aki | Contrast-associated AKI and metformin | /guidelines/contrast-aki/ | new |
| gadolinium | Gadolinium in kidney disease | /guidelines/gadolinium/ | new |
| contrast-extravasation | Contrast extravasation | /guidelines/contrast-extravasation/ | new |
| contrast-pregnancy | Contrast in pregnancy and breast-feeding | /guidelines/contrast-pregnancy/ | new |
| contrast-thyroid | Iodinated contrast and the thyroid | /guidelines/contrast-thyroid/ | new |
| cardiac-ct-ccta | Coronary CT angiography | /cardiac/cardiac-ct-ccta/ | current, retitled from "Coronary CT angiography and CAD-RADS" |
| tavr-ct | TAVR planning CT | /cardiac/tavr-ct/ | current |
| tmvr-ct | TMVR planning CT | /cardiac/tmvr-ct/ | current |
| ttvr-ct | TTVR planning CT | /cardiac/ttvr-ct/ | current |
| laao-ct | LAAO planning CT | /cardiac/laao-ct/ | current |
| valve-grading | Valve disease | /cardiac/valve-grading/ | current, retitled from "Valve grading" |
| bernoulli | Simplified Bernoulli | /cardiac/valve-grading/#calculator | current |
| cardiac-mri-sequences | Cardiac MRI technique and normal values | /cardiac/cardiac-mri-sequences/ | current, retitled from "Cardiac MRI sequences and normal values" |
| cmr-stress-perfusion | Stress perfusion CMR | /cardiac/cmr-stress-perfusion/ | current, retitled from "Stress perfusion protocol" |
| cmr-masses | Cardiac masses | /cardiac/cmr-masses/ | current, retitled from "Cardiac masses protocol" |
| flow-4d | Flow quantification (phase contrast and 4D flow) | /cardiac/flow-4d/ | current, retitled from "4D flow" |
| ecv | Extracellular volume (ECV) | /cardiac/ecv/ | current |
| cmr-cardiomyopathy | Cardiomyopathy CMR protocol | /cardiac/cmr-cardiomyopathy/ | current, retitled from "Cardiomyopathy protocol" |
| myocarditis | Myocarditis | /cardiac/myocarditis/ | new |
| hypertrophic-cardiomyopathy | Hypertrophic cardiomyopathy | /cardiac/hypertrophic-cardiomyopathy/ | new |
| cardiac-amyloidosis | Cardiac amyloidosis | /cardiac/cardiac-amyloidosis/ | new |
| cardiac-iron-overload | Cardiac iron overload | /cardiac/cardiac-iron-overload/ | new |
| chd-overview | Adult congenital heart disease: overview | /cardiac/chd-overview/ | current, retitled from "Congenital heart disease: overview and MRI tips" |
| cmr-congenital-4d-flow | Congenital heart disease CMR | /cardiac/cmr-congenital-4d-flow/ | current, retitled from "Congenital / 4D flow protocol" |
| shunt-closure | Shunt closure and pulmonary hypertension | /cardiac/shunt-closure/ | new |
| asd | Atrial septal defect | /cardiac/asd/ | current |
| vsd | Ventricular septal defect | /cardiac/vsd/ | current |
| avsd | Atrioventricular septal defect | /cardiac/avsd/ | current |
| tof | Tetralogy of Fallot | /cardiac/tof/ | current |
| tga | Transposition of the great arteries | /cardiac/tga/ | current |
| cctga | Congenitally corrected TGA | /cardiac/cctga/ | current |
| dorv | Double-outlet right ventricle | /cardiac/dorv/ | current |
| fontan | Fontan circulation | /cardiac/fontan/ | current |
| coarctation | Coarctation of the aorta | /cardiac/coarctation/ | current |
| ebstein | Ebstein anomaly | /cardiac/ebstein/ | current |
| liver-lesions | Incidental liver lesions | /guidelines/liver-lesions/ | new |
| gallbladder | Gallbladder and bile ducts | /guidelines/gallbladder/ | new |
| pancreatic-cysts | Pancreatic cysts | /guidelines/pancreatic-cysts/ | new |
| spleen | Incidental splenic and nodal findings | /guidelines/spleen/ | new |
| breast-screening | Breast cancer screening | /guidelines/breast-screening/ | new |
| lung-cancer-staging | Lung cancer staging | /guidelines/lung-cancer-staging/ | new |
| thoracic-aortic-aneurysm | Thoracic aorta | /guidelines/thoracic-aortic-aneurysm/ | new |
| msk-incidental | Incidental MSK findings on CT and MRI | /guidelines/msk-incidental/ | new |
| arvc | Arrhythmogenic cardiomyopathy (ARVC) | /cardiac/arvc/ | new |
| cardiac-sarcoidosis | Cardiac sarcoidosis | /cardiac/cardiac-sarcoidosis/ | new |
| laao-follow-up-ct | CT after LAAO | /cardiac/laao-follow-up-ct/ | new |
| anomalous-pulmonary-veins | Anomalous pulmonary venous connections | /cardiac/anomalous-pulmonary-veins/ | new |
| pituitary | Incidental pituitary findings | /guidelines/pituitary/ | new |
| rectal-cancer-staging | Rectal cancer MRI staging | /guidelines/rectal-cancer-staging/ | new |
| thyroid-nodules-children | Thyroid nodules in children | /guidelines/thyroid-nodules-children/ | new |
| ct-after-transcatheter-valves | CT after transcatheter valve replacement | /cardiac/ct-after-transcatheter-valves/ | new |
| tpvr-ct | Transcatheter pulmonary valve planning CT | /cardiac/tpvr-ct/ | new |

## Redirect map

| Old page | New page |
|---|---|
| https://dfergs93.github.io/cardiac-imaging-resources/ | / |
| https://dfergs93.github.io/cardiac-imaging-resources/calculators/ | / |
| https://dfergs93.github.io/cardiac-imaging-resources/calculators/bernoulli/ | /cardiac/valve-grading/ |
| https://dfergs93.github.io/cardiac-imaging-resources/calculators/ecv/ | /cardiac/ecv/ |
| https://dfergs93.github.io/cardiac-imaging-resources/calculators/flow/ | /cardiac/flow-4d/ |
| https://dfergs93.github.io/cardiac-imaging-resources/cardiac_ct/ | /cardiac/cardiac-ct-ccta/ |
| https://dfergs93.github.io/cardiac-imaging-resources/cardiac_ct/device_planning/laao/ | /cardiac/laao-ct/ |
| https://dfergs93.github.io/cardiac-imaging-resources/cardiac_ct/device_planning/tavr/ | /cardiac/tavr-ct/ |
| https://dfergs93.github.io/cardiac-imaging-resources/cardiac_ct/device_planning/tmvr/ | /cardiac/tmvr-ct/ |
| https://dfergs93.github.io/cardiac-imaging-resources/cardiac_ct/device_planning/ttvr/ | /cardiac/ttvr-ct/ |
| https://dfergs93.github.io/cardiac-imaging-resources/cardiac_mri/ | /cardiac/cardiac-mri-sequences/ |
| https://dfergs93.github.io/cardiac-imaging-resources/cardiac_mri/protocols/ | /cardiac/cardiac-mri-sequences/ |
| https://dfergs93.github.io/cardiac-imaging-resources/cardiac_mri/protocols/cardiac_masses/ | /cardiac/cmr-masses/ |
| https://dfergs93.github.io/cardiac-imaging-resources/cardiac_mri/protocols/cardiomyopathy/ | /cardiac/cmr-cardiomyopathy/ |
| https://dfergs93.github.io/cardiac-imaging-resources/cardiac_mri/protocols/congenital_4dflow/ | /cardiac/cmr-congenital-4d-flow/ |
| https://dfergs93.github.io/cardiac-imaging-resources/cardiac_mri/protocols/stress_perfusion/ | /cardiac/cmr-stress-perfusion/ |
| https://dfergs93.github.io/cardiac-imaging-resources/congenital/ | /cardiac/chd-overview/ |
| https://dfergs93.github.io/cardiac-imaging-resources/congenital/asd/ | /cardiac/asd/ |
| https://dfergs93.github.io/cardiac-imaging-resources/congenital/avsd/ | /cardiac/avsd/ |
| https://dfergs93.github.io/cardiac-imaging-resources/congenital/cctga/ | /cardiac/cctga/ |
| https://dfergs93.github.io/cardiac-imaging-resources/congenital/coa/ | /cardiac/coarctation/ |
| https://dfergs93.github.io/cardiac-imaging-resources/congenital/dorv/ | /cardiac/dorv/ |
| https://dfergs93.github.io/cardiac-imaging-resources/congenital/ebstein/ | /cardiac/ebstein/ |
| https://dfergs93.github.io/cardiac-imaging-resources/congenital/fontan/ | /cardiac/fontan/ |
| https://dfergs93.github.io/cardiac-imaging-resources/congenital/tga/ | /cardiac/tga/ |
| https://dfergs93.github.io/cardiac-imaging-resources/congenital/tof/ | /cardiac/tof/ |
| https://dfergs93.github.io/cardiac-imaging-resources/congenital/vsd/ | /cardiac/vsd/ |
| https://dfergs93.github.io/cardiac-imaging-resources/valves/ | /cardiac/valve-grading/ |
| https://dfergs93.github.io/guidelines_manager/ | / |
| https://dfergs93.github.io/guidelines_manager/adrenal/adrenal_nodule_acr_2017/ | /guidelines/adrenal/ |
| https://dfergs93.github.io/guidelines_manager/breast/bi_rads/ | /guidelines/bi-rads/ |
| https://dfergs93.github.io/guidelines_manager/cardiovascular/arvc_2019/ | /cardiac/arvc/ |
| https://dfergs93.github.io/guidelines_manager/cardiovascular/thoracic_aortic_aneurysm/ | /guidelines/thoracic-aortic-aneurysm/ |
| https://dfergs93.github.io/guidelines_manager/contrast/contrast_safety/ | /guidelines/contrast-safety/ |
| https://dfergs93.github.io/guidelines_manager/genitourinary/bosniak/ | /guidelines/bosniak/ |
| https://dfergs93.github.io/guidelines_manager/genitourinary/pi_rads/ | /guidelines/pi-rads/ |
| https://dfergs93.github.io/guidelines_manager/genitourinary/renal_lesion_acr_2017/ | /guidelines/renal-mass/ |
| https://dfergs93.github.io/guidelines_manager/genitourinary/renal_mass_car_2019/ | /guidelines/renal-mass/ |
| https://dfergs93.github.io/guidelines_manager/gynecologic/o_rads/ | /guidelines/o-rads/ |
| https://dfergs93.github.io/guidelines_manager/hepatobiliary/gallbladder_lesions_car_2025/ | /guidelines/gallbladder/ |
| https://dfergs93.github.io/guidelines_manager/hepatobiliary/gallbladder_polyp_acr_2017/ | /guidelines/gallbladder/ |
| https://dfergs93.github.io/guidelines_manager/hepatobiliary/hepatobiliary_lesions_car_2020/ | /guidelines/liver-lesions/ |
| https://dfergs93.github.io/guidelines_manager/hepatobiliary/li_rads/ | /guidelines/li-rads/ |
| https://dfergs93.github.io/guidelines_manager/musculoskeletal/msk_findings_car_2023/ | /guidelines/msk-incidental/ |
| https://dfergs93.github.io/guidelines_manager/neuro/pituitary/ | /guidelines/pituitary/ |
| https://dfergs93.github.io/guidelines_manager/oncology/lung_cancer_staging/ | /guidelines/lung-cancer-staging/ |
| https://dfergs93.github.io/guidelines_manager/oncology/rectal_cancer_staging/ | /guidelines/rectal-cancer-staging/ |
| https://dfergs93.github.io/guidelines_manager/pancreatic/pancreatic_cyst_acr_2017/ | /guidelines/pancreatic-cysts/ |
| https://dfergs93.github.io/guidelines_manager/pancreatic/pancreatic_cysts_car_2021/ | /guidelines/pancreatic-cysts/ |
| https://dfergs93.github.io/guidelines_manager/pulmonary/fleischner/ | /guidelines/fleischner/ |
| https://dfergs93.github.io/guidelines_manager/pulmonary/lung_rads/ | /guidelines/lung-rads/ |
| https://dfergs93.github.io/guidelines_manager/spleen/splenic_lesions_car_2025/ | /guidelines/spleen/ |
| https://dfergs93.github.io/guidelines_manager/thyroid/tirads/ | /guidelines/ti-rads/ |
