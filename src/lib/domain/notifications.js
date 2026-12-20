// Notifications read model: matrix, templates, send log (Wave 7; WAVE7_MAP §4–6, §12.4–12.6, §14, §15, §17.2, §17.8–17.12).
// Pure reads over the store document. The Notifications builder (matrix / templates / log) adds the actions here as
// apply…(draft, args) + store forms through the single write() (supply-sections.js pattern): matrix save (+ audit),
// template save / new, test send, resend / other channel. Campaigns live in notifications-campaigns.js (own builder).
//
// Matrix    state.data.notificationMatrix: 8 rows { key, recipient, templateId, name, sub, channels{app,sms,whatsapp,email} }.
//           It is the source of an event template's channels (templateChannels). Patient rows never lose both SMS
//           and WhatsApp (ops/channels.js lockedTextChannel). Save = confirm + audit (area growth, action
//           notifications.matrix); the drawn audit row AU-20896 (Lama, 5 Rajab 3:05 pm) is used only when the save makes
//           the reminder WhatsApp + SMS (MATRIX_DRAWN_CHANGE), any other change gets DEMO_NOW + the next AU id.
// Templates bodies use the tokens below (Arabic token in `ar`, English token in `en`). The SMS counter counts the text
//           AS SENT with the sample data (fillBody + rules.js smsLength): TP-021 AR = 102 UCS-2 units = 2 SMS.
// Send log  logRows: newest original first, a fallback right after its original (MS-7731902 → MS-7731888); the count
//           «5 رسائل من 284,310» = shown rows «من» the aggregate + messages the demo added.
import { AGGREGATES, SEED } from '@/data/seed'
import { ht, M } from '@/data/seed/h'
import { smsLength } from '@/components/portal/compositions/growth/rules'
import { lockedTextChannel } from '@/components/portal/compositions/ops/channels'
import { nextId } from './audit'

export const NOTIFICATION_TABS = ['matrix', 'templates', 'campaigns', 'log']
export const NOTIFY_CHANNELS = ['app', 'sms', 'whatsapp', 'email']
export const MESSAGE_STATUSES = ['delivered', 'read', 'sending', 'failed']

/* ------------------------------------------------------------------ template tokens */

/**
 * Every template variable (WAVE7 §17.9): Arabic token, English token. The first 4 are rules.js TEMPLATE_VARIABLES
 * (the editor's buttons); the rest are new for the reminder (branch), order and refund templates.
 */
export const TEMPLATE_TOKENS = [
  { key: 'patient_name', ar: '{اسم_المريض}', en: '{patient_name}' },
  { key: 'provider_name', ar: '{اسم_المزود}', en: '{provider_name}' },
  { key: 'appointment', ar: '{الموعد}', en: '{appointment}' },
  { key: 'booking_link', ar: '{رابط_الحجز}', en: '{booking_link}' },
  { key: 'branch_name', ar: '{اسم_الفرع}', en: '{branch_name}' },
  { key: 'order_no', ar: '{رقم_الطلب}', en: '{order_no}' },
  { key: 'tracking_link', ar: '{رابط_التتبع}', en: '{tracking_link}' },
  { key: 'amount', ar: '{المبلغ}', en: '{amount}' },
  { key: 'timing', ar: '{المدة}', en: '{timing}' },
  { key: 'booking_no', ar: '{رقم_الحجز}', en: '{booking_no}' },
]
const TOKEN = Object.fromEntries(TEMPLATE_TOKENS.map((t) => [t.key, t]))

/** Variable buttons per event (reading order). Bookings 4 (+ branch for the reminder = 5), order 3, refund 4. */
export const EVENT_VARIABLES = {
  bookingConfirmed: ['patient_name', 'provider_name', 'appointment', 'booking_link'],
  reminder: ['patient_name', 'provider_name', 'branch_name', 'appointment', 'booking_link'],
  providerCancelled: ['patient_name', 'provider_name', 'appointment', 'booking_link'],
  orderOnTheWay: ['patient_name', 'order_no', 'tracking_link'],
  refundApproved: ['patient_name', 'amount', 'timing', 'booking_no'],
  campaign: ['patient_name', 'provider_name', 'booking_link'],
}
/** Token objects for an event's buttons. */
export const variablesFor = (event) => (EVENT_VARIABLES[event] ?? EVENT_VARIABLES.bookingConfirmed).map((k) => TOKEN[k])

/** Distinct variable keys used in a text (either token form), in first-use order. */
export function templateTokens(text = '') {
  const s = String(text)
  const found = []
  for (const t of TEMPLATE_TOKENS) {
    const i = Math.min(...[s.indexOf(t.ar), s.indexOf(t.en)].map((x) => (x < 0 ? Infinity : x)))
    if (i !== Infinity) found.push([i, t.key])
  }
  return found.sort((a, b) => a[0] - b[0]).map((x) => x[1])
}

/** «4 متغيرات»: distinct tokens in the Arabic body (falls back to the stored count). */
export const variableCount = (tpl) => (tpl?.ar ? templateTokens(tpl.ar).length : (tpl?.variables ?? 0))

/** Replace every token (Arabic or English form) with samples[key]. Unknown tokens stay. */
export function fillBody(text = '', samples = {}) {
  let out = String(text)
  for (const t of TEMPLATE_TOKENS) {
    if (samples[t.key] == null) continue
    out = out.split(t.ar).join(samples[t.key]).split(t.en).join(samples[t.key])
  }
  return out
}

/**
 * Preview sample data (Figma TP-021 preview: Noura, Najd Smile Clinics, Sun 11 Rajab 4:30 pm, nabdi.sa/b/7Q2). The EN
 * appointment uses a comma, not «·», so English stays GSM-7 (WAVE7 §17.8). Other samples are fictional.
 */
export const SAMPLE_DATA = {
  ar: { patient_name: 'نورة', provider_name: 'عيادات نجد سمايل', appointment: 'الأحد 11 رجب · 4:30 م', booking_link: 'nabdi.sa/b/7Q2', branch_name: 'العليا', order_no: 'OR-11858', tracking_link: 'nabdi.sa/t/8R4', amount: '300 ر.س', timing: '5 أيام عمل', booking_no: 'BK-48211' },
  en: { patient_name: 'Noura', provider_name: 'Najd Smile Clinics', appointment: 'Sun 11 Rajab, 4:30 pm', booking_link: 'nabdi.sa/b/7Q2', branch_name: 'Olaya', order_no: 'OR-11858', tracking_link: 'nabdi.sa/t/8R4', amount: 'SAR 300', timing: '5 working days', booking_no: 'BK-48211' },
}

/** The body as sent with the sample data, for a language. */
export const sampleText = (tpl, locale = 'ar') => fillBody(tpl?.[locale] ?? '', SAMPLE_DATA[locale] ?? SAMPLE_DATA.ar)

/** SMS count of the body as sent (rules.js smsLength): TP-021 AR → { units 102, segments 2, limit 134, ucs2 }. */
export const templateSms = (tpl, locale = 'ar') => smsLength(sampleText(tpl, locale))

/* ------------------------------------------------------------------ templates */

const templates = (state) => state?.data?.templates ?? []
const matrix = (state) => state?.data?.notificationMatrix ?? []

/** Templates tab order: event templates (store order) first, then marketing ones (WAVE7 §17.7 → 6 rows). */
export function templateRows(state) {
  const all = templates(state)
  return [...all.filter((t) => t.kind !== 'marketing'), ...all.filter((t) => t.kind === 'marketing')]
}

/** Marketing templates (the campaign wizard's step 2 picks from these only). */
export const marketingTemplates = (state) => templates(state).filter((t) => t.kind === 'marketing')

/** The matrix row of an event template (null for marketing / unknown). */
export const matrixRowOf = (state, tpl) => (tpl ? (matrix(state).find((r) => r.templateId === tpl.id || (tpl.event && r.key === tpl.event)) ?? null) : null)

/** A template's channels (NOTIFY_CHANNELS order): the matrix row's ticks for event templates, else its own list. */
export function templateChannels(state, tpl) {
  const row = matrixRowOf(state, tpl)
  if (row) return NOTIFY_CHANNELS.filter((c) => row.channels?.[c])
  return NOTIFY_CHANNELS.filter((c) => (tpl?.channels ?? []).includes(c))
}

/** Opening this template needs the «تعدّل قالب معتمد؟» gate first (Figma: TP-012 / TP-014 rows). */
export const needsApprovedGate = (tpl) => tpl?.whatsapp?.status === 'approved'

/** WhatsApp messages of this template fall back to SMS while WhatsApp reviews it. */
export const fallsBackToSms = (tpl) => tpl?.whatsapp?.status === 'pending'

/** Next template id (seed → TP-041). */
export const nextTemplateId = (state) => nextId('TP', templates(state))

/* ------------------------------------------------------------------ matrix */

/** Matrix rows with the patient lock: locked = the one text channel that can't be unticked (or null). */
export function matrixRows(state, overrides = {}) {
  return matrix(state).map((r) => {
    const channels = { ...r.channels, ...overrides[r.key] }
    return { ...r, channels, locked: r.recipient === 'patient' ? lockedTextChannel(channels) : null }
  })
}

/**
 * What changed between the stored matrix and the edited ticks → [{ key, name, before, after, added: [ch], removed: [ch] }]
 * (only changed rows, matrix order). `edited` = { [key]: { app, sms, whatsapp, email } } (partial rows allowed).
 * Seed + Figma's edit (reminder Email off) → [{ key: 'reminder', removed: ['email'], added: [] }].
 */
export function matrixDiff(state, edited = {}) {
  const out = []
  for (const r of matrix(state)) {
    const after = { ...r.channels, ...edited[r.key] }
    const added = NOTIFY_CHANNELS.filter((c) => !r.channels[c] && after[c])
    const removed = NOTIFY_CHANNELS.filter((c) => r.channels[c] && !after[c])
    if (added.length || removed.length) out.push({ key: r.key, name: r.name, recipient: r.recipient, templateId: r.templateId, before: { ...r.channels }, after, added, removed })
  }
  return out
}

/** A patient row left with neither SMS nor WhatsApp (never allowed, brief §6g) → its keys. */
export function matrixRuleBreaks(state, edited = {}) {
  return matrixRows(state, edited)
    .filter((r) => r.recipient === 'patient' && !r.channels.sms && !r.channels.whatsapp)
    .map((r) => r.key)
}

/** The drawn audit row (Wave 9 A audit frame, WAVE1_MAP AU-20896): «تذكير الموعد صار واتساب و SMS», Lama, 5 Rajab 3:05 pm. */
export const MATRIX_DRAWN_CHANGE = { id: 'AU-20896', at: ht(M.rajab, 5, '15:05'), by: 'AD-06' }

/** Use the drawn audit id/time only when the saved reminder row is exactly WhatsApp + SMS (+ App) and nothing else. */
export function isDrawnMatrixChange(diff = []) {
  if (diff.length !== 1 || diff[0].key !== 'reminder') return false
  const a = diff[0].after
  return a.whatsapp && a.sms && !a.email
}

/* ------------------------------------------------------------------ send log */

const SEED_MESSAGE_IDS = new Set((SEED.data.messages ?? []).map((m) => m.id))
const digits = (s) => String(s ?? '').replace(/\D/g, '')
const pickAll = (v) => (v && typeof v === 'object' ? `${v.ar ?? ''} ${v.en ?? ''}` : String(v ?? ''))

/** Does a message match the Send log filters? channel / status keys ('all' or '' = any), q = digits or words. */
export function messageMatches(m, { channel = 'all', status = 'all', q = '' } = {}) {
  if (channel && channel !== 'all' && m.channel !== channel) return false
  if (status && status !== 'all' && m.status !== status) return false
  const query = String(q ?? '').trim().toLowerCase()
  if (!query) return true
  const qd = digits(query)
  if (qd.length >= 3 && digits(m.contact).includes(qd.slice(-4))) return true
  if (qd.length >= 3 && digits(m.id).includes(qd)) return true
  const hay = `${m.id} ${pickAll(m.recipient)} ${pickAll(m.message)} ${m.contact ?? ''}`.toLowerCase()
  return hay.includes(query)
}

/**
 * Send log rows: originals newest first, each followed by its fallbacks (Figma: MS-7731902 · MS-7731888 · MS-7731840 ·
 * MS-7731895 · MS-7731891). Filters as messageMatches; a matching fallback whose original is filtered out shows alone.
 */
export function logRows(state, filters = {}) {
  const all = state?.data?.messages ?? []
  const byTime = (a, b) => String(b.at).localeCompare(String(a.at)) || String(b.id).localeCompare(String(a.id))
  const originals = all.filter((m) => !m.fallbackOf || !all.some((o) => o.id === m.fallbackOf)).sort(byTime)
  const ordered = []
  for (const o of originals) {
    ordered.push(o)
    for (const f of all.filter((m) => m.fallbackOf === o.id).sort((a, b) => String(a.at).localeCompare(String(b.at)))) ordered.push(f)
  }
  return ordered.filter((m) => messageMatches(m, filters))
}

/** Messages the demo added (test sends, resends): they add to the aggregate total. */
export const addedMessages = (state) => (state?.data?.messages ?? []).filter((m) => !SEED_MESSAGE_IDS.has(m.id)).length

/** «5 رسائل من 284,310» → { shown, total }. total = AGGREGATES.notifications.counts.messagesThisWeek + demo sends. */
export function logCount(state, filters = {}) {
  const base = AGGREGATES.notifications?.counts?.messagesThisWeek ?? 0
  return { shown: logRows(state, filters).length, total: base + addedMessages(state) }
}

/** The drawn resend id (toast «‏MS-7731955 · خالد المطيري»), then the next free one after it. */
export const RESEND_DRAWN_ID = 'MS-7731955'
export function nextMessageId(state) {
  const all = state?.data?.messages ?? []
  if (!all.some((m) => m.id === RESEND_DRAWN_ID)) return RESEND_DRAWN_ID
  return nextId('MS', all, { start: Number(RESEND_DRAWN_ID.slice(3)) + 1 })
}

/** A message's «اللي صار» steps: the stored timeline, or queued → its current status. */
export function messageTimeline(m) {
  if (!m) return []
  if (m.timeline?.length) return m.timeline
  const last = m.status === 'sending' ? { key: 'sending', at: m.at } : m.status === 'failed' ? { key: 'failed', at: m.at } : { key: m.status === 'read' ? 'read' : 'delivered', at: m.at, channel: m.channel }
  return [{ key: 'queued', at: m.at }, last]
}

/** Error 131026 (no WhatsApp on the number): a resend goes straight to SMS (WAVE7 §17.11). */
export const NO_WHATSAPP_CODE = '131026'
export const resendChannel = (m) => (m?.channel === 'whatsapp' && m?.errorCode === NO_WHATSAPP_CODE ? 'sms' : (m?.channel ?? 'sms'))
