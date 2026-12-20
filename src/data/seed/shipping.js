// Shipments and zones (WAVE1_MAP §6 Shipping; C 1017:55 / 1017:1172 / 1017:1619). Fees in halalas.
// Moment (brief §6a): SH-90377 late. Shipping badge = status late (3, all drawn on the Late tab).
// The waybill order numbers (OR-55xxx) are drawn text, kept as orderRef: they are not rows of the Bookings list.
// Pharmacy names are each Shipping frame's own spelling; providerId links the canonical record where one exists.
import { tx, hd, ht, sr, M } from './h'

const R = M.rajab
const RAYHAN = tx('صيدلية الريحان', 'Al Rayhan')
// Figma draws two real pharmacy chains here («صيدليات الدواء», «صيدلية النهدي»). The demo uses fictional names only
// (brief §6a): the first becomes our Dar Al-Dawa (PR-0143, Jeddah), the second a fictional «صيدلية الواحة».
const DAWAA = tx('صيدلية دار الدواء', 'Dar Al-Dawa Pharmacy')
const NAHDI = tx('صيدلية الواحة', 'Al Waha Pharmacy')

const sh = (id, orderRef, from, providerId, userId, carrier, zoneId, city, speed, status, dueAt, more = {}) => ({ id, orderRef, from, providerId, userId, carrier, zoneId, city, speed, status, dueAt, late: null, ...more })

export const shipments = [
  sh('SH-90412', 'OR-55871', RAYHAN, 'PR-0040', 'U-20417', 'smsa', 'ZN-01', 'riyadh', 'sameDay', 'onTheWay', ht(R, 8, '18:00')),
  sh('SH-90398', 'OR-55860', RAYHAN, 'PR-0040', 'U-17320', 'redbox', 'ZN-01', 'riyadh', 'sameDay', 'delivered', ht(R, 8, '16:00')),
  sh('SH-90377', 'OR-55844', DAWAA, 'PR-0143', 'U-20951', 'aramex', 'ZN-02', 'jeddah', 'nextDay', 'late', ht(R, 7, '20:00'), {
    late: { reason: tx('العنوان ناقص · رقم المبنى', 'Address incomplete · building no.'), since: ht(R, 7, '20:00'), patientNotified: true },
  }),
  sh('SH-90371', 'OR-55839', NAHDI, null, 'U-19530', 'jnt', 'ZN-03', 'dammam', 'nextDay', 'onTheWay', ht(R, 8, '20:00')),
  sh('SH-90366', 'OR-55831', RAYHAN, 'PR-0040', 'U-17654', 'smsa', 'ZN-04', 'abha', 'nextDay', 'preparing', ht(R, 9, '20:00')),
  sh('SH-90359', 'OR-55826', DAWAA, 'PR-0143', 'U-20338', 'spl', 'ZN-02', 'madinah', 'nextDay', 'onTheWay', ht(R, 8, '20:00')),
  // Late tab
  sh('SH-90302', 'OR-55791', NAHDI, null, 'U-18066', 'smsa', 'ZN-04', 'taif', 'nextDay', 'late', ht(R, 8, '12:00'), {
    late: { reason: tx('ضغط عند شركة الشحن', 'Carrier backlog'), since: ht(R, 8, '12:00'), patientNotified: false },
  }),
  sh('SH-90288', 'OR-55776', RAYHAN, 'PR-0040', 'U-15207', 'redbox', 'ZN-01', 'riyadh', 'sameDay', 'late', ht(R, 8, '14:00'), {
    late: { reason: tx('ما أحد استلم', 'No one to receive it'), since: ht(R, 8, '14:00'), patientNotified: false },
  }),
]

export const zones = [
  { id: 'ZN-01', name: tx('الرياض', 'Riyadh'), cutoff: '14:00', nextDayOnly: false, fees: { sameDay: sr(25), nextDay: sr(20) }, status: 'active', ordersThisMonth: 6840 },
  { id: 'ZN-02', name: tx('جدة · مكة · المدينة', 'Jeddah · Makkah · Madinah'), cutoff: '14:00', nextDayOnly: false, fees: { sameDay: sr(30), nextDay: sr(25) }, status: 'active', ordersThisMonth: 4215 },
  { id: 'ZN-03', name: tx('الدمام · الخبر', 'Dammam · Khobar'), cutoff: '14:00', nextDayOnly: false, fees: { sameDay: sr(30), nextDay: sr(25) }, status: 'active', ordersThisMonth: 2390 },
  { id: 'ZN-04', name: tx('باقي مناطق المملكة', 'Rest of the Kingdom'), cutoff: null, nextDayOnly: true, fees: { sameDay: null, nextDay: sr(35) }, status: 'active', ordersThisMonth: 1960, feeHistory: [{ nextDay: sr(30), until: hd(M.jumada2, 14) }] },
]

