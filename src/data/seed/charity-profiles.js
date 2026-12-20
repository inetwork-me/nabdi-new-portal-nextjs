// Approved charity profiles (Wave 3, A 2:4 Wasl tabs 36:9985 / 36:10607 / 36:11288; WAVE3_MAP §5) — keyed by charity
// id, merged into data.charities by seed/index.js as ONE key: `profile`.
// Wasl (CHR-0007) is word for word from Figma. Every other approved or suspended charity gets the same shape, generated
// here from its list row (city, active cases, approved since): all fictional (contact names, phones, emails, cases,
// beneficiary numbers). Beneficiaries are numbers only, never names.
// Shape (read with profileOf() in src/lib/domain/charities.js):
//   shortName {ar,en} («جمعية وصل» / "Wasl", as the confirm and toasts write it)
//   contact { name, mobile, email, location } · stats { inTreatment, completed, completedSince, paidToProviders, paidDelta (%) }
//   cases [{ id, title, beneficiary (number), provider, city, on, status: held | inTreatment | waitingOffers | completed, amount }]
//   settingsLog [{ id, key: commission | hold | caseLimit, from, to, appliesFrom, reason, by { id, name }, at, auditId }]
// Wasl's drawn case dates (12–15 Rajab 1448) fall after demo today (8 Rajab): they read as planned treatment dates.
import { tx, hd, at, M, sr } from './h'
import { charities } from './charities'

const R = M.rajab
const J2 = M.jumada2

const REEM = { id: 'AD-01', name: tx('ريم الحربي', 'Reem Al-Harbi') }
const SARA = { id: 'AD-07', name: tx('سارة العنزي', 'Sara Al-Anazi') }

/* ------------------------------------------------------------------ providers named on case rows (fictional) */

const PV = {
  taibaSpecialist: tx('مستشفى طيبة التخصصي', 'Taiba Specialist Hospital'),
  shifaKidney: tx('مركز الشفاء للكلى', 'Al-Shifa Kidney Centre'),
  samaa: tx('عيادات سمع الطبية', 'Samaa Medical Clinics'),
  eye: tx('مستشفى العيون التخصصي', 'Specialist Eye Hospital'),
  rawa: tx('مستشفى رواء التخصصي', 'Rawa Specialist Hospital'),
  najd: tx('عيادات نجد سمايل', 'Najd Smile Clinics'),
  riaya: tx('مركز رعاية الأولى', 'Riaya Al-Oula Centre'),
  hayat: tx('مستشفى الحياة الأهلي', 'Al Hayat Private Hospital'),
  amal: tx('مركز الأمل للعلاج الطبيعي', 'Al Amal Physiotherapy Centre'),
  noor: tx('مختبرات النور الطبية', 'Al Noor Medical Labs'),
}

const caseRow = (id, title, beneficiary, provider, city, on, status, riyals) => ({ id, title, beneficiary, provider, city, on, status, amount: sr(riyals) })

/* ------------------------------------------------------------------ Wasl (drawn, A 36:9985 … 36:11288) */

const WASL_CASES = [
  // Drawn (A 36:10876), in the drawn order.
  caseRow('CH-0318', tx('عملية قسطرة قلبية', 'Cardiac catheterisation'), 4471, PV.taibaSpecialist, 'riyadh', hd(R, 12), 'held', 48500),
  caseRow('CH-0321', tx('جلسات غسيل كلى · 3 أشهر', 'Dialysis sessions · 3 months'), 4502, PV.shifaKidney, 'riyadh', hd(R, 14), 'inTreatment', 36000),
  caseRow('CH-0322', tx('سماعات طبية لطفل', 'Hearing aids for a child'), 4519, PV.samaa, 'riyadh', hd(R, 15), 'waitingOffers', 9800),
  caseRow('CH-0309', tx('عملية إزالة المياه البيضاء', 'Cataract surgery'), 4388, PV.eye, 'riyadh', hd(R, 2), 'completed', 7200),
  // Fictional rows behind «اعرض 14 حالة زيادة» (14 active + 4 completed = the drawn «18 حالة»).
  caseRow('CH-0316', tx('تركيب دعامة شريان', 'Coronary stent'), 4466, PV.taibaSpecialist, 'riyadh', hd(R, 10), 'held', 42000),
  caseRow('CH-0314', tx('جلسات علاج طبيعي بعد جلطة', 'Physiotherapy after a stroke'), 4450, PV.amal, 'riyadh', hd(R, 9), 'inTreatment', 12600),
  caseRow('CH-0312', tx('عملية استبدال مفصل الركبة', 'Knee replacement'), 4432, PV.hayat, 'riyadh', hd(R, 6), 'held', 46000),
  caseRow('CH-0311', tx('تقويم أسنان لطفلة', 'Braces for a girl'), 4425, PV.najd, 'riyadh', hd(R, 5), 'waitingOffers', 8400),
  caseRow('CH-0310', tx('زيارات تمريض منزلية · شهرين', 'Home nursing visits · 2 months'), 4419, PV.riaya, 'riyadh', hd(R, 4), 'waitingOffers', 9000),
  caseRow('CH-0307', tx('تحاليل ما قبل زراعة كلى', 'Pre-transplant kidney tests'), 4371, PV.noor, 'riyadh', hd(R, 3), 'waitingOffers', 5600),
  caseRow('CH-0305', tx('عملية فتق', 'Hernia repair'), 4362, PV.rawa, 'riyadh', hd(R, 2), 'waitingOffers', 14500),
  caseRow('CH-0303', tx('جلسات غسيل كلى · شهر', 'Dialysis sessions · 1 month'), 4340, PV.shifaKidney, 'riyadh', hd(R, 1), 'waitingOffers', 12000),
  caseRow('CH-0301', tx('نظارة طبية وفحص نظر لطفل', 'Glasses and eye test for a child'), 4333, PV.eye, 'riyadh', hd(J2, 29), 'waitingOffers', 1200),
  caseRow('CH-0298', tx('عملية لوز ولحمية', 'Tonsils and adenoids surgery'), 4310, PV.rawa, 'riyadh', hd(J2, 27), 'waitingOffers', 9500),
  caseRow('CH-0296', tx('كرسي متحرك كهربائي', 'Powered wheelchair'), 4302, PV.amal, 'riyadh', hd(J2, 25), 'waitingOffers', 18000),
  caseRow('CH-0293', tx('حشوات وعلاج عصب', 'Fillings and a root canal'), 4288, PV.najd, 'riyadh', hd(J2, 20), 'completed', 3800),
  caseRow('CH-0290', tx('سماعة طبية لكبير سن', 'Hearing aid for an older patient'), 4275, PV.samaa, 'riyadh', hd(J2, 16), 'completed', 6400),
  caseRow('CH-0287', tx('أشعة رنين مغناطيسي', 'MRI scan'), 4260, PV.hayat, 'riyadh', hd(J2, 12), 'completed', 2900),
]

const WASL = {
  shortName: tx('جمعية وصل', 'Wasl'),
  contact: { name: tx('عبدالله السبيعي', 'Abdullah Al-Subaie'), mobile: '0553 118 640', email: 'cases@wasl.org.sa', location: tx('الرياض، حي العليا', 'Al Olaya, Riyadh') },
  stats: { inTreatment: 5, completed: 96, completedSince: hd(M.safar, 1, 1447), paidToProviders: sr(1842000), paidDelta: 12 },
  cases: WASL_CASES,
  // Drawn change log (A 36:11557; layer names LOG-2291 / LOG-1874, not shown on screen).
  settingsLog: [
    { id: 'LOG-2291', key: 'caseLimit', from: sr(30000), to: sr(50000), appliesFrom: hd(J2, 1), reason: null, by: REEM, at: at(hd(M.jumada1, 24), '10:15'), auditId: null },
    { id: 'LOG-1874', key: 'hold', from: false, to: true, appliesFrom: hd(M.safar, 3, 1447), reason: null, by: SARA, at: at(hd(M.safar, 3, 1447), '09:40'), auditId: null },
  ],
}

/* ------------------------------------------------------------------ the others (generated, fictional) */

const CONTACTS = {
  'CHR-0012': { name: tx('مها الزهراني', 'Maha Al-Zahrani'), mobile: '0554 302 118', email: 'cases@inaya.org.sa', location: tx('جدة، حي الصفا', 'Al Safa, Jeddah'), short: tx('جمعية عناية', 'Inaya') },
  'CHR-0015': { name: tx('ماجد الدوسري', 'Majed Al-Dosari'), mobile: '0556 811 402', email: 'info@shifa-support.org.sa', location: tx('الدمام، حي الفيصلية', 'Al Faisaliyah, Dammam'), short: tx('جمعية شفاء', 'Shifa') },
  'CHR-0019': { name: tx('خالد الجهني', 'Khalid Al-Juhani'), mobile: '0550 274 913', email: 'cases@ihsan-health.org.sa', location: tx('المدينة المنورة، حي قباء', 'Quba, Madinah'), short: tx('جمعية إحسان', 'Ihsan') },
  'CHR-0024': { name: tx('نوف القحطاني', 'Nouf Al-Qahtani'), mobile: '0558 640 225', email: 'care@aman-kidney.org.sa', location: tx('الرياض، حي الملز', 'Al Malaz, Riyadh'), short: tx('جمعية أمان', 'Aman') },
  'CHR-0010': { name: tx('فيصل الشمري', 'Faisal Al-Shammari'), mobile: '0559 410 386', email: 'info@namaa-health.org.sa', location: tx('حائل، حي المنتزه', 'Al Muntazah, Hail'), short: tx('جمعية نماء', 'Namaa') },
}

/** Case templates for generated charities (title, provider, riyals). */
const TEMPLATES = [
  [tx('جلسات غسيل كلى · شهر', 'Dialysis sessions · 1 month'), PV.shifaKidney, 12000],
  [tx('عملية إزالة المياه البيضاء', 'Cataract surgery'), PV.eye, 7200],
  [tx('جلسات علاج طبيعي', 'Physiotherapy sessions'), PV.amal, 6300],
  [tx('عملية فتق', 'Hernia repair'), PV.rawa, 14500],
  [tx('تقويم أسنان', 'Braces'), PV.najd, 8400],
  [tx('زيارات تمريض منزلية · شهر', 'Home nursing visits · 1 month'), PV.riaya, 4500],
  [tx('سماعات طبية لطفل', 'Hearing aids for a child'), PV.samaa, 9800],
  [tx('أشعة رنين مغناطيسي', 'MRI scan'), PV.hayat, 2900],
  [tx('تحاليل شاملة قبل عملية', 'Pre-surgery tests'), PV.noor, 1800],
]
const ACTIVE_STATUSES = ['held', 'inTreatment', 'waitingOffers']

// The 18 extra approved rows (seed/charities.js, Wave 3): one fictional case desk each, built from the charity's id.
const CITY_AREA = {
  riyadh: tx('الرياض، حي النخيل', 'Al Nakheel, Riyadh'),
  jeddah: tx('جدة، حي الروضة', 'Al Rawdah, Jeddah'),
  makkah: tx('مكة المكرمة، حي العزيزية', 'Al Aziziyah, Makkah'),
  madinah: tx('المدينة المنورة، حي العزيزية', 'Al Aziziyah, Madinah'),
  dammam: tx('الدمام، حي الشاطئ', 'Al Shati, Dammam'),
  khobar: tx('الخبر، حي العقربية', 'Al Aqrabiyah, Khobar'),
  abha: tx('أبها، حي المنسك', 'Al Mansak, Abha'),
  taif: tx('الطائف، حي الشهداء', 'Al Shuhada, Taif'),
  hail: tx('حائل، حي المنتزه', 'Al Muntazah, Hail'),
}
const DESK = [
  tx('سعاد العمري', 'Suad Al-Omari'), tx('تركي الحربي', 'Turki Al-Harbi'), tx('هالة الشهري', 'Hala Al-Shehri'),
  tx('بندر العتيبي', 'Bandar Al-Otaibi'), tx('أمل الغامدي', 'Amal Al-Ghamdi'), tx('ياسر القرني', 'Yasser Al-Qarni'),
]
function deskFor(c) {
  const n = Number(c.id.slice(4))
  const short = tx(c.name.ar.split(' ').slice(0, 2).join(' '), c.name.en.split(' ')[0])
  return { name: DESK[n % DESK.length], mobile: `055${n % 10} ${String(300 + n * 7).padStart(3, '0')} ${String(100 + n * 13).slice(-3)}`, email: `cases@chr${String(n).padStart(4, '0')}.org.sa`, location: CITY_AREA[c.city] ?? CITY_AREA.riyadh, short }
}

/** Same shape as Wasl, from the row: `activeCases` open cases + 3 completed ones, ids in a range of their own. */
function generated(c, n) {
  const k = CONTACTS[c.id] ?? deskFor(c)
  const active = c.activeCases ?? 0
  const total = active + 3
  const base = 400 + n * 40 // CH-04xx, CH-05xx…: never clashes with Wasl's CH-0287…CH-0322
  const cases = Array.from({ length: total }, (_, i) => {
    const [title, provider, riyals] = TEMPLATES[(i + n) % TEMPLATES.length]
    const done = i >= active
    const on = done ? hd(J2, 24 - (i - active) * 4) : hd(R, 8 - (i % 7))
    return caseRow(`CH-0${base + total - i}`, title, 5000 + n * 120 + (total - i) * 7, provider, c.city, on, done ? 'completed' : ACTIVE_STATUSES[i % 3], riyals)
  })
  const inTreatment = cases.filter((x) => x.status === 'held' || x.status === 'inTreatment').length
  return {
    shortName: k?.short ?? c.name,
    contact: k ? { name: k.name, mobile: k.mobile, email: k.email, location: k.location } : null,
    stats: { inTreatment, completed: 18 + n * 11, completedSince: c.approvedOn, paidToProviders: sr(240000 + n * 96500), paidDelta: [8, 5, -3, 10, 0][n % 5] },
    cases,
    settingsLog: [{ id: `LOG-${1700 + n * 13}`, key: 'hold', from: false, to: true, appliesFrom: c.approvedOn, reason: null, by: SARA, at: at(c.approvedOn, '10:00'), auditId: null }],
  }
}

export const CHARITY_PROFILES = Object.fromEntries(
  charities
    .filter((c) => c.stage === 'approved' || c.stage === 'suspended')
    .map((c, i) => [c.id, { profile: c.id === 'CHR-0007' ? WASL : generated(c, i) }]),
)
