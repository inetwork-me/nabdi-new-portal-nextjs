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
import { write, logEvent } from '@/lib/store/store'
import { DEMO_NOW } from '@/lib/clock'
import { DEMO_TODAY } from '@/lib/dates'
import { addAudit, nextId } from './audit'
import { currentUser } from './session'
import { accessLevel, can } from './roles'
import { profileOf } from './users'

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

/**
 * The drawn resend id (toast «‏MS-7731955 · خالد المطيري»), then the next free one after it. The drawn id is kept for
 * the first real resend (WAVE7 review S2): test sends ({ test: true }) always take the next id after it.
 */
export const RESEND_DRAWN_ID = 'MS-7731955'
export function nextMessageId(state, { test = false } = {}) {
  const all = state?.data?.messages ?? []
  if (!test && !all.some((m) => m.id === RESEND_DRAWN_ID)) return RESEND_DRAWN_ID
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

/* ================================================================== actions (Wave 7 builder B) */
// Draft forms apply…(draft, args) (unit-tested) + store forms through the single write() (run()). Role guards
// (roles.js): notifications.matrix · template.edit · template.test · message.resend; the log export is open to every
// role that opens Notifications (area growth; the auditor exports only).

const tx = (ar, en) => ({ ar, en })
/** «k•••@mail.sa» (stored plain; the page wraps contacts LTR). */
const maskedEmail = (email) => {
  const [u, dom] = String(email ?? '').split('@')
  return u && dom ? `${u[0]}•••@${dom}` : ''
}

/** Channel names inside a sentence: «شلت الإيميل من …» / "You removed Email from …". */
export const CHANNEL_WORD = {
  app: tx('التطبيق', 'App'),
  sms: tx('الرسالة النصية', 'SMS'),
  whatsapp: tx('الواتساب', 'WhatsApp'),
  email: tx('الإيميل', 'Email'),
}
/** «بالنصية» / "by SMS" (toasts, timeline). */
export const CHANNEL_BY = {
  app: tx('بالتطبيق', 'in the app'),
  sms: tx('بالنصية', 'by SMS'),
  whatsapp: tx('بالواتساب', 'on WhatsApp'),
  email: tx('بالإيميل', 'by email'),
}
const joinAr = (words) => (words.length < 2 ? (words[0] ?? '') : `${words.slice(0, -1).join('، ')} و${words.at(-1)}`)
const joinEn = (words) => (words.length < 2 ? (words[0] ?? '') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`)

/** A resend's channel order: the outside channels first, the app last (WAVE7 review S1: MS-7731955 = the SMS). */
export const RESEND_ORDER = ['sms', 'whatsapp', 'email', 'app']

/** «بالنصية والإيميل» / "by SMS and by email" (RESEND_ORDER: outside channels first, the app last). */
export function channelsBy(channels = []) {
  const keys = RESEND_ORDER.filter((c) => channels.includes(c))
  const ar = keys.map((c, i) => (i === 0 ? CHANNEL_BY[c].ar : CHANNEL_BY[c].ar.replace(/^ب/, '')))
  return tx(keys.length < 2 ? (ar[0] ?? '') : `${ar.slice(0, -1).join('، ')} و${ar.at(-1)}`, joinEn(keys.map((c) => CHANNEL_BY[c].en)))
}

/**
 * The channels the Resent toast names (C 1010:4882 «انرسلت بالنصية»): the outside channels; the in-app copy that rides
 * along with them isn't named (SMS + app → «بالنصية», as drawn). An app-only resend (providers) names the app.
 */
export function resentToastChannels(channels = []) {
  const outside = channels.filter((c) => c !== 'app')
  return outside.length ? outside : channels
}

/* ------------------------------------------------------------------ matrix save */

/**
 * The Save matrix sentence from the diff (C 1011:4004, WAVE7 §17.2): «شلت الإيميل من «تذكير قبل الموعد»» /
 * "You removed Email from “Appointment reminder”"; added ticks «أضفت الرسالة النصية لـ«…»» / "You added SMS to “…”".
 * Several rows / changes join with «، و» / ", and".
 */
export function matrixSentence(diff = []) {
  const ar = []
  const en = []
  for (const r of diff) {
    const name = r.name ?? tx(r.key, r.key)
    if (r.removed.length) {
      ar.push(`شلت ${joinAr(r.removed.map((c) => CHANNEL_WORD[c].ar))} من «${name.ar}»`)
      en.push(`removed ${joinEn(r.removed.map((c) => CHANNEL_WORD[c].en))} from “${name.en}”`)
    }
    if (r.added.length) {
      ar.push(`أضفت ${joinAr(r.added.map((c) => CHANNEL_WORD[c].ar))} لـ«${name.ar}»`)
      en.push(`added ${joinEn(r.added.map((c) => CHANNEL_WORD[c].en))} to “${name.en}”`)
    }
  }
  if (!ar.length) return tx('', '')
  return tx(ar.join('، و'), `You ${joinEn(en)}`)
}

const ticks = (ch) => tx(joinAr(NOTIFY_CHANNELS.filter((c) => ch[c]).map((c) => CHANNEL_WORD[c].ar)) || '—', joinEn(NOTIFY_CHANNELS.filter((c) => ch[c]).map((c) => CHANNEL_WORD[c].en)) || '—')

/**
 * Save the matrix (role notifications.matrix). edited = { [key]: { app, sms, whatsapp, email } } (partial rows ok).
 * Refuses a patient row without SMS and WhatsApp (never app-only) and an empty diff. Updates the rows, the event
 * templates' stored channels (the matrix is the source), applies to new messages from today, writes ONE audit entry
 * (area growth, action notifications.matrix, before / after per row). The drawn AU-20896 (Lama, 5 Rajab 3:05 pm) only
 * when the save makes the reminder WhatsApp + SMS (isDrawnMatrixChange); otherwise DEMO_NOW + the next AU id.
 * → { diff, auditId, appliesFrom } | null.
 */
export function applyMatrixSave(draft, { edited = {} } = {}) {
  const who = currentUser(draft)
  if (!who || !can(who.role, 'notifications.matrix')) return null
  if (matrixRuleBreaks(draft, edited).length) return null
  const diff = matrixDiff(draft, edited)
  if (!diff.length) return null
  for (const d of diff) {
    const row = draft.data.notificationMatrix.find((r) => r.key === d.key)
    row.channels = { ...d.after }
    const tpl = (draft.data.templates ?? []).find((t) => t.id === row.templateId)
    if (tpl) {
      tpl.channels = NOTIFY_CHANNELS.filter((c) => row.channels[c])
      // S6 (brief §6f): WhatsApp needs an approved template. Turning it on here sends a «ما يحتاج» template to
      // WhatsApp review (pending, submitted today; SMS meanwhile); turning it off makes it «ما يحتاج».
      const category = tpl.whatsapp?.category ?? (tpl.kind === 'marketing' ? 'marketing' : 'utility')
      if (d.added.includes('whatsapp') && (!tpl.whatsapp || tpl.whatsapp.status === 'notNeeded')) tpl.whatsapp = { status: 'pending', submitted: DEMO_TODAY, approvedOn: null, category }
      else if (d.removed.includes('whatsapp')) tpl.whatsapp = { status: 'notNeeded', submitted: null, approvedOn: null, category }
    }
  }
  // The drawn AU-20896 (Lama, 5 Rajab 3:05 pm) only while that id is free; a repeat save is a new entry, now, by who.
  const drawn = isDrawnMatrixChange(diff) && !(draft.data.audit ?? []).some((a) => a.id === MATRIX_DRAWN_CHANGE.id)
  const lama = drawn ? (draft.data.admins ?? []).find((a) => a.id === MATRIX_DRAWN_CHANGE.by) : null
  const sentence = matrixSentence(diff)
  const audit = addAudit(draft, {
    ...(drawn ? { id: MATRIX_DRAWN_CHANGE.id, at: MATRIX_DRAWN_CHANGE.at, ...(lama ? { by: { id: lama.id, name: lama.name, role: lama.role } } : {}) } : {}),
    area: 'growth',
    section: 'notifications',
    kind: 'rule',
    action: 'notifications.matrix',
    change: drawn ? tx('مصفوفة الإشعارات: تذكير الموعد صار واتساب و SMS', 'Notification matrix: appointment reminder is now WhatsApp and SMS') : sentence,
    target: { type: 'matrix', id: 'notificationMatrix', name: tx('مصفوفة الإشعارات', 'Notification matrix') },
    before: tx(diff.map((r) => `${r.name.ar}: ${ticks(r.before).ar}`).join('، '), diff.map((r) => `${r.name.en}: ${ticks(r.before).en}`).join(', ')),
    after: tx(diff.map((r) => `${r.name.ar}: ${ticks(r.after).ar}`).join('، '), diff.map((r) => `${r.name.en}: ${ticks(r.after).en}`).join(', ')),
    changes: diff.map((r) => ({ key: r.key, before: r.before, after: r.after, added: r.added, removed: r.removed })),
    appliesFrom: DEMO_TODAY,
    appliesTo: tx('الرسائل الجديدة بس', 'New messages only'),
    href: '/notifications?tab=matrix',
  })
  logEvent(draft, { type: 'matrixSave', changes: diff.map((r) => ({ key: r.key, added: r.added, removed: r.removed })), auditId: audit.id })
  return { diff, auditId: audit.id, appliesFrom: DEMO_TODAY }
}

/* ------------------------------------------------------------------ templates: save / new */

/** The Event Select of the editor: the 8 matrix events + «حملة / تسويق» (WAVE7 §15). */
export const TEMPLATE_EVENTS = ['bookingConfirmed', 'reminder', 'providerCancelled', 'orderOnTheWay', 'refundApproved', 'newBooking', 'settlementTransferred', 'newSupplyOrder', 'campaign']
/** Who an event goes to (the matrix row's recipient; campaigns go to patients / users). */
export function eventRecipient(state, event) {
  if (event === 'campaign') return 'patient'
  return matrix(state).find((r) => r.key === event)?.recipient ?? 'patient'
}

export const templateById = (state, id) => templates(state).find((t) => t.id === id) ?? null
export const messageById = (state, id) => (state?.data?.messages ?? []).find((m) => m.id === id) ?? null

const EMPTY_CHANNELS = { app: false, sms: false, whatsapp: false, email: false }
const asObj = (list = []) => ({ ...EMPTY_CHANNELS, ...Object.fromEntries(list.map((c) => [c, true])) })

/** The editor's starting values: the stored template (channels from its matrix row) or a blank new one (Figma copy = placeholders). */
export function templateDraft(state, tpl) {
  if (!tpl) return { id: null, name: '', event: '', recipient: 'patient', ar: '', en: '', channels: { ...EMPTY_CHANNELS, app: true, sms: true }, whatsapp: null }
  return {
    id: tpl.id,
    name: tpl.name?.ar ?? '',
    nameEn: tpl.name?.en ?? '',
    event: tpl.event ?? '',
    recipient: tpl.recipient ?? eventRecipient(state, tpl.event),
    ar: tpl.ar ?? '',
    en: tpl.en ?? '',
    channels: asObj(templateChannels(state, tpl)),
    whatsapp: tpl.whatsapp ?? null,
  }
}

/** Validation → { name?, event?, ar?, en?, channels? } (empty = ok). Patient templates never go by the app alone. */
export function templateErrors(values = {}) {
  const e = {}
  if (!String(values.name ?? '').trim()) e.name = true
  if (!values.event) e.event = true
  if (!String(values.ar ?? '').trim()) e.ar = true
  if (!String(values.en ?? '').trim()) e.en = true
  const ch = values.channels ?? {}
  if (!NOTIFY_CHANNELS.some((c) => ch[c])) e.channels = true
  else if ((values.recipient ?? 'patient') === 'patient' && !ch.sms && !ch.whatsapp) e.channels = true
  return e
}

/**
 * Save a template (role template.edit). values = { id (null = new), name (Arabic name), nameEn?, event, recipient, ar,
 * en, channels {app,sms,whatsapp,email} }. Rules (brief §6f): a text change on a WhatsApp template sends it (back) to
 * WhatsApp review — status pending, submitted today — and its WhatsApp messages go by SMS until approved; a template
 * without WhatsApp is «ما يحتاج». An event template's channels are its matrix row: a change there updates the row.
 * New → TP-041 (nextTemplateId). One audit entry (area growth, action template.edit). Applies to new messages only.
 * → { id, created, review: bool (sent to WhatsApp review), status } | null.
 */
export function applyTemplateSave(draft, values = {}) {
  const who = currentUser(draft)
  if (!who || !can(who.role, 'template.edit')) return null
  if (Object.keys(templateErrors(values)).length) return null
  draft.data.templates ??= []
  const existing = values.id ? draft.data.templates.find((t) => t.id === values.id) : null
  if (values.id && !existing) return null
  const ch = { ...EMPTY_CHANNELS, ...values.channels }
  const channels = NOTIFY_CHANNELS.filter((c) => ch[c])
  const ar = String(values.ar).trim()
  const en = String(values.en).trim()
  const nameAr = String(values.name).trim()
  const nameEn = String(values.nameEn ?? existing?.name?.en ?? nameAr).trim() || nameAr
  const textChanged = !existing || existing.ar !== ar || existing.en !== en
  const kind = values.event === 'campaign' ? 'marketing' : 'event'
  const prevWa = existing?.whatsapp ?? null
  let whatsapp
  if (!ch.whatsapp) whatsapp = { status: 'notNeeded', submitted: null, approvedOn: null, category: kind === 'marketing' ? 'marketing' : 'utility' }
  else if (textChanged || !prevWa || prevWa.status === 'notNeeded') whatsapp = { status: 'pending', submitted: DEMO_TODAY, approvedOn: null, category: kind === 'marketing' ? 'marketing' : 'utility' }
  else whatsapp = prevWa
  const review = whatsapp.status === 'pending' && prevWa?.status !== 'pending'
  const tpl = existing ?? { id: nextTemplateId(draft), bilingual: true }
  const before = existing ? { name: existing.name, ar: existing.ar, en: existing.en, channels: [...(existing.channels ?? [])], whatsapp: existing.whatsapp?.status ?? null } : null
  Object.assign(tpl, {
    name: tx(nameAr, nameEn),
    kind,
    event: values.event,
    recipient: values.recipient ?? eventRecipient(draft, values.event),
    ar,
    en,
    channels,
    variables: templateTokens(ar).length,
    editedOn: DEMO_TODAY,
    editedBy: who.id,
    whatsapp,
  })
  if (!existing) draft.data.templates.push(tpl)
  // The matrix row of an event template follows the editor's channel ticks (one source). A new template takes a row
  // only when the event has no template yet.
  const rows = kind === 'event' ? (draft.data.notificationMatrix ?? []) : []
  const row = rows.find((r) => r.templateId === tpl.id) ?? rows.find((r) => r.key === tpl.event && !r.templateId) ?? null
  let rowChange = null
  if (row) {
    const after = { ...ch }
    if (NOTIFY_CHANNELS.some((c) => !!row.channels[c] !== !!after[c])) rowChange = { key: row.key, before: { ...row.channels }, after }
    row.channels = after
    row.templateId = tpl.id
  }
  const audit = addAudit(draft, {
    area: 'growth',
    section: 'notifications',
    kind: 'template',
    action: 'template.edit',
    change: existing ? tx(`عدّلت القالب «${nameAr}»`, `Edited the template “${nameEn}”`) : tx(`أضافت القالب «${nameAr}»`, `Added the template “${nameEn}”`),
    target: { type: 'template', id: tpl.id, name: tpl.name },
    before: before ? tx(`${before.channels.map((c) => CHANNEL_WORD[c].ar).join(' · ')}`, `${before.channels.map((c) => CHANNEL_WORD[c].en).join(' · ')}`) : null,
    after: tx(channels.map((c) => CHANNEL_WORD[c].ar).join(' · '), channels.map((c) => CHANNEL_WORD[c].en).join(' · ')),
    ...(rowChange ? { changes: [rowChange] } : {}),
    whatsapp: whatsapp.status,
    appliesFrom: DEMO_TODAY,
    appliesTo: tx('الرسائل الجديدة بس', 'New messages only'),
    href: `/notifications/templates/${tpl.id}`,
  })
  logEvent(draft, { type: existing ? 'templateSave' : 'templateNew', id: tpl.id, review, auditId: audit.id })
  return { id: tpl.id, created: !existing, review: whatsapp.status === 'pending', status: whatsapp.status, auditId: audit.id }
}

/* ------------------------------------------------------------------ test send */

/** Channels of the Test send Select (reading order) and the WhatsApp gate while the template is under review. */
export const TEST_CHANNELS = ['whatsapp', 'sms', 'email', 'app']
export const testChannelBlocked = (channel, whatsappStatus) => channel === 'whatsapp' && whatsappStatus !== 'approved'

/**
 * Send a test to the admin acting (role template.test): the message goes to them only, with sample data, and lands
 * in the Send log (test: true). args = { templateId?, name {ar,en}, channel, text {ar,en}, whatsappStatus }.
 * WhatsApp only once WhatsApp approved the template. → { id, channel } | null.
 */
export function applyTestSend(draft, { templateId = null, name, channel, text, whatsappStatus = null } = {}) {
  const who = currentUser(draft)
  if (!who || !can(who.role, 'template.test')) return null
  if (!TEST_CHANNELS.includes(channel) || testChannelBlocked(channel, whatsappStatus)) return null
  draft.data.messages ??= []
  const id = nextMessageId(draft, { test: true })
  const contact = channel === 'email' ? (who.email ?? '') : channel === 'app' ? '' : (who.mobile ?? '')
  draft.data.messages.unshift({
    id,
    recipient: who.name,
    adminId: who.id,
    contact,
    templateId,
    message: name ?? tx('', ''),
    at: DEMO_NOW,
    status: 'delivered',
    channel,
    test: true,
    text: text ?? null,
    appLanguage: 'ar',
  })
  logEvent(draft, { type: 'templateTest', templateId, channel, messageId: id })
  return { id, channel }
}

/* ------------------------------------------------------------------ resend / another channel */

/** The channels a failed message can go by instead (never the WhatsApp of a number without it). */
export function otherChannelBlocked(m, channel) {
  if (!m) return true
  if (channel === 'whatsapp' && m.errorCode === NO_WHATSAPP_CODE) return true
  return false
}

/** A resend's channels are valid when they keep SMS or WhatsApp for a user (never app-only) and skip blocked ones. */
export function resendError(m, channels = []) {
  if (!m) return 'missing'
  if (!channels.length) return 'channels'
  if (channels.some((c) => !NOTIFY_CHANNELS.includes(c) || otherChannelBlocked(m, c))) return 'channels'
  if (m.userId && !channels.some((c) => c === 'sms' || c === 'whatsapp')) return 'channels'
  return null
}

/**
 * Resend a message (role message.resend = super · marketing · support, WAVE7 §17.11). channels omitted → «أعد الإرسال»
 * on its own channel (resendChannel: error 131026 goes straight to SMS, an app-only message goes by SMS). channels given
 * → «أرسل بقناة ثانية». Every channel gets a new Send-log row (status sending), the first is the drawn MS-7731955.
 * The original keeps a `resent` step in its timeline. → { ids, channels, recipient } | null.
 */
export function applyResend(draft, { messageId, channels } = {}) {
  const who = currentUser(draft)
  if (!who || !can(who.role, 'message.resend')) return null
  const m = (draft.data.messages ?? []).find((x) => x.id === messageId)
  if (!m || m.test) return null
  let sendBy = channels ?? [resendChannel(m)]
  if (!channels && sendBy[0] === 'app') sendBy = ['sms']
  sendBy = RESEND_ORDER.filter((c) => sendBy.includes(c))
  if (resendError(m, sendBy)) return null
  const ids = []
  for (const channel of sendBy) {
    const id = nextMessageId(draft)
    ids.push(id)
    const user = m.userId ? (draft.data.users ?? []).find((u) => u.id === m.userId) : null
    const p = user ? profileOf(user) : null
    const contact = channel === 'email' ? (m.channel === 'email' ? m.contact : maskedEmail(p?.email)) : channel === 'app' ? '' : m.channel === 'email' ? (user?.mobile ?? '') : m.contact
    draft.data.messages.unshift({
      id,
      recipient: m.recipient,
      ...(m.userId ? { userId: m.userId } : {}),
      ...(m.providerId ? { providerId: m.providerId, providerName: m.providerName } : {}),
      contact: contact ?? '',
      templateId: m.templateId ?? null,
      message: m.message,
      at: DEMO_NOW,
      status: 'sending',
      channel,
      resendOf: m.id,
      by: who.id,
      ...(m.bookingId ? { bookingId: m.bookingId } : {}),
      ...(m.appLanguage ? { appLanguage: m.appLanguage } : {}),
      ...(m.text ? { text: m.text } : {}),
    })
  }
  const base = m.timeline?.length ? m.timeline : messageTimeline(m)
  m.timeline = [...base, ...ids.map((id, i) => ({ key: 'resent', at: DEMO_NOW, messageId: id, channel: sendBy[i] }))]
  m.resentAs = [...(m.resentAs ?? []), ...ids]
  logEvent(draft, { type: channels ? 'messageOtherChannel' : 'messageResend', messageId: m.id, ids, channels: sendBy })
  return { ids, channels: sendBy, recipient: m.recipient }
}

/* ------------------------------------------------------------------ send log export */

/** «messages-1448-07-08.xlsx». */
export function logExportFileName(hijri) {
  const p = (n) => String(n).padStart(2, '0')
  return `messages-${hijri.year}-${p(hijri.month)}-${p(hijri.day)}.xlsx`
}

/** Every role that opens Notifications may export the log (the auditor exports only). */
export const canExportLog = (role) => accessLevel(role, 'growth') !== 'none'

/**
 * Export rows (privacy, WAVE7 §15): id · message name · channel · status · time · masked contact. No recipient name,
 * no message text. rows = the filtered log rows.
 */
export const logExportRows = (rows = []) => rows.map((m) => ({ id: m.id, message: m.message, channel: m.channel, status: m.status, at: m.at, contact: m.contact ?? '' }))

/** Log the export (audit area growth, action messages.export). → audit entry | null. */
export function applyLogExport(draft, { file, rows = 0 } = {}) {
  const who = currentUser(draft)
  if (!who || !canExportLog(who.role)) return null
  const n = Number(rows ?? 0)
  logEvent(draft, { type: 'messagesExport', file, rows: n })
  return addAudit(draft, {
    area: 'growth',
    section: 'notifications',
    kind: 'export',
    action: 'messages.export',
    change: tx('صدّر ملف سجل الإرسال', 'Exported the send log file'),
    target: { type: 'file', id: file, name: tx(file, file) },
    before: null,
    after: tx(`${file} · ${n.toLocaleString('en-US')} صف`, `${file} · ${n.toLocaleString('en-US')} ${n === 1 ? 'row' : 'rows'}`),
    appliesTo: null,
    file,
    rows: n,
    href: '/notifications?tab=log',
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
export const saveMatrix = run(applyMatrixSave)
export const saveTemplate = run(applyTemplateSave)
export const sendTest = run(applyTestSend)
export const resendMessage = run(applyResend)
export const logMessagesExport = run(applyLogExport)
