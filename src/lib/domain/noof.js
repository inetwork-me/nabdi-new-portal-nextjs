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
//            the demo creates: NB-T-2327…). Hand back names every open one (§14.13).
import { AGGREGATES } from '@/data/seed'
import { DEMO_NOW } from '@/lib/clock'
import { isOpenTicket } from './tickets'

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
