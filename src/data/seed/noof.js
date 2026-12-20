// Noof conversations and follow-ups (WAVE1_MAP §6 Noof; C 1021:55 / 1021:1168 / 1021:1631).
// status = the Conversations-tab badge; handedOver + handover = the Handed-over tab (state waiting / withStaff).
// Noof badge = handedOver and not solved = 12: 4 drawn + 8 extra fictional rows (waits under the drawn oldest, 18 min).
// handedOverAt is relative to the demo now, so «تنتظر من» reads as drawn; lastMessageAt keeps the drawn clock time.
// Follow-ups: «بلاغات برّا نبضي 3 جديدة هالأسبوع» = FU-30377 · FU-30361 · FU-30352 (paidOutside with offNabdi fields,
// WAVE5_MAP §17 #6); the Noof-drawn FU-30412 is already reviewed by finance.
import { tx, hd, ht, nowPlus, sr, M } from './h'

const R = M.rajab

const ho = (minutes, reason, state = 'waiting', withId = null, withName = null) => ({ reason, at: nowPlus(-minutes), state, withId, withName })
const ASKED = tx('طلب يكلم موظف', 'Asked for a person')
const PAYMENT = tx('شكوى دفع', 'Payment complaint')
const TWICE = tx('نوف ما عرفت ترد مرتين', 'Noof could not answer twice')

export const conversations = [
  // ---- Drawn
  { id: 'NF-88213', channel: 'whatsapp', userId: 'U-15207', topic: tx('انخصم مبلغ الحجز مرتين', 'Booking charged twice'), lastMessageAt: ht(R, 8, '09:38'), status: 'withStaff', messages: 9, handedOver: true, handover: ho(11, PAYMENT) },
  { id: 'NF-88207', channel: 'app', userId: 'U-19530', topic: tx('أقرب عيادة أسنان تفتح الحين', 'Nearest dental clinic open now'), lastMessageAt: ht(R, 8, '09:31'), status: 'solved', messages: 6, handedOver: false },
  { id: 'NF-88199', channel: 'app', userId: 'U-20417', topic: tx('وين وصل طلب الصيدلية', 'Where is my pharmacy order'), lastMessageAt: ht(R, 8, '09:24'), status: 'solved', messages: 4, handedOver: false },
  { id: 'NF-88190', channel: 'whatsapp', userId: 'U-20338', topic: tx('يبي يكلم موظف', 'Asked for a person'), lastMessageAt: ht(R, 8, '09:12'), status: 'movedToWhatsApp', messages: 3, handedOver: true, handover: ho(18, ASKED) },
  { id: 'NF-88184', channel: 'website', userId: 'U-17654', topic: tx('أسعار الزيارة المنزلية', 'Home visit prices'), lastMessageAt: ht(R, 8, '09:05'), status: 'solved', messages: 5, handedOver: false },
  { id: 'NF-88171', channel: 'app', userId: 'U-18066', topic: tx('ألم في الصدر وضيق نفس', 'Chest pain and short of breath'), lastMessageAt: ht(R, 8, '08:51'), status: 'emergency', messages: 2, handedOver: false },
  // Handed-over tab only (the Conversations tab doesn't draw these two; topic = the drawn handover reason)
  { id: 'NF-88166', channel: 'app', userId: 'U-20951', topic: tx('نوف ما عرفت ترد مرتين', 'Noof could not answer twice'), lastMessageAt: nowPlus(-2), status: 'withStaff', messages: 7, handedOver: true, handover: ho(6, TWICE, 'withStaff', 'AD-07', tx('سارة العنزي', 'Sarah Al-Anazi')) },
  { id: 'NF-88152', channel: 'whatsapp', userId: 'U-17320', topic: tx('يبي يلغي موعد بعد وقت الإلغاء', 'Cancel after the free window'), lastMessageAt: nowPlus(-1), status: 'withStaff', messages: 5, handedOver: true, handover: ho(3, tx('يبي يلغي موعد بعد وقت الإلغاء', 'Cancel after the free window'), 'withStaff', 'AD-04', tx('ماجد القرني', 'Majed Al-Qarni')) },
  // ---- Extra, fictional handovers
  { id: 'NF-88158', channel: 'whatsapp', userId: 'U-22015', topic: tx('المبلغ ما رجع بعد الإلغاء', 'Refund not back after cancelling'), lastMessageAt: nowPlus(-17), status: 'withStaff', messages: 6, handedOver: true, handover: ho(17, PAYMENT) },
  { id: 'NF-88161', channel: 'app', userId: 'U-21877', topic: tx('تبي تغيّر عنوان التوصيل', 'Wants to change the delivery address'), lastMessageAt: nowPlus(-15), status: 'withStaff', messages: 5, handedOver: true, handover: ho(15, TWICE) },
  { id: 'NF-88175', channel: 'whatsapp', userId: 'U-20688', topic: tx('يبي يكلم موظف', 'Asked for a person'), lastMessageAt: nowPlus(-14), status: 'movedToWhatsApp', messages: 2, handedOver: true, handover: ho(14, ASKED) },
  { id: 'NF-88179', channel: 'website', userId: 'U-21460', topic: tx('سؤال عن تغطية التأمين', 'Question about insurance cover'), lastMessageAt: nowPlus(-4), status: 'withStaff', messages: 8, handedOver: true, handover: ho(12, TWICE, 'withStaff', 'AD-03', tx('نوال الحربي', 'Nawal Al-Harbi')) },
  { id: 'NF-88186', channel: 'app', userId: 'U-19866', topic: tx('انخصم مرتين من البطاقة', 'Card charged twice'), lastMessageAt: nowPlus(-9), status: 'withStaff', messages: 4, handedOver: true, handover: ho(9, PAYMENT) },
  { id: 'NF-88195', channel: 'whatsapp', userId: 'U-21118', topic: tx('الممرضة تأخرت', 'The nurse is late'), lastMessageAt: nowPlus(-3), status: 'withStaff', messages: 6, handedOver: true, handover: ho(8, ASKED, 'withStaff', 'AD-02', tx('فهد الشمري', 'Fahad Al-Shammari')) },
  { id: 'NF-88202', channel: 'app', userId: 'U-21003', topic: tx('الكود ما يشتغل', 'The promo code doesn’t work'), lastMessageAt: nowPlus(-5), status: 'withStaff', messages: 5, handedOver: true, handover: ho(5, TWICE) },
  { id: 'NF-88210', channel: 'whatsapp', userId: 'U-22015', topic: tx('تبي تكلم أحد عن نتيجة التحليل', 'Wants a person about a lab result'), lastMessageAt: nowPlus(-4), status: 'movedToWhatsApp', messages: 3, handedOver: true, handover: ho(4, ASKED) },
]

export const followUps = [
  { id: 'FU-30412', kind: 'afterVisit', userId: 'U-17654', providerId: 'PR-0031', providerName: tx('عيادات نجد سمايل', 'Najd Smile'), question: tx('كيف كانت زيارتك؟', 'How was your visit?'), reply: tx('دفعت 300 ريال كاش للعيادة', 'I paid SAR 300 cash at the clinic'), result: 'paidOutside', amount: sr(300), finance: 'reviewed', sentAt: ht(R, 7, '19:00') },
  { id: 'FU-30405', kind: 'afterVisit', userId: 'U-20417', providerId: 'PR-0009', providerName: tx('مستشفى طيبة', 'Taiba Hospital'), question: tx('كيف كانت زيارتك؟', 'How was your visit?'), reply: tx('ممتازة، الدكتور واضح', 'Great, the doctor was clear'), result: 'rated', rating: 5, sentAt: ht(R, 7, '18:30') },
  { id: 'FU-30398', kind: 'afterOrder', userId: 'U-20951', providerId: 'PR-0143', providerName: tx('صيدلية دار الدواء', 'Dar Al-Dawa Pharmacy'), question: tx('وصلك طلبك كامل؟', 'Did your order arrive complete?'), reply: tx('للحين ما وصل', 'Not yet'), result: 'shippingComplaint', sentAt: ht(R, 7, '21:00') },
  { id: 'FU-30390', kind: 'afterVisit', userId: 'U-20338', providerId: 'PR-0058', providerName: tx('عيادات الأندلس', 'Al-Andalus'), question: tx('كيف كانت زيارتك؟', 'How was your visit?'), reply: null, result: 'noReply', sentAt: ht(R, 7, '17:00') },
  // Off-Nabdi reports drawn on Finance › Points & commissions (B 1017:2544, dialog 1022:7388): «3 جديدة هالأسبوع».
  // offNabdi.kind: sameProviderOutside · paidCash · sameDoctor. The Noof-drawn FU-30412 was already reviewed last week.
  { id: 'FU-30377', kind: 'afterVisit', userId: 'U-21352', providerId: 'PR-0128', providerName: tx('مركز توازن للعلاج الطبيعي', 'Tawazun Physiotherapy Centre'), question: tx('كيف كانت جلستك؟', 'How was your session?'), reply: tx('رحت لنفس المركز ودفعت لهم مباشرة، أرخص لي.', 'I went to the same centre and paid them directly, it’s cheaper for me.'), result: 'paidOutside', amount: sr(320), finance: 'new', sentAt: ht(R, 6, '19:00'), offNabdi: { kind: 'sameProviderOutside', service: tx('جلسة علاج طبيعي', 'physio session'), firstBookingOn: hd(M.jumada2, 12), commission: sr(32) } },
  { id: 'FU-30361', kind: 'afterVisit', userId: 'U-21118', providerId: 'PR-0009', providerName: tx('مستشفى طيبة', 'Taiba Hospital'), question: tx('كيف كانت زيارتك؟', 'How was your visit?'), reply: tx('الدكتور طلب الدفع بالعيادة', 'The doctor asked for payment at the clinic'), result: 'paidOutside', amount: null, finance: 'new', sentAt: ht(R, 5, '19:30'), offNabdi: { kind: 'paidCash' } },
  { id: 'FU-30352', kind: 'afterVisit', userId: 'U-18742', providerId: null, providerName: null, question: tx('كيف كانت زيارتك؟', 'How was your visit?'), reply: tx('كمّلت مع نفس الطبيب', 'I continued with the same doctor'), result: 'paidOutside', amount: null, finance: 'new', sentAt: ht(R, 3, '18:00'), offNabdi: { kind: 'sameDoctor', monthsFromFirstBooking: 2 } },
]
