// Noof conversations and follow-ups (WAVE1_MAP §6 Noof; C 1021:55 / 1021:1168 / 1021:1631).
// status = the Conversations-tab badge; handedOver + handover = the Handed-over tab (state waiting / withStaff).
// Noof badge = handedOver and not solved = 12: 4 drawn + 8 extra fictional rows (waits under the drawn oldest, 18 min).
// handedOverAt is relative to the demo now, so «تنتظر من» reads as drawn.
//
// Wave 8 (WAVE8_MAP §12.4, lead decisions §17):
//   handover.rule = the Settings rule that fired: askPerson · payment · failTwice (emergency never hands over: Noof
//   replies «اتصل على 997» and alerts staff, NF-88171). The reason label stays the drawn one.
//   transcript [{ id, from: user | noof | staff, at, body {ar,en}, by? (admin id, staff) }] on every row: NF-88213 word
//   for word from C 1022:1877, the rest short and fictional. NF-88213 is rebased to the computed handover (§17.2:
//   computed wins): handed over 11 min before the demo now = 4:19 pm, so the drawn 9:26–9:38 am bubbles become
//   4:07 · 4:07 · 4:18 · 4:19 pm and the list reads «اليوم · 4:19 م». Its payment ticket is NB-T-2287 (booking BK-48390).
//   NF-88152: Figma puts Majed Al-Qarni (finance, no Noof access) on it → Nawal Al-Harbi (AD-03, support team lead: a
//   cancellation after the free window is a policy exception for the lead). Figma difference, reported.
//   The mobile on the User card reads the user store (U-15207), not the drawn «+966 50 ••• 6614».
//   NF-88190 follows the same rule: handed over 18 min ago, so its last message is 4:12 pm, not the drawn 9:12 am.
// Follow-ups: «بلاغات برّا نبضي 3 جديدة هالأسبوع» = FU-30377 · FU-30361 · FU-30352 (paidOutside with offNabdi fields,
// WAVE5_MAP §17 #6); the Noof-drawn FU-30412 was already reviewed by finance this morning. FU-30398 (shipping complaint)
// links the late shipment SH-90377 (Reema's Dar Al-Dawa order OR-55844).
import { tx, hd, ht, nowPlus, sr, M } from './h'

const R = M.rajab

const ho = (minutes, reason, rule, state = 'waiting', withId = null, withName = null) => ({ reason, rule, at: nowPlus(-minutes), state, withId, withName })
const ASKED = tx('طلب يكلم موظف', 'Asked for a person')
const PAYMENT = tx('شكوى دفع', 'Payment complaint')
const TWICE = tx('نوف ما عرفت ترد مرتين', 'Noof could not answer twice')

const u = (id, at, ar, en) => ({ id, from: 'user', at, body: tx(ar, en) })
const n = (id, at, ar, en) => ({ id, from: 'noof', at, body: tx(ar, en) })
const s = (id, at, by, ar, en) => ({ id, from: 'staff', at, by, body: tx(ar, en) })
/** «حوّلتك لفريق نبضي» — Noof's handover line, on the channel the chat is on. */
const passed = (id, at, channel) =>
  channel === 'whatsapp'
    ? n(id, at, 'أكيد، حوّلتك لفريق نبضي. بيرد عليك موظف خلال دقائق هنا في واتساب.', 'Sure, I have passed you to the Nabdi team. Someone will reply here on WhatsApp within minutes.')
    : n(id, at, 'حوّلتك لفريق نبضي، بيرد عليك موظف خلال دقائق هنا.', 'I have passed you to the Nabdi team. Someone will reply here within minutes.')

export const conversations = [
  // ---- Drawn
  {
    id: 'NF-88213', channel: 'whatsapp', userId: 'U-15207', topic: tx('انخصم مبلغ الحجز مرتين', 'Booking charged twice'), lastMessageAt: nowPlus(-11), status: 'withStaff', messages: 9,
    handedOver: true, handover: ho(11, PAYMENT, 'payment'), ticketId: 'NB-T-2287', bookingId: 'BK-48390',
    transcript: [
      u('M1', nowPlus(-23), 'السلام عليكم، انخصم مبلغ الحجز مرتين من بطاقتي', 'Hi, the booking amount was charged twice on my card'),
      n('M2', nowPlus(-23), 'هلا منيرة، شيّكت على حجزك BK-48390: فيه عملية وحدة ناجحة بـ 350 ر.س، والثانية معلّقة من البنك وترجع خلال 3 أيام عمل.', 'Hi Munira, I checked booking BK-48390: one payment of SAR 350 went through, and the second is on hold at the bank and returns within 3 working days.'),
      u('M3', nowPlus(-12), 'بس أنا أشوفها مخصومة مو معلّقة، أبي أكلم أحد', 'But I see it taken, not on hold. I want to talk to someone'),
      passed('M4', nowPlus(-11), 'whatsapp'),
    ],
  },
  {
    id: 'NF-88207', channel: 'app', userId: 'U-19530', topic: tx('أقرب عيادة أسنان تفتح الحين', 'Nearest dental clinic open now'), lastMessageAt: ht(R, 8, '09:31'), status: 'solved', messages: 6, handedOver: false,
    transcript: [
      u('M1', ht(R, 8, '09:29'), 'أبي أقرب عيادة أسنان تفتح الحين', 'I need the nearest dental clinic open now'),
      n('M2', ht(R, 8, '09:29'), 'أقرب عيادة لك مفتوحة الحين على بعد 2 كم، وعندها موعد 10:30 ص. أحجزه لك؟', 'The nearest one open now is 2 km away and has a 10:30 am slot. Shall I book it?'),
      u('M3', ht(R, 8, '09:30'), 'إيه احجزه', 'Yes, book it'),
      n('M4', ht(R, 8, '09:31'), 'حجزته لك، وأرسلت لك التفاصيل برسالة نصية.', 'Booked. I sent you the details by SMS.'),
    ],
  },
  {
    id: 'NF-88199', channel: 'app', userId: 'U-20417', topic: tx('وين وصل طلب الصيدلية', 'Where is my pharmacy order'), lastMessageAt: ht(R, 8, '09:24'), status: 'solved', messages: 4, handedOver: false,
    transcript: [
      u('M1', ht(R, 8, '09:23'), 'وين وصل طلبي من الصيدلية؟', 'Where is my pharmacy order?'),
      n('M2', ht(R, 8, '09:24'), 'طلبك من صيدلية الريحان وصل ناقص صنف، والتذكرة NB-T-2304 مفتوحة ويتابعها فريق الدعم. بنبلّغك أول ما يرجع المبلغ.', 'Your Al Rayhan order arrived one item short. Ticket NB-T-2304 is open with the support team, and we’ll tell you as soon as the money is back.'),
    ],
  },
  {
    id: 'NF-88190', channel: 'whatsapp', userId: 'U-20338', topic: tx('يبي يكلم موظف', 'Asked for a person'), lastMessageAt: nowPlus(-18), status: 'movedToWhatsApp', messages: 3,
    handedOver: true, handover: ho(18, ASKED, 'askPerson'),
    transcript: [
      u('M1', nowPlus(-19), 'أبي أكلم موظف لو سمحت', 'I’d like to talk to a person, please'),
      passed('M2', nowPlus(-18), 'whatsapp'),
    ],
  },
  {
    id: 'NF-88184', channel: 'website', userId: 'U-17654', topic: tx('أسعار الزيارة المنزلية', 'Home visit prices'), lastMessageAt: ht(R, 8, '09:05'), status: 'solved', messages: 5, handedOver: false,
    transcript: [
      u('M1', ht(R, 8, '09:03'), 'كم سعر الزيارة المنزلية؟', 'How much is a home visit?'),
      n('M2', ht(R, 8, '09:04'), 'تبدأ من 250 ر.س حسب الخدمة والمدينة. تبين أوريك المزودين في أبها؟', 'From SAR 250 depending on the service and city. Shall I show you the providers in Abha?'),
      u('M3', ht(R, 8, '09:05'), 'لا شكرًا، بس كنت أبي أعرف', 'No thanks, I just wanted to know'),
    ],
  },
  {
    id: 'NF-88171', channel: 'app', userId: 'U-18066', topic: tx('ألم في الصدر وضيق نفس', 'Chest pain and short of breath'), lastMessageAt: ht(R, 8, '08:51'), status: 'emergency', messages: 2, handedOver: false,
    transcript: [
      u('M1', ht(R, 8, '08:50'), 'عندي ألم في الصدر وضيق نفس من شوي', 'I have chest pain and I’m short of breath'),
      n('M2', ht(R, 8, '08:51'), 'اتصل على 997 الحين، ولا تسوق بنفسك. بلّغنا الموظف يتابع معك.', 'Call 997 now and don’t drive yourself. We alerted staff to follow up with you.'),
    ],
  },
  // Handed-over tab only (the Conversations tab doesn't draw these two; topic = the drawn handover reason)
  {
    id: 'NF-88166', channel: 'app', userId: 'U-20951', topic: tx('نوف ما عرفت ترد مرتين', 'Noof could not answer twice'), lastMessageAt: nowPlus(-2), status: 'withStaff', messages: 7,
    handedOver: true, handover: ho(6, TWICE, 'failTwice', 'withStaff', 'AD-07', tx('سارة العنزي', 'Sarah Al-Anazi')),
    transcript: [
      u('M1', nowPlus(-8), 'أبي أغيّر عنوان التوصيل لطلبي المتأخر', 'I want to change the delivery address on my late order'),
      n('M2', nowPlus(-8), 'ما قدرت ألقى الطلب، ممكن ترسلين رقمه؟', 'I couldn’t find the order. Could you send its number?'),
      u('M3', nowPlus(-7), 'رقمه OR-55844', 'It’s OR-55844'),
      n('M4', nowPlus(-6), 'ما عرفت أعدّل العنوان، حوّلتك لفريق نبضي.', 'I couldn’t change the address, so I passed you to the Nabdi team.'),
      s('M5', nowPlus(-2), 'AD-07', 'هلا ريما، معك سارة من فريق نبضي. أرسلي رقم المبنى وأبلّغ شركة الشحن.', 'Hi Reema, this is Sarah from the Nabdi team. Send the building number and I’ll tell the carrier.'),
    ],
  },
  {
    id: 'NF-88152', channel: 'whatsapp', userId: 'U-17320', topic: tx('يبي يلغي موعد بعد وقت الإلغاء', 'Cancel after the free window'), lastMessageAt: nowPlus(-1), status: 'withStaff', messages: 5,
    handedOver: true, handover: ho(3, tx('يبي يلغي موعد بعد وقت الإلغاء', 'Cancel after the free window'), 'askPerson', 'withStaff', 'AD-03', tx('نوال الحربي', 'Nawal Al-Harbi')),
    transcript: [
      u('M1', nowPlus(-5), 'أبي ألغي موعدي بكرة', 'I want to cancel my appointment tomorrow'),
      n('M2', nowPlus(-4), 'الإلغاء المجاني ينتهي قبل الموعد بـ 24 ساعة. تبي أحوّلك لموظف؟', 'Free cancellation ends 24 hours before the appointment. Shall I pass you to a person?'),
      u('M3', nowPlus(-4), 'إيه لو سمحت', 'Yes, please'),
      passed('M4', nowPlus(-3), 'whatsapp'),
      s('M5', nowPlus(-1), 'AD-03', 'هلا خالد، معك نوال من فريق نبضي. أشيّك مع العيادة وأرد عليك.', 'Hi Khalid, this is Nawal from the Nabdi team. I’ll check with the clinic and get back to you.'),
    ],
  },
  // ---- Extra, fictional handovers
  {
    id: 'NF-88158', channel: 'whatsapp', userId: 'U-22015', topic: tx('المبلغ ما رجع بعد الإلغاء', 'Refund not back after cancelling'), lastMessageAt: nowPlus(-17), status: 'withStaff', messages: 6,
    handedOver: true, handover: ho(17, PAYMENT, 'payment'),
    transcript: [
      u('M1', nowPlus(-18), 'ألغيت الحجز من أسبوع والمبلغ ما رجع', 'I cancelled a week ago and the money hasn’t come back'),
      passed('M2', nowPlus(-17), 'whatsapp'),
    ],
  },
  {
    id: 'NF-88161', channel: 'app', userId: 'U-21877', topic: tx('تبي تغيّر عنوان التوصيل', 'Wants to change the delivery address'), lastMessageAt: nowPlus(-15), status: 'withStaff', messages: 5,
    handedOver: true, handover: ho(15, TWICE, 'failTwice'),
    transcript: [
      u('M1', nowPlus(-17), 'أبي أغيّر عنوان التوصيل', 'I want to change the delivery address'),
      n('M2', nowPlus(-16), 'وش الطلب اللي تبين تغيّرين عنوانه؟', 'Which order is it for?'),
      u('M3', nowPlus(-16), 'الطلب اللي طلبته الصبح', 'The one I placed this morning'),
      n('M4', nowPlus(-15), 'ما عرفت أوصل للطلب، حوّلتك لفريق نبضي.', 'I couldn’t find the order, so I passed you to the Nabdi team.'),
    ],
  },
  {
    id: 'NF-88175', channel: 'whatsapp', userId: 'U-20688', topic: tx('يبي يكلم موظف', 'Asked for a person'), lastMessageAt: nowPlus(-14), status: 'movedToWhatsApp', messages: 2,
    handedOver: true, handover: ho(14, ASKED, 'askPerson'),
    transcript: [u('M1', nowPlus(-15), 'أبي موظف', 'I want a person'), passed('M2', nowPlus(-14), 'whatsapp')],
  },
  {
    id: 'NF-88179', channel: 'website', userId: 'U-21460', topic: tx('سؤال عن تغطية التأمين', 'Question about insurance cover'), lastMessageAt: nowPlus(-4), status: 'withStaff', messages: 8,
    handedOver: true, handover: ho(12, TWICE, 'failTwice', 'withStaff', 'AD-03', tx('نوال الحربي', 'Nawal Al-Harbi')),
    transcript: [
      u('M1', nowPlus(-14), 'تأميني يغطي جلسات العلاج الطبيعي؟', 'Does my insurance cover physio sessions?'),
      n('M2', nowPlus(-13), 'التغطية تختلف حسب الوثيقة. وش شركة التأمين؟', 'Cover depends on the policy. Which insurer is it?'),
      u('M3', nowPlus(-13), 'ما أدري وش اسم الفئة', 'I don’t know the class name'),
      n('M4', nowPlus(-12), 'ما قدرت أتأكد من التغطية، حوّلتك لفريق نبضي.', 'I couldn’t confirm the cover, so I passed you to the Nabdi team.'),
      s('M5', nowPlus(-4), 'AD-03', 'هلا رهف، معك نوال. أرسلي صورة بطاقة التأمين وأشيّك لك.', 'Hi Rahaf, this is Nawal. Send a photo of your insurance card and I’ll check.'),
    ],
  },
  {
    id: 'NF-88186', channel: 'app', userId: 'U-19866', topic: tx('انخصم مرتين من البطاقة', 'Card charged twice'), lastMessageAt: nowPlus(-9), status: 'withStaff', messages: 4,
    handedOver: true, handover: ho(9, PAYMENT, 'payment'),
    transcript: [u('M1', nowPlus(-10), 'انخصم مني المبلغ مرتين', 'I was charged twice'), passed('M2', nowPlus(-9), 'app')],
  },
  {
    id: 'NF-88195', channel: 'whatsapp', userId: 'U-21118', topic: tx('الممرضة تأخرت', 'The nurse is late'), lastMessageAt: nowPlus(-3), status: 'withStaff', messages: 6,
    handedOver: true, handover: ho(8, ASKED, 'askPerson', 'withStaff', 'AD-02', tx('فهد الشمري', 'Fahad Al-Shammari')),
    transcript: [
      u('M1', nowPlus(-9), 'الممرضة تأخرت، أبي أكلم أحد', 'The nurse is late, I want to talk to someone'),
      passed('M2', nowPlus(-8), 'whatsapp'),
      s('M3', nowPlus(-3), 'AD-02', 'هلا منيرة، معك فهد من فريق نبضي. كلّمت الفريق وبيوصلون خلال 20 دقيقة.', 'Hi Munira, this is Fahad from the Nabdi team. I called the team and they’ll be there within 20 minutes.'),
    ],
  },
  {
    id: 'NF-88202', channel: 'app', userId: 'U-21003', topic: tx('الكود ما يشتغل', 'The promo code doesn’t work'), lastMessageAt: nowPlus(-5), status: 'withStaff', messages: 5,
    handedOver: true, handover: ho(5, TWICE, 'failTwice'),
    transcript: [
      u('M1', nowPlus(-7), 'كود الخصم ما يشتغل', 'The promo code doesn’t work'),
      n('M2', nowPlus(-6), 'جرّبي تكتبينه بالحروف الكبيرة.', 'Try typing it in capitals.'),
      u('M3', nowPlus(-6), 'جرّبت وما زبط', 'I tried, still no luck'),
      n('M4', nowPlus(-5), 'ما عرفت أحل المشكلة، حوّلتك لفريق نبضي.', 'I couldn’t fix it, so I passed you to the Nabdi team.'),
    ],
  },
  {
    id: 'NF-88210', channel: 'whatsapp', userId: 'U-22015', topic: tx('تبي تكلم أحد عن نتيجة التحليل', 'Wants a person about a lab result'), lastMessageAt: nowPlus(-4), status: 'movedToWhatsApp', messages: 3,
    handedOver: true, handover: ho(4, ASKED, 'askPerson'),
    transcript: [u('M1', nowPlus(-5), 'أبي أكلم أحد عن نتيجة التحليل', 'I want to talk to someone about my lab result'), passed('M2', nowPlus(-4), 'whatsapp')],
  },
]

export const followUps = [
  // Reviewed by finance this morning (8 Rajab) — not one of the «3 جديدة هالأسبوع».
  { id: 'FU-30412', kind: 'afterVisit', userId: 'U-17654', providerId: 'PR-0031', providerName: tx('عيادات نجد سمايل', 'Najd Smile'), question: tx('كيف كانت زيارتك؟', 'How was your visit?'), reply: tx('دفعت 300 ريال كاش للعيادة', 'I paid SAR 300 cash at the clinic'), result: 'paidOutside', amount: sr(300), finance: 'reviewed', sentAt: ht(R, 7, '19:00') },
  { id: 'FU-30405', kind: 'afterVisit', userId: 'U-20417', providerId: 'PR-0009', providerName: tx('مستشفى طيبة', 'Taiba Hospital'), question: tx('كيف كانت زيارتك؟', 'How was your visit?'), reply: tx('ممتازة، الدكتور واضح', 'Great, the doctor was clear'), result: 'rated', rating: 5, sentAt: ht(R, 7, '18:30') },
  { id: 'FU-30398', kind: 'afterOrder', userId: 'U-20951', providerId: 'PR-0143', providerName: tx('صيدلية دار الدواء', 'Dar Al-Dawa Pharmacy'), question: tx('وصلك طلبك كامل؟', 'Did your order arrive complete?'), reply: tx('للحين ما وصل', 'Not yet'), result: 'shippingComplaint', shipmentId: 'SH-90377', sentAt: ht(R, 7, '21:00') },
  { id: 'FU-30390', kind: 'afterVisit', userId: 'U-20338', providerId: 'PR-0058', providerName: tx('عيادات الأندلس', 'Al-Andalus'), question: tx('كيف كانت زيارتك؟', 'How was your visit?'), reply: null, result: 'noReply', sentAt: ht(R, 7, '17:00') },
  // Off-Nabdi reports drawn on Finance › Points & commissions (B 1017:2544, dialog 1022:7388): «3 جديدة هالأسبوع».
  // offNabdi.kind: sameProviderOutside · paidCash · sameDoctor.
  { id: 'FU-30377', kind: 'afterVisit', userId: 'U-21352', providerId: 'PR-0128', providerName: tx('مركز توازن للعلاج الطبيعي', 'Tawazun Physiotherapy Centre'), question: tx('كيف كانت جلستك؟', 'How was your session?'), reply: tx('رحت لنفس المركز ودفعت لهم مباشرة، أرخص لي.', 'I went to the same centre and paid them directly, it’s cheaper for me.'), result: 'paidOutside', amount: sr(320), finance: 'new', sentAt: ht(R, 6, '19:00'), offNabdi: { kind: 'sameProviderOutside', service: tx('جلسة علاج طبيعي', 'physio session'), firstBookingOn: hd(M.jumada2, 12), commission: sr(32) } },
  { id: 'FU-30361', kind: 'afterVisit', userId: 'U-21118', providerId: 'PR-0009', providerName: tx('مستشفى طيبة', 'Taiba Hospital'), question: tx('كيف كانت زيارتك؟', 'How was your visit?'), reply: tx('الدكتور طلب الدفع بالعيادة', 'The doctor asked for payment at the clinic'), result: 'paidOutside', amount: null, finance: 'new', sentAt: ht(R, 5, '19:30'), offNabdi: { kind: 'paidCash' } },
  { id: 'FU-30352', kind: 'afterVisit', userId: 'U-18742', providerId: null, providerName: null, question: tx('كيف كانت زيارتك؟', 'How was your visit?'), reply: tx('كمّلت مع نفس الطبيب', 'I continued with the same doctor'), result: 'paidOutside', amount: null, finance: 'new', sentAt: ht(R, 3, '18:00'), offNabdi: { kind: 'sameDoctor', monthsFromFirstBooking: 2 } },
]

// Noof › Settings (C 1021:2090; WAVE8_MAP §12.7). All 4 handover rules on (lead decision §17.1: the emergency rule went
// live on 3 Rajab = seeded audit AU-20884, the Last change card). Hours «HH:mm», '24:00' = midnight («12:00 ص»).
// waitTargetMin = the Handed-over alert's target («والهدف أقل من 15 دقيقة»), not a setting.
export const noofSettings = {
  rules: { askPerson: true, payment: true, failTwice: true, emergency: true },
  hours: { sunThu: ['08:00', '24:00'], friSat: ['16:00', '24:00'] },
  whatsapp: { number: '+966 11 ••• 0920', status: 'connected', staffOnline: 4, staffTotal: 6 },
  waitTargetMin: 15,
  lastChangeId: 'AU-20884',
}

// Answers and knowledge (C 1021:2090 card «الأجوبة والمعلومات»). KN- ids are new (not in the brief's list; reported).
// The card shows the 4 most recently edited; the total «148 معلومة» = AGGREGATES.noof.counts.knowledge + items added
// in the demo. category: bookings · payments · shipping · services · account.
export const noofKnowledge = [
  {
    id: 'KN-0148', category: 'bookings', editedAt: ht(R, 2, '11:40'),
    question: tx('وش سياسة الإلغاء؟', 'What is the cancellation policy?'),
    answer: tx(
      'الإلغاء مجاني لين قبل الموعد بـ 24 ساعة، ويرجع المبلغ كامل لنفس طريقة الدفع. بعدها يعتمد على سياسة المزود، وتقدر تكلّم فريق نبضي لو عندك ظرف.',
      'Cancelling is free until 24 hours before the appointment, and the full amount goes back to the same payment method. After that it depends on the provider’s policy; you can contact the Nabdi team if something came up.',
    ),
  },
  {
    id: 'KN-0147', category: 'payments', editedAt: ht(M.jumada2, 28, '14:15'),
    question: tx('متى يرجع المبلغ بعد الاسترداد؟', 'When does a refund arrive?'),
    answer: tx(
      'أول ما ينعتمد الاسترداد يرجع المبلغ لبطاقتك خلال 3 إلى 5 أيام عمل حسب البنك، ونرسل لك رسالة أول ما ينرسل.',
      'Once the refund is approved, the amount returns to your card in 3 to 5 working days depending on the bank, and we message you as soon as it is sent.',
    ),
  },
  {
    id: 'KN-0146', category: 'shipping', editedAt: ht(R, 1, '10:05'),
    question: tx('كم رسوم التوصيل؟', 'How much is delivery?'),
    answer: tx(
      'الرياض: نفس اليوم 25 ر.س واليوم الثاني 20 ر.س. جدة ومكة والمدينة والدمام والخبر: نفس اليوم 30 ر.س واليوم الثاني 25 ر.س. باقي المناطق: اليوم الثاني بس 35 ر.س. الرسوم شاملة الضريبة.',
      'Riyadh: same day SAR 25, next day SAR 20. Jeddah, Makkah, Madinah, Dammam and Khobar: same day SAR 30, next day SAR 25. Other areas: next day only, SAR 35. Fees include VAT.',
    ),
  },
  {
    id: 'KN-0145', category: 'services', editedAt: ht(M.jumada2, 20, '16:30'),
    question: tx('وش الفرق بين الزيارة المنزلية والعادية؟', 'Home visit vs clinic visit?'),
    answer: tx(
      'في الزيارة المنزلية يجيك الفريق الطبي لبيتك في الوقت اللي تختاره، وسعرها أعلى شوي لأن فيها رسوم انتقال. الزيارة العادية تكون في العيادة وتحتاج تحجز موعد.',
      'In a home visit the medical team comes to your home at a time you choose; it costs a little more because it includes a travel fee. A clinic visit is at the clinic with a booked appointment.',
    ),
  },
]
