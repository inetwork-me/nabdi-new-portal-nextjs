// Audit log (older entries only), My alerts and integrations.
// Audit (brief §6a/§6b): AU-20871…AU-20931 are created by the demo flows, so the seed holds only older, fictional
// entries (AU-20790…AU-20860, before 2 Rajab 1448) in the AU-20917 entry shape. The rest of Figma's «214» is
// aggregates.audit.olderTotal (208). One exception (Wave 8 lead decision 1, WAVE8_MAP §17): AU-20884, the Noof emergency
// rule turned on 3 Rajab, is seeded as an older entry — Noof › Settings draws it as the last change, already live.
// AU-20812 (Wave 8): the shipping cut-off 1:00 → 2:00 pm (Shipping › Settings «آخر تغيير», applies 1 Jumada II).
// Alerts (A 50:8139): drawn rows, except «هند السالم غيّرت عمولة مستشفى طيبة» — that change (AU-20917) is made by
// the commission flow, which should add its own alert. EN alert copy was not read from Figma (written here).
// Integrations (Dashboard 58:10873): Tamara's key ends in 12 days (20 Rajab).
// Wave 9 (WAVE9_MAP §12, lead decisions 2–3, 10): AU-20871 (Turki's invite, 2 Rajab 1:45 pm) is seeded like AU-20884 —
// Turki is seeded already invited, so no flow can make it. Audit total = olderTotal 208 + entries with id ≥ AU-20871:
// 210 at load (AU-20871 + AU-20884), 214 after the 4 drawn flows (AU-20896 matrix, AU-20905 Wasl, AU-20917 Taiba,
// AU-20931 Riyadh fee). AU-20808 is rewritten to the VAT page's drawn «آخر تغيير» (commission invoice now weekly, Hind,
// applies 1 Jumada II). Integrations: Figma names (AR + EN, file A 47:6480) and the drawn card fields.
import { tx, hd, ht, at, nowPlus, M } from './h'

const R = M.rajab
const J2 = M.jumada2
const J1 = M.jumada1

const WIN = tx('Chrome على Windows · الرياض', 'Chrome on Windows · Riyadh')
const MAC = tx('Safari على Mac · الرياض', 'Safari on Mac · Riyadh')
const by = (id, ar, en, role) => ({ id, name: tx(ar, en), role })
const REEM = by('AD-01', 'ريم الحربي', 'Reem Al-Harbi', 'super')
const FAHAD = by('AD-02', 'فهد الشمري', 'Fahad Al-Shammari', 'operations')
const SARA = by('AD-07', 'سارة العنزي', 'Sara Al-Anazi', 'support')
const HIND = by('AD-05', 'هند السالم', 'Hind Al-Salem', 'financeManager')
const step = (ar, en, when) => ({ text: tx(ar, en), at: when })

export const audit = [
  {
    id: 'AU-20871', area: 'team', section: 'team', kind: 'team', action: 'admin.invite',
    change: tx('دعوة تركي العتيبي بدور إدارة التوريد', 'Invited Turki Al-Otaibi as Supply admin'),
    target: { type: 'admin', id: 'AD-09', name: tx('تركي العتيبي', 'Turki Al-Otaibi') },
    before: null, after: tx('إدارة التوريد · دعوة معلّقة', 'Supply admin · invite pending'), appliesFrom: hd(R, 2), appliesTo: null,
    reason: tx('مسؤول قسم نبضي للتوريد', 'Runs the Nabdi Supply section'), by: REEM, at: ht(R, 2, '13:45'), device: WIN, ip: '10.0.•••.17',
    timeline: [step('دعته ريم الحربي', 'Invited by Reem Al-Harbi', ht(R, 2, '13:45')), step('انرسل الرابط بالإيميل و SMS', 'Link sent by email and SMS', ht(R, 2, '13:45'))],
  },
  {
    id: 'AU-20884', area: 'shipping', section: 'noof', kind: 'rule', action: 'noof.rules',
    change: tx('شغّلنا قاعدة الأعراض الطارئة', 'Turned on the emergency rule'),
    target: { type: 'rule', id: 'noof-handover', name: tx('قواعد تحويل نوف', 'Noof handover rules') },
    before: tx('طافية', 'Off'), after: tx('شغّالة', 'On'), appliesFrom: hd(R, 3), appliesTo: tx('المحادثات الجديدة', 'New conversations'),
    reason: null, by: REEM, at: ht(R, 3, '10:20'), device: WIN, ip: '10.0.•••.17',
    timeline: [step('شغّلتها ريم الحربي', 'Turned on by Reem Al-Harbi', ht(R, 3, '10:20')), step('يبدأ التطبيق', 'Takes effect', ht(R, 3, '10:20'))],
  },
  {
    id: 'AU-20860', area: 'refunds', section: 'finance', kind: 'limit', action: 'refund.ceiling',
    change: tx('سقف استرداد الدعم من 300 إلى 500 ر.س', 'Support refund ceiling from SAR 300 to 500'),
    target: { type: 'rule', id: 'refund-ladder', name: tx('سلّم الموافقات', 'Approval ladder') },
    before: tx('300 ر.س', 'SAR 300'), after: tx('500 ر.س', 'SAR 500'), appliesFrom: hd(R, 1), appliesTo: tx('طلبات الاسترداد الجديدة بس', 'New refund requests only'),
    reason: tx('تخفيف الضغط على المالية', 'Less load on Finance'), by: REEM, at: ht(J2, 29, '11:05'), device: WIN, ip: '10.0.•••.17',
    timeline: [step('اقترحتها هند السالم (المدير المالي)', 'Proposed by Hind Al-Salem (Finance manager)', ht(J2, 28, '15:20')), step('اعتمدتها ريم الحربي', 'Confirmed by Reem Al-Harbi', ht(J2, 29, '11:05')), step('يبدأ التطبيق', 'Takes effect', at(hd(R, 1), '00:00'))],
  },
  {
    id: 'AU-20855', area: 'providers', section: 'charities', kind: 'status', action: 'charity.reject',
    change: tx('رفض طلب جمعية أمل الحياة', 'Rejected Amal Al-Hayat Charity'),
    target: { type: 'charity', id: 'CHR-0028', name: tx('جمعية أمل الحياة', 'Amal Al-Hayat Charity') },
    before: tx('طلب جديد', 'New request'), after: tx('مرفوضة', 'Rejected'), appliesFrom: hd(J2, 28), appliesTo: null,
    reason: tx('ترخيص المركز الوطني منتهي', 'NCNP licence expired'), by: FAHAD, at: ht(J2, 28, '13:40'), device: MAC, ip: '10.0.•••.52',
    timeline: [step('رفضها فهد الشمري', 'Rejected by Fahad Al-Shammari', ht(J2, 28, '13:40')), step('انرسل للجمعية بالإيميل و SMS', 'Sent to the charity by email and SMS', ht(J2, 28, '13:41'))],
  },
  {
    id: 'AU-20852', area: 'providers', section: 'providers', kind: 'status', action: 'provider.contract',
    change: tx('أصدرنا عقد مركز توازن NB-CT-1448-0398', 'Issued Tawazun contract NB-CT-1448-0398'),
    target: { type: 'provider', id: 'PR-0128', name: tx('مركز توازن للعلاج الطبيعي', 'Tawazun Physiotherapy Centre') },
    before: tx('جاهز للعقد', 'Ready for contract'), after: tx('بانتظار التوقيع', 'Awaiting signature'), appliesFrom: hd(J2, 28), appliesTo: null,
    reason: tx('المستندات كاملة 6 من 6', 'All 6 documents verified'), by: FAHAD, at: ht(J2, 28, '10:15'), device: MAC, ip: '10.0.•••.52',
    timeline: [step('أصدره فهد الشمري', 'Issued by Fahad Al-Shammari', ht(J2, 28, '10:15')), step('انرسل للتوقيع عبر نفاذ', 'Sent for signature by Nafath', ht(J2, 28, '10:16'))],
  },
  {
    id: 'AU-20846', area: 'team', section: 'team', kind: 'team', action: 'admin.pause',
    change: tx('إيقاف حساب بدر السبيعي', 'Paused Badr Al-Subaie’s account'),
    target: { type: 'admin', id: 'AD-10', name: tx('بدر السبيعي', 'Badr Al-Subaie') },
    before: tx('نشط', 'Active'), after: tx('موقوف', 'Paused'), appliesFrom: hd(J2, 25), appliesTo: null,
    reason: tx('إجازة طويلة', 'Extended leave'), by: REEM, at: ht(J2, 25, '10:10'), device: WIN, ip: '10.0.•••.17',
    timeline: [step('أوقفته ريم الحربي', 'Paused by Reem Al-Harbi', ht(J2, 25, '10:10')), step('طلع من كل الأجهزة', 'Signed out of every device', ht(J2, 25, '10:10'))],
  },
  {
    id: 'AU-20840', area: 'users', section: 'users', kind: 'status', action: 'user.block',
    change: tx('حظر فيصل الدوسري', 'Blocked Faisal Al-Dosari'),
    target: { type: 'user', id: 'U-16511', name: tx('فيصل الدوسري', 'Faisal Al-Dosari') },
    before: tx('نشط', 'Active'), after: tx('محظور', 'Blocked'), appliesFrom: hd(J2, 24), appliesTo: tx('الحجوزات والطلبات الجديدة', 'New bookings and orders'),
    reason: tx('18 إلغاء من 31 حجز', '18 cancellations out of 31 bookings'), by: SARA, at: ht(J2, 24, '12:00'), device: WIN, ip: '10.0.•••.33',
    timeline: [step('حظرته سارة العنزي', 'Blocked by Sara Al-Anazi', ht(J2, 24, '12:00')), step('انرسل له SMS وواتساب', 'Told by SMS and WhatsApp', ht(J2, 24, '12:01'))],
  },
  {
    id: 'AU-20833', area: 'supply', section: 'supply', kind: 'status', action: 'supplier.suspend',
    change: tx('إيقاف المزوّد وقاية للمستهلكات الطبية', 'Suspended supplier Wiqaya Consumables'),
    target: { type: 'supplier', id: 'SP-0233', name: tx('وقاية للمستهلكات الطبية', 'Wiqaya Consumables') },
    before: tx('معتمد', 'Approved'), after: tx('موقوف', 'Suspended'), appliesFrom: hd(J2, 20), appliesTo: tx('الطلبات الجديدة بس', 'New orders only'),
    reason: tx('رخصة المستودع انتهت', 'Warehouse licence expired'), by: REEM, at: ht(J2, 20, '09:30'), device: WIN, ip: '10.0.•••.17',
    timeline: [step('أوقفته ريم الحربي', 'Suspended by Reem Al-Harbi', ht(J2, 20, '09:30')), step('طلباته المفتوحة تكمل توصيل', 'Its open orders still deliver', ht(J2, 20, '09:30'))],
  },
  {
    id: 'AU-20822', area: 'shipping', section: 'shipping', kind: 'fee', action: 'zone.fee',
    change: tx('رسوم باقي المناطق لليوم الثاني من 30 إلى 35 ر.س', 'Rest of Kingdom next-day fee from SAR 30 to 35'),
    target: { type: 'zone', id: 'ZN-04', name: tx('باقي مناطق المملكة', 'Rest of the Kingdom') },
    before: tx('30 ر.س', 'SAR 30'), after: tx('35 ر.س', 'SAR 35'), appliesFrom: hd(J2, 15), appliesTo: tx('الطلبات الجديدة بس', 'New orders only'),
    reason: tx('شركات الشحن رفعت أسعارها', 'Carriers raised their rates'), by: REEM, at: ht(J2, 12, '14:25'), device: WIN, ip: '10.0.•••.17',
    timeline: [step('غيّرتها ريم الحربي', 'Changed by Reem Al-Harbi', ht(J2, 12, '14:25')), step('يبدأ التطبيق', 'Takes effect', at(hd(J2, 15), '00:00'))],
  },
  {
    id: 'AU-20815', area: 'commissions', section: 'finance', kind: 'rule', action: 'points.validity',
    change: tx('صلاحية النقاط من 6 إلى 12 شهر', 'Points validity from 6 to 12 months'),
    target: { type: 'rule', id: 'points', name: tx('النقاط', 'Points') },
    before: tx('6 شهور', '6 months'), after: tx('12 شهر', '12 months'), appliesFrom: hd(M.rabi2, 1), appliesTo: tx('النقاط الجديدة بس', 'New points only'),
    reason: tx('طلبات كثيرة من المستخدمين', 'Many user requests'), by: HIND, at: ht(M.rabi1, 22, '16:40'), device: WIN, ip: '10.0.•••.24',
    timeline: [step('غيّرتها هند السالم', 'Changed by Hind Al-Salem', ht(M.rabi1, 22, '16:40')), step('يبدأ التطبيق', 'Takes effect', at(hd(M.rabi2, 1), '00:00'))],
  },
  {
    id: 'AU-20812', area: 'shipping', section: 'shipping', kind: 'rule', action: 'shipping.settings',
    change: tx('آخر وقت من 1:00 م إلى 2:00 م', 'Cut-off from 1:00 pm to 2:00 pm'),
    target: { type: 'settings', id: 'shipping-settings', name: tx('إعدادات الشحن', 'Shipping settings') },
    before: tx('1:00 م', '1:00 pm'), after: tx('2:00 م', '2:00 pm'), appliesFrom: hd(J2, 1), appliesTo: tx('الطلبات الجديدة بس', 'New orders only'),
    reason: null, by: REEM, at: ht(J1, 26, '11:30'), device: WIN, ip: '10.0.•••.17',
    timeline: [step('غيّرتها ريم الحربي', 'Changed by Reem Al-Harbi', ht(J1, 26, '11:30')), step('يبدأ التطبيق', 'Takes effect', at(hd(J2, 1), '00:00'))],
  },
  {
    id: 'AU-20808', area: 'team', section: 'vat', kind: 'rule', action: 'invoice.settings',
    change: tx('فاتورة العمولة صارت أسبوعية', 'Commission invoice now weekly'),
    target: { type: 'setting', id: 'invoice-settings', name: tx('الضريبة والفواتير', 'VAT & invoices') },
    before: tx('كل شهر', 'Monthly'), after: tx('كل أسبوع مع التسوية', 'Weekly, with the settlement'), appliesFrom: hd(J2, 1), appliesTo: tx('الفواتير الجديدة بس', 'New invoices only'),
    reason: tx('الفاتورة تطلع مع التسوية الأسبوعية', 'The invoice goes out with the weekly settlement'), by: HIND, at: ht(J1, 29, '10:00'), device: WIN, ip: '10.0.•••.24',
    changes: [{ key: 'invoiceCycle', from: 'monthly', to: 'weekly' }],
    timeline: [step('غيّرتها هند السالم', 'Changed by Hind Al-Salem', ht(J1, 29, '10:00')), step('يبدأ التطبيق', 'Takes effect', at(hd(J2, 1), '00:00'))],
  },
  {
    id: 'AU-20801', area: 'team', section: 'team', kind: 'team', action: 'admin.role',
    change: tx('نوال الحربي صارت قائدة فريق الدعم', 'Nawal Al-Harbi is now support team lead'),
    target: { type: 'admin', id: 'AD-03', name: tx('نوال الحربي', 'Nawal Al-Harbi') },
    before: tx('الدعم', 'Support'), after: tx('الدعم · قائدة الفريق', 'Support · team lead'), appliesFrom: hd(J1, 22), appliesTo: null,
    reason: tx('ترقية', 'Promotion'), by: REEM, at: ht(J1, 22, '09:45'), device: WIN, ip: '10.0.•••.17',
    timeline: [step('غيّرتها ريم الحربي', 'Changed by Reem Al-Harbi', ht(J1, 22, '09:45')), step('التذاكر المصعّدة صارت تروح لها', 'Escalated tickets now go to her', ht(J1, 22, '09:45'))],
  },
  {
    id: 'AU-20797', area: 'providers', section: 'charities', kind: 'status', action: 'charity.suspend',
    change: tx('إيقاف جمعية نماء الصحية', 'Suspended Namaa Health Charity'),
    target: { type: 'charity', id: 'CHR-0010', name: tx('جمعية نماء الصحية', 'Namaa Health Charity') },
    before: tx('معتمدة', 'Approved'), after: tx('موقوفة', 'Suspended'), appliesFrom: hd(J1, 3), appliesTo: tx('الحالات الجديدة بس', 'New cases only'),
    reason: tx('طلبت الإيقاف بنفسها', 'Asked to be suspended'), by: FAHAD, at: ht(J1, 3, '11:20'), device: MAC, ip: '10.0.•••.52',
    timeline: [step('أوقفها فهد الشمري', 'Suspended by Fahad Al-Shammari', ht(J1, 3, '11:20')), step('حالاتها الحالية تكمل', 'Its current cases continue', ht(J1, 3, '11:20'))],
  },
  {
    id: 'AU-20790', area: 'supply', section: 'supply', kind: 'commission', action: 'supply.commission',
    change: tx('عمولة التوريد من 3% إلى 4%', 'Supply commission from 3% to 4%'),
    target: { type: 'rule', id: 'supply-commission', name: tx('عمولة نبضي للتوريد', 'Nabdi Supply commission') },
    before: tx('3%', '3%'), after: tx('4%', '4%'), appliesFrom: hd(M.muharram, 1), appliesTo: tx('الطلبات الجديدة بس', 'New orders only'),
    reason: tx('مراجعة الأسعار السنوية', 'Annual pricing review'), by: REEM, at: at(hd(M.dhulhijjah, 20, 1447), '13:10'), device: WIN, ip: '10.0.•••.17',
    timeline: [step('غيّرتها ريم الحربي', 'Changed by Reem Al-Harbi', at(hd(M.dhulhijjah, 20, 1447), '13:10')), step('انرسل للمزوّدين بالإيميل', 'Sent to suppliers by email', at(hd(M.dhulhijjah, 20, 1447), '13:12')), step('يبدأ التطبيق', 'Takes effect', at(hd(M.muharram, 1), '00:00'))],
  },
]

export const alerts = [
  // V1.5: a late home visit (resolved when no visit is late; home-visits.js lateVisits).
  { id: 'AL-119', source: 'bookings', text: tx('زيارة HC-3316 متأخرة 20 دقيقة', 'Visit HC-3316 is 20 minutes late'), at: ht(R, 8, '16:30'), read: false, needsAction: true, action: tx('افتح الزيارة', 'Open visit'), href: '/bookings/HC-3316' },
  { id: 'AL-118', source: 'shipping', text: tx('3 شحنات متأخرة، وحدة منها يوم كامل', '3 shipments are late, one by a full day'), at: ht(R, 8, '09:30'), read: false, needsAction: true, action: tx('شوف المتأخرة', 'View late'), href: '/shipping?tab=late' },
  { id: 'AL-117', source: 'noof', text: tx('12 محادثة تنتظر موظف في نوف', '12 conversations are waiting for staff in Noof'), at: ht(R, 8, '09:20'), read: false, needsAction: true, action: tx('افتح المحوّلة', 'Open handovers'), href: '/noof?tab=handed-over' },
  { id: 'AL-116', source: 'providers', text: tx('طلب PR-0142 ناقصه مستندين', 'Request PR-0142 is missing 2 documents'), at: ht(R, 8, '08:55'), read: false, needsAction: true, action: tx('افتح الطلب', 'Open request'), providerId: 'PR-0142' },
  { id: 'AL-115', source: 'finance', text: tx('تسوية ST-1448-28 تقفل السبت، وفيه استثناءين', 'Settlement ST-1448-28 closes Saturday, with 2 exceptions'), at: ht(R, 8, '08:00'), read: true, needsAction: true, action: tx('افتح التسوية', 'Open settlement'), settlementId: 'ST-1448-28' },
  { id: 'AL-114', source: 'integrations', text: tx('مفتاح تمارا ينتهي بعد 12 يوم', 'Tamara key expires in 12 days'), at: ht(R, 7, '18:00'), read: false, needsAction: true, action: tx('جدّد المفتاح', 'Renew key'), integration: 'tamara' },
  { id: 'AL-112', source: 'team', text: tx('تركي العتيبي ما قبل الدعوة للحين', 'Turki Al-Otaibi hasn’t accepted the invite yet'), at: ht(R, 7, '11:00'), read: true, needsAction: true, action: tx('أرسلها مرة ثانية', 'Resend'), adminId: 'AD-09' },
]

// Card order = Figma reading order (3 rows × 2): MyFatoorah · Tamara / Wafeq · OTO / WhatsApp · Unifonic. keyLast4 = the
// masked key's last 4 («••••••••••••» + last 4); OTO's carriers / waybill read shippingSettings; WhatsApp template counts
// = aggregates.integrations offsets + the seeded templates (settings-platform.js).
export const integrations = [
  {
    key: 'myfatoorah', name: tx('MyFatoorah · الدفع', 'MyFatoorah · Payments'), status: 'connected', lastEventAt: nowPlus(-2),
    methods: tx('مدى · فيزا · ماستركارد · Apple Pay', 'mada · Visa · Mastercard · Apple Pay'), merchant: 'NB-MF-2291', keyLast4: '7c21',
  },
  {
    key: 'tamara', name: tx('تمارا · قسّمها', 'Tamara · Pay later'), status: 'expiringSoon', lastEventAt: nowPlus(-40), keyExpiresOn: hd(R, 20),
    service: tx('قسّمها على 4 دفعات', 'Split in 4 payments'), keyLast4: '81d0',
  },
  {
    key: 'wafeq', name: tx('وافق · المحاسبة', 'Wafeq · Accounting'), status: 'connected', lastEventAt: ht(R, 4, '10:30'),
    posts: tx('قيود التسوية كل أحد', 'Settlement entries every Sunday'), company: tx('نبضي للخدمات الصحية', 'Nabdi Health Services'), lastEntry: 'JV-1448-0927', keyLast4: '4be9',
  },
  { key: 'oto', name: tx('OTO · الشحن', 'OTO · Shipping'), status: 'connected', lastEventAt: ht(R, 8, '09:41'), keyLast4: '09fa' },
  { key: 'whatsapp', name: tx('واتساب للأعمال', 'WhatsApp Business'), status: 'connected', lastEventAt: nowPlus(-1), number: '+966 11 ••• 0920', keyLast4: 'e612' },
  { key: 'unifonic', name: tx('Unifonic · الرسائل النصية', 'Unifonic · SMS'), status: 'connected', lastEventAt: nowPlus(-3), balanceMessages: 48200, sender: 'Nabdi', keyLast4: '5a3d' },
]
