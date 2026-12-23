// Bookings, home visits, pharmacy orders and tickets (WAVE1_MAP §6 Bookings; B 1003:54 … 1003:4640).
// Rows keep the provider name each Bookings frame draws (providerName); providerId links the canonical record.
// Moment (brief §6a): BK-48172 cancelled by the provider with auto refund RF-0908 · OR-11846 arrived incomplete with
// ticket NB-T-2304 (open, 5 h left) · NB-T-2309 escalated, 40 min over.
// Extra fictional rows so the [A] stats compute: 2 more late pharmacy orders (OR-11853, OR-11855; «متأخرة 3»), 1 more
// incomplete order (OR-11839; «وصلت ناقصة 2»), and 19 more open tickets + 2 resolved («تذاكر مفتوحة 23», «8 منها جديدة
// اليوم», «قربت تتأخر 3» = NB-T-2304 + NB-T-2301 + NB-T-2307, «متأخرة 1» = NB-T-2309). SLA = 48 h from opening.
import { tx, ht, sr, M } from './h'

const R = M.rajab
const TAIBA_SPEC = tx('مستشفى طيبة التخصصي', 'Taiba Specialist Hospital')
const TAIBA_HOME = tx('مستشفى طيبة · الرعاية المنزلية', 'Taiba Hospital · Home care')
const RAYHAN = tx('صيدليات الريحان الطبية', 'Al Rayhan Pharmacies')

// V1.5 tracking helpers (home-visits.js documents the shape).
const DAY = '2026-12-17' // 8 Rajab 1448, the demo day
const person = (ar, en, iAr, iEn, roleAr, roleEn) => ({ name: tx(ar, en), initials: tx(iAr, iEn), role: tx(roleAr, roleEn) })
const car = (typeAr, typeEn, id, number, letters, lettersAr) => ({ type: tx(typeAr, typeEn), id, plate: { number, letters, lettersAr } })
const ev = (step, at, more = {}) => ({ step, at, ...more })
const lg = (type, at, more = {}) => ({ type, at, ...more })
const track = (t) => ({ position: null, overview: null, districtArea: null, etaAt: null, distanceKm: null, link: null, linkSentAt: null, linkChannels: [], ...t })
const live = (id, userId, service, providerId, providerName, window, p) => ({
  id, kind: 'homeVisit', userId, service, providerId, providerName, at: ht(R, 8, window), status: p.arrived ? 'atPatient' : 'onTheWay', amount: sr(p.amount), extra: true,
  tracking: track({
    practitioner: p.practitioner, vehicle: p.vehicle, district: p.district, overview: p.overview,
    position: p.arrived ? null : { x: 0.6, y: 0.4, updatedAt: `${DAY}T16:29:45+03:00` },
    districtArea: { x: 0.35, y: 0.62, rx: 0.14, ry: 0.2 },
    etaAt: p.eta ? ht(R, 8, p.eta) : null, distanceKm: p.km ?? null,
    events: [ev('requested', ht(R, 7, '19:10')), ev('assigned', ht(R, 8, '08:30'), { auto: true }), ev('left', ht(R, 8, p.left)), ...(p.arrived ? [ev('arrived', ht(R, 8, p.arrived))] : [])],
    log: [lg('requested', ht(R, 7, '19:10')), lg('paid', ht(R, 7, '19:11'), { method: 'mada' }), lg('assigned', ht(R, 8, '08:30'), { auto: true }), lg('left', ht(R, 8, p.left))],
  }),
})
const TAWAZUN = tx('مركز توازن للعلاج الطبيعي', 'Tawazun Physio Centre')
const EXTRA_LIVE = [
  live('HC-3323', 'U-21877', tx('تغيير ضماد جرح', 'Wound dressing'), 'PR-0009', TAIBA_HOME, '16:50', {
    amount: 260, left: '16:22', eta: '16:47', km: 5.2, overview: { x: 0.18, y: 0.64 }, district: tx('الروضة، جدة', 'Al-Rawdah, Jeddah'),
    practitioner: person('هند العمري', 'Hind Al-Omari', 'هع', 'HO', 'ممرضة', 'Nurse'), vehicle: car('سيارة رعاية منزلية', 'Home care car', 'HC-05', '3323', 'T J D', 'ط ج د'),
  }),
  live('HC-3322', 'U-22015', tx('علاج طبيعي', 'Physiotherapy'), 'PR-0128', TAWAZUN, '17:00', {
    amount: 320, left: '16:25', eta: '16:52', km: 6.8, overview: { x: 0.8, y: 0.58 }, district: tx('النرجس، الرياض', 'Al-Narjis, Riyadh'),
    practitioner: person('ريما الحارثي', 'Rima Al-Harthi', 'رح', 'RH', 'أخصائية علاج طبيعي', 'Physiotherapist'), vehicle: car('سيارة علاج طبيعي', 'Physiotherapy car', 'TW-01', '3322', 'R N J', 'ر ن ج'),
  }),
  live('HC-3321', 'U-21460', tx('تمريض منزلي', 'Home nursing'), 'PR-0128', TAWAZUN, '16:40', {
    amount: 450, left: '16:15', eta: '16:41', km: 2.9, overview: { x: 0.85, y: 0.72 }, district: tx('العليا، الرياض', 'Al-Olaya, Riyadh'),
    practitioner: person('تركي الدوسري', 'Turki Al-Dosari', 'تد', 'TD', 'ممرض', 'Nurse'), vehicle: car('سيارة رعاية منزلية', 'Home care car', 'TW-02', '3321', 'R L A', 'ر ل ا'),
  }),
  live('HC-3320', 'U-21352', tx('سحب عينات', 'Sample collection'), 'PR-0009', TAIBA_HOME, '16:00', {
    amount: 180, left: '15:35', arrived: '15:58', overview: { x: 0.39, y: 0.72 }, district: tx('الشوقية، مكة', 'Al-Shawqiyah, Makkah'),
    practitioner: person('نواف الزهراني', 'Nawaf Al-Zahrani', 'نز', 'NZ', 'فني مختبر', 'Lab technician'), vehicle: car('سيارة سحب عينات', 'Sample collection car', 'HC-06', '3320', 'T M K', 'ط م ك'),
  }),
  live('HC-3319', 'U-20688', tx('تمريض منزلي', 'Home nursing'), 'PR-0128', TAWAZUN, '16:15', {
    amount: 450, left: '15:50', arrived: '16:12', overview: { x: 0.74, y: 0.76 }, district: tx('الملز، الرياض', 'Al-Malaz, Riyadh'),
    practitioner: person('ماجد السبيعي', 'Majed Al-Subaie', 'مس', 'MS', 'ممرض', 'Nurse'), vehicle: car('سيارة رعاية منزلية', 'Home care car', 'TW-04', '3319', 'R M Z', 'ر م ز'),
  }),
]

export const bookings = [
  // ---- Bookings
  { id: 'BK-48211', kind: 'booking', userId: 'U-20417', service: tx('أسنان', 'Dentistry'), providerId: 'PR-0009', providerName: TAIBA_SPEC, at: ht(R, 10, '17:30'), status: 'confirmed', amount: sr(350) },
  { id: 'BK-48207', kind: 'booking', userId: 'U-17320', service: tx('جلدية', 'Dermatology'), providerId: 'PR-0058', providerName: tx('مجمع عيادات الأندلس', 'Al-Andalus Clinics Complex'), at: ht(R, 9, '19:00'), status: 'confirmed', amount: sr(280) },
  { id: 'BK-48190', kind: 'booking', userId: 'U-20951', service: tx('أطفال', 'Paediatrics'), providerId: 'PR-0009', providerName: TAIBA_SPEC, at: ht(R, 8, '16:15'), status: 'attended', amount: sr(220) },
  { id: 'BK-48172', kind: 'booking', userId: 'U-19866', service: tx('عظام', 'Orthopaedics'), providerId: 'PR-0017', providerName: tx('مستشفى رواء التخصصي', 'Rawa Specialist Hospital'), at: ht(R, 7, '18:00'), status: 'providerCancelled', amount: sr(1350), refundId: 'RF-0908' },
  { id: 'BK-48166', kind: 'booking', userId: 'U-21003', service: tx('سمعيات', 'Audiology'), providerId: 'PR-0063', providerName: tx('عيادات سمع الطبية', 'Samaa Medical Clinics'), at: ht(R, 7, '11:00'), status: 'noShow', amount: sr(180) },
  // V1.5: Munira's past booking (her profile «3 حجوزات», CODE_CHAT V1.5 §7).
  { id: 'BK-47702', kind: 'booking', userId: 'U-21118', service: tx('باطنية', 'Internal medicine'), providerId: 'PR-0009', providerName: TAIBA_SPEC, at: ht(M.jumada2, 15, '19:00'), status: 'completed', amount: sr(280) },
  // ---- Home visits
  // V1.5 (CODE_CHAT_MAIN_PORTAL_V1_5 §7, user decisions 2026-12-23): live tracking. Status is derived from tracking.events
  // + the demo clock (home-visits.js liveRecord); the stored status / lateMinutes match it at the demo moment.
  // HC-3316 / HC-3312 moved to new active patients (Salman and Faisal stay blocked); HC-3316's Finance story
  // (NB-T-2310, RF-0881) is kept as approved; the patient's new ticket is NB-T-2327 (NB-T-2318 is Munira's medicine).
  { id: 'HC-3318', kind: 'homeVisit', userId: 'U-21118', service: tx('تمريض منزلي', 'Home nursing'), providerId: 'PR-0009', providerName: TAIBA_HOME, at: ht(R, 8, '16:45'), status: 'onTheWay', amount: sr(450),
    tracking: track({
      practitioner: person('منى الغامدي', 'Mona Al-Ghamdi', 'مغ', 'MG', 'ممرضة', 'Nurse'),
      vehicle: car('سيارة رعاية منزلية', 'Home care car', 'HC-04', '3318', 'T B N', 'ط ب ن'),
      district: tx('العزيزية، مكة', 'Al-Aziziyah, Makkah'),
      position: { x: 0.71, y: 0.29, updatedAt: `${DAY}T16:29:30+03:00` },
      overview: { x: 0.32, y: 0.48 },
      districtArea: { x: 0.3, y: 0.7, rx: 0.14, ry: 0.2 },
      etaAt: ht(R, 8, '16:48'), distanceKm: 4.6, link: 'nabdi.sa/t/3318', linkSentAt: ht(R, 8, '16:18'), linkChannels: ['sms', 'whatsapp'],
      events: [ev('requested', ht(R, 6, '20:40')), ev('assigned', ht(R, 7, '10:05'), { auto: true }), ev('left', ht(R, 8, '16:18'))],
      log: [lg('requested', ht(R, 6, '20:40')), lg('paid', ht(R, 6, '20:41'), { method: 'mada' }), lg('assigned', ht(R, 7, '10:05'), { auto: true }), lg('left', ht(R, 8, '16:18')), lg('linkSent', ht(R, 8, '16:18'), { channels: ['sms', 'whatsapp'] })],
    }) },
  { id: 'HC-3316', kind: 'homeVisit', userId: 'U-20533', service: tx('سحب عينات', 'Sample collection'), providerId: 'PR-0146', providerName: tx('مختبرات دقة الطبية', 'Diqqa Medical Labs'), at: ht(R, 8, '16:10'), status: 'late', lateMinutes: 20, amount: sr(180), ticketId: 'NB-T-2327',
    tracking: track({
      practitioner: person('عمر الحازمي', 'Omar Al-Hazmi', 'عح', 'OH', 'فني مختبر', 'Lab technician'),
      vehicle: car('سيارة سحب عينات', 'Sample collection car', 'DQ-02', '3316', 'D Q H', 'د ق ه'),
      district: tx('قباء، المدينة', 'Quba, Madinah'),
      position: { x: 0.66, y: 0.34, updatedAt: `${DAY}T16:29:30+03:00` },
      overview: { x: 0.59, y: 0.33 },
      districtArea: { x: 0.33, y: 0.66, rx: 0.14, ry: 0.2 },
      etaAt: ht(R, 8, '16:50'), distanceKm: 3.4, link: 'nabdi.sa/t/3316', linkSentAt: ht(R, 8, '16:05'), linkChannels: ['sms', 'whatsapp'],
      events: [ev('requested', ht(R, 7, '18:15')), ev('assigned', ht(R, 8, '09:30'), { by: 'coordinator' }), ev('left', ht(R, 8, '16:05'))],
      log: [lg('requested', ht(R, 7, '18:15')), lg('paid', ht(R, 7, '18:16'), { method: 'mada' }), lg('assigned', ht(R, 8, '09:30'), { by: 'coordinator' }), lg('left', ht(R, 8, '16:05')), lg('ticketOpened', ht(R, 8, '16:24'), { ticketId: 'NB-T-2327' })],
    }) },
  { id: 'HC-3312', kind: 'homeVisit', userId: 'U-21907', service: tx('علاج طبيعي', 'Physiotherapy'), providerId: 'PR-0128', providerName: tx('مركز توازن للعلاج الطبيعي', 'Tawazun Physio Centre'), at: ht(R, 9, '17:00'), status: 'scheduled', amount: sr(320),
    tracking: track({
      practitioner: person('راكان العنزي', 'Rakan Al-Anazi', 'رع', 'RA', 'أخصائي علاج طبيعي', 'Physiotherapist'),
      vehicle: car('سيارة علاج طبيعي', 'Physiotherapy car', 'TW-03', '3312', 'R K N', 'ر ك ن'),
      district: tx('الملقا، الرياض', 'Al-Malqa, Riyadh'),
      link: 'nabdi.sa/t/3312',
      events: [ev('requested', ht(R, 6, '13:20')), ev('assigned', ht(R, 7, '11:40'), { by: 'coordinator' })],
      log: [lg('requested', ht(R, 6, '13:20')), lg('paid', ht(R, 6, '13:21'), { method: 'mada' }), lg('assigned', ht(R, 7, '11:40'), { by: 'coordinator' })],
    }) },
  { id: 'HC-3307', kind: 'homeVisit', userId: 'U-20417', service: tx('فحص منزلي', 'Home check-up'), providerId: 'PR-0009', providerName: tx('مستشفى طيبة · الرعاية المنزلية', 'Taiba Home care'), at: ht(R, 2, '10:00'), status: 'completed', amount: sr(4500), refundId: 'RF-0912', forFamily: 'mother',
    // Completed: times only, no position (privacy §6e). Arrived 2 h after the window (= NB-T-2296 «الفريق وصل متأخر ساعتين»).
    tracking: track({
      practitioner: person('هند الشهري', 'Hind Al-Shehri', 'هش', 'HS', 'ممرضة', 'Nurse'),
      vehicle: car('سيارة رعاية منزلية', 'Home care car', 'HC-02', '3307', 'T B H', 'ط ب ه'),
      district: tx('النسيم، مكة', 'Al-Naseem, Makkah'),
      events: [ev('requested', ht(R, 1, '19:30')), ev('assigned', ht(R, 1, '21:00'), { auto: true }), ev('left', ht(R, 2, '11:10')), ev('arrived', ht(R, 2, '12:00')), ev('confirmed', ht(R, 2, '12:03')), ev('done', ht(R, 2, '12:35'))],
      log: [lg('requested', ht(R, 1, '19:30')), lg('paid', ht(R, 1, '19:31'), { method: 'mada' }), lg('assigned', ht(R, 1, '21:00'), { auto: true }), lg('left', ht(R, 2, '11:10')), lg('done', ht(R, 2, '12:35')), lg('refundRaised', ht(R, 8, '11:20'), { refundId: 'RF-0912', ticketId: 'NB-T-2296' })],
    }) },
  // Extra, fictional live visits (user decision 2026-12-23) so «الكل · 7» = 4 on the way + 2 at the patient + 1 late and the
  // 7 pins are data. Cities follow the map pills (Jeddah, Makkah, Riyadh). Listed after the 4 drawn rows.
  ...EXTRA_LIVE,
  // ---- Pharmacy orders
  { id: 'OR-11846', kind: 'pharmacy', userId: 'U-20417', service: tx('أربعة أصناف', '4 items'), items: 4, providerId: 'PR-0040', providerName: RAYHAN, at: ht(R, 6, '14:10'), status: 'incomplete', amount: sr(186), ticketId: 'NB-T-2304', refundId: 'RF-0915' },
  { id: 'OR-11851', kind: 'pharmacy', userId: 'U-20951', service: tx('صنفين', '2 items'), items: 2, providerId: 'PR-0143', providerName: tx('صيدلية دار الدواء', 'Dar Al-Dawa Pharmacy'), at: ht(R, 6, '21:40'), status: 'late', amount: sr(92), ticketId: 'NB-T-2309' },
  { id: 'OR-11858', kind: 'pharmacy', userId: 'U-17320', service: tx('ثلاثة أصناف', '3 items'), items: 3, providerId: 'PR-0040', providerName: RAYHAN, at: ht(R, 8, '09:05'), status: 'shipping', amount: sr(240) },
  { id: 'OR-11820', kind: 'pharmacy', userId: 'U-20417', service: tx('صنفين', '2 items'), items: 2, providerId: 'PR-0040', providerName: RAYHAN, at: ht(R, 5, '16:30'), status: 'delivered', amount: sr(118) },
  // Extra, fictional
  { id: 'OR-11853', kind: 'pharmacy', userId: 'U-15207', service: tx('ثلاثة أصناف', '3 items'), items: 3, providerId: 'PR-0040', providerName: RAYHAN, at: ht(R, 7, '10:20'), status: 'late', amount: sr(154) },
  { id: 'OR-11855', kind: 'pharmacy', userId: 'U-18066', service: tx('صنفين', '2 items'), items: 2, providerId: 'PR-0079', providerName: tx('صيدلية ديم', 'Deem Pharmacy'), at: ht(R, 7, '19:45'), status: 'late', amount: sr(78) },
  // Wave 3 (Noura's Bookings tab A 31:6926; WAVE3_MAP §2.4): her son's visit and a cancelled + refunded cleaning.
  { id: 'BK-47930', kind: 'booking', userId: 'U-20417', service: tx('كشف أطفال', 'Paediatrics visit'), forFamily: 'son', providerId: 'PR-0017', providerName: tx('مستشفى رواء التخصصي', 'Rawa Specialist Hospital'), at: ht(M.jumada2, 20, '17:00'), status: 'completed', amount: sr(300) },
  { id: 'BK-47512', kind: 'booking', userId: 'U-20417', service: tx('تنظيف أسنان', 'Dental cleaning'), providerId: 'PR-0031', providerName: tx('عيادات نجد سمايل', 'Najd Smile Clinics'), at: ht(M.jumada2, 9, '18:30'), status: 'cancelled', refunded: true, amount: sr(300), ticketId: 'NB-T-1988' },
  // Wave 3: Khalid's second upcoming booking (Block dialog A 39:12238 «2 حجوزات جاية»), fictional. Wave 7: it is the dental
  // cleaning MS-7731902 / MS-7731888 remind him of (C 1008:2477 «الحجز BK-48213»; was BK-48219, internal medicine).
  { id: 'BK-48213', kind: 'booking', userId: 'U-17320', service: tx('تنظيف أسنان', 'Dental cleaning'), providerId: 'PR-0031', providerName: tx('عيادات نجد سمايل', 'Najd Smile Clinics'), at: ht(R, 11, '10:00'), status: 'confirmed', amount: sr(300) },
  // Wave 8 (WAVE8_MAP §12.5): Munira's booking behind Noof chat NF-88213 — charged twice: one payment went through, the
  // second is held by the bank (returns within 3 working days). Ticket NB-T-2287.
  { id: 'BK-48390', kind: 'booking', userId: 'U-15207', service: tx('باطنية', 'Internal medicine'), providerId: 'PR-0009', providerName: TAIBA_SPEC, at: ht(R, 10, '18:00'), status: 'confirmed', amount: sr(350), ticketId: 'NB-T-2287', payments: [{ status: 'ok', amount: sr(350), at: ht(R, 8, '16:02') }, { status: 'held', amount: sr(350), at: ht(R, 8, '16:02') }] },
  { id: 'OR-11839', kind: 'pharmacy', userId: 'U-19530', service: tx('خمسة أصناف', '5 items'), items: 5, providerId: 'PR-0035', providerName: tx('صيدليات نخيل', 'Nakheel Pharmacies'), at: ht(R, 5, '12:30'), status: 'incomplete', amount: sr(312), ticketId: 'NB-T-2301' },
]

/** One ticket. Opens at `opened`, SLA `slaHours` (48 h by default; B 1007:4890 draws 24 h on NB-T-2309). */
function t(id, subject, p) {
  const [om, od, ot] = p.opened
  const openedAt = ht(om, od, ot)
  const slaHours = p.slaHours ?? 48
  const due = new Date(Date.parse(openedAt) + slaHours * 3600000 + 3 * 3600000)
  const dueAt = `${due.toISOString().slice(0, 16)}:00+03:00`
  const { opened, ...rest } = p
  void opened
  return { id, subject, status: 'open', userId: null, providerId: null, bookingId: null, escalatedTo: null, slaHours, createdAt: openedAt, dueAt, ...rest }
}

export const tickets = [
  // ---- Drawn
  t('NB-T-2309', tx('الشحنة متأخرة يومين', 'Order two days late'), { userId: 'U-20951', ownerId: 'AD-02', category: 'shipping', bookingId: 'OR-11851', status: 'escalated', escalatedTo: 'AD-03', escalatedAt: ht(R, 8, '14:40'), escalatedAuto: true, source: 'whatsapp', slaHours: 24, opened: [R, 7, '14:40'] }), // Figma B 1007:4890: 24 h from 7 Rajab 2:40 pm → over since 2:40 pm today (computed: 1 h 50 min over at 4:30 pm)
  t('NB-T-2304', tx('طلب صيدلية وصل ناقص', 'Pharmacy order arrived incomplete'), { userId: 'U-20417', ownerId: 'AD-07', category: 'provider', bookingId: 'OR-11846', source: 'app', takenAt: ht(R, 7, '10:10'), opened: [R, 6, '20:02'] }), // Figma B 1007:3656: opened 8:02 pm (as the order + thread) → computed «باقي 3 ساعات» at 4:30 pm
  t('NB-T-2311', tx('الدفع انخصم مرتين', 'Charged twice'), { userId: 'U-17320', ownerId: 'AD-04', category: 'payment', opened: [R, 7, '01:30'] }), // 9 h left
  t('NB-T-2306', tx('نوف ما فهمت طلبي', 'Noof didn’t understand me'), { userId: 'U-21003', ownerId: 'AD-07', category: 'noof', opened: [R, 7, '16:30'] }), // 1 day left
  // ---- Extra, fictional: 2 more close to SLA (5 h 20 min and 5 h 40 min left)
  t('NB-T-2301', tx('الطلب وصل ناقص صنفين', 'Order arrived two items short'), { userId: 'U-19530', ownerId: 'AD-07', category: 'provider', bookingId: 'OR-11839', opened: [R, 6, '21:50'] }),
  t('NB-T-2307', tx('الموعد تأجّل بدون ما يبلغوني', 'Appointment moved without telling me'), { userId: 'U-15207', ownerId: 'AD-03', category: 'provider', opened: [R, 6, '22:10'] }),
  // ---- Extra, fictional: opened 7 Rajab
  t('NB-T-2302', tx('ما قدرت أغيّر موعدي من التطبيق', 'Couldn’t change my appointment in the app'), { userId: 'U-19866', ownerId: 'AD-07', category: 'noof', opened: [R, 7, '09:10'] }),
  t('NB-T-2310', tx('اعتراض على خصم 180 ر.س في HC-3316', 'Disputes a SAR 180 deduction on HC-3316'), { providerId: 'PR-0146', ownerId: 'AD-04', category: 'payment', bookingId: 'HC-3316', opened: [R, 7, '10:00'] }),
  t('NB-T-2305', tx('نوف كررت نفس الرد', 'Noof repeated the same reply'), { userId: 'U-20951', ownerId: 'AD-07', category: 'noof', opened: [R, 7, '11:25'] }),
  t('NB-T-2312', tx('الطلب انشحن لعنوان قديم', 'Order shipped to an old address'), { userId: 'U-18066', ownerId: 'AD-02', category: 'shipping', opened: [R, 7, '13:20'] }),
  t('NB-T-2314', tx('النقاط ما انضافت بعد الزيارة', 'Points not added after my visit'), { userId: 'U-19866', ownerId: 'AD-07', category: 'payment', opened: [R, 7, '15:05'] }),
  t('NB-T-2315', tx('الدكتور تأخر ساعة عن الموعد', 'The doctor was an hour late'), { userId: 'U-17320', ownerId: 'AD-03', category: 'provider', opened: [R, 7, '18:40'] }),
  t('NB-T-2316', tx('ما وصلني استرداد الإلغاء', 'My cancellation refund hasn’t arrived'), { userId: 'U-21003', ownerId: 'AD-04', category: 'payment', opened: [R, 7, '20:15'] }),
  t('NB-T-2317', tx('نوف حجزت لي فرع غلط', 'Noof booked the wrong branch'), { userId: 'U-19530', ownerId: 'AD-07', category: 'noof', opened: [R, 7, '23:30'] }),
  t('NB-T-2318', tx('الدواء وصل بدون تبريد', 'Medicine arrived without cooling'), { userId: 'U-21118', ownerId: 'AD-02', category: 'shipping', opened: [R, 7, '23:50'] }),
  // ---- Extra, fictional: opened today (8 Rajab) — «8 منها جديدة اليوم»
  t('NB-T-2319', tx('الفاتورة فيها خدمة ما أخذتها', 'Invoice has a service I didn’t get'), { userId: 'U-20951', ownerId: 'AD-03', category: 'provider', opened: [R, 8, '07:45'] }),
  // Wave 8 (WAVE8_MAP §12.5, lead decision 3): was the fictional NB-T-2320; re-ided as Noof's payment ticket for NF-88213
  // (Munira, BK-48390), opened by the handover at 4:19 pm today, so Wave 4's «23 · 8 جديدة اليوم» don't move.
  t('NB-T-2287', tx('انخصم مبلغ الحجز مرتين', 'Booking charged twice'), { userId: 'U-15207', ownerId: 'AD-04', category: 'payment', bookingId: 'BK-48390', source: 'noof', conversationId: 'NF-88213', opened: [R, 8, '16:19'] }),
  t('NB-T-2321', tx('المندوب ما رد على الجوال', 'The courier didn’t answer the phone'), { userId: 'U-18066', ownerId: 'AD-02', category: 'shipping', opened: [R, 8, '09:05'] }),
  t('NB-T-2322', tx('نوف ما فهمت اسم الدواء', 'Noof didn’t get the medicine name'), { userId: 'U-20338', ownerId: 'AD-07', category: 'noof', opened: [R, 8, '09:40'] }),
  t('NB-T-2323', tx('العيادة طلبت أدفع كاش', 'The clinic asked me to pay cash'), { userId: 'U-19530', ownerId: 'AD-03', category: 'provider', opened: [R, 8, '10:30'] }),
  t('NB-T-2324', tx('تمارا رفضت الدفعة', 'Tamara declined the payment'), { userId: 'U-17320', ownerId: 'AD-04', category: 'payment', opened: [R, 8, '11:50'] }),
  t('NB-T-2325', tx('الطلب راح لمدينة ثانية', 'The order went to another city'), { userId: 'U-15207', ownerId: 'AD-02', category: 'shipping', opened: [R, 8, '13:15'] }),
  t('NB-T-2326', tx('الحجز ما ظهر عند المزود', 'The booking didn’t show at the provider'), { userId: 'U-21003', ownerId: 'AD-07', category: 'provider', opened: [R, 8, '14:40'] }),
  // V1.5: the patient on HC-3316 asks where the technician is (Figma draws NB-T-2318, taken by Munira's medicine ticket →
  // NB-T-2327, user decision 2026-12-23). Opened 4:24 PM, Sara Al-Anazi, «باقي 47 ساعة».
  t('NB-T-2327', tx('المريض يسأل وين الفني', 'Patient asks where the technician is'), { userId: 'U-20533', providerId: 'PR-0146', ownerId: 'AD-07', category: 'provider', bookingId: 'HC-3316', opened: [R, 8, '16:24'] }),
  // ---- Extra, fictional: resolved
  t('NB-T-2295', tx('ما وصلني رابط التتبع', 'Didn’t get the tracking link'), { userId: 'U-15207', ownerId: 'AD-02', category: 'shipping', status: 'resolved', resolvedAt: ht(R, 5, '12:40'), opened: [R, 4, '17:20'] }),
  // Wave 3: Noura's closed complaints (Complaints tab A 32:7467; WAVE3_MAP §2.6). NB-T-2231 ended with 200 points.
  t('NB-T-2231', tx('تأخر الموعد ساعة', 'Appointment an hour late'), { userId: 'U-20417', ownerId: 'AD-07', category: 'provider', status: 'resolved', resolvedAt: ht(M.jumada2, 22, '13:10'), resolution: tx('انحلّت بتعويض 200 نقطة', 'resolved with 200 points'), opened: [M.jumada2, 21, '19:30'] }),
  t('NB-T-1988', tx('استرداد حجز ملغي', 'Refund for a cancelled booking'), { userId: 'U-20417', ownerId: 'AD-04', category: 'payment', bookingId: 'BK-47512', status: 'resolved', resolvedAt: ht(M.jumada2, 9, '15:45'), resolution: tx('رجع المبلغ كامل خلال يومين', 'full refund within two days'), opened: [M.jumada2, 9, '11:20'] }),
  // Wave 4: the complaint behind RF-0912 (B 1008:4583 «التذكرة NB-T-2296»), closed once the partial refund was sent to Finance.
  t('NB-T-2296', tx('الفريق وصل متأخر ساعتين', 'The team came 2 hours late'), { userId: 'U-20417', ownerId: 'AD-07', category: 'provider', bookingId: 'HC-3307', refundId: 'RF-0912', status: 'resolved', resolvedAt: ht(R, 8, '11:20'), resolution: tx('رفعنا طلب استرداد جزئي RF-0912', 'partial refund RF-0912 sent to Finance'), opened: [R, 7, '21:15'] }),
  t('NB-T-2299', tx('سعر الكشف يختلف عن التطبيق', 'Visit price differs from the app'), { userId: 'U-20338', ownerId: 'AD-07', category: 'provider', status: 'resolved', resolvedAt: ht(R, 6, '10:05'), opened: [R, 5, '20:10'] }),
]
