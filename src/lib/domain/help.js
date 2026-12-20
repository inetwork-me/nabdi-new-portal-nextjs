// Help centre read model (Wave 9, WAVE9_MAP §4.3, §9.9–9.10, §15 "Help"). Topics, the 5 most-read articles (bodies in
// Saudi AR + EN; the commission one word for word from the sheet 51:10319, the other 4 written in the same shape),
// article search and the Contact support form rules. Builder C adds applyContactSupport (NB-S-, first NB-S-0412).
// Guided tours («جولة سريعة») join Help in Wave 10 (brief §6j): not here.
import { nextId } from './audit'

const tx = (ar, en) => ({ ar, en })

/** 6 topic cards (reading order), 41 articles in all. */
export const HELP_TOPICS = [
  { key: 'start', icon: 'teacher', title: tx('البداية مع لوحة الإدارة', 'Getting started'), sub: tx('الشاشات والأدوار وأول يوم', 'Screens, roles and your first day'), articles: 6 },
  { key: 'providers', icon: 'hospital', title: tx('المزودين والعقود', 'Providers and contracts'), sub: tx('الاعتماد والمستندات والعمولة', 'Approval, documents and commission'), articles: 9 },
  { key: 'finance', icon: 'wallet-money', title: tx('التسويات والمالية', 'Settlements and finance'), sub: tx('الأسبوع ووافق وملف البنك', 'The week, Wafeq and the bank file'), articles: 8 },
  { key: 'tickets', icon: 'message-text', title: tx('التذاكر والاسترداد', 'Tickets and refunds'), sub: tx('المهلة وسلم الموافقات', 'Deadlines and the approval ladder'), articles: 7 },
  { key: 'growth', icon: 'notification', title: tx('البانرات والإشعارات', 'Banners and notifications'), sub: tx('القوالب والحملات والنشر', 'Templates, campaigns and publishing'), articles: 5 },
  { key: 'security', icon: 'shield-tick', title: tx('الأدوار والأمان', 'Roles and security'), sub: tx('الصلاحيات وسجل التدقيق', 'Permissions and the audit log'), articles: 6 },
]
export const HELP_ARTICLE_TOTAL = HELP_TOPICS.reduce((n, t) => n + t.articles, 0) // 41

/** The topic label on a row meta («المزودين · 4 دقائق»). */
const META = {
  providers: tx('المزودين', 'Providers'),
  tickets: tx('التذاكر', 'Tickets'),
  finance: tx('المالية', 'Finance'),
  noof: tx('نوف', 'Noof'),
}

const art = (id, topic, meta, minutes, title, intro, steps, note, updated) => ({ id, topic, meta: META[meta], minutes, title, intro, steps, note, updated })

/** «الأكثر قراءة» (reading order). updated = Hijri text as drawn on the sheet («آخر تحديث 2 رجب 1448»). */
export const HELP_ARTICLES = [
  art(
    'approve-provider',
    'providers',
    'providers',
    4,
    tx('كيف أعتمد مزود جديد خطوة بخطوة', 'How to approve a new provider, step by step'),
    tx('أي مزود جديد يمر على المستندات، بعدها العقد، وبعدها التفعيل. ما يظهر للمرضى إلا بعد ما يتفعّل.', 'Every new provider goes through documents, then the contract, then activation. Patients only see it once it is active.'),
    [
      tx('افتح المزودين › طلبات جديدة واختر الطلب.', 'Open Providers › New requests and pick the request.'),
      tx('راجع المستندات الست، واطلب الناقص لو فيه.', 'Check the six documents and ask for anything missing.'),
      tx('اختر قالب العقد والعمولة، وأرسل العقد للتوقيع عبر نفاذ.', 'Pick the contract template and commission, then send the contract for signature by Nafath.'),
      tx('بعد التوقيع اضغط «فعّل المزود». يوصله إشعار وينحفظ في سجل التدقيق.', 'Once it is signed, select “Activate provider”. The provider is notified and it is saved in the audit log.'),
    ],
    tx('اعتماد المزودين يحتاج دور العمليات أو المشرف العام.', 'Approving providers needs the operations or super admin role.'),
    tx('1 رجب 1448', '1 Rajab 1448'),
  ),
  art(
    'refund-ladder',
    'tickets',
    'tickets',
    3,
    tx('سلم الاسترداد: مين يوافق على وش', 'The refund ladder: who approves what'),
    tx('كل استرداد يروح للي يقدر يوافق عليه حسب المبلغ. المبالغ الصغيرة يخلصها الدعم، والكبيرة تطلع للمالية.', 'Each refund goes to whoever can approve its amount. Support settles small amounts; larger ones go up to Finance.'),
    [
      tx('الدعم يوافق لين 500 ر.س.', 'Support approves up to SAR 500.'),
      tx('المالية توافق لين 2,000 ر.س.', 'Finance approves up to SAR 2,000.'),
      tx('فوق 2,000 ر.س يعتمدها المدير المالي.', 'Above SAR 2,000 the finance manager approves.'),
      tx('لو المزود ألغى، يرجع المبلغ تلقائي بدون موافقة.', 'When the provider cancels, the money goes back automatically with no approval.'),
    ],
    tx('السقوف تتغيّر من المالية › القواعد وتنحفظ في سجل التدقيق.', 'The limits change in Finance › Rules and are saved in the audit log.'),
    tx('29 جمادى الآخرة 1448', '29 Jumada II 1448'),
  ),
  art(
    'weekly-settlement',
    'finance',
    'finance',
    5,
    tx('كيف تشتغل التسوية الأسبوعية', 'How the weekly settlement works'),
    tx('التسوية تقفل كل سبت وتنحوّل يوم الأحد. كل مزود يوصله كشف بمدفوعاته والعمولة والاستردادات.', 'The settlement closes every Saturday and is transferred on Sunday. Each provider gets a statement of its payments, commission and refunds.'),
    [
      tx('المالية تجهّز التسوية وتراجع الاستثناءات.', 'Finance prepares the settlement and checks the exceptions.'),
      tx('المدير المالي يعتمدها.', 'The finance manager approves it.'),
      tx('تترحّل القيود لوافق، ويطلع ملف البنك.', 'The entries post to Wafeq and the bank file is produced.'),
      tx('بعد التحويل يوصل كل مزود كشفه بالإيميل وفي بوابة المزود.', 'After the transfer each provider gets its statement by email and in the provider portal.'),
    ],
    tx('اعتماد التسوية للمدير المالي بس.', 'Only the finance manager approves a settlement.'),
    tx('3 رجب 1448', '3 Rajab 1448'),
  ),
  art(
    'commission-change',
    'finance',
    'finance',
    3,
    tx('تغيير العمولة بدون ما يتأثر اللي قبل', 'Changing a commission without touching past payments'),
    tx(
      'أي تغيير في العمولة يطبّق على المدفوعات الجديدة بس. المدفوعات اللي قبل تاريخ البداية تبقى على النسبة القديمة، وتطلع كذا في كشف المزود.',
      'Any commission change applies to new payments only. Payments before the start date keep the old rate, and show that way in the provider statement.',
    ),
    [
      tx('افتح ملف المزود › العقد والعمولة.', 'Open the provider profile › Contract & commission.'),
      tx('اضغط «عدّل العمولة» واكتب النسبة الجديدة.', 'Select “Edit commission” and enter the new rate.'),
      tx('اختر تاريخ البداية من التقويم الهجري.', 'Pick the start date on the Hijri calendar.'),
      tx('أكّد. يوصل المزود إشعار، وينحفظ التغيير في سجل التدقيق.', 'Confirm. The provider is notified and the change is saved in the audit log.'),
    ],
    tx('تغيير العمولة يحتاج دور المدير المالي أو المشرف العام.', 'Changing a commission needs the finance manager or super admin role.'),
    tx('2 رجب 1448', '2 Rajab 1448'),
  ),
  art(
    'noof-handover',
    'tickets',
    'noof',
    2,
    tx('متى تحوّل نوف المحادثة لموظف', 'When Noof hands a conversation to staff'),
    tx('نوف تحوّل المحادثة لموظف لما تحتاج قرار إنسان، والقواعد كلها في نوف › الإعدادات.', 'Noof hands a conversation to staff when it needs a person’s decision; the rules are all in Noof › Settings.'),
    [
      tx('لما المريض يطلب يكلم موظف.', 'When the patient asks for a person.'),
      tx('لما يكون فيه مشكلة دفع أو استرداد.', 'When there is a payment or refund problem.'),
      tx('لما نوف ما تفهم الطلب مرتين ورا بعض.', 'When Noof does not understand the request twice in a row.'),
      tx('لما يذكر المريض أعراض طارئة، تحوّل على طول.', 'When the patient mentions emergency symptoms, it hands over at once.'),
    ],
    tx('الدعم والعمليات يستلمون المحادثات المحوّلة.', 'Support and operations take the handed-over conversations.'),
    tx('3 رجب 1448', '3 Rajab 1448'),
  ),
]
export const helpArticle = (id) => HELP_ARTICLES.find((a) => a.id === id) ?? null
export const topicArticles = (topic) => HELP_ARTICLES.filter((a) => a.topic === topic)

const fold = (s) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
const words = (v) => (v ? [v.ar, v.en] : [])

/** Search titles, intros and topics (AR + EN) → { topics, articles }. Empty query → everything. */
export function searchHelp(query) {
  const q = fold(query)
  if (!q) return { topics: HELP_TOPICS, articles: HELP_ARTICLES }
  const hit = (...vals) => vals.flatMap(words).some((s) => fold(s).includes(q))
  return {
    topics: HELP_TOPICS.filter((t) => hit(t.title, t.sub)),
    articles: HELP_ARTICLES.filter((a) => hit(a.title, a.intro, a.meta, HELP_TOPICS.find((t) => t.key === a.topic)?.title)),
  }
}

/** Nabdi technical support card (side 360). */
export const SUPPORT_CONTACT = {
  phone: '+966 11 ••• 0900',
  email: 'admin-help@nabdi.sa',
  whatsapp: '+966 50 ••• 3300',
  hours: tx('الأحد إلى الخميس، 8 ص إلى 10 م', 'Sun to Thu, 8 am to 10 pm'),
}

/** Contact support «الموضوع» options (drawn: مشكلة في الربط). */
export const SUPPORT_SUBJECTS = [
  { key: 'integration', label: tx('مشكلة في الربط', 'Integration problem') },
  { key: 'permissions', label: tx('مشكلة في الصلاحيات', 'Permissions problem') },
  { key: 'numbers', label: tx('خطأ في رقم أو تسوية', 'Wrong number or settlement') },
  { key: 'suggestion', label: tx('اقتراح', 'Suggestion') },
  { key: 'other', label: tx('شي ثاني', 'Something else') },
]
export const SUPPORT_CHANNELS = ['whatsapp', 'email']

/** Next request id: NB-S-0412 first (the drawn toast), then +1. */
export const nextSupportId = (state) => nextId('NB-S', state.data.supportRequests ?? [], { start: 412, width: 4 })

/** Form errors → { subject?, text?, channels? }. */
export function supportErrors({ subject, text, channels = [] } = {}) {
  const e = {}
  if (!SUPPORT_SUBJECTS.some((s) => s.key === subject)) e.subject = 'required'
  if (!String(text ?? '').trim()) e.text = 'required'
  if (!channels.some((c) => SUPPORT_CHANNELS.includes(c))) e.channels = 'required'
  return e
}
