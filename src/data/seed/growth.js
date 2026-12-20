// Banners, notification templates, the notification matrix, campaigns and the send log (WAVE1_MAP §6; WAVE7_MAP §12;
// C 1003:55, 1005:1856, 1007:55 / 1007:957 / 1007:1549 / 1007:2051, 1008:1910, 1008:2477, 1009:2529 / 1009:2976).
// Moment (brief §6a): banners as the All tab · TP-021 waiting for WhatsApp · MS-7731902 failed (SMS fallback MS-7731888)
// · CP-0088 scheduled for Sun 11 Rajab · a campaign draft (CP-0090, extra fictional: no draft is drawn) · the matrix's
// reminder row still has Email on (the Save matrix dialog C 1011:4004 removes it; WAVE7_MAP §17.2).
// CTR as a fraction. Banner image sizes in bytes (KB = 1024). All data is fictional (subtitles, CTAs, bodies, image
// names and the sent campaigns' results are written for the demo, Saudi tone).
import { tx, hd, ht, M } from './h'

const R = M.rajab
const J2 = M.jumada2
const KB = 1024
const JPG = 'image/jpeg'
const img = (name, kb) => ({ name, size: kb * KB, type: JPG })
const place = (app, store, website) => ({ app, store, website })

/* ------------------------------------------------------------------ banners */

// kind = the form's target type (offer · service · provider · page …; «صفحة داخلية» = 'page', WAVE7 §17.4).
// placement = the stored label key (data.placement); placements = the form's booleans. order = position on Home.
export const banners = [
  {
    id: 'BN-0214', title: tx('خصم 25% على تنظيف الأسنان', '25% off dental cleaning'), kind: 'offer', ownerName: tx('نجد سمايل', 'Najd Smile'), providerId: 'PR-0031',
    placement: 'appHome', placements: place(true, false, false), city: 'riyadh', audience: 'all',
    content: { ar: { title: 'خصم 25% على تنظيف الأسنان', subtitle: 'عند نجد سمايل في الرياض لين 15 رجب', cta: 'احجز الحين' }, en: { title: '25% off dental cleaning', subtitle: 'At Najd Smile in Riyadh until 15 Rajab', cta: 'Book now' } },
    target: { type: 'offer', ref: 'najd-cleaning', label: tx('تنظيف الأسنان بخصم 25% · نجد سمايل', 'Dental cleaning 25% off · Najd Smile') },
    offerBadge: tx('خصم 25%', '25% off'),
    images: { app: img('dental-app.jpg', 214) },
    start: hd(R, 1), end: hd(R, 15), status: 'active', order: 1, ctr: 0.048,
  },
  {
    id: 'BN-0211', title: tx('فحص شامل وأنت في بيتك', 'Full check-up at home'), kind: 'service', ownerName: tx('مستشفى طيبة', 'Taiba Hospital'), providerId: 'PR-0009',
    placement: 'appAndWeb', placements: place(true, false, true), city: 'riyadh', audience: 'all',
    content: { ar: { title: 'فحص شامل وأنت في بيتك', subtitle: 'طبيب وممرض يجونك البيت ومعهم التحاليل', cta: 'احجز زيارة' }, en: { title: 'Full check-up at home', subtitle: 'A doctor and a nurse visit you, lab tests included', cta: 'Book a visit' } },
    target: { type: 'service', ref: 'taiba-home-checkup', label: tx('فحص شامل في البيت · مستشفى طيبة', 'Home check-up · Taiba Hospital') },
    images: { app: img('home-checkup-app.jpg', 236), web: img('home-checkup-web.jpg', 412) },
    start: hd(R, 3), end: hd(R, 30), status: 'active', order: 2, ctr: 0.031,
  },
  {
    id: 'BN-0209', title: tx('توصيل مجاني من صيدليات الريحان', 'Free delivery from Al Rayhan'), kind: 'provider', ownerName: tx('صيدليات الريحان', 'Al Rayhan'), providerId: 'PR-0040',
    placement: 'store', placements: place(false, true, false), city: 'riyadh', audience: 'all',
    content: { ar: { title: 'توصيل مجاني من صيدليات الريحان', subtitle: 'على كل طلب من الصيدلية لين 20 رجب', cta: 'اطلب الحين' }, en: { title: 'Free delivery from Al Rayhan', subtitle: 'On every pharmacy order until 20 Rajab', cta: 'Order now' } },
    target: { type: 'provider', ref: 'PR-0040', label: tx('صيدليات الريحان', 'Al Rayhan Pharmacies') },
    images: { app: img('rayhan-delivery-app.jpg', 194) },
    start: hd(R, 1), end: hd(R, 20), status: 'active', order: 3, ctr: 0.026,
  },
  {
    id: 'BN-0217', title: tx('عروض رمضان على الباقات', 'Ramadan package offers'), kind: 'offer', ownerName: tx('كل المزودين', 'all providers'), providerId: null,
    placement: 'appAndStore', placements: place(true, true, false), city: 'all', audience: 'all',
    content: { ar: { title: 'عروض رمضان على الباقات', subtitle: 'خصومات على باقات الفحص طول رمضان', cta: 'شوف الباقات' }, en: { title: 'Ramadan package offers', subtitle: 'Discounts on check-up packages all Ramadan', cta: 'See packages' } },
    target: { type: 'offer', ref: 'ramadan-packages', label: tx('عروض رمضان على الباقات · كل المزودين', 'Ramadan package offers · all providers') },
    images: { app: img('ramadan-packages-app.jpg', 256) },
    start: hd(M.ramadan, 1), end: null, status: 'scheduled', order: null, ctr: null,
  },
  {
    id: 'BN-0216', title: tx('نبضي للتوريد للمنشآت', 'Nabdi Supply for facilities'), kind: 'page', ownerName: null, providerId: null,
    placement: 'website', placements: place(false, false, true), city: 'all', audience: 'all',
    content: { ar: { title: 'نبضي للتوريد للمنشآت', subtitle: 'اطلب مستلزمات منشأتك من موردين معتمدين', cta: 'اعرف أكثر' }, en: { title: 'Nabdi Supply for facilities', subtitle: "Order your facility's supplies from approved suppliers", cta: 'Learn more' } },
    target: { type: 'page', ref: 'supply', label: tx('نبضي للتوريد', 'Nabdi Supply') },
    images: { web: img('supply-web.jpg', 436) },
    start: hd(R, 16), end: null, status: 'scheduled', order: null, ctr: null,
  },
  {
    id: 'BN-0198', title: tx('تطعيمات الإنفلونزا للعائلة', 'Family flu shots'), kind: 'service', ownerName: tx('عيادات الأندلس', 'Al-Andalus'), providerId: 'PR-0058',
    placement: 'app', placements: place(true, false, false), city: 'jeddah', audience: 'all',
    content: { ar: { title: 'تطعيمات الإنفلونزا للعائلة', subtitle: 'طعّم عيالك وأهلك قبل الشتاء', cta: 'احجز الحين' }, en: { title: 'Family flu shots', subtitle: 'Get your family vaccinated before winter', cta: 'Book now' } },
    target: { type: 'service', ref: 'andalus-flu', label: tx('تطعيم الإنفلونزا · عيادات الأندلس', 'Flu shot · Al-Andalus Clinics') },
    images: { app: img('flu-family-app.jpg', 183) },
    start: hd(J2, 1), end: hd(J2, 29), status: 'ended', endedAt: ht(J2, 29, '23:59'), order: null, ctr: 0.056,
  },
  {
    id: 'BN-0192', title: tx('خصم الشتاء على الجلدية', 'Winter dermatology offer'), kind: 'offer', ownerName: tx('مجمع الأندلس', 'Al-Andalus'), providerId: 'PR-0058',
    placement: 'appAndWeb', placements: place(true, false, true), city: 'riyadh', audience: 'all',
    content: { ar: { title: 'خصم الشتاء على الجلدية', subtitle: 'خصم على جلسات الجلدية في الرياض', cta: 'احجز الحين' }, en: { title: 'Winter dermatology offer', subtitle: 'A discount on dermatology sessions in Riyadh', cta: 'Book now' } },
    target: { type: 'offer', ref: 'andalus-winter-derma', label: tx('خصم الشتاء على الجلدية · مجمع الأندلس', 'Winter dermatology offer · Al-Andalus') },
    images: { app: img('winter-derma-app.jpg', 224), web: img('winter-derma-web.jpg', 394) },
    // Paused mid-run and never resumed: its end date passed, so it sits under Ended with «أوقفناه» (WAVE7 §14.20).
    start: hd(J2, 5), end: hd(J2, 20), status: 'paused', pausedAt: ht(J2, 14, '11:20'), pausedBy: 'AD-06', order: null, ctr: 0.039,
  },
]

/* ------------------------------------------------------------------ templates */

// Event templates (the 5 drawn, one per patient matrix row) then marketing ones (TP-040, used by CP-0088; WAVE7 §17.7).
// `ar` / `en` bodies use the tokens of src/lib/domain/notifications.js (TEMPLATE_TOKENS); `variables` = the distinct
// tokens in the Arabic body. `channels` = the seeded matrix row's ticks (the matrix is the source: templateChannels()).
export const templates = [
  {
    id: 'TP-012', name: tx('تأكيد الحجز', 'Booking confirmed'), kind: 'event', event: 'bookingConfirmed', recipient: 'patient', bilingual: true, variables: 4,
    channels: ['app', 'sms', 'whatsapp'],
    ar: 'هلا {اسم_المريض}، تأكد حجزك في {اسم_المزود} {الموعد}. تفاصيل الحجز من هنا: {رابط_الحجز}',
    en: 'Hi {patient_name}, your booking at {provider_name} on {appointment} is confirmed. Details here: {booking_link}',
    editedOn: hd(R, 2), editedBy: 'AD-01',
    whatsapp: { status: 'approved', submitted: hd(R, 2), approvedOn: hd(R, 3), category: 'utility' },
  },
  {
    id: 'TP-014', name: tx('تذكير قبل الموعد', 'Appointment reminder'), kind: 'event', event: 'reminder', recipient: 'patient', bilingual: true, variables: 5,
    channels: ['app', 'whatsapp', 'email'],
    ar: 'هلا {اسم_المريض}، تذكير بموعدك {الموعد} في {اسم_المزود} فرع {اسم_الفرع}. لو تبي تغيّره: {رابط_الحجز}',
    en: 'Hi {patient_name}, a reminder of your appointment {appointment} at {provider_name}, {branch_name} branch. To change it: {booking_link}',
    editedOn: hd(J2, 28), editedBy: null,
    whatsapp: { status: 'approved', submitted: hd(J2, 28), approvedOn: hd(J2, 29), category: 'utility' },
  },
  {
    id: 'TP-021', name: tx('المزود ألغى الموعد', 'Provider cancelled'), kind: 'event', event: 'providerCancelled', recipient: 'patient', bilingual: true, variables: 4,
    channels: ['app', 'sms', 'whatsapp', 'email'], allChannels: true,
    ar: 'هلا {اسم_المريض}، {اسم_المزود} اعتذر عن موعدك {الموعد}. احجز موعد ثاني من هنا: {رابط_الحجز}',
    en: 'Hi {patient_name}, {provider_name} cancelled your appointment {appointment}. Book another one here: {booking_link}',
    editedOn: hd(R, 7), editedBy: 'AD-01',
    whatsapp: { status: 'pending', submitted: hd(R, 7), approvedOn: null, category: 'utility' },
  },
  {
    id: 'TP-030', name: tx('الطلب في الطريق', 'Order on the way'), kind: 'event', event: 'orderOnTheWay', recipient: 'patient', bilingual: true, variables: 3,
    channels: ['app', 'sms'],
    ar: 'هلا {اسم_المريض}، طلبك {رقم_الطلب} طلع من الصيدلية وهو بالطريق لك. تتبّعه من هنا: {رابط_التتبع}',
    en: 'Hi {patient_name}, your order {order_no} has left the pharmacy and is on its way. Track it here: {tracking_link}',
    editedOn: hd(J2, 19), editedBy: null,
    whatsapp: { status: 'notNeeded', submitted: null, approvedOn: null, category: 'utility' },
  },
  {
    id: 'TP-033', name: tx('اعتمدنا الاسترداد', 'Refund approved'), kind: 'event', event: 'refundApproved', recipient: 'patient', bilingual: true, variables: 4,
    channels: ['app', 'sms', 'email'],
    ar: 'هلا {اسم_المريض}، اعتمدنا استرداد {المبلغ} عن الحجز {رقم_الحجز}. يوصلك خلال {المدة}.',
    en: 'Hi {patient_name}, we approved a refund of {amount} for booking {booking_no}. It reaches you within {timing}.',
    editedOn: hd(J2, 12), editedBy: null,
    whatsapp: { status: 'notNeeded', submitted: null, approvedOn: null, category: 'utility' },
  },
  // Marketing (campaign) template: not a matrix row. Drawn only as «TP-040 · تذكير تطعيم» on the wizard review.
  {
    id: 'TP-040', name: tx('تذكير تطعيم', 'Vaccine reminder'), kind: 'marketing', event: 'campaign', recipient: 'patient', bilingual: true, variables: 2,
    channels: ['sms', 'whatsapp'],
    ar: 'هلا {اسم_المريض}، موسم الإنفلونزا بدأ. طعّموا عيالكم في أقرب مركز لكم واحجزوا من هنا: {رابط_الحجز}',
    en: 'Hi {patient_name}, flu season has started. Get your children vaccinated at a centre near you. Book here: {booking_link}',
    editedOn: hd(R, 4), editedBy: 'AD-06',
    whatsapp: { status: 'approved', submitted: hd(R, 4), approvedOn: hd(R, 5), category: 'marketing' },
  },
]

/* ------------------------------------------------------------------ notification matrix */

const ch = (app, sms, whatsapp, email) => ({ app, sms, whatsapp, email })

// The 8 Figma events (C 1007:55 / 1015:9449, = records/notification-matrix.jsx NOTIFICATION_EVENTS) in reading order.
// Pre-state of the Save matrix dialog (C 1011:4004): the reminder row still has Email on; Figma's drawn matrix is the
// edited, unsaved state (WAVE7 §12.5, §17.2).
export const notificationMatrix = [
  { key: 'bookingConfirmed', recipient: 'patient', templateId: 'TP-012', name: tx('تأكيد الحجز', 'Booking confirmed'), sub: tx('بعد الدفع مباشرة', 'Right after payment'), channels: ch(true, true, true, false) },
  { key: 'reminder', recipient: 'patient', templateId: 'TP-014', name: tx('تذكير قبل الموعد', 'Appointment reminder'), sub: tx('قبل الموعد بيوم وبساعتين', 'A day and 2 hours before'), channels: ch(true, false, true, true) },
  { key: 'providerCancelled', recipient: 'patient', templateId: 'TP-021', name: tx('المزود ألغى الموعد', 'Provider cancelled'), sub: tx('مع رابط حجز موعد ثاني', 'With a rebooking link'), channels: ch(true, true, true, true) },
  { key: 'orderOnTheWay', recipient: 'patient', templateId: 'TP-030', name: tx('الطلب في الطريق', 'Order on the way'), sub: tx('مع رابط التتبع من OTO', 'With the OTO tracking link'), channels: ch(true, true, false, false) },
  { key: 'refundApproved', recipient: 'patient', templateId: 'TP-033', name: tx('اعتمدنا الاسترداد', 'Refund approved'), sub: tx('المبلغ والمدة', 'Amount and timing'), channels: ch(true, true, false, true) },
  { key: 'newBooking', recipient: 'provider', templateId: null, name: tx('حجز جديد', 'New booking'), sub: tx('لفرع المزود', 'To the provider branch'), channels: ch(true, false, false, true) },
  { key: 'settlementTransferred', recipient: 'provider', templateId: null, name: tx('تحويل التسوية', 'Settlement transferred'), sub: tx('مع كشف الحساب', 'With the statement'), channels: ch(false, true, false, true) },
  { key: 'newSupplyOrder', recipient: 'supplier', templateId: null, name: tx('طلب توريد جديد', 'New Supply order'), sub: tx('من منشأة', 'From a facility'), channels: ch(true, false, true, true) },
]

/* ------------------------------------------------------------------ campaigns */

// Audience keys: segment · city · childrenAge · lastActive (src/lib/domain/notifications-campaigns.js). reach = the
// split at scheduling / sending: { whatsapp, sms, skipped } (total = whatsapp + sms). One message per user.
// Statuses: draft · scheduled · sent · cancelled.
export const campaigns = [
  {
    id: 'CP-0088', name: tx('تذكير تطعيم الإنفلونزا', 'Flu shot reminder'), channels: ['whatsapp', 'sms'], audience: tx('عوائل عندهم أطفال · الرياض', 'Parents · Riyadh'),
    segment: 'families', city: 'riyadh', childrenAge: '6m-12y', lastActive: '6m', consent: true, skipRecent: true,
    reach: { whatsapp: 27940, sms: 3540, skipped: 2215 },
    templateId: 'TP-040', leadsTo: { type: 'service', ref: 'flu-vaccine', label: tx('خدمة تطعيم الإنفلونزا', 'Flu vaccine service') }, pace: 'hour',
    sendAt: ht(R, 11, '10:00'), status: 'scheduled', delivered: null, opened: null,
    createdBy: 'AD-01', createdAt: ht(R, 8, '11:05'), scheduledAt: ht(R, 8, '11:20'),
  },
  {
    id: 'CP-0086', name: tx('خصم تنظيف الأسنان', 'Dental cleaning offer'), channels: ['whatsapp', 'app'], audience: tx('حجزوا أسنان آخر سنة', 'Booked dental in the last year'),
    segment: 'bookedDental', city: 'all', childrenAge: null, lastActive: '12m', consent: true, skipRecent: true,
    reach: { whatsapp: 22380, sms: 0, skipped: 1460 },
    templateId: null,
    text: tx('هلا {اسم_المريض}، تنظيف الأسنان عليه خصم 25% عند نجد سمايل لين 15 رجب. احجز من هنا: {رابط_الحجز}', 'Hi {patient_name}, dental cleaning is 25% off at Najd Smile until 15 Rajab. Book here: {booking_link}'),
    leadsTo: { type: 'offer', ref: 'najd-cleaning', label: tx('تنظيف الأسنان بخصم 25% · نجد سمايل', 'Dental cleaning 25% off · Najd Smile') }, pace: 'hour',
    sendAt: ht(R, 3, '18:00'), status: 'sent', delivered: 21940, opened: 9870,
    createdBy: 'AD-06', createdAt: ht(R, 2, '13:10'), scheduledAt: ht(R, 2, '13:25'),
  },
  {
    id: 'CP-0084', name: tx('جرّبوا الزيارة المنزلية', 'Try home visits'), channels: ['sms', 'email'], audience: tx('فوق 60 سنة · جدة', 'Over 60 · Jeddah'),
    segment: 'over60', city: 'jeddah', childrenAge: null, lastActive: '12m', consent: true, skipRecent: true,
    reach: { whatsapp: 0, sms: 8450, skipped: 390 },
    templateId: null,
    text: tx('هلا {اسم_المريض}، الحين تقدر تحجز طبيب أو ممرض يزورك في بيتك من نبضي: {رابط_الحجز}', 'Hi {patient_name}, you can now book a doctor or a nurse to visit you at home on Nabdi: {booking_link}'),
    leadsTo: { type: 'section', ref: 'home-visits', label: tx('الزيارات المنزلية', 'Home visits') }, pace: 'hour',
    sendAt: ht(J2, 27, '10:00'), status: 'sent', delivered: 8310, opened: 2910,
    createdBy: 'AD-06', createdAt: ht(J2, 25, '10:30'), scheduledAt: ht(J2, 25, '10:45'),
  },
  // Extra, fictional: the draft the demo can finish and send (resumes in the wizard at `step`; WAVE7 §17.5).
  {
    id: 'CP-0090', name: tx('خصم التحاليل نهاية الأسبوع', 'Weekend lab test offer'), channels: ['whatsapp', 'sms'], audience: tx('سوّوا تحاليل آخر 6 شهور · جدة', 'Had lab tests in the last 6 months · Jeddah'),
    segment: 'labTests', city: 'jeddah', childrenAge: null, lastActive: '6m', consent: true, skipRecent: true,
    reach: { whatsapp: 9300, sms: 3100, skipped: 640 },
    templateId: null, leadsTo: null, pace: 'hour',
    sendAt: null, status: 'draft', delivered: null, opened: null, step: 1,
    createdBy: 'AD-06', createdAt: ht(R, 8, '11:40'),
  },
]

/* ------------------------------------------------------------------ send log */

// Ids aren't time-ordered (WAVE7 §14.13): MS-7731888 is the SMS fallback of MS-7731902 a minute later, MS-7731840 is
// Noura's booking confirmation (both drawn on the 768 log). Seed order = the Figma table order (logRows sorts).
const KHALID_TEXT = tx(
  // Figma «تذكير بموعدك بكرة الأحد 11 رجب»: «بكرة» dropped — Sunday is 3 days after the demo Thursday (WAVE7 §14.11).
  'هلا خالد، تذكير بموعدك الأحد 11 رجب · 10:00 ص في عيادات نجد سمايل. لو تبي تغيّره: nabdi.sa/b/4K9',
  'Hi Khalid, a reminder of your appointment Sun 11 Rajab · 10:00 am at Najd Smile Clinics. To change it: nabdi.sa/b/4K9',
)
const NAJD = tx('عيادات نجد سمايل', 'Najd Smile Clinics')
const KHALID = { recipient: tx('خالد المطيري', 'Khalid Al-Mutairi'), userId: 'U-17320', contact: '+966 55 ••• 4417', templateId: 'TP-014', message: tx('تذكير قبل الموعد', 'Appointment reminder') }

export const messages = [
  {
    id: 'MS-7731902', ...KHALID, at: ht(R, 8, '09:02'), status: 'failed', channel: 'whatsapp',
    failReason: tx('الرقم ما عنده واتساب', 'Number has no WhatsApp'), errorCode: '131026', fallbackId: 'MS-7731888',
    providerId: 'PR-0031', providerName: NAJD, bookingId: 'BK-48213', appLanguage: 'ar', text: KHALID_TEXT,
    timeline: [
      { key: 'queued', at: ht(R, 8, '09:02') },
      { key: 'failed', at: ht(R, 8, '09:02'), code: '131026' },
      { key: 'fallback', at: ht(R, 8, '09:03'), messageId: 'MS-7731888' },
      { key: 'delivered', at: ht(R, 8, '09:03'), channel: 'sms' },
    ],
  },
  {
    id: 'MS-7731888', ...KHALID, at: ht(R, 8, '09:03'), status: 'delivered', channel: 'sms', fallbackOf: 'MS-7731902',
    providerId: 'PR-0031', providerName: NAJD, bookingId: 'BK-48213', appLanguage: 'ar', text: KHALID_TEXT,
  },
  { id: 'MS-7731840', recipient: tx('نورة العتيبي', 'Noura Al-Otaibi'), userId: 'U-20417', contact: '+966 50 ••• 2291', templateId: 'TP-012', message: tx('تأكيد الحجز', 'Booking confirmed'), at: ht(R, 8, '08:47'), status: 'read', channel: 'whatsapp', bookingId: 'BK-48211', appLanguage: 'ar' },
  { id: 'MS-7731895', recipient: tx('مستشفى طيبة التخصصي', 'Taiba Specialist Hospital'), providerId: 'PR-0009', contact: 'finance@taiba.sa', templateId: null, message: tx('تحويل التسوية', 'Settlement transferred'), at: ht(R, 8, '08:30'), status: 'delivered', channel: 'email' },
  { id: 'MS-7731891', recipient: tx('ريما الشهري', 'Reema Al-Shehri'), userId: 'U-20951', contact: '+966 54 ••• 7720', templateId: 'TP-030', message: tx('الطلب في الطريق', 'Order on the way'), at: ht(R, 8, '08:12'), status: 'sending', channel: 'sms', appLanguage: 'ar' },
]
