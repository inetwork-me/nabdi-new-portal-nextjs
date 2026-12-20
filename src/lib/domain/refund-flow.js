// Refund flow (Wave 4, B 1008:4583 RF-0912 · dialogs 1009:6912 / 1009:7066 / 1009:7148 · toasts 10.5–10.7; WAVE4_MAP §7,
// §9.5–§9.7, §11.3, §12 #4 #5 #14, §13 Refunds; brief §6b, §6c).
// The ladder itself (levels, ceilings, who approves) lives in ./refunds.js; this file reads it and never repeats it.
//   Request  ≤ 500 SAR → approved at once (status approved, decided by the requester) · ≤ 2,000 → waitingFinance ·
//            above → waitingManager. Next free RF id. Amount capped at the booking total minus what is already refunded
//            (declined refunds don't count). Provider fault → charged to the provider, off the open settlement.
//   Approve  pending → approved (ladder all done). Settlement numbers don't move (ST-1448-28 already deducts RF-0912).
//            Audit entry («يتسجّل في سجل التدقيق باسمك»), patient told by SMS + WhatsApp (mocked: log).
//   Decline  pending → declined, reason + note to support required. Audit entry. The refund leaves its settlement:
//            `settlementRelease` = { settlementId, providerId, amount } is the flag the Finance wave reads (provider net
//            + amount). The requester is told (log). If that settlement is frozen (posted to Wafeq or transferred,
//            Wave 5 M1) the amount is given back on the next open week instead: a refundRelease credit
//            (settlement-run.js applyRefundRelease); settlementRelease then names that week and the credit.
//   Provider fault off on a refund in a frozen week → the same credit on the open week; on again → the credit is
//            cancelled and the frozen deduction stands.
// Role gates: approve / decline = refundApprovers() (super always); request = roles.js 'refund.request'. The auditor acts
// on nothing. Every action has a draft form (apply…(draft, args), unit-tested) and a store form (…(args) → write()).
import { write, logEvent } from '@/lib/store/store'
import { DEMO_NOW } from '@/lib/clock'
import { formatAmount } from '@/lib/money'
import { addAudit, nextId } from './audit'
import { adminForRole, currentUser } from './session'
import { can } from './roles'
import { REFUND_LEVELS, SUPPORT_CEILING, FINANCE_CEILING, refundApprovers, refundLevel } from './refunds'
import { isShe } from './providers'
import { applyRefundRelease, cancelRefundRelease, pendingRelease } from './settlement-run'

export { REFUND_LEVELS, SUPPORT_CEILING, FINANCE_CEILING }

const tx = (ar, en) => ({ ar, en })

/* ------------------------------------------------------------------ statuses */

export const PENDING_STATUSES = ['waitingFinance', 'waitingManager']
export const isPending = (r) => PENDING_STATUSES.includes(r?.status)
/** Ladder level (0-based) → the waiting status. */
export const waitingStatus = (level) => (level >= 3 ? 'waitingManager' : 'waitingFinance')

/** data.status.refunds key shown on the badge: approved refunds name the level that approved them. */
export function statusKey(r) {
  if (r?.status !== 'approved') return r?.status ?? null
  return r.level >= 3 ? 'approvedByManager' : r.level === 2 ? 'approvedByFinance' : 'approvedBySupport'
}

/** Badge variant (DS Badge Soft): waiting = Warning (drawn), approved = Success, auto = Info, declined = Destructive. */
export const REFUND_TONE = {
  waitingFinance: 'warning',
  waitingManager: 'warning',
  approved: 'success',
  approvedBySupport: 'success',
  approvedByFinance: 'success',
  approvedByManager: 'success',
  auto: 'info',
  declined: 'destructive',
}

/* ------------------------------------------------------------------ lookups */

export const refundById = (state, id) => (state.data.refunds ?? []).find((r) => r.id === id) ?? null
export const bookingOf = (state, r) => (r?.bookingId ? ((state.data.bookings ?? []).find((b) => b.id === r.bookingId) ?? null) : null)
export const userOf = (state, r) => (r?.userId ? ((state.data.users ?? []).find((u) => u.id === r.userId) ?? null) : null)
export const adminById = (state, id) => (id ? ((state.data.admins ?? []).find((a) => a.id === id) ?? null) : null)
export const ticketOf = (state, r) => (r?.ticketId ? ((state.data.tickets ?? []).find((t) => t.id === r.ticketId) ?? null) : null)
export const settlementOf = (state, r) => (r?.settlementId ? ((state.data.settlements ?? []).find((s) => s.id === r.settlementId) ?? null) : null)
export const openSettlement = (state) => (state.data.settlements ?? []).find((s) => s.status === 'open') ?? null

/** Refunds of a booking / order, newest first (for the booking and ticket pages). */
export const refundsFor = (state, bookingId) =>
  (state.data.refunds ?? []).filter((r) => r.bookingId === bookingId).sort((a, b) => String(b.requestedAt ?? '').localeCompare(String(a.requestedAt ?? '')))

/** Already refunded on a booking (halalas): every refund except declined ones. */
export const refundedSoFar = (state, bookingId) => refundsFor(state, bookingId).filter((r) => r.status !== 'declined').reduce((s, r) => s + (r.amount ?? 0), 0)

/** What can still be refunded on a booking (halalas, never below 0). */
export function refundableLeft(state, bookingId) {
  const b = (state.data.bookings ?? []).find((x) => x.id === bookingId)
  if (!b) return 0
  return Math.max(0, (b.amount ?? 0) - refundedSoFar(state, bookingId))
}

/** The amount a refund is part of: its booking's total, else the seeded `of` / detail.of. */
export const refundOf = (state, r) => bookingOf(state, r)?.amount ?? r?.of ?? r?.detail?.of ?? null

/** The patient's sex from the user profile (Wave 3 user-profiles): 'female' | 'male'. */
export const patientSex = (user) => (user?.profile?.sex === 'female' ? 'female' : 'male')

/* ------------------------------------------------------------------ ladder + roles */

/** Roles that may approve / decline this refund (refunds.js; a level-4 exception stays with the finance manager). */
export function approversOf(r) {
  if (!r) return []
  return refundApprovers(r.amount, { automatic: r.level === 0, exception: r.level >= 3 && refundLevel(r.amount) < 3 })
}

/** May `role` approve or decline this refund now? */
export const canDecide = (role, r) => isPending(r) && approversOf(r).includes(role)

/** Roles on the refund ladder at all (refunds.js: support · finance · finance manager, plus the super admin). */
export const LADDER_ROLES = ['super', ...REFUND_LEVELS.slice(1)]

/**
 * Why a role can't approve / decline a pending refund → 'finance' («توافق عليه المالية: المبلغ فوق 500 ر.س») |
 * 'manager' («يوافق عليه المدير المالي: المبلغ فوق 2,000 ر.س») for a ladder role below the level · 'role' for a role
 * that approves no refund at all (auditor, operations, marketing, supply); null when it can (or the refund is decided).
 */
export function denyKey(role, r) {
  if (!isPending(r) || canDecide(role, r)) return null
  if (!LADDER_ROLES.includes(role)) return 'role'
  return r.level >= 3 ? 'manager' : 'finance'
}

/** The admin a waiting refund waits for: detail.approverId, else the first active admin of the level's role. */
export function approverOf(state, r) {
  if (!isPending(r)) return null
  const set = adminById(state, r.detail?.approverId)
  const role = r.level >= 3 ? 'financeManager' : 'finance'
  if (set && set.role === role) return set
  return adminForRole(state.data.admins ?? [], role)
}

/** Ladder card: current step index (all done = REFUND_LEVELS.length) and the level row that says «هنا الحين». */
export function ladderState(r) {
  if (!r) return { current: 0, here: null }
  if (r.status === 'approved' || r.status === 'auto') return { current: REFUND_LEVELS.length, here: null }
  if (r.status === 'declined') return { current: r.level, here: null }
  return { current: r.level, here: r.level }
}

/* ------------------------------------------------------------------ audit helpers */

const sarText = (h) => tx(`${formatAmount(h, { decimals: 'auto' })} ر.س`, `SAR ${formatAmount(h, { decimals: 'auto' })}`)
const nameOf = (state, r) => userOf(state, r)?.name ?? tx(r.userId ?? '', r.userId ?? '')
/** «تسوية ST-1448-28» / «على حساب نبضي» (the audit entry's «يطبّق على»). */
const appliesToOf = (r) => (r.chargedTo === 'provider' && r.settlementId ? tx(`تسوية ${r.settlementId}`, `Settlement ${r.settlementId}`) : tx('على حساب نبضي', 'Charged to Nabdi'))
/** «على المزود» / «على نبضي» (before / after of the provider-fault switch). */
const chargedText = (chargedTo) => (chargedTo === 'provider' ? tx('على المزود', 'Charged to the provider') : tx('على نبضي', 'Charged to Nabdi'))

/* ------------------------------------------------------------------ request */

/** Request reasons (Select; only «صنف ما وصل» / "Item missing" is drawn, B 1009:6912 — the rest is new copy). */
export const REQUEST_REASONS = ['itemMissing', 'wrongItem', 'damaged', 'late', 'incomplete', 'overcharged', 'other']
export const REQUEST_REASON_TEXT = {
  itemMissing: tx('صنف ما وصل', 'Item missing'),
  wrongItem: tx('وصل صنف غلط', 'Wrong item delivered'),
  damaged: tx('صنف وصل تالف', 'Item arrived damaged'),
  late: tx('المزود تأخر عن الموعد', 'The provider was late'),
  incomplete: tx('الخدمة ما اكتملت', 'The service wasn’t completed'),
  overcharged: tx('انخصم مبلغ زيادة', 'Charged too much'),
  other: tx('سبب ثاني', 'Another reason'),
}

const KIND_TITLE = {
  pharmacy: { partial: tx('استرداد جزئي لطلب صيدلية', 'Partial refund for a pharmacy order'), full: tx('استرداد كامل لطلب صيدلية', 'Full refund for a pharmacy order') },
  homeVisit: { partial: tx('استرداد جزئي لزيارة منزلية', 'Partial refund for a home visit'), full: tx('استرداد كامل لزيارة منزلية', 'Full refund for a home visit') },
  booking: { partial: tx('استرداد جزئي لحجز', 'Partial refund for a booking'), full: tx('استرداد كامل لحجز', 'Full refund for a booking') },
}
/** Header title of a refund: the seeded one, else by booking kind and partial / full. */
export function refundTitle(state, r) {
  if (r?.detail?.title) return r.detail.title
  const b = bookingOf(state, r)
  const set = KIND_TITLE[b?.kind] ?? KIND_TITLE.booking
  return b && r.amount >= b.amount ? set.full : set.partial
}

/** «مستشفى طيبة · الرعاية المنزلية» → «مستشفى طيبة» (both languages). */
const shortName = (name) => (name ? { ar: String(name.ar ?? '').split(' · ')[0], en: String(name.en ?? '').split(' · ')[0] } : null)
const NABDI = tx('نبضي', 'Nabdi')

/** The provider's own name (providers record: «صيدليات الريحان», «مستشفى طيبة»), else the booking's line before « · ». */
export function providerNameOf(state, booking) {
  const p = booking?.providerId ? (state.data.providers ?? []).find((x) => x.id === booking.providerId) : null
  return p?.name ?? shortName(booking?.providerName)
}

/** The kind of amount problem → 'required' | 'max' | null (amount in halalas). */
export function amountError(amount, max) {
  if (!Number.isInteger(amount) || amount <= 0) return 'required'
  if (amount > max) return 'max'
  return null
}

/** Validation of a request → { amount: 'required' | 'max', reason: true, none: true } (empty = valid). */
export function requestErrors(state, { bookingId, amount, reason } = {}) {
  const errors = {}
  const max = refundableLeft(state, bookingId)
  if (max <= 0) errors.none = true
  const a = amountError(amount, max)
  if (a) errors.amount = a
  if (!REQUEST_REASON_TEXT[reason]) errors.reason = true
  return errors
}

/** What a request of this amount does: level, status after submit and who approves it. */
export function requestOutcome(state, amount) {
  const level = refundLevel(Math.max(0, amount || 0))
  const status = level <= 1 ? 'approved' : waitingStatus(level)
  const approver = level <= 1 ? null : adminForRole(state.data.admins ?? [], level >= 3 ? 'financeManager' : 'finance')
  return { level, status, approver }
}

/**
 * Request refund (B 1009:6912 → toast 10.5): a new refund on a booking / order. amount in halalas; reason a
 * REQUEST_REASONS key; providerFault: charged to the provider (off the open settlement) or to Nabdi.
 * Returns { id, level, status, refund } or null (no right / missing booking / invalid).
 */
export function applyRequest(draft, { bookingId, ticketId = null, amount, reason, providerFault = true }) {
  const who = currentUser(draft)
  if (!who || !can(who.role, 'refund.request')) return null
  const b = (draft.data.bookings ?? []).find((x) => x.id === bookingId)
  if (!b) return null
  if (Object.keys(requestErrors(draft, { bookingId, amount, reason })).length) return null
  draft.data.refunds ??= []
  const { level, status, approver } = requestOutcome(draft, amount)
  const id = nextId('RF', draft.data.refunds)
  const open = openSettlement(draft)
  const provider = providerNameOf(draft, b)
  const fault = Boolean(providerFault)
  const title = (KIND_TITLE[b.kind] ?? KIND_TITLE.booking)[amount >= b.amount ? 'full' : 'partial']
  const rec = {
    id,
    userId: b.userId,
    bookingId: b.id,
    reason: REQUEST_REASON_TEXT[reason],
    reasonKey: reason,
    level,
    chargedTo: fault ? 'provider' : 'nabdi',
    providerId: fault ? (b.providerId ?? null) : null,
    providerName: fault ? provider : NABDI,
    status,
    amount,
    of: b.amount,
    requestedAt: DEMO_NOW,
    requestedBy: who.id,
    ticketId: ticketId || null,
    settlementId: fault && open ? open.id : null,
    detail: { title, reasonDetail: null, method: 'mada', approverId: approver?.id ?? null, provider: b.providerName ?? null, providerShort: provider ?? NABDI },
  }
  if (status === 'approved') {
    rec.decidedAt = DEMO_NOW
    rec.decidedBy = who.id
  }
  draft.data.refunds.unshift(rec)
  // Approved at once at the support level: money still moves, so it goes in the audit log like Approve does.
  if (status === 'approved') {
    const name = nameOf(draft, rec)
    const sar = sarText(amount)
    const audit = addAudit(draft, {
      area: 'refunds',
      section: 'finance',
      kind: 'status',
      action: 'refund.approve',
      change: tx(`استرداد ${sar.ar} لـ${name.ar}`, `${sar.en} refund for ${name.en}`),
      target: { type: 'refund', id, name: tx(id, id) },
      before: tx('طلب جديد', 'New request'),
      after: tx('اعتمده الدعم', 'Approved by support'),
      appliesTo: appliesToOf(rec),
      reason: rec.reason,
      href: `/bookings/refunds/${id}`,
      timeline: [
        { text: tx(`${isShe(who.id) ? 'طلبته واعتمدته' : 'طلبه واعتمده'} ${who.name.ar}`, `Requested and approved by ${who.name.en}`), at: DEMO_NOW },
        { text: tx('يرجع للبطاقة خلال 3 لين 5 أيام عمل', 'Back to the card in 3 to 5 working days'), at: DEMO_NOW },
      ],
    })
    rec.auditId = audit.id
  }
  logEvent(draft, { type: 'refundRequest', refundId: id, bookingId: b.id, ticketId: rec.ticketId, amount, level, status, chargedTo: rec.chargedTo })
  if (status === 'approved') logEvent(draft, { type: 'refundNotice', refundId: id, userId: b.userId, channels: ['sms', 'whatsapp'] })
  return { id, level, status, refund: rec }
}

/* ------------------------------------------------------------------ approve / decline */


/** Approve (B 1009:7066 → toast 10.6). Returns { auditId, refund } or null (not pending / no right). */
export function applyApprove(draft, { refundId }) {
  const r = refundById(draft, refundId)
  const who = currentUser(draft)
  if (!r || !who || !canDecide(who.role, r)) return null
  const before = statusKey(r)
  r.status = 'approved'
  r.decidedAt = DEMO_NOW
  r.decidedBy = who.id
  const name = nameOf(draft, r)
  const amount = sarText(r.amount)
  const verb = isShe(who.id) ? 'وافقت عليه' : 'وافق عليه'
  const audit = addAudit(draft, {
    area: 'refunds',
    section: 'finance',
    kind: 'status',
    action: 'refund.approve',
    change: tx(`استرداد ${amount.ar} لـ${name.ar}`, `${amount.en} refund for ${name.en}`),
    target: { type: 'refund', id: r.id, name: tx(r.id, r.id) },
    before: tx(before === 'waitingManager' ? 'بانتظار المدير المالي' : 'بانتظار المالية', before === 'waitingManager' ? 'Waiting for finance manager' : 'Waiting for finance'),
    after: tx('معتمد', 'Approved'),
    appliesTo: appliesToOf(r),
    reason: r.detail?.reasonDetail ?? r.reason ?? null,
    href: `/bookings/refunds/${r.id}`,
    timeline: [
      { text: tx(`${verb} ${who.name.ar}`, `Approved by ${who.name.en}`), at: DEMO_NOW },
      { text: tx('يرجع للبطاقة خلال 3 لين 5 أيام عمل', 'Back to the card in 3 to 5 working days'), at: DEMO_NOW },
    ],
  })
  r.auditId = audit.id
  logEvent(draft, { type: 'refundApprove', refundId: r.id, amount: r.amount, settlementId: r.settlementId ?? null, auditId: audit.id })
  logEvent(draft, { type: 'refundNotice', refundId: r.id, userId: r.userId, channels: ['sms', 'whatsapp'] })
  return { auditId: audit.id, refund: r }
}

/** Decline reasons (Select; only «الزيارة اكتملت حسب تقرير الفريق» is drawn, B 1009:7148 — the rest is new copy). */
export const DECLINE_REASONS = ['visitCompleted', 'deliveredAsOrdered', 'outsidePolicy', 'duplicate', 'other']
export const DECLINE_REASON_TEXT = {
  visitCompleted: tx('الزيارة اكتملت حسب تقرير الفريق', 'The visit was completed per the team’s report'),
  deliveredAsOrdered: tx('الطلب وصل كامل حسب التوقيع', 'The order arrived complete per the signed receipt'),
  outsidePolicy: tx('الطلب خارج سياسة الاسترداد', 'Outside the refund policy'),
  duplicate: tx('فيه استرداد ثاني لنفس الحجز', 'Another refund already covers this booking'),
  other: tx('سبب ثاني', 'Another reason'),
}

/** Decline validation → { reason: true, note: true } (empty = valid). */
export function declineErrors({ reason, note } = {}) {
  const errors = {}
  if (!DECLINE_REASON_TEXT[reason]) errors.reason = true
  if (!String(note ?? '').trim()) errors.note = true
  return errors
}

/** Decline (B 1009:7148 → toast 10.7). Returns { auditId, refund, release } or null. */
export function applyDecline(draft, { refundId, reason, note }) {
  const r = refundById(draft, refundId)
  const who = currentUser(draft)
  if (!r || !who || !canDecide(who.role, r)) return null
  if (Object.keys(declineErrors({ reason, note })).length) return null
  const before = statusKey(r)
  const text = String(note).trim()
  r.status = 'declined'
  r.decidedAt = DEMO_NOW
  r.decidedBy = who.id
  r.declineReason = DECLINE_REASON_TEXT[reason]
  r.declineReasonKey = reason
  r.declineNote = text
  // The refund leaves its settlement (WAVE4_MAP §12 #5): the provider's net goes up by the amount. Read by Wave 5.
  // A frozen week stays as posted: the money comes back on the next open week (a credit), not on the frozen one.
  const credit = r.chargedTo === 'provider' ? applyRefundRelease(draft, r, { by: who.id }) : null
  r.settlementRelease =
    r.chargedTo === 'provider' && r.settlementId
      ? credit
        ? { settlementId: credit.settlementId, providerId: r.providerId ?? null, amount: r.amount, chargeId: credit.id, frozenIn: r.settlementId }
        : { settlementId: r.settlementId, providerId: r.providerId ?? null, amount: r.amount }
      : null
  const name = nameOf(draft, r)
  const amount = sarText(r.amount)
  const verb = isShe(who.id) ? 'رفضته' : 'رفضه'
  const requester = adminById(draft, r.requestedBy)
  const audit = addAudit(draft, {
    area: 'refunds',
    section: 'finance',
    kind: 'status',
    action: 'refund.decline',
    change: tx(`رفض استرداد ${amount.ar} لـ${name.ar}`, `Declined a ${amount.en} refund for ${name.en}`),
    target: { type: 'refund', id: r.id, name: tx(r.id, r.id) },
    before: tx(before === 'waitingManager' ? 'بانتظار المدير المالي' : 'بانتظار المالية', before === 'waitingManager' ? 'Waiting for finance manager' : 'Waiting for finance'),
    after: tx('مرفوض', 'Declined'),
    appliesTo: null,
    reason: r.declineReason,
    note: tx(text, text),
    href: `/bookings/refunds/${r.id}`,
    timeline: [
      { text: tx(`${verb} ${who.name.ar}`, `Declined by ${who.name.en}`), at: DEMO_NOW },
      ...(requester ? [{ text: tx(`أبلغنا ${requester.name.ar}`, `${requester.name.en} told`), at: DEMO_NOW }] : []),
    ],
  })
  r.auditId = audit.id
  logEvent(draft, { type: 'refundDecline', refundId: r.id, reason, note: text, release: r.settlementRelease, auditId: audit.id })
  if (requester) logEvent(draft, { type: 'refundDeclinedNotice', refundId: r.id, to: requester.id, channels: ['internal'] })
  return { auditId: audit.id, refund: r, release: r.settlementRelease }
}

/**
 * Provider-fault switch on a waiting refund (card «على مين؟», after its confirm): same role gate as approve. On → charged
 * to the provider, off the open settlement; off → Nabdi pays, no settlement. Audit entry area refunds, before / after
 * «على المزود» / «على نبضي», with the settlement id (brief §7 rule 11). Returns { chargedTo, settlementId, auditId } or null.
 */
export function applyProviderFault(draft, { refundId, providerFault }) {
  const r = refundById(draft, refundId)
  const who = currentUser(draft)
  if (!r || !who || !canDecide(who.role, r)) return null
  const b = bookingOf(draft, r)
  const fault = Boolean(providerFault)
  const before = r.chargedTo === 'provider' ? 'provider' : 'nabdi'
  const settlementBefore = r.settlementId ?? null
  let credit = null
  if (fault) {
    const providerId = r.providerId ?? b?.providerId ?? null
    if (!providerId) return null
    r.providerId = providerId
    r.providerName = (b ? providerNameOf(draft, b) : null) ?? r.providerName
    // Switched off after its week froze, then on again: drop the credit, the frozen deduction stands.
    const back = pendingRelease(draft, r.id) ? cancelRefundRelease(draft, r.id) : null
    r.settlementId = back?.raisedIn ?? r.settlementId ?? openSettlement(draft)?.id ?? null
  } else {
    // Off on a frozen week: the provider gets the amount back on the next open week (a credit); the refund keeps no week.
    if (r.chargedTo === 'provider' && !pendingRelease(draft, r.id)) credit = applyRefundRelease(draft, r, { by: who.id })
    r.settlementId = null
  }
  r.chargedTo = fault ? 'provider' : 'nabdi'
  const settlementId = r.settlementId ?? credit?.settlementId ?? settlementBefore
  const audit = addAudit(draft, {
    area: 'refunds',
    section: 'finance',
    kind: 'change',
    action: 'refund.chargedTo',
    change: tx(`غيّر مين يتحمّل استرداد ${r.id}`, `Changed who pays refund ${r.id}`),
    target: { type: 'refund', id: r.id, name: tx(r.id, r.id) },
    before: chargedText(before),
    after: chargedText(r.chargedTo),
    appliesTo: settlementId ? tx(`تسوية ${settlementId}`, `Settlement ${settlementId}`) : null,
    settlementId,
    href: `/bookings/refunds/${r.id}`,
  })
  logEvent(draft, { type: 'refundProviderFault', refundId: r.id, chargedTo: r.chargedTo, settlementId, auditId: audit.id, creditId: credit?.id ?? null })
  return { chargedTo: r.chargedTo, settlementId, auditId: audit.id, creditId: credit?.id ?? null }
}

/* ------------------------------------------------------------------ activity («السجل») */

/**
 * The refund's activity steps, as data: [{ key, state: done | current | future, at?, by? }]. The page writes the copy
 * (messages bookings.refunds.trail.<key>). Drawn RF-0912: requested ✓ · aboveSupport ✓ · waiting (current) · payback.
 */
/** When the provider cancelled (the booking's Activity «providerCancelled» step, BK-48172 2:10 pm), else the request. */
function cancelledAt(state, r) {
  const step = (bookingOf(state, r)?.detail?.activity ?? []).find((a) => a.kind === 'providerCancelled' && a.at)
  return step?.at ?? r.requestedAt
}

export function refundTrail(state, r) {
  if (!r) return []
  if (r.status === 'auto') {
    return [
      { key: 'providerCancelled', state: 'done', at: cancelledAt(state, r) },
      { key: 'autoApproved', state: 'done', at: r.decidedAt ?? r.requestedAt },
      { key: 'notified', state: 'done', at: r.decidedAt ?? r.requestedAt },
    ]
  }
  const steps = [{ key: 'requested', state: 'done', at: r.requestedAt, by: r.requestedBy }]
  if (r.level <= 1) steps.push({ key: 'underSupport', state: 'done', at: r.decidedAt ?? r.requestedAt })
  else steps.push({ key: r.level >= 3 ? 'aboveFinance' : 'aboveSupport', state: 'done', at: r.requestedAt })
  if (isPending(r)) {
    steps.push({ key: r.level >= 3 ? 'waitingManager' : 'waitingFinance', state: 'current', by: approverOf(state, r)?.id ?? null })
    steps.push({ key: 'payback', state: 'future' })
    return steps
  }
  if (r.status === 'approved') {
    if (r.level >= 2) steps.push({ key: 'approved', state: 'done', at: r.decidedAt, by: r.decidedBy })
    steps.push({ key: 'notified', state: 'done', at: r.decidedAt })
    return steps
  }
  if (r.status === 'declined') {
    steps.push({ key: 'declined', state: 'done', at: r.decidedAt, by: r.decidedBy })
    if (r.requestedBy) steps.push({ key: 'toldRequester', state: 'done', at: r.decidedAt, by: r.requestedBy })
  }
  return steps
}

/* ------------------------------------------------------------------ store form */

const run = (fn) => (args) => {
  let out = null
  write((d) => {
    out = fn(d, args)
  })
  return out
}
export const requestRefund = run(applyRequest)
export const approveRefund = run(applyApprove)
export const declineRefund = run(applyDecline)
export const setProviderFault = run(applyProviderFault)
