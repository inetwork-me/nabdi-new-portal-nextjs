// Active provider profiles (Wave 2, A 2:3 Taiba tabs 21:8011 / 22:8706 / 22:9327 / 21:8642; WAVE2_MAP §6) — keyed by
// provider id, merged into data.providers by seed/index.js as ONE key: `profile`.
// Taiba (PR-0009) is word for word from Figma. Every other active provider gets the same shape, generated here from its
// list row (type, city, branches, commission, active since) + its ST-1448-28 line in the Finance seed: all fictional
// (names, phones, emails, reviews). Figma vs Finance seed (WAVE2_MAP §10 #16–17): Taiba keeps the drawn weeks
// (ST-1448-27 = 1–7 Rajab, no VAT lines); generated providers follow the Finance seed weeks and the money rules
// (commission + fees with VAT).
// Shape (read with profileOf() in src/lib/domain/providers.js):
//   location {ar,en} · departments · doctors · accountManager {ar,en} · confirmedBookings
//   kpis { bookingsMonth, bookingsDelta (%), salesWeek (halalas), week { start, end }, rating, reviews, openComplaints,
//          oldestComplaintOn } · reviewStats { month, fourPlus (%), reported, replyRate (%) }
//   branches [{ key, name, desc, status: open | closed }] · contact { name, mobile, email } · activity [{ key, title, meta }]
//   reviews [{ id, who, bookingNo (digits of the BK- number; a number so it is text, not a seed link), comment, quoted, branch, on, status: published | reported, stars }]
//   settlements [{ id, start, end, sales, commission, fees, vat, refunds, net, transferOn, status: scheduled | paid }]
//   ibanLast4 · contract { no, template, startedOn, endsOn, autoRenew, signatory, reminderDays, files [{ key, name, meta }] }
//   commission { main, items { bookings | homeCare | lab | pharmacy: rate }, gatewayFee, history [{ id, kind: start |
//                change, item, from, to, appliesFrom, reason, note, by { id?, name, title }, at, auditId }] }
import { tx, hd, M, sr } from './h'
import { providers } from './providers'
import { settlements } from './finance'
import { addDays, toHijri, fromHijri } from '@/lib/dates'
import { formatAmount } from '@/lib/money'
import { providerStatement } from '@/lib/domain/settlement'

const R = M.rajab
const J2 = M.jumada2

/* ------------------------------------------------------------------ Taiba (drawn, A 21:8011 … 21:8642) */

const TAIBA = {
  location: tx('مكة المكرمة، العزيزية', 'Al Aziziyah, Makkah'),
  departments: 14,
  doctors: 86,
  accountManager: tx('سلطان العنزي', 'Sultan Al-Anazi'),
  confirmedBookings: 38, // Suspend dialog 25:11738
  kpis: {
    bookingsMonth: 1284,
    bookingsDelta: 8,
    salesWeek: sr(27840),
    week: { start: hd(R, 1), end: hd(R, 7) },
    rating: 4.6,
    reviews: 2318,
    openComplaints: 2,
    oldestComplaintOn: hd(R, 5),
  },
  reviewStats: { month: 214, fourPlus: 92, reported: 1, replyRate: 78 },
  branches: [
    { key: 'aziziyah', name: tx('فرع العزيزية · الرئيسي', 'Al Aziziyah · main'), desc: tx('7 أقسام · 41 طبيب · 24 ساعة', '7 departments · 41 doctors · 24 hours'), status: 'open' },
    { key: 'shawqiyah', name: tx('فرع الشوقية', 'Al Shawqiyah'), desc: tx('5 أقسام · 31 طبيب · 8 ص لين 12 ص', '5 departments · 31 doctors · 8 am to midnight'), status: 'open' },
    { key: 'naseem', name: tx('فرع النسيم', 'Al Naseem'), desc: tx('قسمين · 14 طبيب · مقفل للصيانة لين 12 رجب', '2 departments · 14 doctors · closed for maintenance until 12 Rajab'), status: 'closed' },
  ],
  contact: { name: tx('د. عبدالله بخاري', 'Dr. Abdullah Bukhari'), mobile: '0555 210 447', email: 'ops@taiba-hospital.sa' },
  activity: [
    { key: 'naseem', title: tx('قفل فرع النسيم مؤقتًا', 'Al Naseem branch closed temporarily'), meta: tx('6 رجب · من بوابة المزود', '6 Rajab · from the provider portal') },
    { key: 'st26', title: tx('حوّلنا تسوية ST-1448-26', 'Settlement ST-1448-26 paid'), meta: tx('4 رجب · 23,912 ر.س', '4 Rajab · SAR 23,912'), settlementId: 'ST-1448-26' },
    { key: 'doctors', title: tx('أضاف 3 أطباء', 'Added 3 doctors'), meta: tx('2 رجب · فرع الشوقية', '2 Rajab · Al Shawqiyah') },
  ],
  reviews: [
    { id: 'RV-9208', who: tx('ن. ع.', 'N. A.'), bookingNo: 48211, comment: tx('الدكتور شرح لي كل شي بهدوء، والانتظار ما طوّل.', 'The doctor explained everything calmly, and the wait was short.'), quoted: true, branch: tx('العزيزية', 'Al Aziziyah'), on: hd(R, 8), status: 'published', stars: 5 },
    { id: 'RV-9236', who: tx('س. ق.', 'S. Q.'), bookingNo: 48174, comment: tx('المواعيد مضبوطة بس المواقف زحمة.', 'Appointments on time, but parking is crowded.'), quoted: true, branch: tx('الشوقية', 'Al Shawqiyah'), on: hd(R, 7), status: 'published', stars: 4 },
    { id: 'RV-9261', who: tx('ف. م.', 'F. M.'), bookingNo: 48102, comment: tx('تعليق فيه رقم جوال ورابط', 'Comment with a phone number and a link'), quoted: false, branch: tx('العزيزية', 'Al Aziziyah'), on: hd(R, 6), status: 'reported', stars: 1 },
    { id: 'RV-9289', who: tx('ع. ح.', 'A. H.'), bookingNo: 48066, comment: tx('الاستقبال ممتاز والنتائج وصلتني على الجوال.', 'Great reception, and results reached my phone.'), quoted: true, branch: tx('الشوقية', 'Al Shawqiyah'), on: hd(R, 5), status: 'published', stars: 5 },
  ],
  // As drawn (22:9775): net = sales − 10% − 2.5%, no VAT lines (WAVE2_MAP §10 #16–17).
  settlements: [
    { id: 'ST-1448-27', start: hd(R, 1), end: hd(R, 7), sales: sr(27840), commission: sr(2784), fees: sr(696), vat: 0, refunds: 0, net: sr(24360), transferOn: hd(R, 11), status: 'scheduled' },
    { id: 'ST-1448-26', start: hd(J2, 23), end: hd(J2, 29), sales: sr(27328), commission: sr(2732.8), fees: sr(683.2), vat: 0, refunds: 0, net: sr(23912), transferOn: hd(R, 4), status: 'paid' },
    { id: 'ST-1448-25', start: hd(J2, 16), end: hd(J2, 22), sales: sr(25104), commission: sr(2510.4), fees: sr(627.6), vat: 0, refunds: 0, net: sr(21966), transferOn: hd(J2, 26), status: 'paid' },
    { id: 'ST-1448-24', start: hd(J2, 9), end: hd(J2, 15), sales: sr(26480), commission: sr(2648), fees: sr(662), vat: 0, refunds: 0, net: sr(23170), transferOn: hd(J2, 19), status: 'paid' },
  ],
  ibanLast4: '7720',
  contract: {
    no: 'NB-CT-1447-0021',
    template: tx('مستشفيات · الإصدار 4', 'Hospitals · v4'),
    startedOn: hd(M.muharram, 14, 1447),
    endsOn: hd(M.muharram, 13, 1449),
    autoRenew: true,
    signatory: tx('د. عبدالله بخاري', 'Dr. Abdullah Bukhari'),
    reminderDays: 60,
    files: [
      { key: 'signed', name: tx('العقد الموقّع', 'Signed contract'), meta: tx('ملف PDF · 6 صفحات · 14 محرم 1447', 'PDF · 6 pages · 14 Muharram 1447'), pages: 6 },
      { key: 'homeCare', name: tx('ملحق الرعاية المنزلية', 'Home care annex'), meta: tx('ملف PDF · صفحتين · 3 ربيع الآخر 1447', 'PDF · 2 pages · 3 Rabi II 1447'), pages: 2 },
    ],
  },
  commission: {
    main: 'bookings',
    items: { bookings: 0.1, homeCare: 0.12, lab: 0.08 },
    gatewayFee: 0.025,
    history: [
      {
        id: 'CH-0009-2', kind: 'change', item: 'homeCare', from: 0.15, to: 0.12, appliesFrom: hd(M.rabi2, 3, 1447),
        reason: tx('تجديد اتفاقية الرعاية المنزلية', 'home care agreement renewal'),
        by: { name: tx('فهد القحطاني', 'Fahad Al-Qahtani'), title: tx('مدير المالية', 'Finance manager') }, // as drawn (not a seeded admin)
      },
      {
        id: 'CH-0009-1', kind: 'start', item: 'bookings', from: null, to: 0.1, appliesFrom: hd(M.muharram, 14, 1447),
        note: tx('من قالب المستشفيات · الإصدار 4', 'From the hospitals template · v4'),
        by: { name: tx('ريم الحربي', 'Reem Al-Harbi'), title: tx('مشرفة عامة', 'Super admin') },
      },
    ],
  },
}

/* ------------------------------------------------------------------ generated (fictional) */

const DISTRICTS = {
  riyadh: [['العليا', 'Al Olaya'], ['الملقا', 'Al Malqa'], ['النرجس', 'An Narjis'], ['الروضة', 'Ar Rawdah'], ['السليمانية', 'As Sulimaniyah'], ['الياسمين', 'Al Yasmin']],
  jeddah: [['الروضة', 'Ar Rawdah'], ['السلامة', 'As Salamah'], ['الحمراء', 'Al Hamra'], ['النعيم', 'An Naim'], ['الصفا', 'As Safa']],
  makkah: [['العزيزية', 'Al Aziziyah'], ['الشوقية', 'Al Shawqiyah'], ['النسيم', 'Al Naseem']],
  madinah: [['قباء', 'Quba'], ['العزيزية', 'Al Aziziyah']],
  dammam: [['الفيصلية', 'Al Faisaliyah'], ['الشاطئ', 'Ash Shati']],
  khobar: [['العقربية', 'Al Aqrabiyah'], ['الراكة', 'Ar Rakah']],
  abha: [['المنسك', 'Al Mansak']],
  taif: [['الحوية', 'Al Hawiyah']],
}
const CITY = {
  riyadh: ['الرياض', 'Riyadh'], jeddah: ['جدة', 'Jeddah'], makkah: ['مكة المكرمة', 'Makkah'], madinah: ['المدينة المنورة', 'Madinah'],
  dammam: ['الدمام', 'Dammam'], khobar: ['الخبر', 'Al Khobar'], abha: ['أبها', 'Abha'], taif: ['الطائف', 'Taif'],
}
const CONTACTS = [
  ['د. خالد المطيري', 'Dr. Khalid Al-Mutairi'], ['أ. نورة السبيعي', 'Nora Al-Subaie'], ['د. سلمان الدوسري', 'Dr. Salman Al-Dosari'],
  ['أ. منيرة الزهراني', 'Munira Al-Zahrani'], ['د. عمر باوزير', 'Dr. Omar Bawazir'], ['أ. هيفاء العمري', 'Haifa Al-Omari'],
]
const MANAGERS = [['سلطان العنزي', 'Sultan Al-Anazi'], ['مها الغامدي', 'Maha Al-Ghamdi'], ['عبدالرحمن الشهري', 'Abdulrahman Al-Shehri']]
const PATIENTS = [['م. ع.', 'M. A.'], ['ر. س.', 'R. S.'], ['خ. د.', 'K. D.'], ['ل. ح.', 'L. H.'], ['أ. ف.', 'A. F.'], ['ه. ب.', 'H. B.']]
const COMMENTS = [
  [5, 'خدمة ممتازة والموعد كان في وقته.', 'Great service and the appointment was on time.'],
  [4, 'الطاقم متعاون بس الانتظار طوّل شوي.', 'Helpful staff, but the wait was a bit long.'],
  [5, 'كل شي واضح والنتائج وصلت بسرعة.', 'Everything was clear and the results came fast.'],
  [5, 'المكان نظيف والتعامل راقي.', 'Clean place and polite staff.'],
  [4, 'الحجز سهل بس المواقف قليلة.', 'Easy booking, but parking is limited.'],
  [2, 'تأخروا علي نص ساعة عن الموعد.', 'They were half an hour late for my appointment.'],
]
// [template AR, EN, template family AR, EN] — Taiba's drawn «مستشفيات · الإصدار 4» / «من قالب المستشفيات · الإصدار 4».
const TEMPLATE = {
  hospital: ['مستشفيات · الإصدار 4', 'Hospitals · v4', 'المستشفيات', 'hospitals'],
  medicalComplex: ['مجمعات طبية · الإصدار 4', 'Medical complexes · v4', 'المجمعات الطبية', 'medical complexes'],
  pharmacy: ['صيدليات · الإصدار 3', 'Pharmacies · v3', 'الصيدليات', 'pharmacies'],
  lab: ['مختبرات · الإصدار 2', 'Labs · v2', 'المختبرات', 'labs'],
}
const CLINICS = ['عيادات · الإصدار 3', 'Clinics · v3', 'العيادات', 'clinics']

/** Arabic count words: 1 «قسم واحد», 2 «قسمين», 3–10 «n أقسام», 11+ «n قسم» (as Figma writes «14 قسم», «7 أقسام»). */
function arCount(n, [one, two, few, many]) {
  if (n === 1) return one
  if (n === 2) return two
  return n >= 3 && n <= 10 ? `${n} ${few}` : `${n} ${many}`
}
const DEPT_AR = ['قسم واحد', 'قسمين', 'أقسام', 'قسم']
const CLINIC_AR = ['عيادة وحدة', 'عيادتين', 'عيادات', 'عيادة']
const DOC_AR = ['طبيب واحد', 'طبيبين', 'أطباء', 'طبيب']
const PHARM_AR = ['صيدلي واحد', 'صيدليين', 'صيادلة', 'صيدلي']
const enCount = (n, one, many) => `${n} ${n === 1 ? one : many}`

const money = (h, lang) => (lang === 'ar' ? `${formatAmount(h, { decimals: 'auto' })} ر.س` : `SAR ${formatAmount(h, { decimals: 'auto' })}`)
const MONTHS = { 6: ['جمادى الآخرة', 'Jumada II'], 7: ['رجب', 'Rajab'] }
const hijriDay = (iso, lang) => {
  const h = toHijri(iso)
  const [ar, en] = MONTHS[h.month] ?? ['', '']
  return lang === 'ar' ? `${h.day} ${ar}` : `${h.day} ${en}`
}
/** Two Hijri years after the start, minus a day (Taiba: 14 Muharram 1447 → 13 Muharram 1449). */
function contractEnd(start) {
  const h = toHijri(start)
  return addDays(fromHijri(h.year + 2, h.month, h.day), -1)
}

function branchList(p, n, type) {
  const d = DISTRICTS[p.city] ?? DISTRICTS.riyadh
  return Array.from({ length: p.branches }, (_, i) => {
    const [ar, en] = d[i % d.length]
    const main = i === 0 && p.branches > 1
    let desc
    if (type === 'pharmacy') {
      const ph = 2 + ((n + i) % 3)
      desc = tx(`${arCount(ph, PHARM_AR)} · 8 ص لين 12 ص`, `${enCount(ph, 'pharmacist', 'pharmacists')} · 8 am to midnight`)
    } else if (type === 'lab') {
      desc = tx('سحب عينات وزيارات منزلية · 7 ص لين 11 م', 'Sample collection and home visits · 7 am to 11 pm')
    } else if (type === 'hospital') {
      const dep = 4 + ((n + i) % 4)
      const doc = dep * 6 + ((n + i) % 5)
      desc = tx(`${arCount(dep, DEPT_AR)} · ${arCount(doc, DOC_AR)} · 24 ساعة`, `${enCount(dep, 'department', 'departments')} · ${enCount(doc, 'doctor', 'doctors')} · 24 hours`)
    } else {
      const cl = 2 + ((n + i) % 5)
      const doc = cl * 2 + ((n + i) % 3)
      desc = tx(`${arCount(cl, CLINIC_AR)} · ${arCount(doc, DOC_AR)} · 9 ص لين 11 م`, `${enCount(cl, 'clinic', 'clinics')} · ${enCount(doc, 'doctor', 'doctors')} · 9 am to 11 pm`)
    }
    return { key: `b${i + 1}`, name: tx(main ? `فرع ${ar} · الرئيسي` : `فرع ${ar}`, main ? `${en} · main` : en), desc, status: 'open' }
  })
}

const MAIN_ITEM = { pharmacy: 'pharmacy', lab: 'lab' }

function generated(p) {
  const n = Number(p.id.slice(3))
  const type = p.type
  const main = MAIN_ITEM[type] ?? 'bookings'
  const [tplAr, tplEn, tplNameAr, tplNameEn] = TEMPLATE[type] ?? CLINICS
  const [cityAr, cityEn] = CITY[p.city] ?? CITY.riyadh
  const [dAr, dEn] = (DISTRICTS[p.city] ?? DISTRICTS.riyadh)[0]
  const contact = CONTACTS[n % CONTACTS.length]
  const manager = MANAGERS[n % MANAGERS.length]
  const rate = p.commission

  // Settlements: ST-1448-28 from the Finance seed line (open → transfer Sun 11 Rajab), then 3 paid weeks before it.
  const weeks = settlements.filter((s) => s.id !== 'ST-1448-24')
  const line = settlements[0].lines.find((l) => l.providerId === p.id)
  const base = line?.payments ?? sr(20000 + n * 900)
  const rows = weeks.map((s, i) => {
    const sales = i === 0 ? base : sr(Math.round((base / 100) * [1, 0.94, 0.9, 0.96][i]))
    const st = providerStatement({ gross: sales, rate })
    const vat = st.commissionVat + st.feesVat
    const net = i === 0 && line ? line.net : st.net
    return {
      id: s.id,
      start: s.weekStart,
      end: s.weekEnd,
      sales,
      commission: st.commission,
      fees: st.fees,
      vat,
      refunds: sales - st.commission - st.fees - vat - net,
      net,
      transferOn: s.transferOn,
      status: s.status === 'open' ? 'scheduled' : 'paid',
    }
  })
  const paid = rows[1]

  const depts = type === 'hospital' ? 4 * p.branches + 2 : 2 * p.branches + (n % 3)
  const doctors = type === 'pharmacy' || type === 'lab' ? 0 : depts * 4 + (n % 7)
  const complaints = n % 3
  const picks = [n % COMMENTS.length, (n + 2) % COMMENTS.length, (n + 4) % COMMENTS.length]
  const branchNames = branchList(p, n, type)
  const short = (b) => tx(b.name.ar.replace(/^فرع /, '').replace(/ · الرئيسي$/, ''), b.name.en.replace(/ · main$/, ''))
  const items = { [main]: rate }
  if (type === 'hospital') {
    items.lab = 0.08
    if (p.homeCare) items.homeCare = 0.12
  }
  const startedOn = p.activeSince

  return {
    location: tx(`${cityAr}، ${dAr}`, `${dEn}, ${cityEn}`),
    departments: depts,
    doctors,
    accountManager: tx(...manager),
    confirmedBookings: 6 + ((n * 7) % 40),
    kpis: {
      bookingsMonth: Math.round(base / 100 / 21),
      bookingsDelta: ((n * 5) % 13) - 4,
      salesWeek: rows[0].sales,
      week: { start: rows[0].start, end: rows[0].end },
      rating: Math.round((4.1 + (n % 8) / 10) * 10) / 10,
      reviews: 180 + n * 23,
      openComplaints: complaints,
      oldestComplaintOn: complaints ? hd(R, 3 + (n % 4)) : null,
    },
    reviewStats: { month: 20 + (n % 9) * 6, fourPlus: 80 + (n % 15), reported: 0, replyRate: 55 + (n % 30) },
    branches: branchNames,
    contact: { name: tx(...contact), mobile: `0500 000 ${String(n).padStart(3, '0')}`, email: `ops.${p.id.toLowerCase().replace('-', '')}@providers.nabdi.sa` },
    activity: [
      {
        key: 'paid',
        title: tx(`حوّلنا تسوية ${paid.id}`, `Settlement ${paid.id} paid`),
        meta: tx(`${hijriDay(paid.transferOn, 'ar')} · ${money(paid.net, 'ar')}`, `${hijriDay(paid.transferOn, 'en')} · ${money(paid.net, 'en')}`),
        settlementId: paid.id,
      },
      { key: 'hours', title: tx('حدّث ساعات العمل', 'Updated opening hours'), meta: tx('2 رجب · من بوابة المزود', '2 Rajab · from the provider portal') },
    ],
    reviews: picks.map((k, i) => {
      const [stars, ar, en] = COMMENTS[k]
      const b = branchNames[i % branchNames.length]
      return {
        id: `RV-${String(n * 10 + i).padStart(4, '0')}`,
        who: tx(...PATIENTS[(n + i) % PATIENTS.length]),
        bookingNo: 47000 + n * 10 + i,
        comment: tx(ar, en),
        quoted: true,
        branch: short(b),
        on: hd(R, 7 - i),
        status: 'published',
        stars,
      }
    }),
    settlements: rows,
    ibanLast4: p.iban.replace(/\s/g, '').slice(-4),
    contract: {
      no: `NB-CT-1447-${String(n + 12).padStart(4, '0')}`,
      template: tx(tplAr, tplEn),
      startedOn,
      endsOn: contractEnd(startedOn),
      autoRenew: true,
      signatory: tx(...contact),
      reminderDays: 60,
      files: [{ key: 'signed', name: tx('العقد الموقّع', 'Signed contract'), meta: tx('ملف PDF · 6 صفحات', 'PDF · 6 pages'), pages: 6 }],
    },
    commission: {
      main,
      items,
      gatewayFee: 0.025,
      history: [
        {
          id: `CH-${p.id.slice(3)}-1`, kind: 'start', item: main, from: null, to: rate, appliesFrom: startedOn,
          note: tx(`من قالب ${tplNameAr} · ${tplAr.split(' · ')[1]}`, `From the ${tplNameEn} template · ${tplEn.split(' · ')[1]}`),
          by: { name: tx('ريم الحربي', 'Reem Al-Harbi'), title: tx('مشرفة عامة', 'Super admin') },
        },
      ],
    },
  }
}

export const PROVIDER_PROFILES = Object.fromEntries(
  providers.filter((p) => p.stage === 'active').map((p) => [p.id, { profile: p.id === 'PR-0009' ? TAIBA : generated(p) }]),
)
