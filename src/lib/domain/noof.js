// Noof conversations read model (Wave 8; WAVE8_MAP §4.1–4.2, §5, §12.4, §15, lead decisions §17). Pure reads over the
// store document; the Noof conversations builder adds apply…(draft) actions here (take over, reply, hand back, ticket)
// through the single write().
//
// Handovers  open handover = handedOver and not solved (= the Noof sidebar badge, 12). Waiting = handover.state
//            'waiting' (8 with the seed); with staff = 'withStaff' (4). The Handed-over alert counts all 12 («12 محادثة
//            تنتظر موظف», = sidebar and Dashboard) and takes the oldest wait from the waiting rows (18 min); the target
//            is noofSettings.waitTargetMin (15). Handed over is sorted by wait, longest first.
// Clock      waits are computed from handover.at vs the demo now (NF-88213: 11 min, handed over at 4:19 pm). Its
//            transcript is rebased to that handover (lead decision 2), so list, wait and bubbles agree.
// Tickets    a conversation's tickets = its ticketId + any ticket whose conversationId is it (NB-T-2287, then the ones
//            the demo creates: NB-T-2328…). Hand back names every open one (§14.13).
import { AGGREGATES } from '@/data/seed'
import { DEMO_NOW } from '@/lib/clock'
import { write, logEvent } from '@/lib/store/store'
import { isOpenTicket, applyNewTicket, teamOwnerId, TEAM_OF_CATEGORY, OWNER_TEAMS, TICKET_CATEGORIES } from './tickets'
import { nextMessageId as nextLogMessageId } from './notifications'
import { addAudit } from './audit'
import { currentUser } from './session'
import { can, canOpen } from './roles'

export const NOOF_TABS = ['conversations', 'handed-over', 'follow-ups', 'settings']
export const noofTab = (v) => (NOOF_TABS.includes(v) ? v : 'conversations')
export const NOOF_CHANNELS = ['app', 'whatsapp', 'website']
/** Status Select order: the 5 drawn statuses + «رجعت لنوف». */
export const CONVERSATION_STATUSES = ['withStaff', 'solved', 'movedToWhatsApp', 'emergency', 'withNoof']
export const STATUS_TONE = { withStaff: 'warning', solved: 'success', movedToWhatsApp: 'warning', emergency: 'destructive', withNoof: 'info' }
export const HANDOVER_TONE = { waiting: 'warning', withStaff: 'info', backWithNoof: 'info' }
export const HANDOVER_RULES = ['askPerson', 'payment', 'failTwice', 'emergency']

export const conversationById = (state, id) => (state.data.conversations ?? []).find((c) => c.id === id) ?? null
export const conversationHref = (c) => `/noof/${encodeURIComponent(c?.id ?? c)}`

const MIN = 60000

/* ------------------------------------------------------------------ handovers */

export const isOpenHandover = (c) => Boolean(c?.handedOver) && c.status !== 'solved'
export const isWaiting = (c) => isOpenHandover(c) && c.handover?.state === 'waiting'

/** Minutes since the handover (NF-88213 → 11, NF-88190 → 18); null when the conversation was never handed over. */
export function waitMinutes(c, now = DEMO_NOW) {
  if (!c?.handover?.at) return null
  return Math.max(0, Math.round((Date.parse(now) - Date.parse(c.handover.at)) / MIN))
}

/** Handed over tab: the open handovers, longest wait first (NF-88190 18 · NF-88158 17 · … · NF-88213 11 · … · NF-88152 3). */
export function handoverRows(state, now = DEMO_NOW) {
  return (state.data.conversations ?? []).filter(isOpenHandover).sort((a, b) => (waitMinutes(b, now) ?? 0) - (waitMinutes(a, now) ?? 0))
}

/** The Handed-over alert: { count (all open, 12), waiting (8), withStaff (4), oldestWaitMin (waiting rows, 18), targetMin (15) }. */
export function handoverSummary(state, now = DEMO_NOW) {
  const open = handoverRows(state, now)
  const waiting = open.filter(isWaiting)
  return {
    count: open.length,
    waiting: waiting.length,
    withStaff: open.length - waiting.length,
    oldestWaitMin: waiting.length ? Math.max(...waiting.map((c) => waitMinutes(c, now) ?? 0)) : null,
    targetMin: state.data.noofSettings?.waitTargetMin ?? 15,
  }
}

/** The handover's rule key (Settings rule that fired): askPerson · payment · failTwice. */
export const handoverRule = (c) => c?.handover?.rule ?? null

/** Who holds a conversation: the admin id when with staff, else null. */
export const holderId = (c) => (c?.handover?.state === 'withStaff' ? (c.handover.withId ?? null) : null)

/**
 * Take over is blocked when another admin holds the conversation (tooltip «{name} ماسكة المحادثة») or it is no longer
 * handed over. Returns null (allowed) | { reason: 'heldByOther', adminId } | { reason: 'mine' }.
 */
export function takeOverBlock(c, adminId) {
  const holder = holderId(c)
  if (holder && holder === adminId) return { reason: 'mine' }
  if (holder) return { reason: 'heldByOther', adminId: holder }
  return null
}

/* ------------------------------------------------------------------ conversations tab */

/** Conversations tab: every conversation, last message newest first (computed order, §12.4). */
export function conversationRows(state) {
  return [...(state.data.conversations ?? [])].sort((a, b) => String(lastMessageAt(b)).localeCompare(String(lastMessageAt(a))))
}

/** Last message time: the newest of the stored time and the transcript (a demo reply moves it). */
export function lastMessageAt(c) {
  const t = (c?.transcript ?? []).map((m) => m.at).filter(Boolean)
  return [c?.lastMessageAt, ...t].filter(Boolean).sort().pop() ?? null
}

const agg = (key) => (AGGREGATES.noof?.stats ?? []).find((s) => s.key === key) ?? null

/** The 4 Conversations stats: today [P] 3,412 · solved by Noof [P] 87% · handed over (computed, 12) · reply time [P] 4 s. */
export function conversationStats(state) {
  const P = (key, icon) => {
    const a = agg(key)
    return { key, icon, value: a?.value ?? 0, unit: a?.unit ?? 'count', caption: a?.caption ?? null }
  }
  return [
    P('today', 'message-text'),
    P('solvedByNoof', 'tick-circle'),
    { key: 'handedOver', icon: 'profile-2-user', value: (state.data.conversations ?? []).filter(isOpenHandover).length, unit: 'count', caption: { key: 'waitingForStaff' } },
    P('replyTime', 'timer-1'),
  ]
}

/** «من 3,412»: conversations today (aggregate); the shown count is the filtered seeded rows (16). */
export const conversationsTotal = () => AGGREGATES.noof?.counts?.conversationsToday ?? 0

const norm = (v) => String(v ?? '').toLowerCase().replace(/[ً-ْ]/g, '').trim()
const digits = (v) => String(v ?? '').replace(/\D/g, '')

/** Filters: q = NF id, the user's name (AR/EN) or the last digits of the masked mobile (≥ 3); channel / status ('all' = any). */
export function filterConversations(state, rows, { q = '', channel = 'all', status = 'all' } = {}) {
  const query = norm(q)
  const qd = digits(q)
  return rows.filter((c) => {
    if (channel && channel !== 'all' && c.channel !== channel) return false
    if (status && status !== 'all' && c.status !== status) return false
    if (!query) return true
    const u = (state.data.users ?? []).find((x) => x.id === c.userId)
    if ([c.id, u?.name?.ar, u?.name?.en].some((v) => v && norm(v).includes(query))) return true
    return qd.length >= 3 && digits(u?.mobile).endsWith(qd)
  })
}

/* ------------------------------------------------------------------ transcript and tickets */

/** The transcript, oldest first: [{ id, from: user | noof | staff, at, body {ar,en}, by? }]. */
export const transcriptOf = (c) => [...(c?.transcript ?? [])].sort((a, b) => String(a.at).localeCompare(String(b.at)))

/** The conversation's tickets: its own ticketId first, then tickets linked by conversationId (newest first). */
export function conversationTickets(state, c) {
  const all = state.data.tickets ?? []
  const own = c?.ticketId ? all.filter((t) => t.id === c.ticketId) : []
  const linked = all.filter((t) => t.conversationId === c?.id && t.id !== c?.ticketId).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
  return [...own, ...linked]
}
/** The open ones (Hand back names them: «والتذكرة NB-T-2287 تبقى مفتوحة»). */
export const openConversationTickets = (state, c) => conversationTickets(state, c).filter(isOpenTicket)

/** Next transcript message id (M5 after the 4 seeded bubbles of NF-88213). */
export const nextMessageId = (c) => `M${(c?.transcript ?? []).reduce((m, x) => Math.max(m, Number(String(x.id).replace(/\D/g, '')) || 0), 0) + 1}`

/* ------------------------------------------------------------------ actions (Wave 8, conversations builder) */
// Take over · reply · hand back · create ticket · export. Draft form apply…(draft, args) (unit-tested) + store form
// (…(args) → write()). Role guard per action (roles.js noof.takeOver / reply / handBack / ticket; the auditor acts on
// nothing). What reaches the user always goes by WhatsApp on the handover number (brief §6e, §6g: never app-only)
// and lands in the Send log (`messages`, a test-style id so the drawn resend id MS-7731955 stays free). No audit entries
// except the export (WAVE8_MAP §12.9).

const actor = (draft, action) => {
  const who = currentUser(draft)
  return who && can(who.role, action) ? who : null
}
const findConversation = (draft, id) => (draft.data.conversations ?? []).find((c) => c.id === id) ?? null
const firstWord = (v) => String(v ?? '').trim().split(/\s+/)[0] ?? ''
const firstName = (name) => ({ ar: firstWord(name?.ar), en: firstWord(name?.en) })

/** The intro bubble posted on take-over (brief §6e, lead decision 2): «هلا منيرة، معك ريم من فريق نبضي.» */
export function introText(user, admin) {
  const u = firstName(user?.name)
  const a = firstName(admin?.name)
  return {
    ar: u.ar ? `هلا ${u.ar}، معك ${a.ar} من فريق نبضي.` : `هلا، معك ${a.ar} من فريق نبضي.`,
    en: u.en ? `Hi ${u.en}, this is ${a.en} from the Nabdi team.` : `Hi, this is ${a.en} from the Nabdi team.`,
  }
}

/** Log a staff message to the Send log (WhatsApp, the user's masked mobile). */
function logToUser(draft, c, who, body) {
  const user = (draft.data.users ?? []).find((u) => u.id === c.userId) ?? null
  draft.data.messages ??= []
  const id = nextLogMessageId(draft, { test: true })
  draft.data.messages.unshift({
    id,
    recipient: user?.name ?? { ar: c.userId, en: c.userId },
    userId: c.userId,
    contact: user?.mobile ?? '',
    templateId: null,
    message: { ar: 'رد فريق نبضي في نوف', en: 'Nabdi team reply in Noof' },
    at: DEMO_NOW,
    status: 'sending',
    channel: 'whatsapp',
    by: who.id,
    conversationId: c.id,
    text: body,
  })
  return id
}

function pushStaff(draft, c, who, body) {
  c.transcript ??= []
  const msg = { id: nextMessageId(c), from: 'staff', at: DEMO_NOW, by: who.id, body }
  c.transcript.push(msg)
  c.messages = (c.messages ?? 0) + 1
  c.lastMessageAt = DEMO_NOW
  const logId = logToUser(draft, c, who, body)
  return { msg, logId }
}

/** Why Take over can't run (beyond the role): null | 'heldByOther' | 'mine' | 'missing'. */
export function takeOverError(c, adminId) {
  if (!c) return 'missing'
  return takeOverBlock(c, adminId)?.reason ?? null
}

/**
 * Take over (C 1022:3650 → toast → taken over 1022:2271): Noof pauses, the conversation is with the acting admin,
 * the intro bubble goes to the user on WhatsApp. A conversation Noof had not handed over becomes a handover held by
 * the admin (an admin may step in). → { conversationId, messageId, logId } | null.
 */
export function applyTakeOver(draft, { conversationId } = {}) {
  const who = actor(draft, 'noof.takeOver')
  const c = findConversation(draft, conversationId)
  if (!who || takeOverError(c, who.id)) return null
  const prev = c.handover ?? null
  c.handedOver = true
  c.handover = {
    ...(prev ?? { reason: { ar: 'موظف دخل المحادثة', en: 'Staff stepped in' }, rule: null, at: DEMO_NOW }),
    ...(prev?.state === 'backWithNoof' ? { at: DEMO_NOW } : {}),
    state: 'withStaff',
    withId: who.id,
    withName: who.name,
    takenAt: DEMO_NOW,
  }
  c.status = 'withStaff'
  c.noofPaused = true
  const user = (draft.data.users ?? []).find((u) => u.id === c.userId) ?? null
  const { msg, logId } = pushStaff(draft, c, who, introText(user, who))
  logEvent(draft, { type: 'noofTakeOver', conversationId: c.id, adminId: who.id })
  return { conversationId: c.id, messageId: msg.id, logId }
}

export const replyError = ({ text } = {}) => (String(text ?? '').trim() ? null : 'text')

/** Reply from the composer (toast «انرسل ردك · على واتساب»): only the admin holding the conversation. */
export function applyReply(draft, { conversationId, text } = {}) {
  const who = actor(draft, 'noof.reply')
  const c = findConversation(draft, conversationId)
  if (!who || !c || replyError({ text }) || holderId(c) !== who.id) return null
  const body = String(text).trim()
  const { msg, logId } = pushStaff(draft, c, who, { ar: body, en: body })
  logEvent(draft, { type: 'noofReply', conversationId: c.id, adminId: who.id, channel: 'whatsapp' })
  return { conversationId: c.id, messageId: msg.id, logId, channel: 'whatsapp' }
}

/**
 * Hand back to Noof (C 1022:4128 → toast → Handed over): Noof replies again, the conversation leaves Handed over
 * (badge 12 → 11), status «رجعت لنوف»; linked tickets stay open. → { conversationId, ticketIds } | null.
 */
export function applyHandBack(draft, { conversationId } = {}) {
  const who = actor(draft, 'noof.handBack')
  const c = findConversation(draft, conversationId)
  if (!who || !c || holderId(c) !== who.id) return null
  c.handedOver = false
  c.handover = { ...c.handover, state: 'backWithNoof', handedBackAt: DEMO_NOW, handedBackBy: who.id }
  c.status = 'withNoof'
  c.noofPaused = false
  const ticketIds = openConversationTickets(draft, c).map((t) => t.id)
  logEvent(draft, { type: 'noofHandBack', conversationId: c.id, adminId: who.id, ticketIds })
  return { conversationId: c.id, ticketIds }
}

/** Create ticket defaults (§15): class from the handover rule, owner team from the class. */
export const ticketClassFor = (c) => (handoverRule(c) === 'payment' ? 'payment' : 'noof')
export { TEAM_OF_CATEGORY, OWNER_TEAMS }

export function noofTicketError({ category, team, note } = {}) {
  if (!TICKET_CATEGORIES.includes(category)) return 'category'
  if (!OWNER_TEAMS.includes(team)) return 'team'
  if (!String(note ?? '').trim()) return 'note'
  return null
}

/** The ticket subject from the conversation: «شكوى دفع من نوف · NF-88213» / "Payment complaint from Noof · NF-88213". */
export const noofTicketSubject = (c, category) =>
  category === 'payment'
    ? { ar: `شكوى دفع من نوف · ${c.id}`, en: `Payment complaint from Noof · ${c.id}` }
    : { ar: `شكوى من نوف · ${c.id}`, en: `Complaint from Noof · ${c.id}` }

/**
 * Create ticket (C 1022:3867 → toast with a link): the next NB-T id (NB-T-2328 with the seed), owned by the team's
 * admin, linked to the conversation (+ its booking); the whole conversation is attached to the ticket thread as a
 * Noof entry «المحادثة من نوف · NF-88213». → { id, ownerId, team } | null.
 */
export function applyNoofTicket(draft, { conversationId, category, team, note } = {}) {
  const who = actor(draft, 'noof.ticket')
  const c = findConversation(draft, conversationId)
  if (!who || !c || noofTicketError({ category, team, note })) return null
  const ownerId = teamOwnerId(draft, team)
  if (!ownerId) return null
  const res = applyNewTicket(draft, {
    userId: c.userId,
    bookingId: c.bookingId ?? null,
    category,
    ownerId,
    description: String(note).trim(),
    links: { conversationId: c.id, source: 'noof' },
    subject: noofTicketSubject(c, category),
  })
  if (!res) return null
  const t = (draft.data.tickets ?? []).find((x) => x.id === res.id)
  if (t?.detail?.messages) {
    const transcript = transcriptOf(c).map((m) => ({ ...m }))
    t.detail.messages.push({
      id: `M${t.detail.messages.length + 1}`,
      kind: 'noof',
      at: DEMO_NOW,
      body: { ar: `المحادثة من نوف · ${c.id} · ${transcript.length} رسائل`, en: `Noof conversation · ${c.id} · ${transcript.length} messages` },
      attachment: { conversationId: c.id, transcript },
    })
  }
  c.ticketIds = [...(c.ticketIds ?? []), res.id]
  return { id: res.id, ownerId, team }
}

/* ------------------------------------------------------------------ export (privacy: no names, mobiles or topics) */

/** «conversations-1448-07-08.xlsx» (.xlsx like every other module's export). */
export function conversationsExportFileName(hijri) {
  const p = (n) => String(n).padStart(2, '0')
  return `conversations-${hijri.year}-${p(hijri.month)}-${p(hijri.day)}.xlsx`
}
/** Every role that opens Noof may export (support, auditor included). */
export const canExportConversations = (role) => canOpen(role, 'noof')
/** id · channel · status · last message time · message count. No user name, mobile or topic (topics can be health details). */
export const conversationsExportRows = (rows = []) => rows.map((c) => ({ id: c.id, channel: c.channel, status: c.status, at: lastMessageAt(c), messages: c.messages ?? 0 }))

/** Log the export (audit area shipping = matrix «الشحن ونوف», section noof). → audit entry | null. */
export function applyConversationsExport(draft, { file, rows = 0 } = {}) {
  const who = currentUser(draft)
  if (!who || !canExportConversations(who.role)) return null
  const n = Number(rows ?? 0)
  logEvent(draft, { type: 'conversationsExport', file, rows: n })
  return addAudit(draft, {
    area: 'shipping',
    section: 'noof',
    kind: 'export',
    action: 'conversations.export',
    change: { ar: 'صدّر ملف محادثات نوف', en: 'Exported the Noof conversations file' },
    target: { type: 'file', id: file, name: { ar: file, en: file } },
    before: null,
    after: { ar: `${file} · ${n.toLocaleString('en-US')} صف`, en: `${file} · ${n.toLocaleString('en-US')} ${n === 1 ? 'row' : 'rows'}` },
    appliesTo: null,
    file,
    rows: n,
    href: '/noof?tab=conversations',
  })
}

/* ------------------------------------------------------------------ store forms */

const run = (fn) => (args) => {
  let out = null
  write((d) => {
    out = fn(d, args)
  })
  return out
}
export const takeOver = run(applyTakeOver)
export const replyToConversation = run(applyReply)
export const handBack = run(applyHandBack)
export const createNoofTicket = run(applyNoofTicket)
export const exportConversations = run(applyConversationsExport)
