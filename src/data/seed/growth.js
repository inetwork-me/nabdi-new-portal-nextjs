// Banners, notification templates, campaigns and the send log (WAVE1_MAP §6 Banners / Notifications; C 1003:55,
// 1007:957 / 1007:1549 / 1007:2051). Moment (brief §6a): banners as the All tab · TP-021 waiting for WhatsApp ·
// MS-7731902 failed · a campaign draft (CP-0090, extra fictional: no draft is drawn).
// CTR as a fraction. Send-log ids are not drawn: MS-7731902 is the brief's failed WhatsApp, the others are fictional.
import { tx, hd, ht, M } from './h'

const R = M.rajab
const J2 = M.jumada2

export const banners = [
  { id: 'BN-0214', title: tx('خصم 25% على تنظيف الأسنان', '25% off dental cleaning'), kind: 'offer', ownerName: tx('نجد سمايل', 'Najd Smile'), providerId: 'PR-0031', placement: 'appHome', start: hd(R, 1), end: hd(R, 15), status: 'active', order: 1, ctr: 0.048 },
  { id: 'BN-0211', title: tx('فحص شامل وأنت في بيتك', 'Full check-up at home'), kind: 'service', ownerName: tx('مستشفى طيبة', 'Taiba Hospital'), providerId: 'PR-0009', placement: 'appAndWeb', start: hd(R, 3), end: hd(R, 30), status: 'active', order: 2, ctr: 0.031 },
  { id: 'BN-0209', title: tx('توصيل مجاني من صيدليات الريحان', 'Free delivery from Al Rayhan'), kind: 'provider', ownerName: tx('صيدليات الريحان', 'Al Rayhan'), providerId: 'PR-0040', placement: 'store', start: hd(R, 1), end: hd(R, 20), status: 'active', order: 3, ctr: 0.026 },
  { id: 'BN-0217', title: tx('عروض رمضان على الباقات', 'Ramadan package offers'), kind: 'offer', ownerName: tx('كل المزودين', 'all providers'), providerId: null, placement: 'appAndStore', start: hd(M.ramadan, 1), end: null, status: 'scheduled', order: null, ctr: null },
  { id: 'BN-0216', title: tx('نبضي للتوريد للمنشآت', 'Nabdi Supply for facilities'), kind: 'internal', ownerName: null, providerId: null, placement: 'website', start: hd(R, 16), end: null, status: 'scheduled', order: null, ctr: null },
  { id: 'BN-0198', title: tx('تطعيمات الإنفلونزا للعائلة', 'Family flu shots'), kind: 'service', ownerName: tx('عيادات الأندلس', 'Al-Andalus'), providerId: 'PR-0058', placement: 'app', start: hd(J2, 1), end: hd(J2, 29), status: 'ended', order: null, ctr: 0.056 },
  { id: 'BN-0192', title: tx('خصم الشتاء على الجلدية', 'Winter dermatology offer'), kind: 'offer', ownerName: tx('مجمع الأندلس', 'Al-Andalus'), providerId: 'PR-0058', placement: 'appAndWeb', start: hd(J2, 5), end: hd(J2, 20), status: 'paused', order: null, ctr: 0.039 },
]

export const templates = [
  { id: 'TP-012', name: tx('تأكيد الحجز', 'Booking confirmed'), bilingual: true, variables: 4, channels: ['app', 'sms', 'whatsapp'], editedOn: hd(R, 2), editedBy: 'AD-01', whatsapp: 'approved' },
  { id: 'TP-014', name: tx('تذكير قبل الموعد', 'Appointment reminder'), bilingual: false, variables: 5, channels: ['app', 'whatsapp'], editedOn: hd(J2, 28), editedBy: null, whatsapp: 'approved' },
  { id: 'TP-021', name: tx('المزود ألغى الموعد', 'Provider cancelled'), bilingual: false, variables: 4, channels: ['app', 'sms', 'whatsapp', 'email'], allChannels: true, editedOn: hd(R, 7), editedBy: 'AD-01', whatsapp: 'pending' },
  { id: 'TP-030', name: tx('الطلب في الطريق', 'Order on the way'), bilingual: false, variables: 3, channels: ['app', 'sms'], editedOn: hd(J2, 19), editedBy: null, whatsapp: 'notNeeded' },
  { id: 'TP-033', name: tx('اعتمدنا الاسترداد', 'Refund approved'), bilingual: false, variables: 4, channels: ['app', 'sms', 'email'], editedOn: hd(J2, 12), editedBy: null, whatsapp: 'notNeeded' },
]

export const campaigns = [
  { id: 'CP-0088', name: tx('تذكير تطعيم الإنفلونزا', 'Flu shot reminder'), channels: ['whatsapp', 'sms'], audience: tx('عوائل عندهم أطفال · الرياض', 'Parents · Riyadh'), sendAt: ht(R, 11, '10:00'), status: 'scheduled', delivered: null },
  { id: 'CP-0086', name: tx('خصم تنظيف الأسنان', 'Dental cleaning offer'), channels: ['whatsapp', 'app'], audience: tx('حجزوا أسنان آخر سنة', 'Booked dental in the last year'), sendAt: ht(R, 3, '18:00'), status: 'sent', delivered: 21940 },
  { id: 'CP-0084', name: tx('جرّبوا الزيارة المنزلية', 'Try home visits'), channels: ['sms', 'email'], audience: tx('فوق 60 سنة · جدة', 'Over 60 · Jeddah'), sendAt: ht(J2, 27, '10:00'), status: 'sent', delivered: 8310 },
  // Extra, fictional: the draft the demo can finish and send
  { id: 'CP-0090', name: tx('خصم التحاليل نهاية الأسبوع', 'Weekend lab test offer'), channels: ['whatsapp', 'sms'], audience: tx('سوّوا تحاليل آخر 6 شهور · جدة', 'Had lab tests in the last 6 months · Jeddah'), sendAt: null, status: 'draft', delivered: null, reach: { whatsapp: 9300, sms: 3100 }, createdBy: 'AD-06', createdAt: ht(R, 8, '11:40') },
]

export const messages = [
  { id: 'MS-7731903', recipient: tx('خالد المطيري', 'Khalid Al-Mutairi'), userId: 'U-17320', contact: '+966 55 ••• 4417', templateId: 'TP-014', message: tx('تذكير قبل الموعد', 'Appointment reminder'), at: ht(R, 8, '09:03'), status: 'delivered', channel: 'sms', fallbackOf: 'MS-7731902' },
  { id: 'MS-7731902', recipient: tx('خالد المطيري', 'Khalid Al-Mutairi'), userId: 'U-17320', contact: '+966 55 ••• 4417', templateId: 'TP-014', message: tx('تذكير قبل الموعد', 'Appointment reminder'), at: ht(R, 8, '09:02'), status: 'failed', channel: 'whatsapp', failReason: tx('الرقم ما عليه واتساب', 'Number has no WhatsApp') },
  { id: 'MS-7731898', recipient: tx('نورة العتيبي', 'Noura Al-Otaibi'), userId: 'U-20417', contact: '+966 50 ••• 2291', templateId: 'TP-012', message: tx('تأكيد الحجز', 'Booking confirmed'), at: ht(R, 8, '08:47'), status: 'read', channel: 'whatsapp' },
  { id: 'MS-7731895', recipient: tx('مستشفى طيبة التخصصي', 'Taiba Specialist Hospital'), providerId: 'PR-0009', contact: 'finance@taiba.sa', templateId: null, message: tx('تحويل التسوية', 'Settlement transferred'), at: ht(R, 8, '08:30'), status: 'delivered', channel: 'email' },
  { id: 'MS-7731891', recipient: tx('ريما الشهري', 'Reema Al-Shehri'), userId: 'U-20951', contact: '+966 54 ••• 7720', templateId: 'TP-030', message: tx('الطلب في الطريق', 'Order on the way'), at: ht(R, 8, '08:12'), status: 'sending', channel: 'sms' },
]
