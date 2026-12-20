// Shipping & delivery read model (Wave 8; WAVE8_MAP §2, §3, §12.1–12.3, §15, lead decisions §17). Pure reads over the
// store document; the Shipping builder adds the apply…(draft) actions (notify, ticket, zone fees + audit, new zone,
// settings save) next to these, through the single write() (supply-sections.js pattern).
//
// Late    status 'late' (from OTO). Late by = demo now − dueAt. The badge follows calendar days since the due day
//         (Riyadh): due today → Warning «متأخرة»; an earlier day → Destructive «متأخرة يوم / يومين / N أيام», on the
//         Shipments and Late tabs alike (lead decision 5). SH-90377: due 7 Rajab 8:00 pm → 20 h 30 min, 1 day.
//         «افتح تذكرة» is suggested from 48 h late (the alert's «أكثر من يومين»): never inside the demo day.
// Fees    zone fees are VAT-inclusive halalas (lead decision 6): feeSplit() = net + VAT, half up (2500 → 2174 + 326).
//         A fee change is scheduled (`pendingFees`, from a date) and read with zoneFeesOn(zone, date). The drawn change
//         (Riyadh same day 25 → 22 from 15 Rajab 1448 = 24 Dec 2026) is audit AU-20931 at today 9:12 am
//         (isDrawnFeeChange / DRAWN_FEE_CHANGE); any other change = DEMO_NOW + the next AU id (lead decision 7).
// Ids     new zone = nextZoneId (ZN-05); new tickets = tickets.js nextTicketId (NB-T-2327…, lead decision 4).
import { AGGREGATES } from '@/data/seed'
import { write, logEvent } from '@/lib/store/store'
import { DEMO_NOW } from '@/lib/clock'
import { DEMO_TODAY, addDays } from '@/lib/dates'
import { formatAmount, formatMoney, netFromGross, vatFromGross } from '@/lib/money'
import { addAudit, nextId } from './audit'
import { currentUser } from './session'
import { can } from './roles'
import { applyNewTicket, teamOwnerId, TEAM_OF_CATEGORY } from './tickets'
import { profileOf, userGender } from './users'

export const SHIPPING_TABS = ['shipments', 'late', 'zones', 'settings']
export const shippingTab = (v) => (SHIPPING_TABS.includes(v) ? v : 'shipments')
/** Status Select order (WAVE8_MAP §15 Filters): بالطريق · وصلت · متأخرة · تتجهّز. */
export const SHIPMENT_STATUSES = ['onTheWay', 'delivered', 'late', 'preparing']
export const STATUS_TONE = { onTheWay: 'info', delivered: 'success', preparing: 'secondary', late: 'destructive' }

export const shipmentById = (state, id) => (state.data.shipments ?? []).find((s) => s.id === id) ?? null
export const shipmentHref = (s) => `/shipping/${encodeURIComponent(s?.id ?? s)}`
export const zoneById = (state, id) => (state.data.zones ?? []).find((z) => z.id === id) ?? null

const MIN = 60000
/** Riyadh calendar day «YYYY-MM-DD» of an ISO time. */
export const riyadhDay = (iso) => new Date(Date.parse(iso) + 3 * 3600000).toISOString().slice(0, 10)
const dayNumber = (day) => Date.parse(`${day}T00:00:00Z`) / 86400000

/** 'today' | 'yesterday' | 'tomorrow' | null (another day) — for «اليوم 6:00 م» / «أمس 8:00 م» / «بكرة 8:00 م». */
export function relativeDay(iso, now = DEMO_NOW) {
  if (!iso) return null
  const d = dayNumber(riyadhDay(iso)) - dayNumber(riyadhDay(now))
  return d === 0 ? 'today' : d === -1 ? 'yesterday' : d === 1 ? 'tomorrow' : null
}

/* ------------------------------------------------------------------ late */

export const isLate = (s) => s?.status === 'late'

/** Minutes past the due time for a late shipment (SH-90377 → 1230 = 20 h 30 min), else 0. */
export function lateBy(s, now = DEMO_NOW) {
  if (!isLate(s) || !s.dueAt) return 0
  return Math.max(0, Math.round((Date.parse(now) - Date.parse(s.dueAt)) / MIN))
}

/** Calendar days between the due day and today (Riyadh) for a late shipment; null when not late. */
export function lateDays(s, now = DEMO_NOW) {
  if (!isLate(s) || !s.dueAt) return null
  return Math.max(0, dayNumber(riyadhDay(now)) - dayNumber(riyadhDay(s.dueAt)))
}

/** The late badge: { tone: 'warning' (due today) | 'destructive' (earlier day), days } — label shipping.late {days}. */
export function lateLabel(s, now = DEMO_NOW) {
  const days = lateDays(s, now)
  if (days == null) return null
  return { tone: days === 0 ? 'warning' : 'destructive', days }
}

/** Any shipment's badge: { status, tone, days? } (late ones via lateLabel). */
export function shipmentBadge(s, now = DEMO_NOW) {
  const late = lateLabel(s, now)
  if (late) return { status: 'late', ...late }
  return { status: s.status, tone: STATUS_TONE[s.status] ?? 'secondary' }
}

/** More than 2 days late (48 h after the due time): the alert's «افتح تذكرة» rule, Open ticket preselected. */
export const TICKET_AFTER_MIN = 48 * 60
export const needsTicket = (s, now = DEMO_NOW) => lateBy(s, now) >= TICKET_AFTER_MIN

/* ------------------------------------------------------------------ tabs, stats, filters */

const byDue = (a, b) => String(a.dueAt).localeCompare(String(b.dueAt))

/** Shipments: every shipment, seed order (the 6 drawn rows first). Late: the late ones, oldest due first. Zones: seed order. */
export function tabRows(state, tab) {
  if (tab === 'late') return (state.data.shipments ?? []).filter(isLate).sort(byDue)
  if (tab === 'zones') return state.data.zones ?? []
  return state.data.shipments ?? []
}

/** Late summary: count, the oldest due time and its day key («أقدمها من أمس» / «من اليوم»). */
export function lateSummary(state, now = DEMO_NOW) {
  const late = tabRows(state, 'late')
  const oldest = late[0]?.dueAt ?? null
  return { count: late.length, oldestDueAt: oldest, oldestDay: oldest ? (relativeDay(oldest, now) ?? 'earlier') : null }
}

const agg = (key) => (AGGREGATES.shipping?.stats ?? []).find((s) => s.key === key) ?? null

/**
 * The 4 Shipments stats (reading order): today [P] 486 · on time [P] 96.2% · late (computed, 3; caption key
 * 'oldestYesterday' | 'oldestToday' | 'oldestEarlier' | 'noneLate') · average delivery [P] 5.4 h.
 */
export function shipmentStats(state, now = DEMO_NOW) {
  const P = (key, icon) => {
    const a = agg(key)
    return { key, icon, value: a?.value ?? 0, unit: a?.unit ?? 'count', caption: a?.caption ?? null }
  }
  const late = lateSummary(state, now)
  const cap = { yesterday: 'oldestYesterday', today: 'oldestToday', earlier: 'oldestEarlier' }
  return [
    P('today', 'truck-fast'),
    P('onTime', 'tick-circle'),
    { key: 'late', icon: 'danger', value: late.count, unit: 'count', caption: { key: late.count ? cap[late.oldestDay] : 'noneLate' } },
    P('avgDelivery', 'timer-1'),
  ]
}

/** «من 486»: the platform total of shipments today (aggregate); the shown count is the filtered seeded rows (8). */
export const shipmentsTotal = () => AGGREGATES.shipping?.counts?.shipmentsToday ?? 0

const norm = (v) => String(v ?? '').toLowerCase().replace(/[ً-ْ]/g, '').trim()
const digits = (v) => String(v ?? '').replace(/\D/g, '')

/** Filters: q = SH id, order no. (OR-), waybill digits or the patient's name (AR/EN); zone / status keys ('all' = any). */
export function filterShipments(state, rows, { q = '', zone = 'all', status = 'all' } = {}) {
  const query = norm(q)
  const qd = digits(q)
  return rows.filter((s) => {
    if (zone && zone !== 'all' && s.zoneId !== zone) return false
    if (status && status !== 'all' && s.status !== status) return false
    if (!query) return true
    const u = (state.data.users ?? []).find((x) => x.id === s.userId)
    if ([s.id, s.orderRef, s.waybill, u?.name?.ar, u?.name?.en].some((v) => v && norm(v).includes(query))) return true
    return qd.length >= 3 && digits(s.waybill).includes(qd)
  })
}

/* ------------------------------------------------------------------ tracking */

/**
 * Tracking steps with their state for the timeline: done (has `at`, not pending) · current (the first pending one:
 * `clock` icon) · future (the rest). SH-90377 → 4 done, «محاولة ثانية» current (by today 8:00 pm), «وصلت» future.
 */
export function trackingSteps(s) {
  let current = false
  return (s?.tracking ?? []).map((st) => {
    if (st.at && !st.pending) return { ...st, state: 'done' }
    if (!current) {
      current = true
      return { ...st, state: 'current' }
    }
    return { ...st, state: 'future' }
  })
}

/* ------------------------------------------------------------------ zones and fees */

/** VAT-inclusive fee → { gross, net, vat } in halalas (2500 → 2174 + 326; 2200 → 1913 + 287; null stays null). */
export function feeSplit(halalas) {
  if (halalas == null) return null
  return { gross: halalas, net: netFromGross(halalas), vat: vatFromGross(halalas) }
}

export const FEE_KEYS = ['sameDay', 'nextDay']

/** «شامل الضريبة: 19.13 + 2.87 ضريبة» / "Incl. VAT: SAR 19.13 + 2.87 VAT" for a VAT-inclusive fee (null → null). */
export function feeSplitText(halalas) {
  const s = feeSplit(halalas)
  if (!s) return null
  const n = formatAmount(s.net)
  const v = formatAmount(s.vat)
  return { ar: `شامل الضريبة: ${n} + ${v} ضريبة`, en: `Incl. VAT: SAR ${n} + ${v} VAT` }
}

/**
 * The fees a zone charges on a day (ISO): the stored fees, with a scheduled change (pendingFees.from ≤ day) applied,
 * or an older fee from feeHistory (ZN-04 next day 30 until 14 Jumada II).
 */
export function zoneFeesOn(zone, day = DEMO_TODAY) {
  if (!zone) return null
  let fees = { ...zone.fees }
  const p = zone.pendingFees
  if (p?.from && day >= p.from) for (const k of FEE_KEYS) if (k in p) fees[k] = p[k]
  const past = (zone.feeHistory ?? []).filter((h) => h.until && day <= h.until).sort((a, b) => a.until.localeCompare(b.until))[0]
  if (past) for (const k of FEE_KEYS) if (k in past) fees[k] = past[k]
  return fees
}

/**
 * The fees a zone is heading to: today's fees with a scheduled change applied whatever its date (pendingFees), plus
 * that change's `from` (null when nothing is scheduled). The Edit zone «ما تغيّر» check compares with this (M1).
 */
export function zoneTargetFees(zone) {
  if (!zone) return null
  const fees = zoneFeesOn(zone)
  const p = zone.pendingFees
  if (p) for (const k of FEE_KEYS) if (k in p) fees[k] = p[k]
  return { ...fees, from: p?.from ?? null }
}

/** True when the edited fees + date are exactly the change already scheduled (nothing new to save). */
export function isPendingRepeat(zone, next, appliesFrom) {
  if (!zone?.pendingFees) return false
  const target = zoneTargetFees(zone)
  return target.from === appliesFrom && FEE_KEYS.every((k) => !(k in (next ?? {})) || (next[k] ?? null) === (target[k] ?? null))
}

/** Fee changes between the zone's current fees and the edited ones → [{ key, from, to }] (unchanged left out). */
export function zoneFeeDiff(zone, next) {
  const now = zoneFeesOn(zone)
  return FEE_KEYS.filter((k) => k in (next ?? {}) && (next[k] ?? null) !== (now?.[k] ?? null)).map((k) => ({ key: k, from: now?.[k] ?? null, to: next[k] ?? null }))
}

/** The fee change Figma draws (C 1019:3328 → 1019:3747 → audit «اليوم 9:12 ص»). */
export const DRAWN_FEE_CHANGE = { zoneId: 'ZN-01', key: 'sameDay', from: 2500, to: 2200, appliesFrom: '2026-12-24', auditId: 'AU-20931', at: '2026-12-17T09:12:00+03:00' }

/** True only for exactly Riyadh same day 25 → 22 from 15 Rajab 1448 (24 Dec 2026): use DRAWN_FEE_CHANGE's id and time. */
export function isDrawnFeeChange(zone, next, appliesFrom) {
  const d = zoneFeeDiff(zone, next)
  const c = DRAWN_FEE_CHANGE
  return zone?.id === c.zoneId && appliesFrom === c.appliesFrom && d.length === 1 && d[0].key === c.key && d[0].from === c.from && d[0].to === c.to
}

/**
 * A fee typed in riyals → halalas. '' → null (no fee: «اتركه فاضي لو ما فيه»); invalid → NaN. Valid = whole riyals or
 * .50, more than 0 and at most 200 («اكتب رسوم صحيحة»).
 */
export function parseFee(input) {
  const v = String(input ?? '').trim().replace(/[٠-٩]/g, (c) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)))
  if (!v || v === '—') return null
  if (!/^\d+(\.\d{1,2})?$/.test(v)) return NaN
  const h = Math.round(Number(v) * 100)
  if (h <= 0 || h > 20000 || h % 50 !== 0) return NaN
  return h
}

/** Next zone id: ZN-05 with the seed. */
export const nextZoneId = (state) => nextId('ZN', state.data.zones ?? [])

/**
 * Cities a New zone can take (Wave 9 lead decision 8): Settings › Cities is the source — the cities open to patients
 * (`live`) and not already in a zone (Hail is closed → not offered). Before the cities slice: the Wave 8 settings list.
 */
export function zoneCityOptions(state) {
  const used = new Set((state.data.zones ?? []).flatMap((z) => z.cities ?? []))
  const list = state.data.cities ? state.data.cities.filter((c) => c.live).map((c) => c.key) : (state.data.shippingSettings?.cityOptions ?? [])
  return list.filter((c) => !used.has(c))
}

/* ------------------------------------------------------------------ settings */

/** Same-day cut-off options: 12:00 pm … 4:00 pm in half hours. */
export const CUTOFF_OPTIONS = ['12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00']
export const DELIVERY_DAYS = ['satThu', 'everyDay', 'sunThu']
export const CARRIER_RULES = ['cheapest', 'fastest', 'fixed']
export const SETTINGS_KEYS = ['sameDayCutoff', 'deliveryDays', 'autoWaybill', 'trackingLink', 'carrierRule']

export const shippingSettings = (state) => state.data.shippingSettings ?? null

/** What a settings save changes → [{ key, from, to }] (Save disabled while empty; the confirm sentence is built from it). */
export function settingsDiff(before, after) {
  return SETTINGS_KEYS.filter((k) => after && k in after && after[k] !== before?.[k]).map((k) => ({ key: k, from: before?.[k], to: after[k] }))
}

/** The Last change card: the audit entry settings.lastChangeId points to (the newest shipping-settings change). */
export const lastSettingsChange = (state) => (state.data.audit ?? []).find((a) => a.id === state.data.shippingSettings?.lastChangeId) ?? null

/** The OTO connection (Settings side card): integrations row `oto` (connected, last sync today 9:41 am). */
export const otoIntegration = (state) => (state.data.integrations ?? []).find((i) => i.key === 'oto') ?? null

/* ================================================================== actions (Wave 8 builder A)
 * Every action has a draft form apply…(draft, args) (unit-tested) and a store form through the single write() (run()).
 * Role guards (roles.js): shipping.notify · shipping.ticket · shipping.handle (print) · shipping.settings · zone.edit ·
 * zone.new; export = every role that opens Shipping. Sensitive changes (zone fees, new zone, settings) write their audit
 * entry inside the same write(); notify / ticket / print go to the demo log (and the Send log / the ticket).
 */

const ROLE_OPENS_SHIPPING = ['super', 'operations', 'financeManager', 'auditor']
/** Every role that opens Shipping may export (the auditor exports only). */
export const canExportShipping = (role) => ROLE_OPENS_SHIPPING.includes(role)

const actor = (draft, action) => {
  const who = currentUser(draft)
  return who && can(who.role, action) ? who : null
}
const findShipment = (draft, id) => (draft.data.shipments ?? []).find((s) => s.id === id) ?? null
const findZone = (draft, id) => (draft.data.zones ?? []).find((z) => z.id === id) ?? null
const userOf = (state, id) => (state.data.users ?? []).find((u) => u.id === id) ?? null

/* ------------------------------------------------------------------ clock / day words (domain copy) */

/** '14:00' → { ar: '2:00 م', en: '2:00 pm' } (12:00 → «12:00 م»; '24:00' / '00:00' → «12:00 ص»). */
export function clockLabel(hhmm) {
  const [h, m] = String(hhmm ?? '').split(':').map(Number)
  if (!Number.isFinite(h)) return { ar: '', en: '' }
  const hh = h % 24
  const pm = hh >= 12
  const h12 = hh % 12 === 0 ? 12 : hh % 12
  const t = `${h12}:${String(m || 0).padStart(2, '0')}`
  return { ar: `${t} ${pm ? 'م' : 'ص'}`, en: `${t} ${pm ? 'pm' : 'am'}` }
}

/** The Riyadh clock of an ISO time → '14:00'. */
export const riyadhClock = (iso) => new Date(Date.parse(iso) + 3 * 3600000).toISOString().slice(11, 16)

/* ------------------------------------------------------------------ channels (Send-to-user order) */

export const NOTIFY_ORDER = ['sms', 'whatsapp', 'email', 'app']
const CHANNEL_WORD = {
  sms: { ar: 'نصية', en: 'SMS' },
  whatsapp: { ar: 'واتساب', en: 'WhatsApp' },
  email: { ar: 'الإيميل', en: 'email' },
  app: { ar: 'إشعار التطبيق', en: 'app notification' },
}
/** «نصية وواتساب وإشعار التطبيق» / "SMS, WhatsApp and app notification" (the Notified toast, the «آخر رسالة» row). */
export function channelList(keys = []) {
  const list = NOTIFY_ORDER.filter((k) => keys.includes(k)).map((k) => CHANNEL_WORD[k])
  const ar = list.map((w, i) => (i === 0 ? w.ar : `و${w.ar}`)).join(' ')
  const en = list.length <= 1 ? (list[0]?.en ?? '') : `${list.slice(0, -1).map((w) => w.en).join(', ')} and ${list.at(-1).en}`
  return { ar, en: en ? en.charAt(0).toUpperCase() + en.slice(1) : '' }
}

/* ------------------------------------------------------------------ notify the patient (C 1019:3027 → toast 1019:3917) */

/**
 * Late reasons as sentence parts (keyed by the seeded reason's English label): what OTO says, and whether the patient
 * can fix it with a link (address). Unknown reasons fall back to the label itself.
 */
export const LATE_REASONS = {
  'Address incomplete · building no.': { ar: 'العنوان ناقص رقم المبنى', en: 'the address is missing the building number', fix: 'building' },
  'Carrier backlog': { ar: 'فيه ضغط عند شركة الشحن', en: 'the carrier has a backlog' },
  'No one to receive it': { ar: 'ما كان فيه أحد يستلمها', en: 'no one was there to receive it' },
}
export function lateReason(s) {
  const r = s?.late?.reason
  if (!r) return null
  const known = LATE_REASONS[r.en]
  if (known) return known
  return { ar: r.ar, en: String(r.en ?? '').toLowerCase() }
}

/** The patient's address-fix link (the drawn one for SH-90377, a short fictional code for the others). */
export const addressLink = (s) => (s?.id === 'SH-90377' ? 'nabdi.sa/a/9F2' : `nabdi.sa/a/${String(s?.id ?? '').slice(-3)}`)

const firstName = (name) => String(name ?? '').trim().split(/\s+/)[0] ?? ''

/**
 * The default message (C 1019:3027, word for word for SH-90377 with the seed's pharmacy name): «هلا ريما، طلبك من
 * صيدلية دار الدواء تأخر يوم لأن العنوان ناقص رقم المبنى. أرسلي رقم المبنى هنا: nabdi.sa/a/9F2». Arabic follows the
 * patient's stored gender (أرسلي / أرسل; unknown → «أرسلوا»). Reasons without an address fix end with «بنبلّغك أول ما
 * يطلع مع المندوب.» → { ar, en }.
 */
export function notifyText(state, s, now = DEMO_NOW) {
  if (!s) return { ar: '', en: '' }
  const u = userOf(state, s.userId)
  const g = userGender(u)
  const days = lateDays(s, now) ?? 0
  const reason = lateReason(s) ?? { ar: '', en: '' }
  const lateAr = days === 0 ? 'تأخر' : days === 1 ? 'تأخر يوم' : days === 2 ? 'تأخر يومين' : `تأخر ${days} ${days <= 10 ? 'أيام' : 'يوم'}`
  const lateEn = days === 0 ? 'is late' : days === 1 ? 'is a day late' : `is ${days} days late`
  const send = g === 'f' ? 'أرسلي' : g === 'm' ? 'أرسل' : 'أرسلوا'
  const tailAr = reason.fix ? `${send} رقم المبنى هنا: ${addressLink(s)}` : 'بنبلّغك أول ما يطلع مع المندوب.'
  const tailEn = reason.fix ? `Send it here: ${addressLink(s)}` : 'We’ll tell you as soon as it’s out for delivery.'
  const because = (txt) => (txt ? ` لأن ${txt}` : '')
  return {
    ar: `هلا ${firstName(u?.name?.ar)}، طلبك من ${s.from?.ar ?? ''} ${lateAr}${because(reason.ar)}. ${tailAr}`,
    en: `Hi ${firstName(u?.name?.en)}, your ${s.from?.en ?? ''} order ${lateEn}${reason.en ? ` because ${reason.en}` : ''}. ${tailEn}`,
  }
}

/** Validation → null | 'text' | 'channels' (never app-only: SMS or WhatsApp always on). */
export function notifyError({ text, channels = [] }) {
  if (!String(text ?? '').trim()) return 'text'
  if (!channels.some((c) => c === 'sms' || c === 'whatsapp')) return 'channels'
  return null
}

/** Send-log ids for these sends: after the drawn resend id MS-7731955, which stays free for Notifications' resend. */
const NOTIFY_FIRST_MSG = 7731956
const nextMsgId = (draft) => nextId('MS', draft.data.messages ?? [], { start: NOTIFY_FIRST_MSG })

/**
 * Notify the patient (role shipping.notify): one Send-log row per channel (status sending, linked to the shipment),
 * `late.patientNotified` and `lastMessage` updated (re-notify allowed, WAVE8_MAP §14.19). No audit (not in §6b).
 * args = { shipmentId, channels, text ({ar,en} or the edited string) }. → { shipmentId, userId, channels, ids } | null.
 */
export function applyNotifyPatient(draft, { shipmentId, channels = [], text } = {}) {
  const who = actor(draft, 'shipping.notify')
  const s = findShipment(draft, shipmentId)
  if (!who || !s) return null
  const body = typeof text === 'string' ? { ar: text.trim(), en: text.trim() } : text
  const sendBy = NOTIFY_ORDER.filter((c) => channels.includes(c))
  if (notifyError({ text: body?.ar || body?.en, channels: sendBy })) return null
  const u = userOf(draft, s.userId)
  const p = u ? profileOf(u) : null
  draft.data.messages ??= []
  const ids = []
  for (const channel of sendBy) {
    const id = nextMsgId(draft)
    ids.push(id)
    draft.data.messages.unshift({
      id,
      recipient: u?.name ?? { ar: '', en: '' },
      userId: s.userId,
      contact: channel === 'email' ? (p?.email ?? '') : channel === 'app' ? '' : (u?.mobile ?? ''),
      templateId: null,
      message: { ar: 'تأخر الشحنة', en: 'Shipment delayed' },
      at: DEMO_NOW,
      status: 'sending',
      channel,
      by: who.id,
      shipmentId: s.id,
      appLanguage: p?.language ?? 'ar',
      text: body,
    })
  }
  if (s.late) s.late.patientNotified = true
  s.lastMessage = { at: DEMO_NOW, channels: sendBy, kind: 'late', messageIds: ids }
  logEvent(draft, { type: 'shipmentNotify', shipmentId: s.id, userId: s.userId, channels: sendBy, ids })
  return { shipmentId: s.id, userId: s.userId, channels: sendBy, ids }
}

/* ------------------------------------------------------------------ open a ticket (C 1019:3211 → toast 1019:3939) */

/** The drawn note (C 1019:3211) for SH-90377; other shipments start from a short line built from their state. */
export function ticketNote(state, s, now = DEMO_NOW) {
  if (!s) return { ar: '', en: '' }
  if (s.id === 'SH-90377') return { ar: 'تأخر يوم والمريضة ردّت على الرسالة. تابعوا مع أرامكس.', en: 'A day late and the patient replied. Follow up with Aramex.' }
  const carrier = CARRIER_NAME[s.carrier] ?? { ar: s.carrier, en: s.carrier }
  const days = lateDays(s, now)
  if (days == null) return { ar: `نتابع الشحنة ${s.id} مع ${carrier.ar}.`, en: `Follow up shipment ${s.id} with ${carrier.en}.` }
  const lateAr = days === 0 ? 'متأخرة اليوم' : days === 1 ? 'متأخرة يوم' : days === 2 ? 'متأخرة يومين' : `متأخرة ${days} أيام`
  const lateEn = days === 0 ? 'Late today' : days === 1 ? 'A day late' : `${days} days late`
  return { ar: `${lateAr}. تابعوا مع ${carrier.ar}.`, en: `${lateEn}. Follow up with ${carrier.en}.` }
}
export const CARRIER_NAME = {
  smsa: { ar: 'سمسا', en: 'SMSA' },
  redbox: { ar: 'ريدبوكس', en: 'Redbox' },
  aramex: { ar: 'أرامكس', en: 'Aramex' },
  jnt: { ar: 'جي آند تي', en: 'J&T' },
  spl: { ar: 'سبل', en: 'SPL' },
}

/** The ticket subject from the shipment: «تأخر الشحنة SH-90377» / "Shipment SH-90377 delayed" (else a follow-up). */
export const shipmentTicketSubject = (s) =>
  isLate(s) ? { ar: `تأخر الشحنة ${s.id}`, en: `Shipment ${s.id} delayed` } : { ar: `متابعة الشحنة ${s.id}`, en: `Follow up shipment ${s.id}` }

/**
 * Open a ticket for a shipment (role shipping.ticket; tickets.js applyNewTicket also needs ticket.handle): class
 * (default shipping), the owner team's admin (teamOwnerId), the note as the description, linked { shipmentId, source:
 * 'shipping' }. The shipment keeps its ticket ids. → { id, team, ownerId } | null.
 */
export function applyShipmentTicket(draft, { shipmentId, category = 'shipping', team, note } = {}) {
  if (!actor(draft, 'shipping.ticket')) return null
  const s = findShipment(draft, shipmentId)
  if (!s || !String(note ?? '').trim()) return null
  const owningTeam = team ?? TEAM_OF_CATEGORY[category] ?? 'operations'
  const ownerId = teamOwnerId(draft, owningTeam)
  if (!ownerId) return null
  const res = applyNewTicket(draft, {
    userId: s.userId,
    category,
    ownerId,
    description: note,
    links: { shipmentId: s.id, orderRef: s.orderRef, source: 'shipping' },
    subject: shipmentTicketSubject(s),
  })
  if (!res) return null
  s.ticketIds = [...(s.ticketIds ?? []), res.id]
  return { id: res.id, team: owningTeam, ownerId }
}

/* ------------------------------------------------------------------ print the waybill (toast 1019:4027) */

/** Print (role shipping.handle): no file, a demo-log entry only (as drawn). → { shipmentId, waybill } | null. */
export function applyPrintWaybill(draft, { shipmentId } = {}) {
  if (!actor(draft, 'shipping.handle')) return null
  const s = findShipment(draft, shipmentId)
  if (!s?.waybill) return null
  logEvent(draft, { type: 'waybillPrint', shipmentId: s.id, waybill: s.waybill })
  return { shipmentId: s.id, waybill: s.waybill }
}

/* ------------------------------------------------------------------ zone fees (C 1019:3328 → 1019:3747 → toast 1019:3961) */

const FEE_WORD = { sameDay: { ar: 'نفس اليوم', en: 'Same day' }, nextDay: { ar: 'اليوم الثاني', en: 'Next day' } }
const feeText = (h, locale) => (h == null ? '—' : formatMoney(h, locale, { decimals: 'auto' }))
/** «نفس اليوم 22 ر.س شامل الضريبة (19.13 + 2.87)» / "Same day SAR 22 incl. VAT (19.13 + 2.87)"; no fee → «… —». */
function feeWithSplit(word, h, locale) {
  const s = feeSplit(h)
  if (!s) return `${word} ${feeText(h, locale)}`
  const parts = `(${formatAmount(s.net)} + ${formatAmount(s.vat)})`
  return locale === 'ar' ? `${word} ${feeText(h, 'ar')} شامل الضريبة ${parts}` : `${word} ${feeText(h, 'en')} incl. VAT ${parts}`
}

/** Earliest «يطبّق من» / «يبدأ من»: tomorrow (fee changes and new zones never touch today's orders). */
export const minFeeDate = () => addDays(DEMO_TODAY, 1)

/**
 * The confirm sentence from the diff (C 1019:3747): «نفس اليوم من 25 إلى 22 ر.س» / "Same day from SAR 25 to SAR 22";
 * both fees joined «، واليوم الثاني من 20 إلى 18 ر.س» / "; next day from SAR 20 to SAR 18". → { ar, en }.
 */
export function feeChangeSentence(diff = []) {
  const part = (d, locale, i) => {
    const w = FEE_WORD[d.key][locale]
    if (locale === 'ar') {
      const word = i === 0 ? w : `و${w}`
      if (d.from == null) return `${word} صار ${feeText(d.to, 'ar')}`
      if (d.to == null) return `${word} وقفناه (كان ${feeText(d.from, 'ar')})`
      return `${word} من ${formatAmount(d.from, { decimals: 'auto' })} إلى ${feeText(d.to, 'ar')}`
    }
    const word = i === 0 ? w : w.toLowerCase()
    if (d.from == null) return `${word} is now ${feeText(d.to, 'en')}`
    if (d.to == null) return `${word} stopped (was ${feeText(d.from, 'en')})`
    return `${word} from ${feeText(d.from, 'en')} to ${feeText(d.to, 'en')}`
  }
  return { ar: diff.map((d, i) => part(d, 'ar', i)).join('، '), en: diff.map((d, i) => part(d, 'en', i)).join('; ') }
}

/** Edit zone validation → { sameDay?, nextDay?, appliesFrom?, unchanged? } (fees in halalas; NaN = invalid). */
export function zoneFeeErrors(zone, { sameDay, nextDay, appliesFrom } = {}) {
  const e = {}
  if (Number.isNaN(sameDay)) e.sameDay = 'fee'
  if (Number.isNaN(nextDay) || nextDay == null) e.nextDay = 'fee'
  if (!appliesFrom || appliesFrom < minFeeDate()) e.appliesFrom = 'date'
  if (!e.sameDay && !e.nextDay && (!zoneFeeDiff(zone, { sameDay, nextDay }).length || isPendingRepeat(zone, { sameDay, nextDay }, appliesFrom))) e.unchanged = true
  return e
}

/**
 * Schedule a zone's new fees (role zone.edit): `pendingFees { …changed, from, auditId }` (the stored fees stay until
 * that date, zoneFeesOn), audit area shipping / zone.fee with before / after per fee — AU-20931 at today 9:12 am only
 * for exactly the drawn change (isDrawnFeeChange), else the next AU id now. → { zoneId, auditId, appliesFrom, diff } | null.
 */
export function applyZoneFees(draft, { zoneId, sameDay, nextDay, appliesFrom } = {}) {
  if (!actor(draft, 'zone.edit')) return null
  const z = findZone(draft, zoneId)
  if (!z) return null
  const next = { sameDay: sameDay ?? null, nextDay }
  if (Object.keys(zoneFeeErrors(z, { ...next, appliesFrom })).length) return null
  const diff = zoneFeeDiff(z, next)
  const drawn = isDrawnFeeChange(z, next, appliesFrom)
  const sentence = feeChangeSentence(diff)
  const pick = (key) => Object.fromEntries(diff.map((d) => [d.key, key === 'from' ? d.from : d.to]))
  // Each fee with its VAT-inclusive split: «نفس اليوم 22 ر.س شامل الضريبة (19.13 + 2.87)» (§12.2, lead decision 6).
  const fmt = (vals, locale) => diff.map((d) => feeWithSplit(FEE_WORD[d.key][locale], vals[d.key], locale)).join(' · ')
  const entry = addAudit(draft, {
    ...(drawn ? { id: DRAWN_FEE_CHANGE.auditId, at: DRAWN_FEE_CHANGE.at } : {}),
    area: 'shipping',
    section: 'shipping',
    kind: 'fee', // Audit log type «رسوم» / Fee (A 46:5700, WAVE9_MAP §14.7)
    action: 'zone.fee',
    change: { ar: `رسوم ${z.name.ar}: ${sentence.ar}`, en: `${z.name.en} fees: ${sentence.en}` },
    target: { type: 'zone', id: z.id, name: z.name },
    before: { ar: fmt(pick('from'), 'ar'), en: fmt(pick('from'), 'en') },
    after: { ar: fmt(pick('to'), 'ar'), en: fmt(pick('to'), 'en') },
    changes: diff.map((d) => ({ ...d, fromSplit: feeSplit(d.from), toSplit: feeSplit(d.to) })),
    appliesFrom,
    appliesTo: { ar: 'الطلبات الجديدة بس', en: 'New orders only' },
    reason: null,
    href: '/shipping?tab=zones',
  })
  z.pendingFees = { ...pick('to'), from: appliesFrom, auditId: entry.id }
  logEvent(draft, { type: 'zoneFees', zoneId: z.id, appliesFrom, auditId: entry.id })
  return { zoneId: z.id, auditId: entry.id, appliesFrom, diff }
}

/* ------------------------------------------------------------------ new zone (C 1019:3586 → toast 1019:3983) */

/** The open cities' names (Settings › Cities, as messages data.city.*) and their region, for a new zone's AR + EN name. */
const OPEN_CITY = {
  abha: { ar: 'أبها', en: 'Abha', region: 'asir' },
  khamis: { ar: 'خميس مشيط', en: 'Khamis Mushait', region: 'asir' },
  buraydah: { ar: 'بريدة', en: 'Buraydah', region: 'qassim' },
  unaizah: { ar: 'عنيزة', en: 'Unaizah', region: 'qassim' },
  arrass: { ar: 'الرس', en: 'Ar Rass', region: 'qassim' },
  hail: { ar: 'حائل', en: 'Hail', region: 'hail' },
  tabuk: { ar: 'تبوك', en: 'Tabuk', region: 'tabuk' },
  jazan: { ar: 'جازان', en: 'Jazan', region: 'jazan' },
  najran: { ar: 'نجران', en: 'Najran', region: 'najran' },
}
const REGION = {
  asir: { ar: 'عسير', en: 'Asir' },
  qassim: { ar: 'القصيم', en: 'Qassim' },
  hail: { ar: 'حائل', en: 'Hail' },
  tabuk: { ar: 'تبوك', en: 'Tabuk' },
  jazan: { ar: 'جازان', en: 'Jazan' },
  najran: { ar: 'نجران', en: 'Najran' },
}
const normName = (s) => String(s ?? '').trim().toLowerCase().replace(/^ال/, '').replace(/[\s،,]+/g, ' ')

/**
 * A new zone's { ar, en } name from the one typed name (the dialog has one field, as drawn): the selected cities'
 * region («القصيم» / "Qassim") or the cities' own names joined («بريدة، عنيزة» / "Buraydah, Unaizah") get the other
 * language too; any other name is stored as typed in both (demo limitation).
 */
export function newZoneNames(name, cities = []) {
  const label = String(name ?? '').trim()
  const known = cities.map((c) => OPEN_CITY[c]).filter(Boolean)
  const regions = [...new Set(known.map((c) => c.region))]
  if (regions.length === 1) {
    const r = REGION[regions[0]]
    if (normName(label) === normName(r.ar) || normName(label) === normName(r.en)) return { ...r }
  }
  if (known.length && known.length === cities.length) {
    const joined = { ar: known.map((c) => c.ar).join('، '), en: known.map((c) => c.en).join(', ') }
    if (normName(label) === normName(joined.ar) || normName(label) === normName(joined.en)) return joined
  }
  return { ar: label, en: label }
}

/** New zone validation → { name?, cities?, sameDay?, nextDay?, startsAt? }. */
export function newZoneErrors(state, { name, cities = [], sameDay, nextDay, startsAt } = {}) {
  const e = {}
  if (!String(name ?? '').trim()) e.name = 'required'
  const open = zoneCityOptions(state)
  if (!cities.length || cities.some((c) => !open.includes(c))) e.cities = 'required'
  if (Number.isNaN(sameDay)) e.sameDay = 'fee'
  if (Number.isNaN(nextDay) || nextDay == null) e.nextDay = 'fee'
  if (!startsAt || startsAt < minFeeDate()) e.startsAt = 'date'
  return e
}

/**
 * Add a zone (role zone.new): next id (ZN-05), cities taken off the open list, fees VAT-inclusive (same day null =
 * «اليوم الثاني بس»), status scheduled until startsAt («تبدأ 15 رجب»), 0 orders. Audit shipping / zone.add.
 * → { id, name, startsAt, auditId } | null.
 */
export function applyNewZone(draft, { name, cities = [], sameDay = null, nextDay, startsAt } = {}) {
  if (!actor(draft, 'zone.new')) return null
  if (Object.keys(newZoneErrors(draft, { name, cities, sameDay, nextDay, startsAt })).length) return null
  const id = nextZoneId(draft)
  const label = String(name).trim()
  const nextDayOnly = sameDay == null
  const cutoff = nextDayOnly ? null : (draft.data.shippingSettings?.sameDayCutoff ?? '14:00')
  const zone = {
    id,
    name: newZoneNames(label, cities),
    cities: [...cities],
    cutoff,
    nextDayOnly,
    fees: { sameDay: nextDayOnly ? null : sameDay, nextDay },
    status: startsAt > DEMO_TODAY ? 'scheduled' : 'active',
    startsAt,
    ordersThisMonth: 0,
    pendingFees: null,
  }
  draft.data.zones.push(zone)
  const fees = (locale) =>
    [!nextDayOnly && feeWithSplit(FEE_WORD.sameDay[locale], sameDay, locale), feeWithSplit(FEE_WORD.nextDay[locale], nextDay, locale)].filter(Boolean).join(' · ')
  const entry = addAudit(draft, {
    area: 'shipping',
    section: 'shipping',
    kind: 'rule',
    action: 'zone.add',
    change: { ar: `أضفنا منطقة ${zone.name.ar}`, en: `Added the ${zone.name.en} zone` },
    target: { type: 'zone', id, name: zone.name },
    before: null,
    after: { ar: fees('ar'), en: fees('en') },
    appliesFrom: startsAt,
    appliesTo: { ar: 'الطلبات الجديدة بس', en: 'New orders only' },
    reason: null,
    href: '/shipping?tab=zones',
  })
  logEvent(draft, { type: 'zoneAdd', zoneId: id, auditId: entry.id })
  return { id, name: zone.name, startsAt, auditId: entry.id }
}

/** A zone's status for the Badge: { key: 'active' | 'scheduled', from? }. */
export const zoneStatus = (z) => (z?.status === 'scheduled' && z.startsAt > DEMO_TODAY ? { key: 'scheduled', from: z.startsAt } : { key: 'active' })

/* ------------------------------------------------------------------ settings (C 1019:3805 → toast 1019:4005) */

const DAYS_TEXT = {
  satThu: { ar: 'السبت إلى الخميس', en: 'Saturday to Thursday' },
  everyDay: { ar: 'كل أيام الأسبوع', en: 'every day' },
  sunThu: { ar: 'الأحد إلى الخميس', en: 'Sunday to Thursday' },
}
const RULE_TEXT = {
  cheapest: { ar: 'الأرخص اللي يوصل في الوقت', en: 'Cheapest that arrives on time' },
  fastest: { ar: 'الأسرع دايم', en: 'Always the fastest' },
  fixed: { ar: 'شركة ثابتة لكل منطقة', en: 'A fixed carrier per zone' },
}
const SWITCH_TEXT = {
  autoWaybill: { ar: 'تطلع البوليصة تلقائي', en: 'Create the waybill automatically' },
  trackingLink: { ar: 'أرسل رابط التتبع للمريض', en: 'Send the tracking link to the patient' },
}

/** One settings change as words → { ar, en } («آخر وقت لنفس اليوم يصير 2:00 م», «طفّيت «تطلع البوليصة تلقائي»»…). */
function settingWords({ key, to }) {
  if (key === 'sameDayCutoff') {
    const c = clockLabel(to)
    return { ar: `آخر وقت لنفس اليوم يصير ${c.ar}`, en: `same-day cut-off becomes ${c.en}` }
  }
  if (key === 'deliveryDays') return { ar: `أيام التوصيل تصير ${DAYS_TEXT[to]?.ar ?? to}`, en: `delivery days become ${DAYS_TEXT[to]?.en ?? to}` }
  if (key === 'carrierRule') return { ar: `اختيار شركة الشحن يصير «${RULE_TEXT[to]?.ar ?? to}»`, en: `carrier choice becomes “${RULE_TEXT[to]?.en ?? to}”` }
  const s = SWITCH_TEXT[key]
  return to ? { ar: `شغّلت «${s.ar}»`, en: `you turned on “${s.en}”` } : { ar: `طفّيت «${s.ar}»`, en: `you turned off “${s.en}”` }
}

/** The Save settings sentence from the diff → { ar, en } (C 1019:3805 «آخر وقت لنفس اليوم يصير 2:00 م»). */
export function settingsSentence(diff = []) {
  const parts = diff.map(settingWords)
  const en = parts.map((p) => p.en).join('; ')
  return { ar: parts.map((p) => p.ar).join('، و'), en: en ? en.charAt(0).toUpperCase() + en.slice(1) : '' }
}

/**
 * The audit «التغيير» for a settings save, neutral we-form like Noof's (seeded AU-20812 «آخر وقت من 1:00 م إلى 2:00 م»):
 * «آخر وقت من … إلى …» · «أيام التوصيل من … إلى …» · «طفّينا / شغّلنا «…»» · «اختيار شركة الشحن صار «…»». The
 * second-person settingsSentence stays for the confirm dialog only. → { ar, en }.
 */
export function settingsAuditChange(diff = []) {
  const words = ({ key, from, to }) => {
    if (key === 'sameDayCutoff') {
      const a = clockLabel(from)
      const b = clockLabel(to)
      return { ar: `آخر وقت من ${a.ar} إلى ${b.ar}`, en: `cut-off from ${a.en} to ${b.en}` }
    }
    if (key === 'deliveryDays') {
      const a = DAYS_TEXT[from] ?? { ar: from, en: from }
      const b = DAYS_TEXT[to] ?? { ar: to, en: to }
      return { ar: `أيام التوصيل من ${a.ar} إلى ${b.ar}`, en: `delivery days from ${a.en} to ${b.en}` }
    }
    if (key === 'carrierRule') return { ar: `اختيار شركة الشحن صار «${RULE_TEXT[to]?.ar ?? to}»`, en: `carrier choice is now “${RULE_TEXT[to]?.en ?? to}”` }
    const s = SWITCH_TEXT[key]
    return to ? { ar: `شغّلنا «${s.ar}»`, en: `turned on “${s.en}”` } : { ar: `طفّينا «${s.ar}»`, en: `turned off “${s.en}”` }
  }
  const parts = diff.map(words)
  const en = parts.map((p) => p.en).join('; ')
  return { ar: parts.map((p) => p.ar).join('، و'), en: en ? en.charAt(0).toUpperCase() + en.slice(1) : '' }
}

/** Settings changes apply to orders from tomorrow (9 Rajab). */
export const settingsAppliesFrom = () => addDays(DEMO_TODAY, 1)

const settingValue = (key, v) => {
  if (key === 'sameDayCutoff') return clockLabel(v)
  if (key === 'deliveryDays') return DAYS_TEXT[v] ?? { ar: v, en: v }
  if (key === 'carrierRule') return RULE_TEXT[v] ?? { ar: v, en: v }
  return v ? { ar: 'شغّال', en: 'On' } : { ar: 'طافي', en: 'Off' }
}

/**
 * Save the shipping settings (role shipping.settings): only a real change (Save disabled while the diff is empty),
 * audit shipping / shipping.settings (applies from tomorrow, new orders only); settings.lastChangeId → the entry
 * (the «آخر تغيير» card). next: the edited SETTINGS_KEYS. → { auditId, appliesFrom, diff } | null.
 */
export function applyShippingSettings(draft, { next } = {}) {
  if (!actor(draft, 'shipping.settings')) return null
  const st = draft.data.shippingSettings
  if (!st) return null
  const clean = Object.fromEntries(SETTINGS_KEYS.filter((k) => next && k in next).map((k) => [k, next[k]]))
  if (clean.sameDayCutoff && !CUTOFF_OPTIONS.includes(clean.sameDayCutoff)) return null
  if (clean.deliveryDays && !DELIVERY_DAYS.includes(clean.deliveryDays)) return null
  if (clean.carrierRule && !CARRIER_RULES.includes(clean.carrierRule)) return null
  const diff = settingsDiff(st, clean)
  if (!diff.length) return null
  const joinVals = (side, locale) => diff.map((d) => settingValue(d.key, d[side])[locale]).join(' · ')
  const appliesFrom = settingsAppliesFrom()
  const entry = addAudit(draft, {
    area: 'shipping',
    section: 'shipping',
    kind: 'rule',
    action: 'shipping.settings',
    change: settingsAuditChange(diff),
    target: { type: 'settings', id: 'shipping-settings', name: { ar: 'إعدادات الشحن', en: 'Shipping settings' } },
    before: { ar: joinVals('from', 'ar'), en: joinVals('from', 'en') },
    after: { ar: joinVals('to', 'ar'), en: joinVals('to', 'en') },
    changes: diff,
    appliesFrom,
    appliesTo: { ar: 'الطلبات الجديدة بس', en: 'New orders only' },
    reason: null,
    href: '/shipping?tab=settings',
  })
  for (const d of diff) st[d.key] = d.to
  st.lastChangeId = entry.id
  logEvent(draft, { type: 'shippingSettings', keys: diff.map((d) => d.key), auditId: entry.id })
  return { auditId: entry.id, appliesFrom, diff }
}

/* ------------------------------------------------------------------ export (Shipments / Late) */

/** «shipments-1448-07-08.xlsx» / «shipments-late-1448-07-08.xlsx». */
export function shippingExportFileName(tab, hijri) {
  const p = (n) => String(n).padStart(2, '0')
  return `shipments${tab === 'late' ? '-late' : ''}-${hijri.year}-${p(hijri.month)}-${p(hijri.day)}.xlsx`
}

/**
 * Export rows (privacy, WAVE8_MAP §15): id · order · waybill · carrier · zone · speed · status · due · late reason —
 * never the patient's name, mobile or address.
 */
export const shippingExportRows = (rows = []) =>
  rows.map((s) => ({ id: s.id, order: s.orderRef, waybill: s.waybill ?? '', carrier: s.carrier, zoneId: s.zoneId, city: s.city, speed: s.speed, status: s.status, dueAt: s.dueAt, reason: s.late?.reason ?? null }))

/** Log the export (audit area shipping, action shipments.export). → audit entry | null. */
export function applyShippingExport(draft, { file, tab = 'shipments', rows = 0 } = {}) {
  const who = currentUser(draft)
  if (!who || !canExportShipping(who.role)) return null
  const n = Number(rows ?? 0)
  logEvent(draft, { type: 'shipmentsExport', file, tab, rows: n })
  return addAudit(draft, {
    area: 'shipping',
    section: 'shipping',
    kind: 'export',
    action: 'shipments.export',
    change: { ar: 'صدّر ملف الشحنات', en: 'Exported the shipments file' },
    target: { type: 'file', id: file, name: { ar: file, en: file } },
    before: null,
    after: { ar: `${file} · ${n.toLocaleString('en-US')} صف`, en: `${file} · ${n.toLocaleString('en-US')} ${n === 1 ? 'row' : 'rows'}` },
    appliesTo: null,
    file,
    rows: n,
    href: `/shipping?tab=${tab}`,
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
export const notifyPatient = run(applyNotifyPatient)
export const openShipmentTicket = run(applyShipmentTicket)
export const printWaybill = run(applyPrintWaybill)
export const changeZoneFees = run(applyZoneFees)
export const addZone = run(applyNewZone)
export const saveShippingSettings = run(applyShippingSettings)
export const logShippingExport = run(applyShippingExport)
