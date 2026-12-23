// Bookings & orders module (Wave 4): list tabs, filters, stats, row targets, the booking / order detail model and the
// Message patient action. Brief §6a (demo clock), §6e, §6g (never app-only); WAVE4_MAP §1–4, §8, §9.8–9.9, §10, §11.
// Pure helpers take the store document; the action has a draft form (applyPatientMessage, unit-tested) and a store form
// (messagePatient → write()), so the send and its log entry are saved together.
import { write, logEvent } from '@/lib/store/store'
import { DEMO_NOW } from '@/lib/clock'
import { AGGREGATES } from '@/data/seed'
import { recordHref } from './record-href'
import { profileOf } from './users'
import { minutesLeft, ticketOwnerId } from './tickets'
import { addAudit } from './audit'
import { currentUser } from './session'
import { can } from './roles'
import { LIVE_STATUSES, liveCounts, liveRecord } from './home-visits'

/* ------------------------------------------------------------------ tabs, kinds, tones */

export const BOOKING_TABS = ['bookings', 'home-visits', 'pharmacy', 'tickets']
/** List tab → record kind in data.bookings. */
export const TAB_KIND = { bookings: 'booking', 'home-visits': 'homeVisit', pharmacy: 'pharmacy' }
/** Record kind → list tab (crumbs and «back» links of the detail pages). */
export const KIND_TAB = { booking: 'bookings', homeVisit: 'home-visits', pharmacy: 'pharmacy' }

/**
 * Status → DS Badge variant (Soft), WAVE4_MAP §11.1: confirmed Success (Figma; not default) · attended Info ·
 * providerCancelled Destructive · noShow Secondary · onTheWay Info · late (home visit) Warning · scheduled Secondary ·
 * completed Success · incomplete Warning · late (pharmacy) Destructive · shipping Info · delivered Success.
 * cancelled (Nabdi / user, not drawn on these tabs) Secondary.
 */
export const STATUS_TONE = {
  confirmed: 'success',
  attended: 'info',
  providerCancelled: 'destructive',
  noShow: 'secondary',
  onTheWay: 'info',
  atPatient: 'success', // V1.5
  late: 'warning',
  scheduled: 'secondary',
  completed: 'success',
  incomplete: 'warning',
  shipping: 'info',
  delivered: 'success',
  cancelled: 'secondary',
}
/** A record's badge variant (late is Warning on a home visit, Destructive on a pharmacy order). */
export const statusTone = (rec) => (rec?.kind === 'pharmacy' && rec?.status === 'late' ? 'destructive' : (STATUS_TONE[rec?.status] ?? 'secondary'))

/** Open ticket statuses (the Tickets tab lists these only). */
export const OPEN_TICKET = new Set(['open', 'escalated'])
export const isOpenTicket = (t) => OPEN_TICKET.has(t?.status)
export const TICKET_CLASSES = ['provider', 'shipping', 'payment', 'noof']

/* ------------------------------------------------------------------ lookups, hrefs */

export const bookingById = (state, id) => (state.data.bookings ?? []).find((b) => b.id === id) ?? null
export const ticketById = (state, id) => (state.data.tickets ?? []).find((t) => t.id === id) ?? null
export const refundById = (state, id) => (state.data.refunds ?? []).find((r) => r.id === id) ?? null
export const isOrder = (rec) => rec?.kind === 'pharmacy' || /^OR-/.test(rec?.id ?? '')

/**
 * Where a booking / home visit / order row opens: the record page (`/bookings/<id>` or `/bookings/orders/<id>`),
 * except a home visit that carries a refund, which opens that refund (HC-3307 → `/bookings/refunds/RF-0912`, as drawn).
 * The user profile's Bookings & orders tab uses the same rule.
 */
export function bookingHref(rec) {
  if (!rec) return null
  if (rec.kind === 'homeVisit' && rec.refundId) return recordHref('refunds', { id: rec.refundId })
  return recordHref('bookings', rec)
}
/** The record page itself (never the refund), e.g. a row's «اعرض التفاصيل» on a home visit. */
export const recordPageHref = (rec) => recordHref('bookings', rec)
export const ticketHref = (t) => recordHref('tickets', t)
export const refundHref = (r) => recordHref('refunds', r)
export const listHref = (rec) => `/bookings?tab=${KIND_TAB[rec?.kind] ?? 'bookings'}`

/* ------------------------------------------------------------------ list rows */

const byDue = (a, b) => String(a.dueAt).localeCompare(String(b.dueAt))

/**
 * A tab's rows. Bookings / home visits / pharmacy: seed order (the drawn rows come first, word for word). Tickets: the
 * open tickets, most urgent first (time left = dueAt vs the demo clock).
 */
export function tabRows(state, tab) {
  if (tab === 'tickets') return (state.data.tickets ?? []).filter(isOpenTicket).sort(byDue)
  const kind = TAB_KIND[tab] ?? 'booking'
  const rows = (state.data.bookings ?? []).filter((b) => b.kind === kind)
  // V1.5: home visits carry their status derived from tracking + the demo clock (home-visits.js).
  return kind === 'homeVisit' ? rows.map((r) => liveRecord(r, DEMO_NOW)) : rows
}

/**
 * First page per tab ≥ 1024 (Bookings 1003:54 draws 5 rows; Home visits 4 since V1.5 + «اعرض 20 زيارة زيادة»; the
 * others no Show more) and below it (768: 4 cards).
 */
export const PAGE_SIZE = { bookings: 5, 'home-visits': 4, pharmacy: Infinity, tickets: Infinity }
export const CARD_PAGE_SIZE = { bookings: 4, 'home-visits': 4, pharmacy: Infinity, tickets: Infinity }
export const SHOW_MORE = 20

const norm = (s) => String(s ?? '').toLowerCase().replace(/[ً-ْ]/g, '').trim()
const digits = (s) => String(s ?? '').replace(/\D/g, '')
const userOf = (state, id) => (state.data.users ?? []).find((u) => u.id === id) ?? null
const providerOf = (state, id) => (state.data.providers ?? []).find((p) => p.id === id) ?? null

/** The city key a row is filtered by: the patient's (user's) city, else the provider's. */
export function rowCity(state, rec) {
  return userOf(state, rec.userId)?.city ?? providerOf(state, rec.providerId)?.city ?? null
}

/** Status keys offered by a tab's status Select (in badge order). */
export const TAB_STATUSES = {
  bookings: ['confirmed', 'attended', 'providerCancelled', 'noShow', 'completed', 'cancelled'],
  'home-visits': ['onTheWay', 'atPatient', 'late', 'scheduled', 'completed'],
  pharmacy: ['incomplete', 'late', 'shipping', 'delivered'],
  tickets: ['open', 'escalated'],
}

/**
 * Filters: q = record id, patient / user name (AR or EN), mobile digits (≥ 3) or, on tickets, the subject; city / status
 * = keys ('all' or '' = any). status 'live' (V1.5 «الكل» chip) = the visits with a live practitioner (LIVE_STATUSES).
 */
export function filterRows(state, rows, { q = '', city = 'all', status = 'all' } = {}) {
  const query = norm(q)
  const qDigits = digits(q)
  return rows.filter((r) => {
    if (city && city !== 'all' && rowCity(state, r) !== city) return false
    if (status === 'live') {
      if (!LIVE_STATUSES.includes(r.status)) return false
    } else if (status && status !== 'all' && r.status !== status) return false
    if (!query) return true
    const u = userOf(state, r.userId)
    const fields = [r.id, u?.id, u?.name?.ar, u?.name?.en, r.subject?.ar, r.subject?.en, r.bookingId]
    if (fields.some((v) => v && norm(v).includes(query))) return true
    if (qDigits.length >= 3 && u) {
      const p = u.profile ?? {}
      return [u.mobile, p.mobile].some((m) => {
        const d = digits(m).replace(/^966/, '0')
        return d.includes(qDigits.replace(/^966/, '0')) || digits(m).endsWith(qDigits)
      })
    }
    return false
  })
}

/* ------------------------------------------------------------------ stats */

const agg = (tab, key) => (AGGREGATES.bookings?.[tab] ?? []).find((s) => s.key === key) ?? null

// SLA time left and the ticket's current owner come from the Tickets domain (one rule everywhere).
export { minutesLeft, ticketOwnerId }

const riyadhDay = (iso) => new Date(Date.parse(iso) + 3 * 3600000).toISOString().slice(0, 10)

/**
 * The 4 stats of a tab (WAVE4_MAP §1.3). [A] values are computed from the store (home visits late; pharmacy late +
 * incomplete; every ticket stat but the average); [P] values come from aggregates.json.
 * → [{ key, icon, value, unit, caption ({ar,en} | { key, values }), trend }]
 */
export function tabStats(state, tab, now = DEMO_NOW) {
  const P = (key, icon, more = {}) => {
    const a = agg(tab === 'home-visits' ? 'homeVisits' : tab, key)
    return { key, icon, value: a?.value ?? 0, unit: a?.unit ?? 'count', caption: a?.caption ?? null, ...more }
  }
  if (tab === 'bookings') {
    return [
      P('today', 'calendar-2', { trend: 'up' }),
      P('valueThisMonth', 'wallet-money'),
      P('cancelledThisWeek', 'close-circle'),
      P('attendance', 'tick-circle'),
    ]
  }
  const rows = tabRows(state, tab)
  if (tab === 'home-visits') {
    const late = rows.filter((r) => r.status === 'late')
    const most = Math.max(0, ...late.map((r) => r.lateMinutes ?? 0))
    return [
      // the caption follows the live list (V1.5): «4 منها الحين في الطريق»
      P('today', 'truck-fast', { caption: { key: 'onTheWayNow', values: { n: liveCounts(rows, now).onTheWay } } }),
      P('thisWeek', 'calendar-2', { trend: 'up' }),
      P('avgArrival', 'clock'),
      { key: 'late', icon: 'timer-1', value: late.length, unit: 'count', caption: late.length ? { key: 'teamLate', values: { n: most } } : { key: 'noneLate' } },
    ]
  }
  if (tab === 'pharmacy') {
    const late = rows.filter((r) => r.status === 'late')
    const oldest = late.map((r) => r.at).sort()[0] ?? null
    const incomplete = rows.filter((r) => r.status === 'incomplete')
    return [
      P('today', 'box', { trend: 'up' }),
      P('shipping', 'truck-fast'),
      { key: 'late', icon: 'timer-1', value: late.length, unit: 'count', caption: oldest ? { key: 'oldestSince', values: { day: riyadhDay(oldest) } } : { key: 'noneLate' } },
      { key: 'incomplete', icon: 'message-question', value: incomplete.length, unit: 'count', caption: { key: 'incompleteCaption' } },
    ]
  }
  // tickets
  const today = riyadhDay(now)
  const left = rows.map((t) => minutesLeft(t.dueAt, now))
  const avg = agg('tickets', 'avgResolution')
  return [
    { key: 'open', icon: 'message-question', value: rows.length, unit: 'count', caption: { key: 'newToday', values: { n: rows.filter((t) => riyadhDay(t.createdAt) === today).length } } },
    { key: 'close', icon: 'timer-1', value: left.filter((m) => m > 0 && m < 6 * 60).length, unit: 'count', caption: { key: 'under6h' } },
    { key: 'past', icon: 'danger', value: left.filter((m) => m <= 0).length, unit: 'count', caption: { key: 'autoEscalated' } },
    { key: 'avgResolution', icon: 'clock', value: avg?.value ?? 0, unit: 'hours', caption: avg?.caption ?? null },
  ]
}

/** The count line total (no filters): platform totals for the first 3 tabs, the store's open tickets on Tickets. */
export function tabTotal(state, tab) {
  const c = AGGREGATES.bookings?.counts ?? {}
  if (tab === 'bookings') return c.bookingsToday ?? tabRows(state, tab).length
  if (tab === 'home-visits') return c.homeVisitsThisWeek ?? tabRows(state, tab).length
  if (tab === 'pharmacy') return c.pharmacyThisWeek ?? tabRows(state, tab).length
  return tabRows(state, tab).length
}

/** Export file per tab: «bookings-1448-07-08.xlsx» (drawn) · home-visits- · pharmacy-orders- · tickets-. */
export const EXPORT_PREFIX = { bookings: 'bookings', 'home-visits': 'home-visits', pharmacy: 'pharmacy-orders', tickets: 'tickets' }
export function exportFileName(tab, hijri) {
  const p = (n) => String(n).padStart(2, '0')
  return `${EXPORT_PREFIX[tab] ?? 'bookings'}-${hijri.year}-${p(hijri.month)}-${p(hijri.day)}.xlsx`
}

/* ------------------------------------------------------------------ detail model */

/** The detail slice of a record (seed `detail`), or an empty one with the same shape. */
export function detailOf(rec) {
  const d = rec?.detail ?? {}
  return {
    title: d.title ?? null,
    serviceDetail: d.serviceDetail ?? null,
    doctor: d.doctor ?? null,
    branch: d.branch ?? null,
    channel: d.channel ?? 'app',
    payment: d.payment ?? null,
    items: d.items ?? [],
    delivery: d.delivery ?? 0,
    shipping: d.shipping ?? null,
    missing: d.missing ?? null,
    activity: d.activity ?? [],
  }
}

/** Items total (halalas) + the missing ones. */
export function itemsSummary(rec) {
  const { items, delivery } = detailOf(rec)
  const total = items.reduce((s, i) => s + (i.price ?? 0), 0) + (delivery ?? 0)
  return { total, missing: items.filter((i) => i.missing), delivery: delivery ?? 0 }
}

/**
 * Everything a booking / order page shows, from the store: the record, its patient, provider, refunds (its own refundId
 * plus any refund that names it), its ticket, the settlement day a provider-charged refund comes off.
 */
export function recordView(state, id) {
  const stored = bookingById(state, id)
  if (!stored) return null
  const rec = liveRecord(stored, DEMO_NOW) // V1.5: a home visit's derived status (the detail applies ?demo= itself)
  const user = userOf(state, rec.userId)
  const provider = providerOf(state, rec.providerId)
  // Every refund that names the record (refunds made in the browser carry bookingId only), newest first.
  const refunds = (state.data.refunds ?? [])
    .filter((r) => r.id === rec.refundId || r.bookingId === rec.id)
    .sort((a, b) => String(b.requestedAt ?? '').localeCompare(String(a.requestedAt ?? '')))
  const ticket = rec.ticketId ? ticketById(state, rec.ticketId) : null
  const refunded = refunds.filter((r) => ['auto', 'approved'].includes(r.status)).reduce((s, r) => s + (r.amount ?? 0), 0)
  const charged = refunds.find((r) => r.chargedTo === 'provider' && r.settlementId)
  const settlement = charged ? ((state.data.settlements ?? []).find((s) => s.id === charged.settlementId) ?? null) : null
  return { rec, user, provider, refunds, ticket, refunded, settlement, detail: detailOf(rec) }
}

/** The patient's contacts for the Send-to-patient block (masked by the block). */
export function patientContacts(user) {
  if (!user) return null
  const p = profileOf(user)
  return { mobile: p.mobile ?? user.mobile, whatsapp: p.reach?.includes('whatsapp') ? undefined : false, email: p.email, hasApp: p.hasApp }
}

/* ------------------------------------------------------------------ Message patient (9.8 / 9.9 → 10.8 / 10.12) */

/** Validation → null | 'body' | 'channels' (never app-only: at least SMS or WhatsApp). */
export function patientMessageError({ body, channels = [] }) {
  if (!String(body ?? '').trim()) return 'body'
  if (!channels.some((c) => c === 'sms' || c === 'whatsapp')) return 'channels'
  return null
}

/** Logs the (mocked) send with the record and the channels (role 'booking.message'). → { channels } or null. */
export function applyPatientMessage(draft, { recordId, body, channels }) {
  const who = currentUser(draft)
  if (!who || !can(who.role, 'booking.message')) return null
  const rec = (draft.data.bookings ?? []).find((b) => b.id === recordId)
  if (!rec || patientMessageError({ body, channels })) return null
  logEvent(draft, { type: 'patientMessage', recordId: rec.id, userId: rec.userId, body: String(body).trim(), channels })
  return { channels, userId: rec.userId }
}

/* ------------------------------------------------------------------ export (brief §6f: every export is in the audit log) */

/** What each tab's file holds, for the audit entry («صدّر ملف الحجوزات» / "Exported the bookings file"). */
const EXPORT_WHAT = {
  bookings: { ar: 'الحجوزات', en: 'bookings' },
  'home-visits': { ar: 'الزيارات المنزلية', en: 'home visits' },
  pharmacy: { ar: 'طلبات الصيدلية', en: 'pharmacy orders' },
  tickets: { ar: 'التذاكر', en: 'tickets' },
}

/**
 * A list export (.xlsx, no patient names: brief §7 rule 10): log + audit entry, area bookings, with the file name and
 * the row count. → the audit entry.
 */
export function applyBookingsExport(draft, { file, tab, rows }) {
  const what = EXPORT_WHAT[tab] ?? EXPORT_WHAT.bookings
  const n = Number(rows ?? 0)
  const count = { ar: `${n.toLocaleString('en-US')} صف`, en: `${n.toLocaleString('en-US')} ${n === 1 ? 'row' : 'rows'}` }
  logEvent(draft, { type: 'bookingsExport', file, tab, rows: n })
  return addAudit(draft, {
    area: 'bookings',
    section: 'bookings',
    kind: 'export',
    action: 'bookings.export',
    change: { ar: `صدّر ملف ${what.ar}`, en: `Exported the ${what.en} file` },
    target: { type: 'file', id: file, name: { ar: file, en: file } },
    before: null,
    after: { ar: `${file} · ${count.ar}`, en: `${file} · ${count.en}` },
    appliesTo: null,
    file,
    rows: n,
    tab,
    href: `/bookings?tab=${tab}`,
  })
}

/* ------------------------------------------------------------------ store form */

const run = (fn) => (args) => {
  let out = null
  write((d) => {
    out = fn(d, args)
  })
  return out
}
export const messagePatient = run(applyPatientMessage)
export const logBookingsExport = run(applyBookingsExport)
