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

export const bookings = [
  // ---- Bookings
  { id: 'BK-48211', kind: 'booking', userId: 'U-20417', service: tx('أسنان', 'Dentistry'), providerId: 'PR-0009', providerName: TAIBA_SPEC, at: ht(R, 10, '17:30'), status: 'confirmed', amount: sr(350) },
  { id: 'BK-48207', kind: 'booking', userId: 'U-17320', service: tx('جلدية', 'Dermatology'), providerId: 'PR-0058', providerName: tx('مجمع عيادات الأندلس', 'Al-Andalus Clinics Complex'), at: ht(R, 9, '19:00'), status: 'confirmed', amount: sr(280) },
  { id: 'BK-48190', kind: 'booking', userId: 'U-20951', service: tx('أطفال', 'Paediatrics'), providerId: 'PR-0009', providerName: TAIBA_SPEC, at: ht(R, 8, '16:15'), status: 'attended', amount: sr(220) },
  { id: 'BK-48172', kind: 'booking', userId: 'U-19866', service: tx('عظام', 'Orthopaedics'), providerId: 'PR-0017', providerName: tx('مستشفى رواء التخصصي', 'Rawa Specialist Hospital'), at: ht(R, 7, '18:00'), status: 'providerCancelled', amount: sr(1350), refundId: 'RF-0908' },
  { id: 'BK-48166', kind: 'booking', userId: 'U-21003', service: tx('سمعيات', 'Audiology'), providerId: 'PR-0063', providerName: tx('عيادات سمع الطبية', 'Samaa Medical Clinics'), at: ht(R, 7, '11:00'), status: 'noShow', amount: sr(180) },
  // ---- Home visits
  { id: 'HC-3318', kind: 'homeVisit', userId: 'U-21118', service: tx('تمريض منزلي', 'Home nursing'), providerId: 'PR-0009', providerName: TAIBA_HOME, at: ht(R, 8, '11:30'), status: 'onTheWay', amount: sr(450) },
  { id: 'HC-3316', kind: 'homeVisit', userId: 'U-18742', service: tx('سحب عينات', 'Sample collection'), providerId: 'PR-0146', providerName: tx('مختبرات دقة الطبية', 'Diqqa Medical Labs'), at: ht(R, 8, '13:00'), status: 'late', lateMinutes: 20, amount: sr(180), ticketId: 'NB-T-2310' },
  { id: 'HC-3312', kind: 'homeVisit', userId: 'U-16511', service: tx('علاج طبيعي', 'Physiotherapy'), providerId: 'PR-0128', providerName: tx('مركز توازن للعلاج الطبيعي', 'Tawazun Physio Centre'), at: ht(R, 9, '17:00'), status: 'scheduled', amount: sr(320) },
  { id: 'HC-3307', kind: 'homeVisit', userId: 'U-20417', service: tx('فحص منزلي', 'Home check-up'), providerId: 'PR-0009', providerName: tx('مستشفى طيبة · الرعاية المنزلية', 'Taiba Home care'), at: ht(R, 2, '10:00'), status: 'completed', amount: sr(4500), refundId: 'RF-0912', forFamily: 'mother' },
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
  // ---- Extra, fictional: resolved
  t('NB-T-2295', tx('ما وصلني رابط التتبع', 'Didn’t get the tracking link'), { userId: 'U-15207', ownerId: 'AD-02', category: 'shipping', status: 'resolved', resolvedAt: ht(R, 5, '12:40'), opened: [R, 4, '17:20'] }),
  // Wave 3: Noura's closed complaints (Complaints tab A 32:7467; WAVE3_MAP §2.6). NB-T-2231 ended with 200 points.
  t('NB-T-2231', tx('تأخر الموعد ساعة', 'Appointment an hour late'), { userId: 'U-20417', ownerId: 'AD-07', category: 'provider', status: 'resolved', resolvedAt: ht(M.jumada2, 22, '13:10'), resolution: tx('انحلّت بتعويض 200 نقطة', 'resolved with 200 points'), opened: [M.jumada2, 21, '19:30'] }),
  t('NB-T-1988', tx('استرداد حجز ملغي', 'Refund for a cancelled booking'), { userId: 'U-20417', ownerId: 'AD-04', category: 'payment', bookingId: 'BK-47512', status: 'resolved', resolvedAt: ht(M.jumada2, 9, '15:45'), resolution: tx('رجع المبلغ كامل خلال يومين', 'full refund within two days'), opened: [M.jumada2, 9, '11:20'] }),
  // Wave 4: the complaint behind RF-0912 (B 1008:4583 «التذكرة NB-T-2296»), closed once the partial refund was sent to Finance.
  t('NB-T-2296', tx('الفريق وصل متأخر ساعتين', 'The team came 2 hours late'), { userId: 'U-20417', ownerId: 'AD-07', category: 'provider', bookingId: 'HC-3307', refundId: 'RF-0912', status: 'resolved', resolvedAt: ht(R, 8, '11:20'), resolution: tx('رفعنا طلب استرداد جزئي RF-0912', 'partial refund RF-0912 sent to Finance'), opened: [R, 7, '21:15'] }),
  t('NB-T-2299', tx('سعر الكشف يختلف عن التطبيق', 'Visit price differs from the app'), { userId: 'U-20338', ownerId: 'AD-07', category: 'provider', status: 'resolved', resolvedAt: ht(R, 6, '10:05'), opened: [R, 5, '20:10'] }),
]
