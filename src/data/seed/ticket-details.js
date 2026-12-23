// Ticket threads + trails (Wave 4, B NB-T-2304 1007:3656 · NB-T-2309 1007:4890; WAVE4_MAP §5, §6, §11.2) — keyed by ticket
// id, merged into data.tickets by seed/index.js as ONE key: `detail`. Read by src/lib/domain/tickets.js + the ticket page.
// Shape: detail = {
//   messages: [{ id, kind: user | provider | noof | note | staff, authorId (user / provider / admin id), name {ar,en}
//                + initials {ar,en} (provider only), via (user: app | whatsapp | portal), at, body {ar,en},
//                channels [keys] (staff replies) }],
//   events:   [{ type: opened | classed | taken | expired | escalated | reassigned | resolved, at, … }]
//              opened { by: 'user' | 'provider' | adminId, via } · classed { category, auto } · taken { adminId }
//              expired {} · escalated { from, to, auto, by, reason } · reassigned { from, to, by } · resolved { by }
//   linkedNote {ar,en} (optional): the meta of the linked order card («صنف واحد ناقص»)
// }
// The trail («مسار التذكرة») is built from `events` + the SLA clock (current / future steps) on the page.
// NB-T-2304 and NB-T-2309 are word for word from Figma (times per the lead's seed decision, §12.1, §12.3: NB-T-2309 goes
// to Nawal AD-03, not Figma's Abdullah Al-Qahtani who is not on the admin team). Every other ticket gets a short,
// fictional thread with the same shape: the opener's words, Noof's automatic classing, and on resolved tickets the
// owner's reply.
import { tx, ht, M } from './h'
import { tickets } from './bookings'
import { admins } from './admins'

const R = M.rajab
const RAYHAN = tx('صيدليات الريحان الطبية', 'Al Rayhan Pharmacies')

/* ------------------------------------------------------------------ drawn */

const NB_T_2304 = {
  messages: [
    { id: 'M1', kind: 'user', authorId: 'U-20417', via: 'app', at: ht(R, 6, '20:02'), body: tx('الطلب وصل بدون الكريم المرطب، والمبلغ انخصم كامل.', 'The order came without the moisturising cream, and she was charged in full.') },
    { id: 'M2', kind: 'noof', at: ht(R, 6, '20:02'), body: tx('صنّفت التذكرة على المزود (صيدليات الريحان) وحوّلتها للدعم.', 'I classed this ticket as Provider (Al Rayhan Pharmacies) and passed it to support.') },
    {
      id: 'M3',
      kind: 'note',
      authorId: 'AD-07',
      at: ht(R, 7, '10:15'),
      body: tx('كلّمت الصيدلية، الكريم خلص من فرع الياسمين. بنرجّع قيمته لنورة على حساب الصيدلية.', 'I called the pharmacy: the cream ran out at the Al Yasmin branch. We’ll refund it to Noura, charged to the pharmacy.'),
    },
    { id: 'M4', kind: 'provider', authorId: 'PR-0040', name: RAYHAN, initials: tx('صر', 'AR'), at: ht(R, 7, '11:30'), body: tx('نعتذر، الصنف خلص من الفرع. نتحمّل قيمته.', 'Sorry, the item ran out at the branch. We’ll cover its cost.') },
  ],
  events: [
    { type: 'opened', at: ht(R, 6, '20:02'), by: 'user', via: 'app' },
    { type: 'classed', at: ht(R, 6, '20:02'), category: 'provider', auto: true },
    { type: 'taken', at: ht(R, 7, '10:10'), adminId: 'AD-07' },
  ],
  linkedNote: tx('صنف واحد ناقص', '1 item missing'),
}

const NB_T_2309 = {
  messages: [
    { id: 'M1', kind: 'user', authorId: 'U-20951', via: 'whatsapp', at: ht(R, 7, '14:40'), body: tx('طلبي من دار الدواء لليوم ما وصل، وكان المفروض يوصل أمس.', 'My order from Dar Al-Dawa still hasn’t arrived. It was due yesterday.') },
    { id: 'M2', kind: 'noof', at: ht(R, 7, '14:41'), body: tx('صنّفت التذكرة على الشحن (OTO) وحوّلتها للعمليات.', 'I classed this ticket as Shipping (OTO) and passed it to operations.') },
  ],
  events: [
    { type: 'opened', at: ht(R, 7, '14:40'), by: 'user', via: 'whatsapp' },
    { type: 'classed', at: ht(R, 7, '14:41'), category: 'shipping', auto: true },
    { type: 'taken', at: ht(R, 7, '15:05'), adminId: 'AD-02' },
    { type: 'expired', at: ht(R, 8, '14:40') },
    { type: 'escalated', at: ht(R, 8, '14:40'), from: 'AD-02', to: 'AD-03', auto: true },
  ],
  linkedNote: tx('متأخر يومين', '2 days late'),
}

/* ------------------------------------------------------------------ generated (fictional) */

/** The user's (or provider's) first message, by ticket id. */
const OPENING = {
  'NB-T-2311': tx('الدفع انخصم من بطاقتي مرتين على نفس الحجز.', 'I was charged twice on my card for the same booking.'),
  'NB-T-2306': tx('سألت نوف عن موعد أسنان وكل مرة ترد علي بشي ثاني.', 'I asked Noof for a dental slot and she kept answering something else.'),
  'NB-T-2301': tx('الطلب وصل وناقصه صنفين، وانخصم المبلغ كامل.', 'The order came two items short and I was charged in full.'),
  'NB-T-2307': tx('العيادة أجّلت موعدي يوم كامل وما أحد بلغني.', 'The clinic moved my appointment by a day and nobody told me.'),
  'NB-T-2302': tx('أبي أغيّر موعدي والتطبيق يطلع لي خطأ.', 'I want to change my appointment and the app shows an error.'),
  'NB-T-2310': tx('خصمتوا 180 ر.س من تسويتنا على HC-3316 والزيارة تمّت.', 'You deducted SAR 180 from our settlement for HC-3316, but the visit took place.'),
  'NB-T-2305': tx('نوف ترد علي نفس الرد كل ما سألتها.', 'Noof gives me the same reply every time I ask.'),
  'NB-T-2312': tx('الطلب راح لعنواني القديم مع إني غيّرته.', 'The order went to my old address even though I changed it.'),
  'NB-T-2314': tx('زرت العيادة وما انضافت لي النقاط.', 'I visited the clinic and the points weren’t added.'),
  'NB-T-2315': tx('انتظرت الدكتور ساعة كاملة بعد موعدي.', 'I waited a full hour for the doctor after my slot.'),
  'NB-T-2316': tx('ألغيت الحجز من أسبوع وللحين ما رجع المبلغ.', 'I cancelled a week ago and the refund still hasn’t come.'),
  'NB-T-2317': tx('نوف حجزت لي في فرع غير اللي طلبته.', 'Noof booked me at a different branch from the one I asked for.'),
  'NB-T-2318': tx('الدواء يحتاج تبريد ووصلني حار.', 'The medicine needs cooling and it arrived warm.'),
  'NB-T-2327': tx('الموعد 4:10 والفني للحين ما وصل. وينه؟', 'The visit was at 4:10 and the technician still isn’t here. Where is he?'),
  'NB-T-2319': tx('الفاتورة فيها أشعة ما سوّيتها.', 'The invoice has an X-ray I never had.'),
  'NB-T-2287': tx('انخصم مبلغ الحجز BK-48390 مرتين من بطاقتي. (المحادثة من نوف · NF-88213)', 'The amount for booking BK-48390 was charged twice on my card. (Noof conversation · NF-88213)'),
  'NB-T-2321': tx('المندوب اتصل مرة وحدة وبعدها ما يرد.', 'The courier called once and then stopped answering.'),
  'NB-T-2322': tx('كتبت اسم الدواء لنوف وما فهمته.', 'I typed the medicine name for Noof and she didn’t get it.'),
  'NB-T-2323': tx('العيادة قالت لازم أدفع كاش مع إني دافع بالتطبيق.', 'The clinic said I had to pay cash though I paid in the app.'),
  'NB-T-2324': tx('تمارا رفضت الدفعة وانحجز المبلغ من بطاقتي.', 'Tamara declined the payment and the amount is held on my card.'),
  'NB-T-2325': tx('طلبي راح لمدينة ثانية حسب التتبع.', 'Tracking shows my order went to another city.'),
  'NB-T-2326': tx('حجزت وعند العيادة قالوا ما عندهم حجز باسمي.', 'I booked, but the clinic says there’s no booking in my name.'),
  'NB-T-2295': tx('ما وصلني رابط التتبع للطلب.', 'I didn’t get the tracking link for my order.'),
  'NB-T-2231': tx('تأخر موعدي ساعة كاملة.', 'My appointment ran an hour late.'),
  'NB-T-1988': tx('ألغيت الحجز وأبي المبلغ يرجع.', 'I cancelled the booking and want my money back.'),
  'NB-T-2296': tx('الفريق وصل متأخر ساعتين وما كمّل الفحص.', 'The team came 2 hours late and didn’t finish the check-up.'),
  'NB-T-2299': tx('سعر الكشف في العيادة غير اللي بالتطبيق.', 'The visit price at the clinic differs from the app.'),
}

/** The owner's reply on resolved tickets. */
const CLOSING = {
  'NB-T-2295': tx('هلا، أرسلنا لك رابط التتبع برسالة نصية.', 'Hi, we sent you the tracking link by SMS.'),
  'NB-T-2231': tx('هلا نورة، نعتذر عن التأخير. أضفنا لك 200 نقطة تعويض.', 'Hi Noura, sorry for the delay. We added 200 points to make up for it.'),
  'NB-T-1988': tx('هلا نورة، رجّعنا المبلغ كامل لبطاقتك.', 'Hi Noura, we refunded the full amount to your card.'),
  'NB-T-2296': tx('هلا نورة، رفعنا طلب استرداد جزئي للمالية وبنبلغك أول ما ينعتمد.', 'Hi Noura, we sent a partial refund request to Finance and will tell you once it’s approved.'),
  'NB-T-2299': tx('هلا، تواصلنا مع العيادة وعدّلوا السعر حسب التطبيق.', 'Hi, we contacted the clinic and they matched the app price.'),
}

/** Tickets opened from a known channel (NB-T-2287 came from Noof on WhatsApp, NF-88213). */
const VIA = { 'NB-T-2287': 'whatsapp' }

/** Providers that open tickets themselves (name + initials for the bubble). */
const PROVIDER_OPENERS = { 'PR-0146': { name: tx('مختبرات دقة الطبية', 'Diqqa Medical Labs'), initials: tx('دم', 'DL') } }

const CAT = {
  provider: tx('المزود', 'Provider'),
  shipping: tx('الشحن', 'Shipping'),
  payment: tx('الدفع', 'Payment'),
  noof: tx('نوف', 'Noof'),
}
const TEAM = {
  support: tx('للدعم', 'support'),
  operations: tx('للعمليات', 'operations'),
  finance: tx('للمالية', 'finance'),
}

/** ISO + minutes (Riyadh wall time). */
function plus(iso, minutes) {
  const d = new Date(Date.parse(iso) + minutes * 60000 + 3 * 3600000)
  return `${d.toISOString().slice(0, 16)}:00+03:00`
}

function generated(t, i) {
  const role = admins.find((a) => a.id === t.ownerId)?.role ?? 'support'
  const team = TEAM[role] ?? TEAM.support
  const cat = CAT[t.category] ?? CAT.provider
  const byProvider = !t.userId && t.providerId
  const via = VIA[t.id] ?? (i % 2 === 0 ? 'app' : 'whatsapp')
  const opening = OPENING[t.id] ?? t.subject
  const first = byProvider
    ? { id: 'M1', kind: 'provider', authorId: t.providerId, ...(PROVIDER_OPENERS[t.providerId] ?? {}), at: t.createdAt, body: opening }
    : { id: 'M1', kind: 'user', authorId: t.userId, via, at: t.createdAt, body: opening }
  const messages = [
    first,
    {
      id: 'M2',
      kind: 'noof',
      at: plus(t.createdAt, 1),
      body: tx(`صنّفت التذكرة على ${cat.ar} وحوّلتها ${team.ar}.`, `I classed this ticket as ${cat.en} and passed it to ${team.en}.`),
    },
  ]
  const events = [
    { type: 'opened', at: t.createdAt, by: byProvider ? 'provider' : 'user', via: byProvider ? 'providerPortal' : via },
    { type: 'classed', at: plus(t.createdAt, 1), category: t.category, auto: true },
    { type: 'taken', at: plus(t.createdAt, 20), adminId: t.ownerId },
  ]
  if (t.status === 'resolved' && t.resolvedAt) {
    if (CLOSING[t.id]) messages.push({ id: 'M3', kind: 'staff', authorId: t.ownerId, at: plus(t.resolvedAt, -2), channels: ['sms', 'whatsapp', 'app'], body: CLOSING[t.id] })
    events.push({ type: 'resolved', at: t.resolvedAt, by: t.ownerId })
  }
  return { messages, events }
}

const DRAWN = { 'NB-T-2304': NB_T_2304, 'NB-T-2309': NB_T_2309 }

export const TICKET_DETAILS = Object.fromEntries(tickets.map((t, i) => [t.id, { detail: DRAWN[t.id] ?? generated(t, i) }]))
