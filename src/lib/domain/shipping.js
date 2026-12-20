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
import { DEMO_NOW } from '@/lib/clock'
import { DEMO_TODAY } from '@/lib/dates'
import { netFromGross, vatFromGross } from '@/lib/money'
import { nextId } from './audit'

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

/** Cities a New zone can take: the settings' live list minus cities already in a zone. */
export function zoneCityOptions(state) {
  const used = new Set((state.data.zones ?? []).flatMap((z) => z.cities ?? []))
  return (state.data.shippingSettings?.cityOptions ?? []).filter((c) => !used.has(c))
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
