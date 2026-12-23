// User profiles (Wave 3, A 2:4 Noura tabs 31:6079 / 31:6657 / 32:6849 / 32:7467; WAVE3_MAP §2) — keyed by user id,
// merged into data.users by seed/index.js as ONE key: `profile`. Read with profileOf() in src/lib/domain/users.js.
// Bookings/orders and complaints come from data.bookings / data.tickets (by userId), not from here.
// Noura (U-20417) is word for word from Figma. Every other user gets the same shape, generated here from the list row:
// all fictional (mobiles, emails, districts, birth dates, devices). The 4 drawn points rows keep their copy as drawn
// («5% من المبلغ», «عبير السالم · الدعم» as a plain by-label: she is not on the admin team).
// Shape:
//   sex: female | male · source: app | web · mobile (shown in full on the profile, Figma) · email · district {ar,en}
//   dob (ISO) · insurance {ar,en} | null (= «بدون تأمين») · signIn: mobileCode · language: ar | en
//   lastSignIn { at, device } · reach [channel keys] · hasApp · lastBookingAt (ISO, optional)
//   family [{ key, relation: son | daughter | mother | father, name {ar,en}, desc {ar,en} }]
//   activity [{ key, title {ar,en}, titleRef, at, ref, note {ar,en} }] | null (null = built from the store)
//   forFamily { recordId: relation } (records booked for a family member, when the booking row has no forFamily)
//   pharmacyOrders (count; the stat shows at least the store's)
//   pointsLedger [{ id, kind, title {ar,en}, ref, note {ar,en}, by {ar,en} | null (= automatic), on (ISO), points }]
import { tx, hd, ht, M } from './h'
import { users } from './users'
import { fromHijri } from '@/lib/dates'

const R = M.rajab
const J2 = M.jumada2

/* ------------------------------------------------------------------ Noura (drawn, A 31:6348 … 32:7951) */

const NOURA = {
  sex: 'female',
  source: 'app',
  mobile: '0551 420 214',
  email: 'noura.alotaibi@mail.sa',
  district: tx('حي الياسمين', 'Al Yasmin'),
  // Figma «14 صفر 1418 · 19 يونيو 1997»: by the Umm al-Qura calendar 14 Safar 1418 = 20 Jun 1997 (Hijri first wins).
  dob: fromHijri(1418, 2, 14),
  insurance: null,
  signIn: 'mobileCode',
  language: 'ar',
  lastSignIn: { at: ht(R, 8, '10:40'), device: 'iPhone' },
  reach: ['sms', 'whatsapp'],
  hasApp: true,
  lastBookingAt: ht(R, 8, '10:40'),
  family: [
    { key: 'fahad', relation: 'son', name: tx('فهد العتيبي', 'Fahad Al-Otaibi'), desc: tx('7 سنين · آخر حجز 20 جمادى الآخرة · طب الأطفال', '7 years · last booking 20 Jumada II · Paediatrics') },
    { key: 'munira', relation: 'mother', name: tx('منيرة السبيعي', 'Munira Al-Subaie'), desc: tx('64 سنة · زيارات منزلية كل أسبوعين', '64 years · home visits every two weeks') },
  ],
  activity: [
    { key: 'a1', title: tx('حجزت كشف في مستشفى طيبة', 'Booked a visit at Taiba Hospital'), at: ht(R, 8, '10:40'), ref: 'BK-48211' },
    { key: 'a2', title: tx('فتحت شكوى', 'Opened complaint'), titleRef: 'NB-T-2304', at: ht(R, 6, '21:30'), note: tx('طلب صيدلية ناقص', 'pharmacy order incomplete') },
    { key: 'a3', title: tx('طلبت من صيدليات الريحان', 'Ordered from Al Rayhan Pharmacies'), at: ht(R, 5, '16:30'), ref: 'OR-11820' },
  ],
  // HC-3307 is a home visit for her mother Munira (A 31:7099 «لأمها منيرة»); bookings.js has no forFamily on it.
  forFamily: { 'HC-3307': 'mother' },
  pharmacyOrders: 5,
  pointsLedger: [
    { id: 'PT-004', kind: 'earn', title: tx('كسبت من كشف', 'Earned from a visit'), ref: 'BK-48211', note: tx('5% من المبلغ', '5% of the amount'), by: null, on: hd(R, 8), points: 125 },
    { id: 'PT-003', kind: 'redeem', title: tx('استخدمت في طلب صيدلية', 'Used on a pharmacy order'), ref: 'OR-11820', note: tx('خصم 25 ر.س', 'SAR 25 off'), by: null, on: hd(R, 5), points: -500 },
    { id: 'PT-002', kind: 'goodwill', title: tx('تعويض من الدعم', 'Support goodwill'), ref: 'NB-T-2231', note: tx('تأخر الموعد ساعة', 'appointment an hour late'), by: tx('عبير السالم · الدعم', 'Abeer Al-Salem · Support'), on: hd(J2, 22), points: 200 },
    { id: 'PT-001', kind: 'earn', title: tx('كسبت من زيارة منزلية', 'Earned from a home visit'), ref: 'HC-3307', note: tx('5% من المبلغ', '5% of the amount'), by: null, on: hd(R, 2), points: 225 },
  ],
}

/* ------------------------------------------------------------------ everyone else (generated, fictional) */

const FEMALE = new Set(['U-21003', 'U-20951', 'U-21118', 'U-15207', 'U-17654', 'U-22015', 'U-21877', 'U-21460'])
const DISTRICTS = {
  riyadh: [tx('حي النرجس', 'Al Narjis'), tx('حي الملقا', 'Al Malqa'), tx('حي العليا', 'Al Olaya')],
  jeddah: [tx('حي الروضة', 'Al Rawdah'), tx('حي السلامة', 'Al Salamah')],
  makkah: [tx('حي العزيزية', 'Al Aziziyah')],
  madinah: [tx('حي قباء', 'Quba')],
  dammam: [tx('حي الشاطئ', 'Al Shati')],
  khobar: [tx('حي الثقبة', 'Al Thuqbah')],
  abha: [tx('حي المنسك', 'Al Mansak')],
  taif: [tx('حي الشهداء', 'Al Shuhada')],
  hail: [tx('حي النقرة', 'Al Nuqrah')],
}
const INSURERS = [null, tx('بوبا العربية', 'Bupa Arabia'), null, tx('التعاونية', 'Tawuniya'), null, tx('ميدغلف', 'MedGulf')]
const DEVICES = ['iPhone', 'Android', 'iPhone', 'Android', 'iPad']
const emailUser = (en) => en.toLowerCase().replace(/^al-/, '').replace(/ al-/g, '.').replace(/[^a-z.]/g, '')

/** A small stable number from the id (U-17320 → 17320). */
const seedOf = (id) => Number(String(id).replace(/\D/g, '')) || 1

/** «+966 55 ••• 4417» → a full «0551 234 417»-style number (fictional; keeps the masked prefix and last 4 digits). */
function fullMobile(masked, n) {
  const d = String(masked).replace(/\D/g, '')
  const prefix = d.slice(3, 5) || '50'
  const last4 = d.slice(-4)
  const mid = String((n * 7) % 1000).padStart(3, '0')
  const all = `0${prefix}${mid}${last4}` // 10 digits
  return `${all.slice(0, 4)} ${all.slice(4, 7)} ${all.slice(7)}`
}

function generated(u) {
  const n = seedOf(u.id)
  const districts = DISTRICTS[u.city] ?? DISTRICTS.riyadh
  return {
    sex: FEMALE.has(u.id) ? 'female' : 'male',
    source: n % 4 === 0 ? 'web' : 'app',
    mobile: u.id === 'U-19866' ? '0567 230 118' : fullMobile(u.mobile, n), // Abdulrahman as drawn (B 1004:2858)
    // Khalid (U-17320) is the drawn Block template, which ticks Email: he keeps an email.
    // V1.5: Munira (U-21118) has no email → the tracking link's Email channel is disabled «ما عندنا إيميل لها».
    email: (n % 5 === 0 && u.id !== 'U-17320') || u.id === 'U-21118' ? null : `${emailUser(u.name.en)}${n % 90}@mail.sa`,
    district: districts[n % districts.length],
    dob: fromHijri(1390 + (n % 40), 1 + (n % 12), 1 + (n % 28)),
    insurance: INSURERS[n % INSURERS.length],
    signIn: 'mobileCode',
    language: n % 6 === 0 ? 'en' : 'ar',
    lastSignIn: u.lastActive ? { at: u.lastActive, device: DEVICES[n % DEVICES.length] } : null,
    reach: n % 3 === 0 && u.id !== 'U-19866' ? ['sms'] : ['sms', 'whatsapp'], // Abdulrahman: SMS + WhatsApp as drawn (B toast 10.8)
    hasApp: true,
    family: [],
    activity: null,
    forFamily: {},
    pharmacyOrders: Math.min(u.bookings ?? 0, n % 4),
    pointsLedger: [],
  }
}

export const USER_PROFILES = Object.fromEntries(users.map((u) => [u.id, { profile: u.id === 'U-20417' ? NOURA : generated(u) }]))
