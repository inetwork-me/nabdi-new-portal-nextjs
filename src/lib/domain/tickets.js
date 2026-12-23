// Tickets (Wave 4): the ticket detail page and its dialogs — New ticket, Reassign, Escalate, Resolve, reply and internal
// note. Brief §6e (one owner, SLA 48 h by default, escalate → support lead), §6g (never app-only); WAVE4_MAP §5, §6, §9.1–9.4,
// §10, §11.2, §13.
// Pure helpers take the store document; every action has a draft form (apply…(draft, args), unit-tested) and a store
// form (…(args) → write()). Every action needs roles.js 'ticket.handle' (the auditor acts on nothing). No audit entries: Figma says «يتسجّل في سجل التدقيق» only on refund approve / decline
// (WAVE4_MAP §13), so ticket actions only go to the demo log (logEvent).
// Owner rule: an escalated ticket belongs to `escalatedTo` (the lead it went to); `ownerId` keeps the owner before it
// (Figma «قبله»). Use ticketOwnerId() everywhere a ticket's owner is shown (lists, Complaints tab).
// Every time-left text comes from `dueAt` vs DEMO_NOW (minutesLeft); reassigning and escalating never move `dueAt`.
import { write, logEvent } from '@/lib/store/store'
import { DEMO_NOW } from '@/lib/clock'
import { nextId } from './audit'
import { currentUser } from './session'
import { can } from './roles'
import { isShe } from './providers'
import { profileOf } from './users'

/* ------------------------------------------------------------------ lookups */

export const TICKET_CATEGORIES = ['provider', 'shipping', 'payment', 'noof']
/** Response times offered by New ticket (only «48 ساعة» is drawn, B 1009:6243). */
export const SLA_OPTIONS = [24, 48, 72]
export const DEFAULT_SLA = 48
/** Status → DS Badge (Soft): مفتوحة Info · متصعّدة Destructive · محلولة Success. */
export const TICKET_STATUS_TONE = { open: 'info', escalated: 'destructive', resolved: 'success' }
/** Teams that take tickets (lead decision: Reassign offers the active support / operations admins). */
export const TICKET_TEAMS = ['support', 'operations']

export const ticketById = (state, id) => (state.data.tickets ?? []).find((t) => t.id === id) ?? null
export const ticketHref = (t) => `/bookings/tickets/${encodeURIComponent(t.id)}`
export const isOpenTicket = (t) => t?.status === 'open' || t?.status === 'escalated'
export const adminById = (state, id) => (state.data.admins ?? []).find((a) => a.id === id) ?? null
const isActive = (a) => (a?.status ?? 'active') === 'active'

/** Who holds the ticket now: the lead it was escalated to, else its owner. */
export const ticketOwnerId = (t) => (t?.status === 'escalated' && t.escalatedTo ? t.escalatedTo : (t?.ownerId ?? null))
/** The owner before the escalation («قبله»), only on an escalated ticket. */
export const previousOwnerId = (t) => (t?.status === 'escalated' ? (t.previousOwnerId ?? t.ownerId ?? null) : null)

/** The support team lead (Nawal AD-03): auto-escalation and the Escalate dialog's default (brief §6e). */
export function supportLead(state) {
  const admins = state.data.admins ?? []
  return admins.find((a) => a.role === 'support' && a.teamLead && isActive(a)) ?? admins.find((a) => a.id === 'AD-03') ?? null
}

/**
 * Who a ticket can be escalated to: the support lead, then the active super admins; never its current holder.
 * (A ticket the lead already holds escalates to the super admin.)
 */
export function escalationTargets(state, t) {
  const holder = ticketOwnerId(t)
  const lead = supportLead(state)
  const supers = (state.data.admins ?? []).filter((a) => a.role === 'super' && isActive(a))
  return [lead, ...supers].filter((a, i, all) => a && a.id !== holder && all.findIndex((b) => b?.id === a.id) === i)
}
/** Where the ticket goes when its time runs out (trail future step, «بعدها تتصعّد إلى»). */
export const autoEscalationTarget = (state, t) => escalationTargets(state, t)[0] ?? null

/** Reassign options: active support / operations admins (paused and invited ones skipped), not the current holder. */
export function reassignTargets(state, t) {
  const holder = t ? ticketOwnerId(t) : null
  return (state.data.admins ?? []).filter((a) => TICKET_TEAMS.includes(a.role) && isActive(a) && a.id !== holder)
}
/** Reassign default: the support lead (Nawal) when offered, else the first option. */
export function defaultReassignTarget(state, t) {
  const list = reassignTargets(state, t)
  const lead = supportLead(state)
  return list.find((a) => a.id === lead?.id) ?? list[0] ?? null
}
/** New ticket owner options: every active support / operations admin. */
export const ownerOptions = (state) => reassignTargets(state, null)

/**
 * Ticket class → the team that owns it (Wave 8, WAVE8_MAP §13, §15): payment → finance, shipping → operations,
 * provider / Noof → support. The Shipping and Noof «افتح تذكرة» / «سوّ تذكرة» dialogs default their «المسؤول» from it.
 */
export const TEAM_OF_CATEGORY = { payment: 'finance', shipping: 'operations', provider: 'support', noof: 'support' }
export const OWNER_TEAMS = ['operations', 'support', 'finance']
/** Team → the admin who takes its new tickets: operations → Fahad (AD-02), support → the lead (Nawal AD-03), finance → Majed (AD-04). */
export function teamOwnerId(state, team) {
  if (team === 'support') return supportLead(state)?.id ?? null
  return (state.data.admins ?? []).find((a) => a.role === team && isActive(a))?.id ?? null
}

/** Next free ticket id (never a drawn one already in use: Figma's toast NB-T-2318 exists → NB-T-2328 with the seed; V1.5 seeds NB-T-2327). */
export const nextTicketId = (state) => nextId('NB-T', state.data.tickets ?? [])

/* ------------------------------------------------------------------ time */

/** Whole minutes from `now` to `dueAt` (negative = over). */
export function minutesLeft(dueAt, now = DEMO_NOW) {
  if (!dueAt) return null
  return Math.round((Date.parse(dueAt) - Date.parse(now)) / 60000)
}
/** |minutes| → { h, m } (for «ساعة و50 دقيقة» / "1 hour 50 minutes"). */
export function durationParts(minutes) {
  const abs = Math.abs(Math.round(minutes ?? 0))
  return { h: Math.floor(abs / 60), m: abs % 60 }
}
/** ISO + hours → Riyadh ISO «YYYY-MM-DDTHH:mm:00+03:00». */
export function addHours(iso, hours) {
  const d = new Date(Date.parse(iso) + hours * 3600000 + 3 * 3600000)
  return `${d.toISOString().slice(0, 16)}:00+03:00`
}
/** The SLA clock: open + not yet over → 'left'; open + over → 'over'; resolved → null. */
export function slaState(t, now = DEMO_NOW) {
  if (!isOpenTicket(t) || !t.dueAt) return null
  return minutesLeft(t.dueAt, now) < 0 ? 'over' : 'left'
}

/* ------------------------------------------------------------------ people (gender for Arabic labels) */

/** 'female' | 'male' for an admin id (Arabic «المسؤولة», «أبلغناها»…). */
export const adminSex = (adminId) => (isShe(adminId) ? 'female' : 'male')
/** 'female' | 'male' for a user record (profile sex). */
export const userSex = (u) => (profileOf(u).sex === 'female' ? 'female' : 'male')

/** Team-lead words in the ticket context (B 1007:3656 «قائدة الدعم» / "Support lead"; 1007:4890 «قائد العمليات»). */
const LEAD_WORD = {
  support: { female: { ar: 'قائدة الدعم', en: 'Support lead' }, male: { ar: 'قائد الدعم', en: 'Support lead' } },
  operations: { female: { ar: 'قائدة العمليات', en: 'Operations lead' }, male: { ar: 'قائد العمليات', en: 'Operations lead' } },
}
/**
 * An admin's role word on ticket screens → {ar, en}: a team lead reads «قائدة الدعم» / "Support lead" (gendered in
 * Arabic), everyone else their own title as drawn («الدعم», «العمليات»). Settings keeps the admin-team title.
 */
export function ticketRoleLabel(admin) {
  if (!admin) return null
  const lead = admin.teamLead ? LEAD_WORD[admin.role]?.[adminSex(admin.id)] : null
  return lead ?? admin.title ?? null
}
/** «نوال الحربي · قائدة الدعم» / "Nawal Al-Harbi · Support lead" · «سارة العنزي · الدعم» → {ar, en}. */
export function ticketPersonLabel(admin) {
  if (!admin) return null
  const role = ticketRoleLabel(admin)
  const join = (l) => [admin.name?.[l], role?.[l]].filter(Boolean).join(' · ')
  return { ar: join('ar'), en: join('en') }
}

/* ------------------------------------------------------------------ rules */

export const RESOLUTIONS = ['itemRefunded', 'fullRefund', 'points', 'providerFixed', 'explained']
export const RESOLUTION_TEXT = {
  itemRefunded: { ar: 'رجّعنا قيمة الصنف', en: 'Item value refunded' },
  fullRefund: { ar: 'رجّعنا المبلغ كامل', en: 'Full amount refunded' },
  points: { ar: 'عوّضنا بنقاط', en: 'Compensated with points' },
  providerFixed: { ar: 'المزود حلّ المشكلة', en: 'The provider fixed it' },
  explained: { ar: 'وضّحنا الإجراء', en: 'Explained the process' },
}
export const ESCALATE_REASONS = ['refundDecision', 'providerNoReply', 'repeated', 'sensitive', 'other']
export const ESCALATE_REASON_TEXT = {
  refundDecision: { ar: 'تحتاج قرار استرداد', en: 'Needs a refund decision' },
  providerNoReply: { ar: 'المزود ما يرد', en: 'The provider isn’t replying' },
  repeated: { ar: 'الشكوى تكررت', en: 'Repeated complaint' },
  sensitive: { ar: 'شكوى حساسة', en: 'Sensitive complaint' },
  other: { ar: 'سبب ثاني', en: 'Another reason' },
}

const hasText = (s) => String(s ?? '').trim().length > 0
const textChannel = (channels = []) => channels.some((c) => c === 'sms' || c === 'whatsapp')

/** Why a ticket action can't run now (beyond the role): null | 'resolved' | 'alreadyEscalated' | 'noTargets'. */
export function blockedReason(state, t, action) {
  if (!t) return 'resolved'
  if (t.status === 'resolved') return 'resolved'
  if (action === 'escalate') {
    if (t.status === 'escalated') return 'alreadyEscalated'
    if (!escalationTargets(state, t).length) return 'noTargets'
  }
  if (action === 'reassign' && !reassignTargets(state, t).length) return 'noTargets'
  return null
}

/** Validation → null | the first failing field. */
export function newTicketError({ userId, category, slaHours, ownerId, description }) {
  if (!userId) return 'user'
  if (!TICKET_CATEGORIES.includes(category)) return 'category'
  if (!SLA_OPTIONS.includes(Number(slaHours))) return 'sla'
  if (!ownerId) return 'owner'
  if (!hasText(description)) return 'description'
  return null
}
export const replyError = ({ text, channels }) => (!hasText(text) ? 'text' : !textChannel(channels) ? 'channels' : null)
export const resolveError = ({ resolution, message, channels }) =>
  !RESOLUTIONS.includes(resolution) ? 'resolution' : !hasText(message) ? 'message' : !textChannel(channels) ? 'channels' : null

/** Subject of a ticket opened from the portal: the description's first sentence, at most 48 characters. */
export function subjectFrom(description) {
  const first = String(description ?? '').trim().split(/[.،,!؟?\n]/)[0].trim()
  return first.length > 48 ? `${first.slice(0, 47).trim()}…` : first
}

/* ------------------------------------------------------------------ actions (draft form) */

const ensureDetail = (t) => {
  t.detail ??= { messages: [], events: [] }
  t.detail.messages ??= []
  t.detail.events ??= []
  return t.detail
}
const nextMsgId = (t) => `M${(t.detail?.messages?.length ?? 0) + 1}`
/** The acting admin when the role may handle tickets (super · support · operations), else null (brief §6b, §6i). */
const handler = (draft) => {
  const who = currentUser(draft)
  return who && can(who.role, 'ticket.handle') ? who : null
}
const findTicket = (draft, id) => (draft.data.tickets ?? []).find((t) => t.id === id) ?? null

/** Sources whose «ملاحظة» is a staff note to the owner team, not the user's words (Wave 8: Shipping, Noof). */
const STAFF_NOTE_SOURCES = new Set(['shipping', 'noof'])

/**
 * New ticket (B 1009:6243 → toast 10.1): next free NB-T id, one owner, SLA from now, the description as the user's
 * complaint (recorded by the signed-in admin). Linked record gets the ticket when it has none. The user is not messaged.
 * Opened from a shipment / a Noof conversation (`links.source` 'shipping' | 'noof'): the note is an internal staff note
 * by the acting admin and `subject` ({ ar, en }, from the record) replaces the description's first sentence.
 * Returns { id, ownerId, slaHours } or null.
 */
export function applyNewTicket(draft, { userId, bookingId = null, category, slaHours = DEFAULT_SLA, ownerId, description, links = null, subject: recordSubject = null }) {
  const who = handler(draft)
  if (!who || newTicketError({ userId, category, slaHours, ownerId, description })) return null
  const id = nextTicketId(draft)
  const text = String(description).trim()
  const hours = Number(slaHours)
  const subject = subjectFrom(text)
  const staffNote = STAFF_NOTE_SOURCES.has(links?.source)
  const first = staffNote
    ? { id: 'M1', kind: 'note', authorId: who?.id ?? null, at: DEMO_NOW, body: { ar: text, en: text } }
    : { id: 'M1', kind: 'user', authorId: userId, via: 'portal', recordedBy: who?.id ?? null, at: DEMO_NOW, body: { ar: text, en: text } }
  const ticket = {
    id,
    subject: staffNote && recordSubject ? { ar: recordSubject.ar, en: recordSubject.en } : { ar: subject, en: subject },
    status: 'open',
    userId,
    providerId: null,
    bookingId: bookingId || null,
    escalatedTo: null,
    slaHours: hours,
    createdAt: DEMO_NOW,
    dueAt: addHours(DEMO_NOW, hours),
    ownerId,
    category,
    source: 'portal',
    // Wave 8: tickets opened from a shipment / a Noof conversation keep the link ({ shipmentId, conversationId, source }).
    ...(links ?? {}),
    openedBy: who?.id ?? null,
    takenAt: DEMO_NOW,
    detail: {
      messages: [first],
      events: [
        { type: 'opened', at: DEMO_NOW, by: who?.id ?? null, via: 'portal', category },
        { type: 'taken', at: DEMO_NOW, adminId: ownerId },
      ],
    },
  }
  draft.data.tickets.unshift(ticket)
  const rec = bookingId ? (draft.data.bookings ?? []).find((b) => b.id === bookingId) : null
  if (rec && !rec.ticketId) rec.ticketId = id
  logEvent(draft, { type: 'ticketOpen', ticketId: id, userId, bookingId: bookingId || null, category, ownerId, slaHours: hours })
  return { id, ownerId, slaHours: hours }
}

/** Reply in the thread (toast 10.9): a staff bubble, sent to the user by the ticked channels (never app-only). */
export function applyReply(draft, { ticketId, text, channels }) {
  const t = findTicket(draft, ticketId)
  const who = handler(draft)
  if (!who || !t || !isOpenTicket(t) || replyError({ text, channels })) return null
  const msg = { id: nextMsgId(t), kind: 'staff', authorId: who?.id ?? null, at: DEMO_NOW, channels: [...channels], body: { ar: text.trim(), en: text.trim() } }
  ensureDetail(t).messages.push(msg)
  logEvent(draft, { type: 'ticketReply', ticketId, userId: t.userId, channels: [...channels] })
  return { message: msg, channels: [...channels] }
}

/** Internal note (toast 10.10): Nabdi teams only, never sent. */
export function applyNote(draft, { ticketId, text }) {
  const t = findTicket(draft, ticketId)
  const who = handler(draft)
  if (!who || !t || !isOpenTicket(t) || !hasText(text)) return null
  const msg = { id: nextMsgId(t), kind: 'note', authorId: who?.id ?? null, at: DEMO_NOW, body: { ar: text.trim(), en: text.trim() } }
  ensureDetail(t).messages.push(msg)
  logEvent(draft, { type: 'ticketNote', ticketId })
  return { message: msg }
}

/**
 * Reassign (B 1009:6522 → toast 10.2): the new holder takes the ticket (an escalated ticket stays escalated, with the
 * new holder), `dueAt` never moves, the note goes in the thread as an internal note, the new owner gets an internal
 * message (mocked: log). Returns { from, to } or null.
 */
export function applyReassign(draft, { ticketId, toId, note = '' }) {
  const t = findTicket(draft, ticketId)
  const who = handler(draft)
  if (!who || !t || blockedReason(draft, t, 'reassign')) return null
  if (!reassignTargets(draft, t).some((a) => a.id === toId)) return null
  const from = ticketOwnerId(t)
  if (t.status === 'escalated') t.escalatedTo = toId
  else {
    t.ownerId = toId
    t.takenAt = DEMO_NOW
  }
  const d = ensureDetail(t)
  d.events.push({ type: 'reassigned', at: DEMO_NOW, from, to: toId, by: who?.id ?? null })
  if (hasText(note)) d.messages.push({ id: nextMsgId(t), kind: 'note', authorId: who?.id ?? null, at: DEMO_NOW, body: { ar: note.trim(), en: note.trim() } })
  logEvent(draft, { type: 'ticketReassign', ticketId, from, to: toId, internalMessage: true })
  return { from, to: toId }
}

/**
 * Escalate (B 1009:6643 → toast 10.3): the target (support lead by default) becomes the holder, status escalated, the
 * previous holder is told (mocked: log). Not on a ticket that is already escalated. `dueAt` never moves.
 * Returns { from, to } or null.
 */
export function applyEscalate(draft, { ticketId, toId, reason, note = '' }) {
  const t = findTicket(draft, ticketId)
  if (!t || blockedReason(draft, t, 'escalate')) return null
  if (!escalationTargets(draft, t).some((a) => a.id === toId) || !ESCALATE_REASONS.includes(reason)) return null
  const who = handler(draft)
  if (!who) return null
  const from = ticketOwnerId(t)
  t.previousOwnerId = from
  t.ownerId = from
  t.escalatedTo = toId
  t.escalatedAt = DEMO_NOW
  t.escalatedAuto = false
  t.escalateReason = reason
  t.status = 'escalated'
  const d = ensureDetail(t)
  d.events.push({ type: 'escalated', at: DEMO_NOW, from, to: toId, by: who?.id ?? null, auto: false, reason })
  if (hasText(note)) d.messages.push({ id: nextMsgId(t), kind: 'note', authorId: who?.id ?? null, at: DEMO_NOW, body: { ar: note.trim(), en: note.trim() } })
  logEvent(draft, { type: 'ticketEscalate', ticketId, from, to: toId, reason, told: from })
  return { from, to: toId }
}

/**
 * Resolve (B 1009:6760 → toast 10.4): closes the ticket, messages the user by the ticked channels (never app-only),
 * the message lands in the thread, then a satisfaction question (mocked: log). Returns { channels } or null.
 */
export function applyResolve(draft, { ticketId, resolution, message, channels }) {
  const t = findTicket(draft, ticketId)
  const who = handler(draft)
  if (!who || !t || !isOpenTicket(t) || resolveError({ resolution, message, channels })) return null
  const holder = ticketOwnerId(t)
  t.status = 'resolved'
  t.resolvedAt = DEMO_NOW
  t.resolvedBy = who?.id ?? null
  t.resolutionKey = resolution
  t.resolution = RESOLUTION_TEXT[resolution]
  if (t.escalatedTo) t.ownerId = holder
  const d = ensureDetail(t)
  d.messages.push({ id: nextMsgId(t), kind: 'staff', authorId: who?.id ?? null, at: DEMO_NOW, channels: [...channels], body: { ar: message.trim(), en: message.trim() } })
  d.events.push({ type: 'resolved', at: DEMO_NOW, by: who?.id ?? null, resolution })
  logEvent(draft, { type: 'ticketResolve', ticketId, userId: t.userId, resolution, channels: [...channels], survey: true })
  return { channels: [...channels] }
}

/* ------------------------------------------------------------------ actions (store form) */

const run = (fn) => (args) => {
  let out = null
  write((d) => {
    out = fn(d, args)
  })
  return out
}
export const newTicket = run(applyNewTicket)
export const replyToTicket = run(applyReply)
export const addTicketNote = run(applyNote)
export const reassignTicket = run(applyReassign)
export const escalateTicket = run(applyEscalate)
export const resolveTicket = run(applyResolve)
