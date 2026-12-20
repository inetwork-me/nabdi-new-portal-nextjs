// Shipments and zones (WAVE1_MAP §6 Shipping; C 1017:55 / 1017:1172 / 1017:1619). Fees in halalas, VAT-inclusive
// (what the patient pays; net / VAT split = netFromGross / vatFromGross, WAVE8_MAP §12.2).
// Moment (brief §6a): SH-90377 late. Shipping badge = status late (3, all drawn on the Late tab).
// The waybill order numbers (OR-55xxx) are drawn text, kept as orderRef: they are not rows of the Bookings list.
// Pharmacy names are each Shipping frame's own spelling; providerId links the canonical record where one exists.
//
// Wave 8 (WAVE8_MAP §12.1, §12.3; C 1018:1839): every shipment carries the detail page fields. SH-90377 is drawn word
// for word; the others are fictional with the same shape:
//   waybill «AWB 4471 2098 113» · chosenBy (carrier rule key) · weightG · address {ar,en} · branch {ar,en} · items ·
//   cooled (items needing cooling) · fee (halalas, the zone fee at order time) · lastMessage { at, channels, kind:
//   tracking | late } · nextAttempt (ISO | null) · tracking [{ key, at | null, carrier?, note? {ar,en}, by? (ISO, «قبل
//   8:00 م»), pending? }] — step keys placed · waybill · pickedUp · outForDelivery · failed · secondAttempt · delivered.
//   A step is done when it has `at` and is not pending; the first pending one is "next" (trackingSteps(), shipping.js).
import { tx, hd, ht, sr, M } from './h'

const R = M.rajab
const RAYHAN = tx('صيدلية الريحان', 'Al Rayhan')
// Figma draws two real pharmacy chains here («صيدليات الدواء», «صيدلية النهدي»). The demo uses fictional names only
// (brief §6a): the first becomes our Dar Al-Dawa (PR-0143, Jeddah), the second a fictional «صيدلية الواحة».
const DAWAA = tx('صيدلية دار الدواء', 'Dar Al-Dawa Pharmacy')
const NAHDI = tx('صيدلية الواحة', 'Al Waha Pharmacy')

const sh = (id, orderRef, from, providerId, userId, carrier, zoneId, city, speed, status, dueAt, more = {}) => ({ id, orderRef, from, providerId, userId, carrier, zoneId, city, speed, status, dueAt, late: null, ...more })

const step = (key, at, more = {}) => ({ key, at, ...more })
const pending = (key, more = {}) => ({ key, at: null, pending: true, ...more })
const tracking = (at) => ({ at, channels: ['sms', 'whatsapp'], kind: 'tracking' })

export const shipments = [
  sh('SH-90412', 'OR-55871', RAYHAN, 'PR-0040', 'U-20417', 'smsa', 'ZN-01', 'riyadh', 'sameDay', 'onTheWay', ht(R, 8, '18:00'), {
    waybill: 'AWB 4471 2135 207', chosenBy: 'cheapest', weightG: 600, items: 2, cooled: 0, fee: sr(25),
    address: tx('الرياض · حي الياسمين · شارع الثمامة', 'Riyadh · Al Yasmin · Al Thumamah Rd'), branch: tx('فرع الياسمين', 'Al Yasmin branch'),
    lastMessage: tracking(ht(R, 8, '10:13')), nextAttempt: null,
    tracking: [step('placed', ht(R, 8, '10:05')), step('waybill', ht(R, 8, '10:12'), { carrier: 'smsa' }), step('pickedUp', ht(R, 8, '13:40')), step('outForDelivery', ht(R, 8, '15:55')), pending('delivered')],
  }),
  sh('SH-90398', 'OR-55860', RAYHAN, 'PR-0040', 'U-17320', 'redbox', 'ZN-01', 'riyadh', 'sameDay', 'delivered', ht(R, 8, '16:00'), {
    waybill: 'AWB 4471 2129 864', chosenBy: 'cheapest', weightG: 900, items: 3, cooled: 0, fee: sr(25),
    address: tx('الرياض · حي النرجس · شارع أنس بن مالك', 'Riyadh · Al Narjis · Anas Bin Malik Rd'), branch: tx('فرع النرجس', 'Al Narjis branch'),
    lastMessage: tracking(ht(R, 8, '09:29')), nextAttempt: null,
    tracking: [step('placed', ht(R, 8, '09:20')), step('waybill', ht(R, 8, '09:28'), { carrier: 'redbox' }), step('pickedUp', ht(R, 8, '11:30')), step('outForDelivery', ht(R, 8, '14:10')), step('delivered', ht(R, 8, '15:52'))],
  }),
  // Drawn detail (C 1018:1839 / EN 1023:6717).
  sh('SH-90377', 'OR-55844', DAWAA, 'PR-0143', 'U-20951', 'aramex', 'ZN-02', 'jeddah', 'nextDay', 'late', ht(R, 7, '20:00'), {
    late: { reason: tx('العنوان ناقص · رقم المبنى', 'Address incomplete · building no.'), since: ht(R, 7, '20:00'), patientNotified: true },
    waybill: 'AWB 4471 2098 113', chosenBy: 'cheapest', weightG: 1200, items: 3, cooled: 1, fee: sr(25), // ZN-02 next day at order time
    address: tx('جدة · حي الروضة · شارع الأمير سلطان', 'Jeddah · Al Rawdah · Prince Sultan St'), branch: tx('فرع الروضة', 'Al Rawdah branch'),
    lastMessage: { at: ht(R, 7, '19:10'), channels: ['sms', 'whatsapp'], kind: 'late' }, nextAttempt: ht(R, 8, '20:00'),
    tracking: [
      step('placed', ht(R, 6, '15:12')),
      step('waybill', ht(R, 6, '15:20'), { carrier: 'aramex' }),
      step('pickedUp', ht(R, 7, '10:05')),
      step('failed', ht(R, 7, '18:40'), { note: tx('العنوان ناقص', 'address incomplete') }),
      pending('secondAttempt', { by: ht(R, 8, '20:00') }),
      pending('delivered'),
    ],
  }),
  sh('SH-90371', 'OR-55839', NAHDI, null, 'U-19530', 'jnt', 'ZN-03', 'dammam', 'nextDay', 'onTheWay', ht(R, 8, '20:00'), {
    waybill: 'AWB 4471 2087 552', chosenBy: 'cheapest', weightG: 700, items: 2, cooled: 0, fee: sr(25),
    address: tx('الدمام · حي الشاطئ · شارع الخليج', 'Dammam · Al Shati · Al Khaleej Rd'), branch: tx('فرع الشاطئ', 'Al Shati branch'),
    lastMessage: tracking(ht(R, 7, '17:53')), nextAttempt: null,
    tracking: [step('placed', ht(R, 7, '17:45')), step('waybill', ht(R, 7, '17:52'), { carrier: 'jnt' }), step('pickedUp', ht(R, 8, '09:30')), step('outForDelivery', ht(R, 8, '14:20')), pending('delivered')],
  }),
  sh('SH-90366', 'OR-55831', RAYHAN, 'PR-0040', 'U-17654', 'smsa', 'ZN-04', 'abha', 'nextDay', 'preparing', ht(R, 9, '20:00'), {
    waybill: 'AWB 4471 2141 390', chosenBy: 'cheapest', weightG: 450, items: 1, cooled: 0, fee: sr(35),
    address: tx('أبها · حي المنسك · طريق الملك فهد', 'Abha · Al Mansak · King Fahd Rd'), branch: tx('فرع أبها', 'Abha branch'),
    lastMessage: tracking(ht(R, 8, '15:15')), nextAttempt: null,
    tracking: [step('placed', ht(R, 8, '15:05')), step('waybill', ht(R, 8, '15:14'), { carrier: 'smsa' }), pending('pickedUp'), pending('outForDelivery'), pending('delivered')],
  }),
  sh('SH-90359', 'OR-55826', DAWAA, 'PR-0143', 'U-20338', 'spl', 'ZN-02', 'madinah', 'nextDay', 'onTheWay', ht(R, 8, '20:00'), {
    waybill: 'AWB 4471 2076 918', chosenBy: 'cheapest', weightG: 1500, items: 4, cooled: 1, fee: sr(25),
    address: tx('المدينة · حي قباء · شارع قباء', 'Madinah · Quba · Quba Rd'), branch: tx('فرع قباء', 'Quba branch'),
    lastMessage: tracking(ht(R, 7, '19:39')), nextAttempt: null,
    tracking: [step('placed', ht(R, 7, '19:30')), step('waybill', ht(R, 7, '19:38'), { carrier: 'spl' }), step('pickedUp', ht(R, 8, '10:15')), step('outForDelivery', ht(R, 8, '15:30')), pending('delivered')],
  }),
  // Late tab
  sh('SH-90302', 'OR-55791', NAHDI, null, 'U-18066', 'smsa', 'ZN-04', 'taif', 'nextDay', 'late', ht(R, 8, '12:00'), {
    late: { reason: tx('ضغط عند شركة الشحن', 'Carrier backlog'), since: ht(R, 8, '12:00'), patientNotified: false },
    waybill: 'AWB 4471 2052 671', chosenBy: 'cheapest', weightG: 800, items: 2, cooled: 0, fee: sr(35),
    address: tx('الطائف · حي الشهداء · شارع الجيش', 'Taif · Al Shuhada · Al Jaish St'), branch: tx('فرع الطائف', 'Taif branch'),
    lastMessage: tracking(ht(R, 7, '09:49')), nextAttempt: ht(R, 9, '12:00'),
    tracking: [step('placed', ht(R, 7, '09:40')), step('waybill', ht(R, 7, '09:48'), { carrier: 'smsa' }), step('pickedUp', ht(R, 7, '16:00')), pending('outForDelivery', { by: ht(R, 9, '12:00') }), pending('delivered')],
  }),
  sh('SH-90288', 'OR-55776', RAYHAN, 'PR-0040', 'U-15207', 'redbox', 'ZN-01', 'riyadh', 'sameDay', 'late', ht(R, 8, '14:00'), {
    late: { reason: tx('ما أحد استلم', 'No one to receive it'), since: ht(R, 8, '14:00'), patientNotified: false },
    waybill: 'AWB 4471 2117 045', chosenBy: 'cheapest', weightG: 500, items: 1, cooled: 0, fee: sr(25),
    address: tx('الرياض · حي الملقا · شارع أبي بكر الصديق', 'Riyadh · Al Malqa · Abu Bakr Al Siddiq Rd'), branch: tx('فرع الملقا', 'Al Malqa branch'),
    lastMessage: tracking(ht(R, 8, '08:41')), nextAttempt: ht(R, 8, '21:00'),
    tracking: [
      step('placed', ht(R, 8, '08:30')),
      step('waybill', ht(R, 8, '08:40'), { carrier: 'redbox' }),
      step('pickedUp', ht(R, 8, '11:20')),
      step('failed', ht(R, 8, '13:50'), { note: tx('ما أحد استلم', 'no one to receive it') }),
      pending('secondAttempt', { by: ht(R, 8, '21:00') }),
      pending('delivered'),
    ],
  }),
]

// cities: the city keys a zone covers (data.city.*); ZN-04 «باقي مناطق المملكة» = every city not in another zone (rest).
// pendingFees: a scheduled fee change { sameDay?, nextDay?, from (ISO), auditId } (none seeded; the Edit zone flow sets it).
export const zones = [
  { id: 'ZN-01', name: tx('الرياض', 'Riyadh'), cities: ['riyadh'], cutoff: '14:00', nextDayOnly: false, fees: { sameDay: sr(25), nextDay: sr(20) }, status: 'active', ordersThisMonth: 6840, pendingFees: null },
  { id: 'ZN-02', name: tx('جدة · مكة · المدينة', 'Jeddah · Makkah · Madinah'), cities: ['jeddah', 'makkah', 'madinah'], cutoff: '14:00', nextDayOnly: false, fees: { sameDay: sr(30), nextDay: sr(25) }, status: 'active', ordersThisMonth: 4215, pendingFees: null },
  { id: 'ZN-03', name: tx('الدمام · الخبر', 'Dammam · Khobar'), cities: ['dammam', 'khobar'], cutoff: '14:00', nextDayOnly: false, fees: { sameDay: sr(30), nextDay: sr(25) }, status: 'active', ordersThisMonth: 2390, pendingFees: null },
  { id: 'ZN-04', name: tx('باقي مناطق المملكة', 'Rest of the Kingdom'), cities: [], rest: true, cutoff: null, nextDayOnly: true, fees: { sameDay: null, nextDay: sr(35) }, status: 'active', ordersThisMonth: 1960, pendingFees: null, feeHistory: [{ nextDay: sr(30), until: hd(M.jumada2, 14) }] },
]

// Shipping › Settings (C 1017:2085; WAVE8_MAP §12.3). OTO status / last sync read data.integrations `oto`.
// lastChangeId = the newest seeded shipping-settings audit entry (cut-off 1:00 → 2:00 pm, applies 1 Jumada II).
// cityOptions = the Wave 8 list of cities a New zone could take; Wave 9 reads Settings › Cities (data.cities) instead.
export const shippingSettings = {
  deliveryDays: 'satThu',
  sameDayCutoff: '14:00',
  autoWaybill: true,
  trackingLink: true,
  carrierRule: 'cheapest',
  account: 'nabdi-ops',
  carriers: 27,
  lastChangeId: 'AU-20812',
  cityOptions: ['buraydah', 'unaizah', 'arrass', 'hail', 'tabuk', 'jazan', 'najran'],
}
