// Nabdi Supply: suppliers and facilities (Wave 6; WAVE6_MAP §2.2–§2.3, §3–§5, §9.1–§9.5, §9.10, §10, §15, §17).
// One supplier record goes new → (returned) → approved | rejected; approved ↔ suspended. Facilities can have buying
// blocked and unblocked. Reads come from ./supply (docsProgress, canApproveSupplier, supplierScore, …); this module
// adds the phases, the copy tables the records keep in both languages, and the actions.
// Every action: a pure apply*(draft, args) with the role guard in the domain (roles.js ACTIONS) → addAudit / logEvent,
// and its store form through write() (run() at the bottom). Sends are mocked: logged in the store's log.
// Lead decisions used: the checker stamped is the acting admin (9); the invite is never single-channel (SMS + email);
// verify writes no audit entry (WAVE6_MAP §13 «verify? (no)»), everything else does.
import { write, logEvent } from '@/lib/store/store'
import { DEMO_NOW } from '@/lib/clock'
import { DEMO_TODAY, addDays } from '@/lib/dates'
import { addAudit } from './audit'
import { currentRole, currentUser } from './session'
import { can } from './roles'
import { isShe } from './providers'
import { DOC_KEYS, canApproveSupplier, docsProgress, supplyRate } from './supply'

export { DOC_KEYS }

/** A rejected supplier can apply again after this many days (brief §6d). */
export const REAPPLY_DAYS = 90

/** Document names in both languages (records and audit entries keep display values). */
export const DOC_TEXT = {
  cr: { ar: 'السجل التجاري', en: 'Commercial registration' },
  vatCertificate: { ar: 'شهادة ضريبة القيمة المضافة', en: 'VAT certificate' },
  warehouseLicence: { ar: 'رخصة المستودع', en: 'Warehouse licence' },
}

/** «وش الناقص» (B 1032:5827). Only «رخصة المستودع» is drawn; the rest is new copy (WAVE6_MAP §15). */
export const RETURN_MISSING = ['warehouseLicence', 'cr', 'vatCertificate', 'iban', 'other']
export const RETURN_MISSING_TEXT = {
  warehouseLicence: DOC_TEXT.warehouseLicence,
  cr: DOC_TEXT.cr,
  vatCertificate: DOC_TEXT.vatCertificate,
  iban: { ar: 'بيانات الآيبان', en: 'IBAN details' },
  other: { ar: 'شي ثاني', en: 'Something else' },
}

/** Reject reasons (gap §14.8: the drawn alert says «نبلغهم بالسبب» but has no field). All new copy. */
export const REJECT_REASONS = ['docsMismatch', 'licenceInvalid', 'notMedical', 'duplicate', 'other']
export const REJECT_REASON_TEXT = {
  docsMismatch: { ar: 'المستندات ما تطابق بيانات المنشأة', en: 'Documents don’t match the business details' },
  licenceInvalid: { ar: 'رخصة المستودع مو سارية', en: 'Warehouse licence isn’t valid' },
  notMedical: { ar: 'نشاطهم مو مستلزمات طبية', en: 'They don’t sell medical supplies' },
  duplicate: { ar: 'عندهم حساب مزوّد من قبل', en: 'They already have a supplier account' },
  other: { ar: 'سبب ثاني', en: 'Another reason' },
}

/** Suspend reasons (B 1032:6031 draws «رخصة المستودع انتهت» selected; the rest is new copy). */
export const SUSPEND_REASONS = ['warehouseLicenceExpired', 'crExpired', 'lateDeliveries', 'quality', 'supplierRequest', 'other']
export const SUSPEND_REASON_TEXT = {
  warehouseLicenceExpired: { ar: 'رخصة المستودع انتهت', en: 'Warehouse licence expired' },
  crExpired: { ar: 'السجل التجاري انتهى', en: 'CR expired' },
  lateDeliveries: { ar: 'تأخير متكرر في التوصيل', en: 'Repeated late deliveries' },
  quality: { ar: 'شكاوى على جودة المنتجات', en: 'Product quality complaints' },
  supplierRequest: { ar: 'بطلب من المزوّد', en: 'At the supplier’s request' },
  other: { ar: 'سبب ثاني', en: 'Another reason' },
}

/** Orders that are still running (a suspended supplier's open orders still deliver; blocked buying keeps them too). */
export const OPEN_ORDER_STATUSES = ['waitingSupplier', 'shipped', 'disputed']

/* ------------------------------------------------------------------ reads */

export const supplierById = (state, id) => (state.data.suppliers ?? []).find((s) => s.id === id) ?? null
export const facilityById = (state, id) => (state.data.facilities ?? []).find((f) => f.id === id) ?? null
export const adminName = (state, id) => (state.data.admins ?? []).find((a) => a.id === id)?.name ?? null

/** Request stages open the request page; the others the profile (record-href.js REQUEST_STAGES). */
export const isRequestStage = (s) => ['new', 'returned', 'rejected'].includes(s?.stage)

/** docs (a document not verified) · ready (3 of 3) · returned · rejected · approved · suspended. */
export function supplierPhase(s) {
  if (!s) return null
  if (['returned', 'rejected', 'approved', 'suspended'].includes(s.stage)) return s.stage
  return canApproveSupplier(s) ? 'ready' : 'docs'
}

/** Return / reject stay open at 2 of 3 (WAVE6_MAP §3.1); reject also after a return. */
export const canReturnSupplier = (s) => s?.stage === 'new'
export const canRejectSupplier = (s) => s?.stage === 'new' || s?.stage === 'returned'

/** The list badge key (data.status.suppliers) from the stage + documents. */
export function supplierStatus(s) {
  if (!s) return null
  if (s.stage === 'new') return (s.documents ?? []).some((d) => d.state === 'missing') ? 'missingDocument' : 'newRequest'
  return s.stage
}

/** Suppliers list tabs (the lead's brief: all · join requests [n] · approved · suspended). */
export const SUPPLIER_TABS = ['all', 'requests', 'approved', 'suspended']
const TAB_STAGES = { requests: ['new', 'returned', 'rejected'], approved: ['approved'], suspended: ['suspended'] }
export function suppliersForTab(state, tab = 'all') {
  const all = state.data.suppliers ?? []
  return tab === 'all' || !TAB_STAGES[tab] ? all : all.filter((s) => TAB_STAGES[tab].includes(s.stage))
}

/** A supplier's orders, newest first. */
export function supplierOrders(state, supplierId) {
  return (state.data.supplyOrders ?? []).filter((o) => o.supplierId === supplierId).sort((a, b) => String(b.at).localeCompare(String(a.at)))
}
export const openOrdersOf = (state, supplierId) => supplierOrders(state, supplierId).filter((o) => OPEN_ORDER_STATUSES.includes(o.status))

/** A facility's orders, newest first (FC-0112 → SO-20488 · SO-20455 · SO-20431). */
export function facilityOrders(state, facilityId) {
  return (state.data.supplyOrders ?? []).filter((o) => o.facilityId === facilityId).sort((a, b) => String(b.at).localeCompare(String(a.at)))
}

/** Facility badge key: buyingBlocked (gap) › inDispute (an open dispute) › noOrders › active. */
export function facilityStatus(state, f) {
  if (!f) return null
  if (f.buyingBlocked) return 'buyingBlocked'
  const disputed = (state.data.disputes ?? []).some((d) => d.facilityId === f.id && d.kind === 'dispute' && d.status === 'open')
  if (disputed) return 'inDispute'
  if (!f.ordersThisMonth) return 'noOrders'
  return 'active'
}

/** Noof suggestions accepted, whole percent (41 / 57 → 72), or null. */
export const noofAcceptedPercent = (f) => (f?.noofSuggestions?.total ? Math.round((f.noofSuggestions.accepted * 100) / f.noofSuggestions.total) : null)

/* ------------------------------------------------------------------ validation (pure) */

export const isMobile = (v) => /^(?:\+?966|0)?5\d{8}$/.test(String(v ?? '').replace(/[\s-]/g, ''))
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v ?? '').trim())

/**
 * Invite (B 1032:6544): the sign-up link goes by SMS AND email («بالرسائل النصية والإيميل»), never one channel, so the
 * business name, a Saudi mobile and an email are all required. → { name?, mobile?, email? } error keys
 * (required | invalid); empty object = valid.
 */
export function inviteErrors({ name = '', mobile = '', email = '' } = {}) {
  const e = {}
  if (!String(name).trim()) e.name = 'required'
  if (!String(mobile).trim()) e.mobile = 'required'
  else if (!isMobile(mobile)) e.mobile = 'invalid'
  if (!String(email).trim()) e.email = 'required'
  else if (!isEmail(email)) e.email = 'invalid'
  return e
}

/** Message channels for suppliers and facilities (brief §6g: portal + email + SMS). Never one alone: 2+, one outside the portal. */
export const MESSAGE_CHANNELS = ['portal', 'email', 'sms']
export const DEFAULT_MESSAGE_CHANNELS = ['portal', 'email']
export function messageErrors({ body = '', channels = [] } = {}) {
  const e = {}
  if (!String(body).trim()) e.body = true
  if (channels.length < 2 || !channels.some((k) => k !== 'portal')) e.channels = true
  return e
}

/* ------------------------------------------------------------------ helpers on a draft */

const findS = (draft, id) => draft.data.suppliers?.find((s) => s.id === id) ?? null
const findF = (draft, id) => draft.data.facilities?.find((f) => f.id === id) ?? null
const may = (draft, action) => can(currentRole(draft), action)
const SMS_EMAIL = ['sms', 'email']
const SENT = { ar: 'انرسل للمزوّد بالرسائل النصية والإيميل', en: 'Sent to the supplier by SMS and email' }

function who(draft) {
  const u = currentUser(draft)
  const name = u?.name ?? { ar: '', en: '' }
  return { id: u?.id ?? null, name, she: isShe(u?.id) }
}
/** «اعتمدته ريم الحربي» / "Approved by Reem Al-Harbi" (feminine verb for the admins written so). */
const byLine = (w, [he, she], en) => ({ ar: `${w.she ? she : he} ${w.name.ar}`, en: `${en} ${w.name.en}` })

function stampEvent(s, type, w, extra = {}) {
  s.events ??= []
  s.events.push({ type, at: DEMO_NOW, byId: w.id, ...extra })
}

function supplierAudit(draft, s, entry) {
  return addAudit(draft, {
    area: 'supply',
    section: 'supply',
    kind: 'status',
    target: { type: 'supplier', id: s.id, name: s.name },
    appliesTo: null,
    ...entry,
  })
}

/* ------------------------------------------------------------------ supplier actions */

/**
 * «تأكّدت منه» (B 1028:3494 → 1028:3954): an uploaded document becomes verified, stamped with the acting admin and now.
 * → { key, done, total, complete } or false. No audit entry (a check, not a decision); logged.
 */
export function applyVerifyDocument(draft, { supplierId, key }) {
  const s = findS(draft, supplierId)
  if (!s || s.stage !== 'new' || !may(draft, 'supplier.review')) return false
  const doc = (s.documents ?? []).find((d) => d.key === key)
  if (!doc || doc.state !== 'uploaded') return false
  const w = who(draft)
  doc.state = 'verified'
  doc.checkedBy = w.id
  doc.checkedAt = DEMO_NOW
  s.status = supplierStatus(s)
  stampEvent(s, 'docVerified', w, { key })
  const p = docsProgress(s)
  logEvent(draft, { type: 'supplierDocVerified', supplierId: s.id, key })
  return { key, done: p.done, total: p.total, complete: p.done === p.total }
}

/** Approve (alert 9.1 → toast 10.1): stage approved from today at the current Supply rate. → audit id or false. */
export function applyApproveSupplier(draft, { supplierId }) {
  const s = findS(draft, supplierId)
  if (!s || !canApproveSupplier(s) || !may(draft, 'supplier.review')) return false
  const w = who(draft)
  const rate = supplyRate(draft)
  s.stage = 'approved'
  s.status = 'approved'
  s.approvedOn = DEMO_TODAY
  s.rate = rate
  s.salesThisMonth ??= null
  s.ordersThisMonth ??= 0
  stampEvent(s, 'approved', w)
  const pct = `${Math.round(rate * 1000) / 10}%`
  const audit = supplierAudit(draft, s, {
    action: 'supplier.approve',
    change: { ar: `اعتماد المزوّد ${s.name.ar}`, en: `Approved supplier ${s.name.en}` },
    before: { ar: 'طلب جديد', en: 'New request' },
    after: { ar: 'معتمد', en: 'Approved' },
    reason: { ar: 'المستندات الثلاثة متأكَّد منها', en: 'All 3 documents verified' },
    note: { ar: `عمولة نبضي ${pct} من كل طلب`, en: `Nabdi commission ${pct} of each order` },
    href: `/supply/suppliers/${s.id}`,
    timeline: [
      { text: byLine(w, ['اعتمده', 'اعتمدته'], 'Approved by'), at: DEMO_NOW },
      { text: SENT, at: DEMO_NOW },
    ],
  })
  s.approval = { at: DEMO_NOW, byId: w.id, auditId: audit.id }
  logEvent(draft, { type: 'supplierApproved', supplierId: s.id, channels: SMS_EMAIL, rate, auditId: audit.id })
  return audit.id
}

/**
 * Return for changes (dialog 9.2 → toast 10.2): what is missing (RETURN_MISSING) + the note to the supplier, sent by SMS
 * and email. A returned document is marked `returned` with the note. Stage returned. → audit id or false.
 */
export function applyReturnSupplier(draft, { supplierId, missing, note }) {
  const s = findS(draft, supplierId)
  const text = String(note ?? '').trim()
  if (!s || !canReturnSupplier(s) || !may(draft, 'supplier.review') || !RETURN_MISSING.includes(missing) || !text) return false
  const w = who(draft)
  const doc = (s.documents ?? []).find((d) => d.key === missing)
  if (doc && doc.state !== 'missing') {
    doc.state = 'returned'
    doc.note = { ar: text, en: text }
  }
  s.stage = 'returned'
  s.status = 'returned'
  stampEvent(s, 'returned', w, { missing })
  const label = RETURN_MISSING_TEXT[missing]
  const audit = supplierAudit(draft, s, {
    action: 'supplier.return',
    change: { ar: `رجّعنا طلب ${s.name.ar} للتعديل`, en: `Returned ${s.name.en} for changes` },
    before: { ar: 'طلب جديد', en: 'New request' },
    after: { ar: 'رجّعناه للتعديل', en: 'Returned for changes' },
    reason: { ...label },
    note: { ar: text, en: text },
    href: `/supply/suppliers/requests/${s.id}`,
    timeline: [
      { text: byLine(w, ['رجّعه', 'رجّعته'], 'Returned by'), at: DEMO_NOW },
      { text: SENT, at: DEMO_NOW },
    ],
  })
  s.returned = { missing, note: { ar: text, en: text }, at: DEMO_NOW, byId: w.id, auditId: audit.id }
  logEvent(draft, { type: 'supplierReturned', supplierId: s.id, missing, channels: SMS_EMAIL, auditId: audit.id })
  return audit.id
}

/** «ذكّره» on a returned request (gap §15): a reminder by SMS + email. Logged only. → { channels } or false. */
export function applyRemindSupplier(draft, { supplierId }) {
  const s = findS(draft, supplierId)
  if (!s || s.stage !== 'returned' || !may(draft, 'supplier.review')) return false
  if (s.returned) s.returned.remindedAt = DEMO_NOW
  logEvent(draft, { type: 'supplierReminded', supplierId: s.id, missing: s.returned?.missing ?? null, channels: SMS_EMAIL })
  return { channels: SMS_EMAIL }
}

/**
 * Reject (alert 9.3 → toast 10.3): reason (REJECT_REASONS, added) + optional note (required for «سبب ثاني»). They can
 * apply again after 90 days. Stage rejected. → audit id or false.
 */
export function applyRejectSupplier(draft, { supplierId, reason, note = '' }) {
  const s = findS(draft, supplierId)
  const text = String(note ?? '').trim()
  if (!s || !canRejectSupplier(s) || !may(draft, 'supplier.review') || !REJECT_REASON_TEXT[reason]) return false
  if (reason === 'other' && !text) return false
  const w = who(draft)
  const before = s.stage === 'returned' ? { ar: 'رجّعناه للتعديل', en: 'Returned for changes' } : { ar: 'طلب جديد', en: 'New request' }
  const reapplyOn = addDays(DEMO_TODAY, REAPPLY_DAYS)
  s.stage = 'rejected'
  s.status = 'rejected'
  stampEvent(s, 'rejected', w, { reason })
  const label = REJECT_REASON_TEXT[reason]
  const audit = supplierAudit(draft, s, {
    action: 'supplier.reject',
    change: { ar: `رفض طلب ${s.name.ar}`, en: `Rejected ${s.name.en}` },
    before,
    after: { ar: 'مرفوض', en: 'Rejected' },
    reason: { ...label },
    note: text ? { ar: text, en: text } : null,
    href: `/supply/suppliers/requests/${s.id}`,
    timeline: [
      { text: byLine(w, ['رفضه', 'رفضته'], 'Rejected by'), at: DEMO_NOW },
      { text: SENT, at: DEMO_NOW },
      { text: { ar: `يقدر يقدّم مرة ثانية بعد ${REAPPLY_DAYS} يوم`, en: `Can apply again after ${REAPPLY_DAYS} days` }, at: DEMO_NOW },
    ],
  })
  s.rejection = { reason, note: text ? { ar: text, en: text } : null, at: DEMO_NOW, byId: w.id, reapplyOn, auditId: audit.id }
  logEvent(draft, { type: 'supplierRejected', supplierId: s.id, reason, channels: SMS_EMAIL, auditId: audit.id })
  return audit.id
}

/**
 * Suspend (dialog 9.4 → toast 10.4): reason Select. Products leave the catalogue; open orders still deliver. Stage
 * suspended. → audit id or false.
 */
export function applySuspendSupplier(draft, { supplierId, reason, note = '' }) {
  const s = findS(draft, supplierId)
  const text = String(note ?? '').trim()
  if (!s || s.stage !== 'approved' || !may(draft, 'supplier.suspend') || !SUSPEND_REASON_TEXT[reason]) return false
  const w = who(draft)
  const label = SUSPEND_REASON_TEXT[reason]
  const open = (draft.data.supplyOrders ?? []).filter((o) => o.supplierId === s.id && OPEN_ORDER_STATUSES.includes(o.status)).length
  s.stage = 'suspended'
  s.status = 'suspended'
  s.suspendedOn = DEMO_TODAY
  stampEvent(s, 'suspended', w, { reason })
  const audit = supplierAudit(draft, s, {
    action: 'supplier.suspend',
    change: { ar: `إيقاف المزوّد ${s.name.ar}`, en: `Suspended supplier ${s.name.en}` },
    before: { ar: 'معتمد', en: 'Approved' },
    after: { ar: 'موقوف', en: 'Suspended' },
    appliesTo: { ar: 'الطلبات الجديدة بس', en: 'New orders only' },
    reason: { ...label },
    note: text ? { ar: text, en: text } : null,
    href: `/supply/suppliers/${s.id}`,
    timeline: [
      { text: byLine(w, ['أوقفه', 'أوقفته'], 'Suspended by'), at: DEMO_NOW },
      { text: { ar: `طلباته المفتوحة (${open}) تكمل توصيل`, en: `Its open orders (${open}) still deliver` }, at: DEMO_NOW },
      { text: SENT, at: DEMO_NOW },
    ],
  })
  s.suspension = { reason, text: { ...label }, at: DEMO_NOW, by: w.id, openOrders: open, auditId: audit.id }
  logEvent(draft, { type: 'supplierSuspended', supplierId: s.id, reason, channels: SMS_EMAIL, auditId: audit.id })
  return audit.id
}

/** Reactivate (gap, not drawn): back to approved; products return to the catalogue. → audit id or false. */
export function applyUnsuspendSupplier(draft, { supplierId }) {
  const s = findS(draft, supplierId)
  if (!s || s.stage !== 'suspended' || !may(draft, 'supplier.suspend')) return false
  const w = who(draft)
  const reason = s.suspension?.text ?? null
  s.stage = 'approved'
  s.status = 'approved'
  s.lastSuspension = { ...(s.suspension ?? {}), on: s.suspendedOn ?? null }
  delete s.suspension
  delete s.suspendedOn
  stampEvent(s, 'unsuspended', w)
  const audit = supplierAudit(draft, s, {
    action: 'supplier.unsuspend',
    change: { ar: `رجّعنا المزوّد ${s.name.ar}`, en: `Reactivated supplier ${s.name.en}` },
    before: { ar: 'موقوف', en: 'Suspended' },
    after: { ar: 'معتمد', en: 'Approved' },
    reason,
    href: `/supply/suppliers/${s.id}`,
    timeline: [
      { text: byLine(w, ['رجّعه', 'رجّعته'], 'Reactivated by'), at: DEMO_NOW },
      { text: SENT, at: DEMO_NOW },
    ],
  })
  logEvent(draft, { type: 'supplierUnsuspended', supplierId: s.id, channels: SMS_EMAIL, auditId: audit.id })
  return audit.id
}

/**
 * Invite (dialog 9.10 → toast 10.10): the sign-up link by SMS + email. No supplier record (it appears when they apply);
 * logged + an audit entry. → { channels, auditId } or false.
 */
export function applyInviteSupplier(draft, { name, mobile, email }) {
  if (!may(draft, 'supplier.invite') || Object.keys(inviteErrors({ name, mobile, email })).length) return false
  const w = who(draft)
  const n = String(name).trim()
  const audit = addAudit(draft, {
    area: 'supply',
    section: 'supply',
    kind: 'status',
    action: 'supplier.invite',
    change: { ar: `دعوة مزوّد: ${n}`, en: `Invited supplier: ${n}` },
    target: { type: 'supplierInvite', id: null, name: { ar: n, en: n } },
    before: null,
    after: { ar: 'انرسلت الدعوة', en: 'Invite sent' },
    appliesTo: null,
    reason: null,
    href: '/supply/suppliers',
    timeline: [
      { text: byLine(w, ['دعاه', 'دعته'], 'Invited by'), at: DEMO_NOW },
      { text: { ar: 'انرسل رابط التسجيل بالرسائل النصية والإيميل', en: 'Sign-up link sent by SMS and email' }, at: DEMO_NOW },
    ],
  })
  logEvent(draft, { type: 'supplierInvite', name: n, mobile: String(mobile).trim(), email: String(email).trim(), channels: SMS_EMAIL, auditId: audit.id })
  return { channels: SMS_EMAIL, auditId: audit.id }
}

/* ------------------------------------------------------------------ facility actions */

function facilityAudit(draft, f, entry) {
  return addAudit(draft, {
    area: 'supply',
    section: 'supply',
    kind: 'status',
    target: { type: 'facility', id: f.id, name: f.name },
    href: `/supply/facilities/${f.id}`,
    ...entry,
  })
}
const SENT_F = { ar: 'انرسل للمنشأة بالرسائل النصية والإيميل', en: 'Sent to the facility by SMS and email' }

/** Block buying (alert 9.5 → toast 10.5): no new orders; open orders continue. → audit id or false. */
export function applyBlockBuying(draft, { facilityId }) {
  const f = findF(draft, facilityId)
  if (!f || f.buyingBlocked || !may(draft, 'supply.blockBuying')) return false
  const w = who(draft)
  const open = (draft.data.supplyOrders ?? []).filter((o) => o.facilityId === f.id && OPEN_ORDER_STATUSES.includes(o.status)).length
  const audit = facilityAudit(draft, f, {
    action: 'supply.blockBuying',
    change: { ar: `إيقاف الشراء لـ${f.name.ar}`, en: `Blocked buying for ${f.name.en}` },
    before: { ar: 'تقدر تشتري', en: 'Can buy' },
    after: { ar: 'موقوف الشراء', en: 'Buying blocked' },
    appliesTo: { ar: 'الطلبات الجديدة بس', en: 'New orders only' },
    reason: null,
    timeline: [
      { text: byLine(w, ['أوقفه', 'أوقفته'], 'Blocked by'), at: DEMO_NOW },
      { text: { ar: `طلباتها المفتوحة (${open}) تكمل`, en: `Its open orders (${open}) continue` }, at: DEMO_NOW },
      { text: SENT_F, at: DEMO_NOW },
    ],
  })
  f.buyingBlocked = { at: DEMO_NOW, byId: w.id, openOrders: open, auditId: audit.id }
  logEvent(draft, { type: 'facilityBuyingBlocked', facilityId: f.id, channels: SMS_EMAIL, auditId: audit.id })
  return audit.id
}

/** Unblock buying (gap, not drawn). → audit id or false. */
export function applyUnblockBuying(draft, { facilityId }) {
  const f = findF(draft, facilityId)
  if (!f || !f.buyingBlocked || !may(draft, 'supply.blockBuying')) return false
  const w = who(draft)
  const audit = facilityAudit(draft, f, {
    action: 'supply.unblockBuying',
    change: { ar: `رجّعنا الشراء لـ${f.name.ar}`, en: `Unblocked buying for ${f.name.en}` },
    before: { ar: 'موقوف الشراء', en: 'Buying blocked' },
    after: { ar: 'تقدر تشتري', en: 'Can buy' },
    appliesTo: null,
    reason: null,
    timeline: [
      { text: byLine(w, ['رجّعه', 'رجّعته'], 'Unblocked by'), at: DEMO_NOW },
      { text: SENT_F, at: DEMO_NOW },
    ],
  })
  f.lastBuyingBlock = { ...f.buyingBlocked, endedAt: DEMO_NOW }
  f.buyingBlocked = false
  logEvent(draft, { type: 'facilityBuyingUnblocked', facilityId: f.id, channels: SMS_EMAIL, auditId: audit.id })
  return audit.id
}

/* ------------------------------------------------------------------ messages (supplier / facility) */

/** Message a supplier or a facility (not drawn: §15). Logged only. → { channels } or false. */
export function applyMessageParty(draft, { kind, id, body, channels = [] }) {
  if (!may(draft, 'supply.message') || Object.keys(messageErrors({ body, channels })).length) return false
  const rec = kind === 'facility' ? findF(draft, id) : kind === 'supplier' ? findS(draft, id) : null
  if (!rec) return false
  const keys = MESSAGE_CHANNELS.filter((k) => channels.includes(k))
  logEvent(draft, { type: kind === 'facility' ? 'facilityMessage' : 'supplierMessage', [kind === 'facility' ? 'facilityId' : 'supplierId']: rec.id, body: String(body).trim(), channels: keys })
  return { channels: keys }
}

/* ------------------------------------------------------------------ store actions (pages call these) */

const run = (fn) => (args) => {
  let out = false
  write((d) => {
    out = fn(d, args)
  })
  return out
}
export const verifySupplierDocument = run(applyVerifyDocument)
export const approveSupplier = run(applyApproveSupplier)
export const returnSupplier = run(applyReturnSupplier)
export const remindSupplier = run(applyRemindSupplier)
export const rejectSupplier = run(applyRejectSupplier)
export const suspendSupplier = run(applySuspendSupplier)
export const unsuspendSupplier = run(applyUnsuspendSupplier)
export const inviteSupplier = run(applyInviteSupplier)
export const blockFacilityBuying = run(applyBlockBuying)
export const unblockFacilityBuying = run(applyUnblockBuying)
export const messageSupplyParty = run(applyMessageParty)
