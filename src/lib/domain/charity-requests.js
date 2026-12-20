// Charity join requests (brief §6d; WAVE3_MAP §4 CHR-0031, §9.2 approve, §9.3 reject, §10 toasts).
// One request = one charity record (stage new · rejected; then approved, later maybe suspended). Its slice
// (seed/charity-requests.js) adds ONE key `request` = { shortName, type, district, facts, vatNo, applicant, bank,
// documents, events } and, once rejected, `rejection`.
// Phases: docs (a document isn't verified) → ready (4 of 4 verified) → approved | rejected; suspended after approval.
// Settings on the request (charity commission off, hold in Nabdi on, case limit 50,000) are part of the approval: the
// two switches are editable before approval WITHOUT the sensitive-change flow (6b), saved on approve and listed in the
// approve audit entry. After approval they change only through the profile's Edit settings (6b).
// Every change goes through write() (store actions at the bottom); the apply* mutators are pure on a draft (unit tests).
import { write, logEvent } from '@/lib/store/store'
import { DEMO_NOW } from '@/lib/clock'
import { DEMO_TODAY } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { addAudit } from './audit'
import { currentRole, currentUser } from './session'
import { can } from './roles'
import { isShe } from './providers'

export const DOC_KEYS = ['licence', 'vat', 'authorisation', 'id']

/**
 * Reject reasons (Select, A 40:12704). Only «ترخيص المركز الوطني منتهي» is drawn; the rest is new copy. Labels live
 * here (not in messages) because the record and the audit entry keep the display value in both languages.
 */
export const REJECT_REASONS = {
  licenceExpired: { ar: 'ترخيص المركز الوطني منتهي', en: 'NCNP licence expired' },
  docsIncomplete: { ar: 'المستندات ناقصة أو مو واضحة', en: 'Documents missing or unclear' },
  docsMismatch: { ar: 'المستندات ما تطابق بيانات الجمعية', en: 'Documents don’t match the charity’s details' },
  notHealth: { ar: 'نشاط الجمعية مو صحي', en: 'The charity’s work isn’t health care' },
  other: { ar: 'سبب ثاني', en: 'Another reason' },
}
export const REJECT_REASON_KEYS = Object.keys(REJECT_REASONS)

/** The charity commission when its switch is turned on before approval (not drawn: Nabdi's centre rate, brief §6c). */
export const CHARITY_COMMISSION_RATE = 0.1

/** Document counts: done = verified («4 من 4»). */
export function docSummary(c) {
  const docs = c?.request?.documents ?? []
  const verified = docs.filter((d) => d.state === 'verified').map((d) => d.key)
  return {
    total: docs.length || c?.docs?.total || DOC_KEYS.length,
    done: docs.length ? verified.length : (c?.docs?.done ?? 0),
    open: docs.filter((d) => d.state !== 'verified').map((d) => d.key),
    allVerified: docs.length ? verified.length === docs.length : c?.docs?.done === c?.docs?.total,
  }
}

/** docs · ready · approved · rejected · suspended. */
export function requestPhase(c) {
  if (!c) return null
  if (c.stage === 'rejected') return 'rejected'
  if (c.stage === 'approved') return 'approved'
  if (c.stage === 'suspended') return 'suspended'
  return docSummary(c).allVerified ? 'ready' : 'docs'
}

/** Stepper: 0 Request · 1 Documents · 2 Approval; 3 = all done. A rejection keeps the step it stopped at. */
const PHASE_STEP = { docs: 1, ready: 2, approved: 3, suspended: 3 }
export function stepOf(c) {
  const phase = requestPhase(c)
  if (phase === 'rejected') return c.rejection?.step ?? 2
  return PHASE_STEP[phase] ?? 1
}

/** Approve / reject are open while the request is new. Approve also needs 4 of 4 verified. */
export const isOpenRequest = (c) => ['docs', 'ready'].includes(requestPhase(c))
export const canApprove = (c) => requestPhase(c) === 'ready'

/** Settings as the request card shows them: { commission: bool, hold: bool, caseLimit (halalas) }. */
export function requestSettings(c) {
  const s = c?.settings ?? {}
  return { commission: s.commission != null && s.commission !== false, hold: s.hold !== false, caseLimit: s.caseLimit ?? 5000000 }
}

/** «العمولة: تنخصم من المزود · حجز المبلغ في نبضي: شغّال · سقف الحالة الواحدة: 50,000 ر.س» for the audit entry. */
export function settingsSummary(settings) {
  const s = { ...requestSettings({ settings }) }
  const pct = `${Math.round((settings?.commission ?? CHARITY_COMMISSION_RATE) * 100)}%`
  const line = (locale) => {
    const ar = locale === 'ar'
    const commission = s.commission ? (ar ? `على الجمعية ${pct}` : `Paid by the charity, ${pct}`) : ar ? 'تنخصم من المزود' : 'Comes off the provider'
    const hold = s.hold ? (ar ? 'شغّال' : 'On') : ar ? 'مقفل' : 'Off'
    const limit = formatMoney(s.caseLimit, locale, { decimals: 'auto' })
    return ar
      ? `العمولة: ${commission} · حجز المبلغ في نبضي: ${hold} · سقف الحالة الواحدة: ${limit}`
      : `Commission: ${commission} · Hold in Nabdi: ${hold} · Limit per case: ${limit}`
  }
  return { ar: line('ar'), en: line('en') }
}

// ---------- mutators (on a draft document) ----------

const find = (draft, id) => draft.data.charities?.find((c) => c.id === id) ?? null
const actor = (draft) => currentUser(draft)
const mayReview = (draft) => can(currentRole(draft), 'charity.review')

function addEvent(draft, c, type) {
  c.request ??= { documents: [], events: [] }
  c.request.events ??= []
  c.request.events.push({ type, at: DEMO_NOW, by: actor(draft)?.name ?? null })
}

/**
 * Approve (A 40:12622): stage approved, «معتمدة» from today, no cases or held money yet. settings: { commission (bool),
 * hold (bool) } as set on the request card (default: the record's). Returns the audit id, or false.
 */
export function applyApprove(draft, id, settings) {
  const c = find(draft, id)
  if (!c || !canApprove(c) || !mayReview(draft)) return false
  const cur = requestSettings(c)
  const next = { commission: settings?.commission ?? cur.commission, hold: settings?.hold ?? cur.hold }
  c.settings = {
    ...(c.settings ?? {}),
    commission: next.commission ? CHARITY_COMMISSION_RATE : null,
    hold: Boolean(next.hold),
    caseLimit: cur.caseLimit,
  }
  c.stage = 'approved'
  c.status = 'approved'
  c.approvedOn = DEMO_TODAY
  c.activeCases = 0
  c.held = 0
  c.docs = { ...(c.docs ?? {}), done: docSummary(c).done, total: docSummary(c).total }
  addEvent(draft, c, 'approved')
  const who = actor(draft)
  const whoName = who?.name ?? { ar: '', en: '' }
  const summary = settingsSummary(c.settings)
  const audit = addAudit(draft, {
    area: 'providers',
    section: 'charities',
    kind: 'status',
    action: 'charity.approve',
    change: { ar: `اعتماد ${c.name.ar}`, en: `Approved ${c.name.en}` },
    target: { type: 'charity', id: c.id, name: c.name },
    before: { ar: 'طلب جديد', en: 'New request' },
    after: { ar: 'معتمدة', en: 'Approved' },
    appliesTo: null,
    reason: { ar: 'المستندات الأربع مطابقة', en: 'All four documents verified' },
    note: summary,
    settings: { ...c.settings },
    href: `/charities/${c.id}`,
    timeline: [
      { text: { ar: `${isShe(who?.id) ? 'اعتمدتها' : 'اعتمدها'} ${whoName.ar}`, en: `Approved by ${whoName.en}` }, at: DEMO_NOW },
      { text: summary, at: DEMO_NOW },
      { text: { ar: 'انرسل للجمعية بالإيميل والرسائل النصية', en: 'Sent to the charity by email and SMS' }, at: DEMO_NOW },
    ],
  })
  c.approval = { at: DEMO_NOW, byId: who?.id ?? null, auditId: audit.id }
  logEvent(draft, { type: 'charityApproved', charityId: c.id, channels: ['email', 'sms'], settings: { ...c.settings }, auditId: audit.id })
  return audit.id
}

/**
 * Reject (A 40:12704, destructive): reason key (REJECT_REASONS) + note to the charity. Stage rejected → «مرفوضة وموقوفة».
 * The charity hears by email + SMS (mocked: log). Returns the audit id, or false.
 */
export function applyReject(draft, id, { reason, note } = {}) {
  const c = find(draft, id)
  const text = String(note ?? '').trim()
  if (!c || !isOpenRequest(c) || !mayReview(draft) || !REJECT_REASONS[reason] || !text) return false
  const who = actor(draft)
  const whoName = who?.name ?? { ar: '', en: '' }
  const label = REJECT_REASONS[reason]
  const step = stepOf(c)
  c.stage = 'rejected'
  c.status = 'rejected'
  c.reason = { ...label }
  c.decidedOn = DEMO_TODAY
  addEvent(draft, c, 'rejected')
  const audit = addAudit(draft, {
    area: 'providers',
    section: 'charities',
    kind: 'status',
    action: 'charity.reject',
    change: { ar: `رفض طلب ${c.name.ar}`, en: `Rejected ${c.name.en}` },
    target: { type: 'charity', id: c.id, name: c.name },
    before: { ar: 'طلب جديد', en: 'New request' },
    after: { ar: 'مرفوضة', en: 'Rejected' },
    appliesTo: null,
    reason: { ...label },
    note: { ar: text, en: text },
    href: `/charities/requests/${c.id}`,
    timeline: [
      { text: { ar: `${isShe(who?.id) ? 'رفضته' : 'رفضه'} ${whoName.ar}`, en: `Rejected by ${whoName.en}` }, at: DEMO_NOW },
      { text: { ar: 'انرسل للجمعية بالإيميل والرسائل النصية', en: 'Sent to the charity by email and SMS' }, at: DEMO_NOW },
    ],
  })
  c.rejection = { reason, note: { ar: text, en: text }, at: DEMO_NOW, by: who?.name ?? null, step, auditId: audit.id }
  logEvent(draft, { type: 'charityRejected', charityId: c.id, reason, channels: ['email', 'sms'], auditId: audit.id })
  return audit.id
}

// ---------- store actions (the page calls these) ----------

const run = (fn) => {
  let out = false
  write((d) => {
    out = fn(d)
  })
  return out
}
export const approveCharity = (id, settings) => run((d) => applyApprove(d, id, settings))
export const rejectCharityRequest = (id, opts) => run((d) => applyReject(d, id, opts))
