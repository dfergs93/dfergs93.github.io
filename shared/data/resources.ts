import type { Resource } from '../schema.ts';

// The resource registry: the single source of truth for every list, the search,
// Popular, favorites and (later) the assistant.
//
// - `id` is permanent: favorites and counts are keyed by it. Never rename one.
// - `version` states what the linked page itself says today, not the current
//   guideline ('none' = follows no versioned guideline; it must be written out).
// - `summary` and `version` are clinical statements: the owner signs them off.
// - Until stage 3, urls point at the old guidelines and cardiac sites.
// - Pages that exist only as empty placeholders are left out until they have
//   content; see docs/audit-notes.md.

export const OLD_GUIDELINES_URL = 'https://dfergs93.github.io/guidelines_manager/';
export const OLD_CARDIAC_URL = 'https://dfergs93.github.io/cardiac-imaging-resources/';
const G = OLD_GUIDELINES_URL;
const C = OLD_CARDIAC_URL;

export const RESOURCE_DATA = [
  // Chest
  {
    id: 'fleischner',
    title: 'Incidental pulmonary nodules', // retitled for the topic (stage 3; owner signs off at the preview)
    area: 'chest',
    version: '2017',
    calculator: true, // the front page's quick view (shared/calculators/fleischner.ts); the old page's is off
    summary: 'Follow-up of incidental lung nodules on CT, age 35+; not for screening, known cancer or immunosuppression.',
    aliases: ['fleischner', 'fleischner society', 'nodule', 'lung nodule', 'pulmonary nodule', 'incidental nodule', 'fleishner', 'fleischer'],
    url: 'https://dfergs93.github.io/guidelines/fleischner/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'lung-rads',
    title: 'Lung-RADS',
    area: 'chest',
    version: 'v1.1',
    calculator: false, // switched off on the old page after the 2026-11-25 audit
    summary: 'Categories and follow-up for nodules on low-dose CT lung cancer screening.',
    aliases: ['lungrads', 'nodule', 'lung nodule', 'lung cancer screening', 'ldct', 'screening ct'],
    url: `${G}pulmonary/lung_rads/`,
  },

  // Cardiac
  {
    id: 'ecv',
    title: 'Extracellular volume (ECV)',
    area: 'cardiac',
    version: 'SCMR/EACVI 2017 · local bands',
    calculator: true,
    summary: 'Myocardial ECV from native and post-contrast T1 and hematocrit; SCMR/EACVI 2017 formula, local-practice bands.',
    aliases: ['ecv', 'extracellular volume', 't1 mapping', 'molli', 'hematocrit', 'amyloid', 'extracellular volume fraction', 'haematocrit', 'shmolli'],
    url: 'https://dfergs93.github.io/cardiac/ecv/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'flow-4d',
    title: 'Flow quantification (phase contrast and 4D flow)', // retitled for the topic (stage 3, plan 1f)
    area: 'cardiac',
    version: '4D flow consensus 2023 · SCMR 2024',
    calculator: true, // rebuilt to the batch 4 rulings (stage 3, plan 1f)
    summary: 'Qp:Qs by lesion, Fontan collateral flow, regurgitant fractions and 4D flow technique, with a calculator.',
    aliases: ['4d flow', 'phase contrast', 'qp qs', 'qpqs', 'shunt', 'flow quantification', 'qp:qs', 'collateral flow', 'aortopulmonary collaterals', 'venc', 'branch pa flow', 'maldistribution'],
    url: 'https://dfergs93.github.io/cardiac/flow-4d/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'bernoulli',
    title: 'Simplified Bernoulli',
    area: 'cardiac',
    version: 'none',
    calculator: true,
    summary: 'Converts peak velocity to peak gradient and back, with stenosis grading.',
    aliases: ['pressure gradient', 'peak velocity', 'gradient', 'stenosis', '4v2'],
    url: 'https://dfergs93.github.io/cardiac/valve-grading/', // the quick view's link opens its #calculator (stage 3, plan 1e)
  },
  {
    id: 'valve-grading',
    title: 'Valve disease', // retitled for the topic (stage 3, plan 1e)
    area: 'cardiac',
    version: 'ACC/AHA 2020 · ASE/EACVI',
    calculator: false,
    summary: 'Grading of valve stenosis and regurgitation by echo and CMR, when to intervene, and the Bernoulli converter.',
    aliases: ['valve', 'valvular', 'aortic stenosis', 'aortic regurgitation', 'mitral regurgitation', 'tricuspid regurgitation', 'pulmonary regurgitation', 'regurgitant fraction', 'valve disease', 'mitral stenosis', 'tricuspid stenosis', 'pulmonary stenosis', 'low flow low gradient', 'vena contracta', 'eroa', 'wilkins score', 'aortic valve calcium score', 'rvsp', 'massive torrential tr'],
    url: 'https://dfergs93.github.io/cardiac/valve-grading/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'cardiac-mri-sequences',
    title: 'Cardiac MRI technique and normal values', // retitled for the topic (stage 3, plan 1f)
    area: 'cardiac',
    version: 'SCMR 2025 reference values · 2020 protocols',
    calculator: false,
    summary: 'Adult CMR technique (SCMR 2020) and normal values (SCMR 2025): LV, RV, T1, T2, strain; views, doses, fixes.',
    aliases: ['cmr', 'cardiac mri', 'normal values', 'sequences', 'ssfp', 'views', 'cmr protocols', 'lv volumes', 'rv volumes', 'ejection fraction', 't1 mapping', 't2 mapping', 'molli', 'lge', 'strain', 'tagging', 'haste', 'gadolinium dose'],
    url: 'https://dfergs93.github.io/cardiac/cardiac-mri-sequences/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'cmr-masses',
    title: 'Cardiac masses', // retitled for the topic (stage 3, plan 1f)
    area: 'cardiac',
    version: 'SCMR 2020 · reporting 2022',
    calculator: false,
    summary: 'CMR of cardiac masses: indications, signal and enhancement by mass, thrombus or tumor, protocol and report.',
    aliases: ['cardiac mass', 'cardiac tumor', 'thrombus', 'myxoma', 'cmr protocol', 'cardiac tumour', 'lv thrombus', 'lipoma', 'fibroelastoma', 'angiosarcoma', 'pericardial cyst'],
    url: 'https://dfergs93.github.io/cardiac/cmr-masses/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'cmr-cardiomyopathy',
    title: 'Cardiomyopathy CMR protocol', // retitled for the topic (stage 3, plan 1g)
    area: 'cardiac',
    version: 'SCMR 2020',
    calculator: false,
    summary: 'CMR protocol for cardiomyopathy and myocarditis by SCMR 2020, with LGE patterns that suggest a cause.',
    aliases: ['hcm', 'dcm', 'myocarditis', 'amyloid', 'lge', 'late gadolinium enhancement', 'cmr protocol', 'ecv', 'lge patterns', 'midwall stripe', 'ischemic vs non-ischemic', 'cardiomyopathy mri', 'sarcoidosis', 'arvc'],
    url: 'https://dfergs93.github.io/cardiac/cmr-cardiomyopathy/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'myocarditis',
    title: 'Myocarditis', // a new topic page (stage 3, plan 1g)
    area: 'cardiac',
    version: 'Lake Louise 2018',
    calculator: false,
    summary: 'Acute myocarditis on CMR: the updated Lake Louise criteria (T2- and T1-based), supportive criteria, report.',
    aliases: ['lake louise', 'lake louise criteria', 'llc', 'myocardial inflammation', 'myocarditis cmr', 'myocarditis mri', 'myocardits'],
    url: 'https://dfergs93.github.io/cardiac/myocarditis/',
  },
  {
    id: 'hypertrophic-cardiomyopathy',
    title: 'Hypertrophic cardiomyopathy', // a new topic page (stage 3, plan 1g)
    area: 'cardiac',
    version: 'AHA/ACC 2024',
    calculator: false,
    summary: 'HCM on CMR: wall-thickness criteria, extensive LGE (≥ 15% of LV mass), apical aneurysm, LVOT obstruction.',
    aliases: ['hcm', 'hocm', 'hypertrophic obstructive cardiomyopathy', 'asymmetric septal hypertrophy', 'lvot obstruction', 'lvoto', 'sam', 'systolic anterior motion', 'apical aneurysm', 'hypertrophic cardiomyopthy'],
    url: 'https://dfergs93.github.io/cardiac/hypertrophic-cardiomyopathy/',
  },
  {
    id: 'cardiac-amyloidosis',
    title: 'Cardiac amyloidosis', // a new topic page (stage 3, plan 1g)
    area: 'cardiac',
    version: 'Multisociety imaging consensus 2021',
    calculator: false,
    summary: 'CMR of cardiac amyloidosis: typical findings and thresholds, reporting categories, next tests for AL and ATTR.',
    aliases: ['amyloid', 'amyloidosis', 'attr', 'transthyretin', 'al amyloid', 'light chain amyloidosis', 'cardiac amyloid', 'pyp', 'infiltrative cardiomyopathy', 'restrictive cardiomyopathy'],
    url: 'https://dfergs93.github.io/cardiac/cardiac-amyloidosis/',
  },
  {
    id: 'cardiac-iron-overload',
    title: 'Cardiac iron overload', // a new topic page (stage 3, plan 1g)
    area: 'cardiac',
    version: 'SCMR/EACVI 2017 · T2* at 1.5 T',
    calculator: false,
    summary: 'Myocardial T2* at 1.5 T for cardiac iron: risk bands, what they predict, acquisition and septal measurement.',
    aliases: ['iron overload', 't2*', 't2 star', 't2star', 'thalassemia', 'thalassaemia', 'siderosis', 'siderotic cardiomyopathy', 'myocardial iron', 'hemochromatosis'],
    url: 'https://dfergs93.github.io/cardiac/cardiac-iron-overload/',
  },
  {
    id: 'cardiac-sarcoidosis',
    title: 'Cardiac sarcoidosis', // new in stage 3 (plan 2c)
    area: 'cardiac',
    version: 'AHA 2024',
    calculator: false,
    summary: 'CMR in cardiac sarcoidosis: LGE patterns, edema, likelihood categories and when FDG-PET follows.',
    aliases: ['sarcoid', 'sarcoidosis', 'cardiac sarcoid', 'sarcoid heart', 'sarcoidosis cmr', 'sarcoidosis mri', 'sarcoid pet', 'fdg pet sarcoid', 'granulomatous myocarditis', 'sarcoidoisis'],
    url: 'https://dfergs93.github.io/cardiac/cardiac-sarcoidosis/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'cmr-congenital-4d-flow',
    title: 'Congenital heart disease CMR', // retitled for the topic (stage 3, plan 1h)
    area: 'congenital', // the layout's area (stage 3, plan 1h)
    version: 'SCMR 2013 protocols · 2024 reporting',
    calculator: false,
    summary: 'SCMR congenital CMR: protocol and flow planes by lesion, sedation, segmental report with normal wording',
    aliases: ['congenital protocol', 'chd', 'qp qs', 'phase contrast', 'shunt', 'cmr protocol', 'segmental analysis', 'situs', 'congenital mri', 'fontan mri', 'tetralogy mri'],
    url: 'https://dfergs93.github.io/cardiac/cmr-congenital-4d-flow/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'cmr-stress-perfusion',
    title: 'Stress perfusion CMR', // retitled for the topic (stage 3, plan 1f)
    area: 'cardiac',
    version: 'SCMR 2020',
    calculator: false,
    summary: 'Vasodilator stress perfusion CMR: agents and their safety, preparation, protocol, reading and reporting.',
    aliases: ['stress', 'perfusion', 'adenosine', 'regadenoson', 'ischemia', 'cmr protocol', 'stress cmr', 'stress mri', 'lexiscan', 'adenoscan', 'dobutamine', 'myocardial perfusion'],
    url: 'https://dfergs93.github.io/cardiac/cmr-stress-perfusion/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'cardiac-ct-ccta',
    title: 'Coronary CT angiography', // retitled/pointed at the topic page (stage 3, plan 1e)
    area: 'cardiac',
    version: 'CAR/CSTR 2024 · CAD-RADS 2.0',
    calculator: false,
    summary: 'CAD-RADS 2.0 categories, plaque burden and modifiers; stable and acute chest pain; reporting and technique.',
    aliases: ['ccta', 'cad-rads', 'cadrads', 'coronary', 'coronary cta', 'coronary artery disease', 'cardiac ct', 'coronary ct angiography', 'ctca', 'plaque burden', 'high-risk plaque'],
    url: 'https://dfergs93.github.io/cardiac/cardiac-ct-ccta/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'laao-ct',
    title: 'LAAO planning CT', // retitled/pointed at the topic page (stage 3, plan 1e)
    area: 'cardiac',
    version: 'Korsholm 2020',
    calculator: false,
    summary: 'Ostium and landing-zone measurements, delayed-phase thrombus check, protocol and report before LAA occlusion.',
    aliases: ['laa', 'left atrial appendage', 'appendage occlusion', 'watchman', 'device planning', 'laac', 'appendage closure', 'amulet', 'laa thrombus'],
    url: 'https://dfergs93.github.io/cardiac/laao-ct/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'laao-follow-up-ct',
    title: 'CT after LAAO', // new in stage 3 (plan 2c)
    area: 'cardiac',
    version: 'Korsholm 2024',
    calculator: false,
    summary: 'CT after LAA occlusion: device position, peri-device leak, HAT grades for device-related thrombus.',
    aliases: ['laao follow-up ct', 'post-laao ct', 'left atrial appendage occlusion follow-up', 'watchman ct', 'amulet ct', 'peri-device leak', 'pdl', 'device-related thrombus', 'drt', 'hypoattenuated thickening'],
    url: 'https://dfergs93.github.io/cardiac/laao-follow-up-ct/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'tavr-ct',
    title: 'TAVR planning CT', // retitled/pointed at the topic page (stage 3, plan 1e)
    area: 'cardiac',
    version: 'SCCT 2019 · CAR/CSTR 2024 part 2',
    calculator: false,
    summary: 'Annulus, aortic root, landing-zone calcium, coronary occlusion risk and access on CT before TAVI/TAVR.',
    aliases: ['tavi', 'aortic annulus', 'transcatheter aortic valve', 'device planning', 'structural heart', 'tavr', 'valve-in-valve', 'coronary height', 'landing zone calcium'],
    url: 'https://dfergs93.github.io/cardiac/tavr-ct/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'tmvr-ct',
    title: 'TMVR planning CT', // retitled/pointed at the topic page (stage 3, plan 1e)
    area: 'cardiac',
    version: 'ESCR/NASCI 2026',
    calculator: false,
    summary: 'D-shaped mitral annulus, neo-LVOT and LVOT obstruction risk, and transseptal access before TMVR.',
    aliases: ['neo-lvot', 'neolvot', 'mitral annulus', 'transcatheter mitral valve', 'device planning', 'tmvr', 'lampoon', 'valve-in-mac', 'mitral annular calcification', 'skirt neo-lvot'],
    url: 'https://dfergs93.github.io/cardiac/tmvr-ct/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'ttvr-ct',
    title: 'TTVR planning CT', // retitled/pointed at the topic page (stage 3, plan 1e)
    area: 'cardiac',
    version: 'Hausleiter 2025',
    calculator: false,
    summary: 'Tricuspid annulus in systole and diastole, nearby structures, access and right-heart CT protocol before TTVR.',
    aliases: ['ttvi', 'tricuspid annulus', 'transcatheter tricuspid valve', 'device planning', 'evoque', 'caval valve', 'coaptation gap'],
    url: 'https://dfergs93.github.io/cardiac/ttvr-ct/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'tpvr-ct',
    title: 'Transcatheter pulmonary valve planning CT', // new in stage 3 (plan 3a)
    area: 'cardiac',
    version: 'SCCT/CHSS/SCAI 2023',
    calculator: false,
    summary: 'CT before transcatheter pulmonary valve replacement: scan, RVOT landing zone, coronary compression, report.',
    aliases: ['tpvr ct', 'tpvi', 'ppvi', 'transcatheter pulmonary valve', 'pulmonary valve replacement ct', 'rvot ct', 'rvot landing zone', 'coronary compression', 'melody valve', 'harmony valve', 'alterra', 'conduit ct'],
    url: 'https://dfergs93.github.io/cardiac/tpvr-ct/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'ct-after-transcatheter-valves',
    title: 'CT after transcatheter valve replacement', // new in stage 3 (plan 1e)
    area: 'cardiac',
    version: 'SCCT 2019/2025',
    calculator: false,
    summary: 'Leaflet thickening (HALT) and leaflet motion on CT after TAVR: when to scan, how, and the 4-tier HALT grade.',
    aliases: ['halt', 'hypoattenuated leaflet thickening', 'leaflet thrombosis', 'valve thrombosis', 'post tavr ct', 'post tavi ct', 'relm'],
    url: 'https://dfergs93.github.io/cardiac/ct-after-transcatheter-valves/', // the rebuilt topic page (stage 3)
  },

  // Congenital heart
  {
    id: 'chd-overview',
    title: 'Adult congenital heart disease: overview', // retitled/pointed at the topic page (stage 3, plan 2c)
    area: 'congenital',
    version: 'ACC/AHA 2025 · CAR/CSTR 2024',
    calculator: false,
    summary: "Which test in adult congenital heart disease (echo, CMR or CT), with ACC/AHA 2025's imaging advice by lesion.",
    aliases: ['chd', 'congenital', 'achd', 'adult congenital heart disease', 'which test', 'congenital imaging', 'achd imaging', 'congenital ct', 'congenital mri'],
    url: 'https://dfergs93.github.io/cardiac/chd-overview/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'anomalous-pulmonary-veins',
    title: 'Anomalous pulmonary venous connections', // new in stage 3 (plan 2c)
    area: 'congenital',
    version: 'ACC/AHA 2025',
    calculator: false,
    summary: 'PAPVC and scimitar vein: connections, repair criteria, CMR as the test, follow-up and the CMR report.',
    aliases: ['papvc', 'papvr', 'apvc', 'partial anomalous pulmonary venous return', 'partial anomalous pulmonary venous connection', 'anomalous pulmonary vein', 'scimitar', 'scimitar syndrome', 'warden procedure'],
    url: 'https://dfergs93.github.io/cardiac/anomalous-pulmonary-veins/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'asd',
    title: 'Atrial septal defect',
    area: 'congenital',
    version: 'ACC/AHA 2025',
    calculator: false,
    summary: 'ASD types, closure criteria, rims and balloon sizing, TTE after device closure, CMR reporting and technique.',
    aliases: ['asd', 'secundum', 'sinus venosus', 'atrial shunt', 'atrial septal defect', 'primum', 'unroofed coronary sinus', 'asd closure', 'device closure', 'paradoxical embolism'],
    url: 'https://dfergs93.github.io/cardiac/asd/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'avsd',
    title: 'Atrioventricular septal defect',
    area: 'congenital',
    version: 'ACC/AHA 2025',
    calculator: false,
    summary: 'AVSD forms, closure and left AV valve surgery lines, follow-up, and what CMR measures and reports.',
    aliases: ['avsd', 'av canal', 'atrioventricular canal', 'endocardial cushion defect', 'atrioventricular septal defect', 'primum asd', 'ostium primum', 'partial avsd', 'complete avsd', 'transitional avsd', 'intermediate avsd', 'common av valve', 'left av valve cleft', 'gooseneck', 'rastelli'],
    url: 'https://dfergs93.github.io/cardiac/avsd/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'shunt-closure',
    title: 'Shunt closure and pulmonary hypertension', // a new topic page (stage 3, plan 1h)
    area: 'congenital',
    version: 'ACC/AHA 2025',
    calculator: false,
    summary: 'Checking for PAH and PVR limits on closing an ASD, VSD or AVSD, with classes; Eisenmenger syndrome.',
    aliases: ['eisenmenger', 'eisenmenger syndrome', 'pah', 'pulmonary arterial hypertension', 'pvr', 'pulmonary vascular resistance', 'wood units', 'treat and repair', 'fenestrated closure', 'shunt closure', 'operability'],
    url: 'https://dfergs93.github.io/cardiac/shunt-closure/',
  },
  {
    id: 'cctga',
    title: 'Congenitally corrected TGA',
    area: 'congenital',
    version: 'ACC/AHA 2025',
    calculator: false,
    summary: 'Systemic tricuspid valve replacement, heart block and pacing, CMR every 1–5 years, and the segmental report.',
    aliases: ['cctga', 'l-tga', 'ltga', 'corrected transposition', 'congenitally corrected transposition', 'congenitally corrected transposition of the great arteries', 'l-transposition', 'ventricular inversion', 'double discordance', 'systemic right ventricle', 'systemic rv', 'systemic tricuspid regurgitation'],
    url: 'https://dfergs93.github.io/cardiac/cctga/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'coarctation',
    title: 'Coarctation of the aorta',
    area: 'congenital',
    version: 'ACC/AHA 2025',
    calculator: false,
    summary: 'Significance by Table 25, repair, blood pressure, imaging intervals, CMR measurement and reporting.',
    aliases: ['coa', 'coarc', 'aortic coarctation', 'isthmus', 'coarctation', 'coarctation of the aorta', 'isthmus ratio', 'recoarctation', 're-coarctation', 'coarctation stent'],
    url: 'https://dfergs93.github.io/cardiac/coarctation/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'dorv',
    title: 'Double-outlet right ventricle',
    area: 'congenital',
    version: 'ACC/AHA 2025',
    calculator: false,
    summary: 'DORV types and repairs, whose criteria apply after each repair, conduit and baffle rules, and CMR.',
    aliases: ['dorv', 'double outlet right ventricle', 'double-outlet right ventricle', 'taussig-bing', 'taussig bing', 'intraventricular tunnel', 'lv to aorta baffle', 'rev procedure', 'nikaidoh', 'remote vsd', 'noncommitted vsd'],
    url: 'https://dfergs93.github.io/cardiac/dorv/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'ebstein',
    title: 'Ebstein anomaly',
    area: 'congenital',
    version: 'ACC/AHA 2025',
    calculator: false,
    summary: 'Surgery from at least moderate TR, EP study, ablation, CMR intervals, functional RV volumes and CMR reporting.',
    aliases: ['ebsteins', 'tricuspid displacement', 'atrialized rv', 'ebstein anomaly', "ebstein's anomaly", 'cone procedure', 'atrialized right ventricle', 'functional right ventricle', 'wpw'],
    url: 'https://dfergs93.github.io/cardiac/ebstein/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'fontan',
    title: 'Fontan circulation',
    area: 'congenital',
    version: 'ACC/AHA 2025',
    calculator: false,
    summary: 'Fontan anticoagulation, surveillance, single-ventricle flows, branch PA split, CMR reporting, CT for thrombus.',
    aliases: ['tcpc', 'single ventricle', 'cavopulmonary', 'glenn', 'fontan', 'fald', 'fontan-associated liver disease', 'fenestration', 'lateral tunnel', 'extracardiac conduit', 'atriopulmonary', 'protein-losing enteropathy', 'hemi-fontan'],
    url: 'https://dfergs93.github.io/cardiac/fontan/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'tga',
    title: 'Transposition of the great arteries',
    area: 'congenital',
    version: 'ACC/AHA 2025',
    calculator: false,
    summary: 'D-TGA after atrial switch, arterial switch or Rastelli: intervention criteria, CMR intervals and reporting.',
    aliases: ['d-tga', 'dtga', 'transposition', 'arterial switch', 'jatene', 'mustard', 'senning', 'rastelli', 'baffle leak', 'lecompte', 'neo-aortic root'],
    url: 'https://dfergs93.github.io/cardiac/tga/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'tof',
    title: 'Tetralogy of Fallot',
    area: 'congenital',
    version: 'ACC/AHA 2025',
    calculator: false,
    summary: 'Repaired TOF: PR grades, pulmonary valve replacement criteria, VT risk, CMR intervals and reporting.',
    aliases: ['tof', 'tetralogy', 'fallot', 'rvot', 'repaired tetralogy', 'rtof', 'pulmonary regurgitation', 'pulmonary valve replacement', 'transannular patch'],
    url: 'https://dfergs93.github.io/cardiac/tof/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'vsd',
    title: 'Ventricular septal defect',
    area: 'congenital',
    version: 'ACC/AHA 2025',
    calculator: false,
    summary: 'VSD types, closure at Qp:Qs ≥ 1.5 with LV dilatation and PVR ≤ 2 WU, and what CMR measures and reports.',
    aliases: ['vsd', 'perimembranous', 'muscular vsd', 'ventricular shunt', 'ventricular septal defect', 'perimembranous vsd', 'outlet vsd', 'supracristal vsd', 'doubly committed juxta-arterial', 'inlet vsd', 'restrictive vsd', 'vsd closure'],
    url: 'https://dfergs93.github.io/cardiac/vsd/', // the rebuilt topic page (stage 3)
  },

  // Abdomen
  {
    id: 'adrenal',
    title: 'Incidental adrenal mass', // retitled for the topic (stage 3, plan 1a-ii)
    area: 'abdomen',
    version: 'ACR 2017',
    calculator: true, // the ACR 2017 flowchart (shared/calculators/adrenal.ts)
    summary: 'ACR 2017 workup of incidental adrenal masses in adults: flowchart with washout, and where CUA 2023 differs.',
    aliases: ['adrenal', 'adrenal mass', 'incidentaloma', 'washout', 'nodule', 'adrenal nodule', 'adrenal incidentaloma', 'incidental adrenal mass', 'adrenal washout', 'absolute washout', 'relative washout', 'apw', 'rpw', 'adrenal adenoma', 'myelolipoma', 'adrenal ct'],
    url: 'https://dfergs93.github.io/guidelines/adrenal/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'li-rads',
    title: 'LI-RADS',
    area: 'abdomen',
    version: 'v2018 · treatment response v2024',
    calculator: true, // the CT/MRI v2018 diagnostic table (shared/calculators/li-rads.ts)
    summary: 'CT/MRI categories for liver observations in patients at high risk of HCC, and treatment response.',
    aliases: ['lirads', 'hcc', 'hepatocellular carcinoma', 'liver lesion', 'liver', 'cirrhosis', 'lr-5', 'lr-tr', 'treatment response', 'aphe', 'washout'],
    url: 'https://dfergs93.github.io/guidelines/li-rads/', // the rebuilt topic page (stage 3)
  },

  // GU & pelvis
  {
    id: 'bosniak',
    title: 'Cystic renal masses', // retitled for the topic (stage 3, plan 1a-ii)
    area: 'gu-pelvis',
    version: 'v2019',
    calculator: true, // the v2019 classes as a flowchart (shared/calculators/bosniak.ts)
    summary: 'Bosniak v2019 classes of cystic renal masses on CT and MRI, worked as a flowchart, with management by class.',
    aliases: ['kidney cyst', 'renal cyst', 'cystic renal mass', 'complex cyst', 'bosniak', 'bosniak 2019', 'bosniak classification', 'bosnaik', 'iif', 'complex renal cyst'],
    url: 'https://dfergs93.github.io/guidelines/bosniak/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'renal-mass',
    title: 'Incidental renal mass', // new in stage 3 (plan 1a-ii): CAR 2019, replacing two old pages
    area: 'gu-pelvis',
    version: 'CAR 2019',
    calculator: false,
    summary: 'Workup of incidental renal masses in adults by CAR 2019: solid, too small to characterize, fat-containing.',
    aliases: ['renal mass', 'kidney mass', 'renal lesion', 'kidney lesion', 'incidental renal mass', 'angiomyolipoma', 'aml', 'solid renal mass', 'renal incidentaloma'],
    url: 'https://dfergs93.github.io/guidelines/renal-mass/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'o-rads',
    title: 'Ovaries and adnexa', // new in stage 3 (plan 1c)
    area: 'gu-pelvis',
    version: 'US v2022 · MRI 2024',
    calculator: false,
    summary: 'O-RADS US v2022 and MRI risk categories for adnexal lesions, with management by score, size and menopause.', // 106 chars
    aliases: ['O-RADS', 'ORADS', 'ovary', 'ovarian cyst', 'ovarian mass', 'adnexal mass', 'adnexal cyst', 'adnexal lesion', 'dermoid', 'endometrioma', 'hemorrhagic cyst', 'hydrosalpinx', 'paraovarian cyst'],
    url: 'https://dfergs93.github.io/guidelines/o-rads/',
  },

  {
    id: 'pi-rads',
    title: 'Prostate MRI (PI-RADS)', // retitled for the topic (stage 3, plan 1b)
    area: 'gu-pelvis',
    version: 'v2.1 · CAR prostate MRI 2022',
    calculator: true, // the v2.1 zone tables (shared/calculators/pi-rads.ts)
    summary: 'PI-RADS v2.1 categories by zone, worked on its own tables, with CAR\'s technique and reporting.',
    aliases: ['pirads', 'prostate', 'prostate mri', 'prostate cancer', 'pi rads', 'pirads 2.1', 'psa density', 'psad', 'mpmri', 'bpmri', 'prostate cancer mri'],
    url: 'https://dfergs93.github.io/guidelines/pi-rads/', // the rebuilt topic page (stage 3)
  },

  // Obstetrics
  {
    id: 'obstetric-ultrasound',
    title: 'Obstetric ultrasound findings', // new in stage 3 (plan 1c)
    area: 'obstetrics',
    version: 'PSBC November 2025 v.2',
    calculator: false,
    summary: 'What to do about obstetric ultrasound findings: who to tell, when to rescan, where to refer (PSBC 2025).', // 104 chars
    aliases: ['ob ultrasound', 'obstetric', 'pregnancy ultrasound', 'psbc', 'early pregnancy loss', 'miscarriage', 'nuchal translucency', 'soft markers', 'polyhydramnios', 'oligohydramnios', 'placenta previa', 'cervical length', 'twins'],
    url: 'https://dfergs93.github.io/guidelines/obstetric-ultrasound/',
  },

  // Head & neck · Neuro
  {
    id: 'ti-rads',
    title: 'Thyroid nodules', // retitled for the topic (stage 3, plan 1b)
    area: 'head-neck-neuro',
    version: 'ACR 2017',
    calculator: true, // ACR TI-RADS points and levels (shared/calculators/ti-rads.ts), several echogenic foci at once
    summary: 'Scores thyroid nodules on ultrasound (ACR TI-RADS 2017, adults): level by points, FNA or follow-up by size.',
    aliases: ['tirads', 'thyroid', 'thyroid nodule', 'nodule', 'fna', 'ti-rads', 'acr ti-rads', 'tirad', 'thyroid ultrasound', 'thyroid us', 'thyroid fna', 'thyroid biopsy', 'spongiform', 'taller-than-wide', 'punctate echogenic foci', 'tr3', 'tr4', 'tr5'],
    url: 'https://dfergs93.github.io/guidelines/ti-rads/', // the rebuilt topic page (stage 3)
  },

  // Breast
  {
    id: 'bi-rads',
    title: 'BI-RADS',
    area: 'breast',
    version: '5th ed.',
    calculator: false,
    summary: 'Assessment categories and descriptor lexicon for mammography, breast ultrasound and MRI.',
    aliases: ['birads', 'breast', 'mammogram', 'mammography', 'breast mri', 'breast ultrasound'],
    url: `${G}breast/bi_rads/`,
  },
  {
    id: 'breast-biopsy',
    title: 'Breast biopsy: rad-path correlation and follow-up', // new in stage 3 (plan 1b)
    area: 'breast',
    version: 'CAR 2026',
    calculator: false,
    summary: 'Rad-path concordance after breast biopsy and follow-up by result, from CAR 2026 (part V).',
    aliases: ['breast biopsy', 'rad path', 'rad-path correlation', 'radiologic pathologic correlation', 'concordance', 'discordant biopsy', 'high-risk breast lesion', 'core biopsy'],
    url: 'https://dfergs93.github.io/guidelines/breast-biopsy/', // the rebuilt topic page (stage 3)
  },
  {
    id: 'breast-screening',
    title: 'Breast cancer screening', // new in stage 3 (plan 2b)
    area: 'breast',
    version: 'BC Cancer May 2026',
    calculator: false,
    summary: "Who has screening mammograms in BC, from what age and how often, by risk; CAR's MRI and density advice.",
    aliases: ['breast screening', 'screening mammogram', 'mammography screening', 'mamogram', 'breast density', 'dense breasts', 'high risk breast mri', 'brca screening', 'supplemental screening'],
    url: 'https://dfergs93.github.io/guidelines/breast-screening/', // the rebuilt topic page (stage 3)
  },

  // Vascular
  {
    id: 'thoracic-aortic-aneurysm',
    title: 'Thoracic aorta', // new in stage 3 (plan 2b)
    area: 'vascular',
    version: 'ACC/AHA 2022',
    calculator: false,
    summary: 'Measuring the thoracic aorta on CT and MRI, surgical thresholds by cause and segment, and surveillance.',
    aliases: ['taa', 'thoracic aortic aneurysm', 'ascending aortic aneurysm', 'ascending aorta', 'aortic root', 'aortic root dilation', 'dilated aorta', 'aortic dilatation', 'aortic ectasia', 'aortopathy', 'bicuspid aortopathy', 'aortic size index', 'thoracoabdominal aneurysm', 'taaa', 'tevar surveillance', 'marfan aorta', 'loeys-dietz'],
    url: 'https://dfergs93.github.io/guidelines/thoracic-aortic-aneurysm/', // the rebuilt topic page (stage 3)
  },

  // Contrast
  {
    id: 'contrast-safety',
    title: 'Contrast safety',
    area: 'contrast',
    version: '2023',
    calculator: false,
    summary: 'Contrast reactions and treatment, premedication, renal function, metformin and gadolinium safety.',
    aliases: ['contrast', 'contrast reaction', 'premedication', 'allergy', 'egfr', 'metformin', 'gadolinium', 'iodinated contrast'],
    url: `${G}contrast/contrast_safety/`,
  },
] satisfies Resource[];
