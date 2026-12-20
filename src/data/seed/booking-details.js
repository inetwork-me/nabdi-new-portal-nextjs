// Booking / order detail fields (Wave 4, B 1002:2 BK-48172 1004:2858 · OR-11846 1004:3678; WAVE4_MAP §3–4) — keyed by
// booking id, merged into data.bookings by seed/index.js as ONE key: `detail`. Read with detailOf() in
// src/lib/domain/bookings.js.
// BK-48172 and OR-11846 are word for word from Figma. Every other booking, home visit and order gets the same shape,
// generated here from its list row (all fictional: doctors, branches, payment methods, waybills, item lines, times).
// Shape (every key always present):
//   title {ar,en}          header title before « · <patient>» («كشف عظام» → «كشف عظام · عبدالرحمن الزهراني»)
//   serviceDetail {ar,en}  «الخدمة» row · doctor {ar,en} | null («الطبيب» / home visit «الفريق») · branch {ar,en} | null
//   channel                app | web («الحجز من»)
//   payment                { method: mada | applePay | visa | tamara, rate (commission share), commission (halalas) }
//   items                  [{ key, name {ar,en}, short {ar,en} (alert wording), price (halalas), missing }] (orders)
//   delivery               delivery fee (halalas; 0 = free) · shipping { carrier, waybill, preparedAt, leftAt,
//                          deliveredAt | null } (orders) · missing: ticket id the missing item was reported on | null
//   activity               [{ key, kind, at | null, state: done | current | future, note {ar,en} | null, ref | null,
//                          channels [keys] | null, n | null }] — titles live in messages (bookings.detail.activity.<kind>)
import { tx, ht, sr, M } from './h'
import { bookings, tickets } from './bookings'
import { providers } from './providers'
import { refunds } from './finance'

const R = M.rajab

/* ------------------------------------------------------------------ drawn (Figma word for word) */

const BK_48172 = {
  title: tx('كشف عظام', 'Orthopaedic visit'),
  serviceDetail: tx('كشف عظام مع أشعة', 'Orthopaedic visit with X-ray'),
  doctor: tx('د. ماجد الحارثي', 'Dr. Majed Al-Harthi'),
  branch: tx('فرع العليا', 'Al Olaya'),
  channel: 'app',
  payment: { method: 'mada', rate: 0.1, commission: sr(135) },
  items: [],
  delivery: 0,
  shipping: null,
  missing: null,
  activity: [
    { key: 'booked', kind: 'booked', at: ht(R, 3, '21:12'), state: 'done', note: null, ref: null, channels: null, n: null },
    { key: 'paid', kind: 'paid', at: ht(R, 3, '21:13'), state: 'done', note: null, ref: null, channels: null, n: null },
    { key: 'cancelled', kind: 'providerCancelled', at: ht(R, 7, '14:10'), state: 'done', note: tx('الطبيب اعتذر', 'doctor unavailable'), ref: null, channels: null, n: null },
    { key: 'refunded', kind: 'autoRefund', at: ht(R, 7, '14:11'), state: 'done', note: null, ref: 'RF-0908', channels: null, n: null },
    { key: 'notified', kind: 'notified', at: null, state: 'done', note: null, ref: null, channels: ['sms', 'whatsapp'], n: null },
  ],
}

const OR_11846 = {
  title: tx('طلب صيدلية', 'Pharmacy order'),
  serviceDetail: tx('أربعة أصناف', '4 items'),
  doctor: null,
  branch: tx('فرع الياسمين', 'Al Yasmin'),
  channel: 'app',
  payment: { method: 'mada', rate: 0.05, commission: sr(9.3) },
  items: [
    { key: 'panadol', name: tx('بانادول أدفانس 500 ملغ · علبتين', 'Panadol Advance 500 mg · 2 packs'), short: tx('البانادول', 'the Panadol'), price: sr(48), missing: false },
    { key: 'vitd', name: tx('فيتامين د 1000 وحدة', 'Vitamin D 1000 IU'), short: tx('فيتامين د', 'the vitamin D'), price: sr(58), missing: false },
    { key: 'cetaphil', name: tx('كريم مرطب سيتافيل', 'Cetaphil moisturising cream'), short: tx('الكريم المرطب', 'the moisturising cream'), price: sr(62), missing: true },
    { key: 'wipes', name: tx('مناديل معقمة', 'Antiseptic wipes'), short: tx('المناديل', 'the wipes'), price: sr(18), missing: false },
  ],
  delivery: 0,
  shipping: { carrier: 'OTO', waybill: 'OTO-77120458', preparedAt: ht(R, 6, '15:40'), leftAt: ht(R, 6, '16:05'), deliveredAt: ht(R, 6, '19:20') },
  missing: 'NB-T-2304',
  activity: [
    { key: 'ordered', kind: 'ordered', at: ht(R, 6, '14:10'), state: 'done', note: null, ref: null, channels: null, n: null },
    { key: 'prepared', kind: 'prepared', at: ht(R, 6, '15:40'), state: 'done', note: null, ref: null, channels: null, n: null },
    { key: 'delivered', kind: 'delivered', at: ht(R, 6, '19:20'), state: 'done', note: null, ref: null, channels: null, n: null },
    { key: 'reported', kind: 'reportedMissing', at: ht(R, 6, '20:02'), state: 'current', note: null, ref: 'NB-T-2304', channels: null, n: null },
  ],
}

/* ------------------------------------------------------------------ generated (fictional) */

const seedOf = (id) => [...id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 7)
const plus = (iso, minutes) => {
  const d = new Date(Date.parse(iso) + minutes * 60000 + 3 * 3600000)
  return `${d.toISOString().slice(0, 16)}:00+03:00`
}
const step = (kind, at, state = 'done', more = {}) => ({ key: kind, kind, at, state, note: null, ref: null, channels: null, n: null, ...more })

const DOCTORS = [
  tx('د. سلطان العمري', 'Dr. Sultan Al-Omari'),
  tx('د. هيفاء الشمراني', 'Dr. Haifa Al-Shamrani'),
  tx('د. عادل الجهني', 'Dr. Adel Al-Juhani'),
  tx('د. لينا البقمي', 'Dr. Lina Al-Buqami'),
  tx('د. ياسر المالكي', 'Dr. Yasser Al-Malki'),
]
const TEAMS = [
  tx('ممرضة · منى الغامدي', 'Nurse · Mona Al-Ghamdi'),
  tx('فني مختبر · عمر الحازمي', 'Lab technician · Omar Al-Hazmi'),
  tx('أخصائي علاج طبيعي · راكان العنزي', 'Physiotherapist · Rakan Al-Anazi'),
  tx('طبيبة وممرضة · د. أسماء الشهري', 'Doctor and nurse · Dr. Asma Al-Shehri'),
]
const BRANCHES = [tx('فرع الملقا', 'Al Malqa'), tx('فرع النرجس', 'Al Narjis'), tx('فرع الروضة', 'Al Rawdah'), tx('الفرع الرئيسي', 'Main branch'), tx('فرع الحمراء', 'Al Hamra')]
const METHODS = ['mada', 'applePay', 'visa', 'tamara']
const PRODUCTS = [
  { key: 'augmentin', name: tx('أوجمنتين 1 جم · 14 حبة', 'Augmentin 1 g · 14 tablets'), short: tx('الأوجمنتين', 'the Augmentin') },
  { key: 'nasal', name: tx('بخاخ أنف أوتريفين', 'Otrivin nasal spray'), short: tx('بخاخ الأنف', 'the nasal spray') },
  { key: 'omega', name: tx('أوميغا 3 · 60 كبسولة', 'Omega 3 · 60 capsules'), short: tx('الأوميغا 3', 'the Omega 3') },
  { key: 'sunscreen', name: tx('واقي شمس لاروش بوزيه', 'La Roche-Posay sunscreen'), short: tx('واقي الشمس', 'the sunscreen') },
  { key: 'thermo', name: tx('ميزان حرارة رقمي', 'Digital thermometer'), short: tx('ميزان الحرارة', 'the thermometer') },
  { key: 'zinc', name: tx('زنك 50 ملغ', 'Zinc 50 mg'), short: tx('الزنك', 'the zinc') },
  { key: 'strips', name: tx('شرائط قياس السكر · 50', 'Glucose test strips · 50'), short: tx('شرائط السكر', 'the glucose strips') },
]

const isVisitTitle = (en) => /visit|cleaning|check/i.test(en ?? '')

/** Splits an amount (halalas) into n whole-riyal prices that add up to it. */
function split(amount, n) {
  const base = Math.floor(amount / 100 / n) * 100
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? amount - base * (n - 1) : base))
}

function bookingActivity(b, s) {
  const booked = plus(b.at, -(2 * 24 * 60 + (s % 5) * 60 + 25))
  const out = [step('booked', booked), step('paid', plus(booked, 1))]
  const refund = refunds.find((r) => r.id === b.refundId)
  switch (b.status) {
    case 'confirmed':
    case 'scheduled':
      out.push(step('awaiting', b.at, 'current'))
      break
    case 'attended':
      out.push(step('attended', b.at))
      break
    case 'noShow':
      out.push(step('noShow', plus(b.at, 30)))
      break
    case 'completed':
      out.push(step('completed', plus(b.at, 60)))
      if (refund) out.push(step('refundRequested', refund.requestedAt, 'current', { ref: refund.id }))
      break
    case 'cancelled':
      out.push(step('cancelled', plus(b.at, -24 * 60)))
      if (b.refunded) out.push(step('refunded', plus(b.at, -24 * 60 + 2)))
      break
    case 'onTheWay':
      out.push(step('teamLeft', plus(b.at, -40)), step('onTheWay', null, 'current'))
      break
    case 'late':
      out.push(step('teamLeft', plus(b.at, -40)), step('teamLate', null, 'current', { n: b.lateMinutes ?? 0 }))
      break
    default:
      break
  }
  return out
}

function orderActivity(o, ship) {
  const out = [step('ordered', o.at), step('prepared', ship.preparedAt)]
  if (o.status === 'delivered') out.push(step('delivered', ship.deliveredAt))
  else if (o.status === 'incomplete') {
    const t = tickets.find((x) => x.id === o.ticketId)
    out.push(step('delivered', ship.deliveredAt), step('reportedMissing', t?.createdAt ?? plus(ship.deliveredAt, 40), 'current', { ref: o.ticketId ?? null }))
  } else if (o.status === 'late') out.push(step('shipped', ship.leftAt), step('lateDelivery', null, 'current'))
  else out.push(step('shipped', ship.leftAt), step('onTheWayOrder', null, 'current'))
  return out
}

function generated(b) {
  const s = seedOf(b.id)
  const rate = providers.find((p) => p.id === b.providerId)?.commission ?? (b.kind === 'pharmacy' ? 0.05 : 0.1)
  const payment = { method: METHODS[s % METHODS.length], rate, commission: Math.round((b.amount ?? 0) * rate) }
  if (b.kind === 'pharmacy') {
    const n = b.items ?? 1
    const prices = split(b.amount ?? 0, n)
    const missingCount = b.status === 'incomplete' ? Math.min(2, n) : 0
    const items = Array.from({ length: n }, (_, i) => ({ ...PRODUCTS[(s + i) % PRODUCTS.length], price: prices[i], missing: i >= n - missingCount }))
    const shipping = {
      carrier: 'OTO',
      waybill: `OTO-77${String(100000 + ((s * 37) % 899999)).slice(0, 6)}`,
      preparedAt: plus(b.at, 90),
      leftAt: plus(b.at, 115),
      deliveredAt: ['delivered', 'incomplete'].includes(b.status) ? plus(b.at, 310) : null,
    }
    return {
      title: tx('طلب صيدلية', 'Pharmacy order'),
      serviceDetail: b.service,
      doctor: null,
      branch: BRANCHES[s % BRANCHES.length],
      channel: s % 4 === 0 ? 'web' : 'app',
      payment,
      items,
      delivery: 0,
      shipping,
      missing: b.status === 'incomplete' ? (b.ticketId ?? null) : null,
      activity: orderActivity(b, shipping),
    }
  }
  const title = b.kind === 'homeVisit' || isVisitTitle(b.service?.en) ? b.service : tx(`كشف ${b.service.ar}`, `${b.service.en} visit`)
  return {
    title,
    serviceDetail: title,
    doctor: b.kind === 'homeVisit' ? TEAMS[s % TEAMS.length] : DOCTORS[s % DOCTORS.length],
    branch: b.kind === 'homeVisit' ? null : BRANCHES[s % BRANCHES.length],
    channel: s % 4 === 0 ? 'web' : 'app',
    payment,
    items: [],
    delivery: 0,
    shipping: null,
    missing: null,
    activity: bookingActivity(b, s),
  }
}

const DRAWN = { 'BK-48172': BK_48172, 'OR-11846': OR_11846 }

export const BOOKING_DETAILS = Object.fromEntries(bookings.map((b) => [b.id, { detail: DRAWN[b.id] ?? generated(b) }]))
