// Nabdi Supply › sections (Wave 6, B page 1002:4; WAVE6_MAP §2.1, §2.4, §2.6, §2.8, §6, §9.6–9.7, §10.6, §10.9, §12, §17).
// Pure reads over the store document (Overview / Orders / Commissions / Noof / order detail) and the section actions:
// order filters + export rows, the export log (audit), the Supply commission change (Wave 5 rules pattern: scheduled +
// history + audit), the Noof for Supply save (audit) and «راسل المزوّد / المنشأة» (never one channel alone).
// Money comes from the read model (supply.js: orderAmounts, supplyWeekLines / supplyWeekTotals); nothing is re-derived.
// Role guards live here too (roles.js): supply.commission · supply.noof · supply.message (super + supply). Export is open
// to every role that opens Supply (the auditor exports only). Draft forms (apply…, unit-tested) + store forms (write()).
import { write, logEvent } from '@/lib/store/store'
import { DEMO_NOW } from '@/lib/clock'
import { AGGREGATES } from '@/data/seed'
import { DEMO_TODAY, addDays, formatHijri, weekdayName } from '@/lib/dates'
import { formatAmount } from '@/lib/money'
import { addAudit, nextId } from './audit'
import { currentUser } from './session'
import { accessLevel, can } from './roles'
import { channelsError } from './settlement-run'
import { CHANGE_REASON_TEXT, fieldError, minAppliesFrom, rulesAt, upcomingValue, valueText } from './finance-rules'
import { percentOf } from './settlement'
import {
  approvedSuppliersCount,
  disputeDaysLeft,
  docsProgress,
  duplicateGroups,
  joinRequests,
  openDisputes,
  orderAmounts,
  supplyRate,
  supplyWeekLines,
  supplyWeekTotals,
} from './supply'

const tx = (ar, en) => ({ ar, en })
const LRE = '‪'
const PDF = '‬'
const norm = (s) => String(s ?? '').toLowerCase().replace(/[‎‏‪-‮⁦-⁩]/g, '').trim()
const names = (v) => (v == null ? [] : typeof v === 'string' ? [v] : [v.ar, v.en])
const matches = (q, ...vals) => vals.flatMap(names).some((v) => norm(v).includes(q))
const agg = (section, key) => (AGGREGATES.supply?.[section] ?? []).find((s) => s.key === key) ?? null
const day = (iso) => (iso ? String(iso).slice(0, 10) : null)
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000)

/* ------------------------------------------------------------------ sections */

export const SUPPLY_SECTIONS = ['overview', 'facilities', 'suppliers', 'orders', 'disputes', 'commissions', 'catalogue', 'noof']
export const supplySection = (key) => (SUPPLY_SECTIONS.includes(key) ? key : 'overview')

/** Who may export a Supply list: every role that opens Supply (super · finance · finance manager · supply · auditor). */
export const canExportSupply = (role) => accessLevel(role, 'supply') !== 'none'

/* ------------------------------------------------------------------ lookups */

export const supplierById = (state, id) => (state.data.suppliers ?? []).find((s) => s.id === id) ?? null
export const facilityById = (state, id) => (state.data.facilities ?? []).find((f) => f.id === id) ?? null
export const supplyOrderById = (state, id) => (state.data.supplyOrders ?? []).find((o) => o.id === id) ?? null

/* ------------------------------------------------------------------ orders */

/** The five rows B 1025:2072 draws, in its order (they head the list; the rest follow, newest first). */
export const DRAWN_ORDERS = ['SO-20488', 'SO-20481', 'SO-20476', 'SO-20470', 'SO-20462']
export const ORDER_STATUSES = ['waitingSupplier', 'shipped', 'delivered', 'disputed', 'hasReturn', 'closed']
/** Rows before «اعرض N طلب زيادة» (the drawn 5). */
export const ORDERS_PAGE = 5

export function orderRows(state) {
  const all = state.data.supplyOrders ?? []
  const drawn = DRAWN_ORDERS.map((id) => all.find((o) => o.id === id)).filter(Boolean)
  const rest = all.filter((o) => !DRAWN_ORDERS.includes(o.id)).sort((a, b) => String(b.at).localeCompare(String(a.at)))
  return [...drawn, ...rest]
}

/** filters: { q (order id · facility · supplier), status ('all' | ORDER_STATUSES), supplier ('all' | SP-id). */
export function filterOrders(state, rows, { q = '', status = 'all', supplier = 'all' } = {}) {
  const needle = norm(q)
  return rows.filter((o) => {
    if (status !== 'all' && o.status !== status) return false
    if (supplier !== 'all' && o.supplierId !== supplier) return false
    if (!needle) return true
    const f = facilityById(state, o.facilityId)
    const s = supplierById(state, o.supplierId)
    return norm(o.id).includes(needle) || matches(needle, f?.name, f?.shortName, s?.name, s?.shortName)
  })
}

/** Suppliers that have orders (the supplier filter's options, seed order). */
export function orderSuppliers(state) {
  const ids = new Set((state.data.supplyOrders ?? []).map((o) => o.supplierId))
  return (state.data.suppliers ?? []).filter((s) => ids.has(s.id))
}

/** Orders waiting for the supplier → { count, oldest (ISO day), days (oldest → today) }. «17 · أقدمها من أمس». */
export function waitingSupplier(state, today = DEMO_TODAY) {
  const w = (state.data.supplyOrders ?? []).filter((o) => o.status === 'waitingSupplier')
  const oldest = w.map((o) => day(o.at)).sort()[0] ?? null
  return { count: w.length, oldest, days: oldest ? daysBetween(oldest, today) : null }
}

/**
 * Orders stats (B 1025:2072): orders this week (supplyWeekTotals: 412 · 486,300) · waiting for the supplier (store: 17,
 * oldest yesterday) · shipped (platform figure 38 «مع OTO»).
 */
export function orderStats(state) {
  const t = supplyWeekTotals(state)
  const w = waitingSupplier(state)
  return [
    { key: 'ordersThisWeek', icon: 'receipt-2', value: t?.orders ?? agg('orders', 'ordersThisWeek')?.value ?? 0, unit: 'count', caption: { key: 'money', values: { amount: t?.sales ?? 0 } } },
    { key: 'waitingSupplier', icon: 'timer-1', value: w.count, unit: 'count', caption: { key: 'oldest', values: { days: w.days } } },
    { key: 'inShipping', icon: 'truck-fast', value: agg('orders', 'inShipping')?.value ?? 0, unit: 'count', caption: { key: 'aggregate', values: { text: agg('orders', 'inShipping')?.caption } } },
  ]
}

/** The dispute / return linked to an order (DR-0142 on SO-20470, RT-0388 on SO-20431) or null. */
export function orderCase(state, order) {
  if (!order) return null
  const all = state.data.disputes ?? []
  const id = order.disputeId ?? order.returnId
  return (id ? all.find((d) => d.id === id) : null) ?? all.find((d) => d.orderId === order.id) ?? null
}

export const ORDER_STEPS = ['ordered', 'facilityApproved', 'supplierAccepted', 'preparing', 'shipped', 'delivered', 'closed']
const STEP_OF_STATUS = { waitingSupplier: 2, shipped: 4, delivered: 6, disputed: 6, hasReturn: 6, closed: 7 }

/**
 * Order path «مسار الطلب» → [{ key, at, by, state: done | current | future }]. SO-20488 reads its seeded stamps (7 steps,
 * «في الشحن» current); other orders derive the states from their status, with the order time on the first step.
 */
export function orderTimeline(order) {
  if (!order) return []
  if (order.timeline?.length) {
    const cur = order.timeline.findIndex((s) => s.current)
    return order.timeline.map((s, i) => ({ key: s.key, at: s.at ?? null, by: s.by ?? null, state: cur < 0 ? (s.at ? 'done' : 'future') : i < cur ? 'done' : i === cur ? 'current' : 'future' }))
  }
  const cur = STEP_OF_STATUS[order.status] ?? 0
  return ORDER_STEPS.map((key, i) => ({ key, at: i === 0 ? order.at : null, by: i === 0 ? (order.orderedBy ?? null) : null, state: i < cur ? 'done' : i === cur ? 'current' : 'future' }))
}

/**
 * The order's items card: the drawn lines (SO-20488: 4 lines = 13,140.00) + the rest as one line (20 items, 2,903.48).
 * Orders without lines show one summary line for the whole item value. → { lines, other, count }.
 */
export function orderItems(order) {
  if (!order) return { lines: [], other: null, count: 0 }
  if (order.lines?.length) return { lines: order.lines, other: order.otherItems ?? null, count: order.items ?? order.lines.length }
  return { lines: [], other: { count: order.items ?? 0, amount: order.itemsValue ?? 0, all: true }, count: order.items ?? 0 }
}

/* ------------------------------------------------------------------ overview */

/**
 * Overview stats (B 1025:55): supply sales this month (platform 1.86M, Up 14%) · orders this week (412 from the week,
 * «38 منها في الشحن») · buying facilities (platform 218) · approved suppliers (46 + approvals − suspensions, caption
 * «وطلبين جديدة» = join requests, computed).
 */
export function overviewStats(state) {
  const sales = agg('overview', 'sales')
  const t = supplyWeekTotals(state)
  return [
    { key: 'sales', icon: 'wallet-money', value: sales?.value ?? 0, unit: 'compact', trend: 'up', caption: { key: 'aggregate', values: { text: sales?.caption } } },
    { key: 'ordersThisWeek', icon: 'receipt-2', value: t?.orders ?? 0, unit: 'count', caption: { key: 'shipping', values: { n: agg('orders', 'inShipping')?.value ?? 0 } } },
    { key: 'buyingFacilities', icon: 'hospital', value: agg('overview', 'buyingFacilities')?.value ?? 0, unit: 'count', caption: { key: 'aggregate', values: { text: agg('overview', 'buyingFacilities')?.caption } } },
    { key: 'approvedSuppliers', icon: 'box', value: approvedSuppliersCount(state), unit: 'count', caption: { key: 'newRequests', values: { n: joinRequests(state).total } } },
  ]
}

/** «هالأسبوع»: sales 486,300 · commission 4% 19,452 · average order 1,180.34 · delivery 2 days · open disputes 1. */
export function thisWeek(state) {
  const t = supplyWeekTotals(state)
  const orders = t?.orders ?? 0
  return {
    sales: t?.sales ?? 0,
    commission: t?.commission ?? 0,
    rate: supplyRate(state),
    average: orders ? Math.round((t?.sales ?? 0) / orders) : 0,
    deliveryDays: AGGREGATES.supply?.thisWeek?.deliveryDays ?? null,
    openDisputes: openDisputes(state).length,
  }
}

/**
 * «يحتاج انتباهك»: join requests the admin can act on (no missing document: SP-0318 «مستندين من 3 متأكَّدة») · open
 * disputes (DR-0142 «باقي يومين») · duplicate groups in the catalogue (3 items). → [{ kind, id, href, … }].
 */
export function needsAttention(state) {
  const out = []
  for (const s of state.data.suppliers ?? []) {
    if (s.stage !== 'new' || (s.documents ?? []).some((d) => d.state === 'missing')) continue
    const p = docsProgress(s)
    out.push({ kind: 'supplier', id: s.id, name: s.name, done: p.done, total: p.total, href: `/supply/suppliers/requests/${s.id}` })
  }
  for (const d of openDisputes(state)) {
    out.push({ kind: 'dispute', id: d.id, issue: d.issue, facilityName: d.facilityName, daysLeft: disputeDaysLeft(d), href: `/supply/disputes/${d.id}` })
  }
  for (const g of duplicateGroups(state)) {
    const main = g.items.find((c) => c.primary) ?? g.items[0]
    out.push({ kind: 'duplicates', id: g.barcode, count: g.items.length, suppliers: new Set(g.items.flatMap((c) => c.supplierIds ?? [])).size, group: main.duplicateGroup ?? null, name: main.name, href: '/supply/catalogue' })
  }
  return out
}

/** «آخر الطلبات» (B 1025:55): the latest orders past the supplier's OK, in the Orders list order (SO-20488 · 20481 · 20470). */
export const latestOrders = (state, n = 3) => orderRows(state).filter((o) => o.status !== 'waitingSupplier').slice(0, n)

/* ------------------------------------------------------------------ commissions & settlements */

/**
 * Commissions stats (B 1027:2513): the rate in force (+ any scheduled change) · commission this month (platform sales ×
 * rate: 1.86M × 4% = 74,400) · this week's settlement transfer (464,448 to 31 suppliers on Sun 11 Rajab, computed).
 */
export function commissionStats(state) {
  const rate = supplyRate(state)
  const sales = agg('overview', 'sales')?.value ?? 0
  const t = supplyWeekTotals(state)
  return [
    { key: 'rate', icon: 'percentage-square', value: rate, unit: 'percent', caption: { key: 'aggregate', values: { text: agg('commissions', 'rate')?.caption } }, upcoming: upcomingValue(state, 'commissions.supply') },
    { key: 'commissionThisMonth', icon: 'wallet-money', value: percentOf(sales, rate), unit: 'money', caption: { key: 'fromSales', values: { amount: sales } } },
    { key: 'weekSettlement', icon: 'calendar-tick', value: t?.transfer ?? 0, unit: 'money', caption: { key: 'suppliersOn', values: { n: t?.suppliers ?? 0, day: t?.transferOn ?? null } } },
  ]
}

/** The settlement table rows (the drawn suppliers) with names; `others` = the undrawn suppliers as one total. */
export function settlementRows(state) {
  return supplyWeekLines(state).map((l) => ({ ...l, supplier: supplierById(state, l.supplierId) }))
}

/* ------------------------------------------------------------------ export (no patient details: Supply has none) */

/** «supply-orders-1448-07-08.xlsx». */
export function supplyExportFileName(section, hijri) {
  const p = (n) => String(n).padStart(2, '0')
  return `supply-${section}-${hijri.year}-${p(hijri.month)}-${p(hijri.day)}.xlsx`
}

const riyals = (h) => Number(((h ?? 0) / 100).toFixed(2))

/**
 * Raw export rows (labels are added by the page). orders: id · facility · supplier · date · items · status · item value ·
 * VAT · facility total · commission · supplier net. commissions: the week lines. overview: the latest orders.
 */
export function supplyExportRows(state, section, rows) {
  if (section === 'orders' || section === 'overview') {
    return rows.map((o) => {
      const a = orderAmounts(o)
      const f = facilityById(state, o.facilityId)
      const s = supplierById(state, o.supplierId)
      return {
        id: o.id,
        facilityId: o.facilityId,
        facility: f?.name ?? null,
        supplierId: o.supplierId,
        supplier: s?.shortName ?? s?.name ?? null,
        at: o.at,
        items: o.items,
        status: o.status,
        itemsValue: riyals(a.itemsValue),
        vat: riyals(a.vat),
        total: riyals(a.total),
        commission: riyals(a.commission),
        supplierNet: riyals(a.supplierNet),
      }
    })
  }
  if (section === 'commissions') {
    return rows.map((l) => ({ supplierId: l.supplierId, supplier: l.supplier?.shortName ?? l.supplier?.name ?? null, orders: l.orders, sales: riyals(l.sales), rate: l.rate, commission: riyals(l.commission), held: riyals(l.held), net: riyals(l.net), status: l.status }))
  }
  return rows
}

const EXPORT_WHAT = {
  overview: tx('نظرة عامة على التوريد', 'Supply overview'),
  facilities: tx('المنشآت', 'facilities'),
  suppliers: tx('المزوّدين', 'suppliers'),
  orders: tx('طلبات التوريد', 'supply orders'),
  disputes: tx('النزاعات والمرتجعات', 'disputes and returns'),
  commissions: tx('العمولات والتسويات', 'commissions and settlements'),
  catalogue: tx('الكتالوج الموحّد', 'unified catalogue'),
  invoice: tx('فاتورة طلب التوريد', 'supply order invoice'),
}

/** A Supply list export: log + audit entry (area supply) with the file name and the row count. → the entry or null. */
export function applySupplyExport(draft, { file, section, rows }) {
  const who = currentUser(draft)
  if (!who || !canExportSupply(who.role) || !file) return null
  const what = EXPORT_WHAT[section] ?? EXPORT_WHAT.overview
  const n = Number(rows ?? 0)
  const count = tx(`${n.toLocaleString('en-US')} صف`, `${n.toLocaleString('en-US')} ${n === 1 ? 'row' : 'rows'}`)
  logEvent(draft, { type: 'supplyExport', file, section, rows: n })
  return addAudit(draft, {
    area: 'supply',
    section: 'supply',
    kind: 'export',
    action: 'supply.export',
    change: tx(`صدّر ملف ${what.ar}`, `Exported the ${what.en} file`),
    target: { type: 'file', id: file, name: tx(file, file) },
    before: null,
    after: tx(`${file} · ${count.ar}`, `${file} · ${count.en}`),
    appliesTo: null,
    file,
    rows: n,
    href: section === 'invoice' ? `/supply/orders/${String(file).replace(/-invoice\.pdf$/, '')}` : `/supply/${section}`,
  })
}

/* ------------------------------------------------------------------ commission change (9.6 → 9.7 → 10.6) */

export const SUPPLY_RULE = 'commissions.supply'
/** «تنطبق على الطلبات الجديدة بس» — orders keep the rate stamped on them. */
export const SUPPLY_APPLIES_TO = tx('الطلبات الجديدة بس', 'New orders only')
/** Change reasons: Wave 5's list (CHANGE_REASONS), worded for suppliers where it names providers / booking. */
export const supplyReasonText = (key) =>
  ({ providerAgreement: tx('اتفقنا عليه مع المزوّدين', 'Agreed with suppliers'), growth: tx('نشجّع الشراء عن طريق نبضي', 'Encourage buying through Nabdi') })[key] ??
  CHANGE_REASON_TEXT[key] ??
  null

/** The drawn sample (B 1032:6193): 3.5% from 1 Sha'ban 1448. */
export const DRAWN_SUPPLY_RATE = 0.035

const pctText = (rate, locale) => {
  const s = `${String(Math.round(Number(rate) * 10000) / 100)}%`
  return locale === 'ar' ? `${LRE}${s}${PDF}` : s
}

/** The rate in force on `iso` (or today) — the "before" of a change dated then. */
const rateAt = (state, iso) => rulesAt(state, iso && iso > DEMO_TODAY ? iso : DEMO_TODAY).commissions?.supply ?? supplyRate(state)

/**
 * Validation → { rate: 'range', appliesFrom: 'required' | 'min', reason: true, unchanged: true } (empty = valid).
 * rate: a fraction (0.035) between 2% and 8% (basis points); appliesFrom ISO ≥ today + 7; reason a CHANGE_REASONS key.
 */
export function supplyCommissionErrors(state, { rate, appliesFrom, reason } = {}) {
  const errors = {}
  if (fieldError(SUPPLY_RULE, rate)) errors.rate = 'range'
  if (!appliesFrom) errors.appliesFrom = 'required'
  else if (appliesFrom < minAppliesFrom()) errors.appliesFrom = 'min'
  if (!CHANGE_REASON_TEXT[reason]) errors.reason = true
  if (!errors.rate && Number(rate) === rateAt(state, appliesFrom)) errors.unchanged = true
  return errors
}

/** The Supply commission's audit target id (the seeded AU-20790 and every new change): its history link filters on it. */
export const SUPPLY_COMMISSION_TARGET = 'supply-commission'

/**
 * Change the Supply commission (role supply.commission). Adds one `rules.scheduled` record (group 'supply'), one
 * `rules.history` row and one audit entry (area supply, action supply.commission, before / after, appliesFrom,
 * «الطلبات الجديدة بس», reason + note); the approved suppliers are told a week before (log). Orders keep their stamped
 * rate. → { id, auditId, before, after, appliesFrom, suppliers } or null (no right / invalid).
 */
export function applySupplyCommission(draft, { rate, appliesFrom, reason, note = '' }) {
  const who = currentUser(draft)
  if (!who || !can(who.role, 'supply.commission')) return null
  if (Object.keys(supplyCommissionErrors(draft, { rate, appliesFrom, reason })).length) return null
  const before = rateAt(draft, appliesFrom)
  const after = Number(rate)
  draft.data.rules ??= { points: {}, commissions: {}, scheduled: [], history: [] }
  const r = draft.data.rules
  r.scheduled ??= []
  r.history ??= []
  const id = nextId('RC', [...r.history, ...r.scheduled])
  const reasonText = supplyReasonText(reason)
  const noteText = String(note ?? '').trim()
  const b = valueText(SUPPLY_RULE, before)
  const a = valueText(SUPPLY_RULE, after)
  const verb = who.name ? tx(`اعتمده ${who.name.ar}`, `Confirmed by ${who.name.en}`) : tx('اعتمدناه', 'Confirmed')
  const suppliers = approvedSuppliersCount(draft)
  const audit = addAudit(draft, {
    area: 'supply',
    section: 'supply',
    kind: 'rule',
    action: 'supply.commission',
    change: tx(`عمولة نبضي للتوريد من ${b.ar} إلى ${a.ar}`, `Nabdi Supply commission ${b.en} → ${a.en}`),
    target: { type: 'rule', id: SUPPLY_COMMISSION_TARGET, name: tx('عمولة نبضي للتوريد', 'Nabdi Supply commission') },
    before: b,
    after: a,
    changes: [{ rule: SUPPLY_RULE, before, after }],
    appliesFrom,
    appliesTo: SUPPLY_APPLIES_TO,
    reason: reasonText,
    reasonKey: reason,
    ...(noteText ? { note: tx(noteText, noteText) } : {}),
    href: '/supply/commissions',
    timeline: [
      { text: verb, at: DEMO_NOW },
      // The suppliers' notice (logged below as suppliersNotice), as the other Supply actions show theirs (nit 8).
      { text: tx('نبلغ المزوّدين بالبوابة والإيميل والرسائل النصية قبلها بأسبوع', 'Suppliers told by portal, email and SMS a week before'), at: addDays(appliesFrom, -7) },
      { text: tx(`تبدأ من ${formatHijri(appliesFrom, 'ar')}`, `Starts ${formatHijri(appliesFrom, 'en').replace(/ʻ/g, '')}`), at: appliesFrom },
    ],
  })
  r.scheduled.push({
    id,
    group: 'supply',
    changes: [{ rule: SUPPLY_RULE, before, after }],
    appliesFrom,
    appliesTo: SUPPLY_APPLIES_TO,
    reason,
    reasonText,
    note: noteText || null,
    by: who.id,
    at: DEMO_NOW,
    auditId: audit.id,
    historyIds: [id],
  })
  r.history.unshift({ id, rule: SUPPLY_RULE, before, after, appliesFrom, by: who.id, at: DEMO_NOW, auditId: audit.id, scheduledId: id })
  logEvent(draft, { type: 'rulesChange', group: 'supply', changes: [{ rule: SUPPLY_RULE, before, after }], appliesFrom, auditId: audit.id })
  // «ونبلغ المزوّدين الـ 46 قبلها بأسبوع» (mocked).
  logEvent(draft, { type: 'suppliersNotice', topic: 'commissionChange', appliesFrom, notifyOn: addDays(appliesFrom, -7), suppliers, channels: ['portal', 'email', 'sms'] })
  return { id, auditId: audit.id, before, after, appliesFrom, suppliers }
}

/** The pending Supply change («من 1 شعبان: ‪3.5%‬») or null. */
export const upcomingSupplyRate = (state) => upcomingValue(state, SUPPLY_RULE)
export { pctText as supplyPctText }

/* ------------------------------------------------------------------ Noof for Supply (10.9) */

export const NOOF_FREQUENCIES = ['daily', 'twiceDaily', 'weekly']
export const NOOF_LANGUAGES = ['user', 'ar', 'en']
/** Highest order Noof may suggest: 1 … 100,000 SAR (halalas). */
export const NOOF_LIMIT = { min: 100, max: 10000000 }
export const NOOF_FIELDS = ['refillSuggestions', 'expiryWarning', 'priceCompare', 'suggestionLimit', 'frequency', 'language']

/** Form values from the stored settings. */
export function noofValues(noof) {
  const n = noof ?? {}
  return {
    refillSuggestions: Boolean(n.refillSuggestions),
    expiryWarning: Boolean(n.expiryWarning?.on),
    priceCompare: Boolean(n.priceCompare?.on),
    autoSend: false,
    suggestionLimit: n.suggestionLimit ?? 0,
    frequency: n.frequency ?? 'daily',
    language: n.language ?? 'user',
  }
}

/** Validation → { suggestionLimit: 'range', frequency: true, language: true } (empty = valid). */
export function supplyNoofErrors(values = {}) {
  const errors = {}
  const lim = Number(values.suggestionLimit)
  if (!Number.isInteger(lim) || lim < NOOF_LIMIT.min || lim > NOOF_LIMIT.max) errors.suggestionLimit = 'range'
  if (!NOOF_FREQUENCIES.includes(values.frequency)) errors.frequency = true
  if (!NOOF_LANGUAGES.includes(values.language)) errors.language = true
  return errors
}

/** Changed field keys between the stored settings and the form values. */
export function noofChanges(noof, values = {}) {
  const now = noofValues(noof)
  return NOOF_FIELDS.filter((k) => values[k] !== undefined && values[k] !== now[k])
}

/**
 * When the saved settings start (toast 10.9 «تبدأ من فحص بكرة الصبح»): the next check after now (Thu 4:30 pm) —
 * daily 6 am → tomorrow morning; twice a day (6 am · 6 pm) → this evening; weekly (Sunday 6 am) → Sunday morning.
 */
export const noofStartsKey = (frequency) => (frequency === 'twiceDaily' ? 'thisEvening' : frequency === 'weekly' ? 'sundayMorning' : 'tomorrowMorning')

const FIELD_TEXT = {
  refillSuggestions: tx('اقتراح إعادة التعبئة', 'Refill suggestions'),
  expiryWarning: tx('تنبيه قرب الانتهاء', 'Expiry warning'),
  priceCompare: tx('مقارنة الأسعار', 'Price comparison'),
  suggestionLimit: tx('أعلى مبلغ لطلب تقترحه نوف', 'Highest order Noof can suggest'),
  frequency: tx('كم مرة تراجع نوف المخزون', 'How often Noof checks stock'),
  language: tx('لغة نوف مع المنشآت', 'Noof language with facilities'),
}
const FREQ_TEXT = { daily: tx('كل يوم الساعة 6 الصبح', 'Daily at 6 am'), twiceDaily: tx('مرتين باليوم: 6 الصبح و6 المسا', 'Twice a day: 6 am and 6 pm'), weekly: tx('كل أحد الساعة 6 الصبح', 'Every Sunday at 6 am') }
const LANG_TEXT = { user: tx('حسب لغة المستخدم', "The user's language"), ar: tx('العربية', 'Arabic'), en: tx('الإنجليزية', 'English') }
const fieldValue = (k, v) => {
  if (typeof v === 'boolean') return v ? tx('شغّالة', 'On') : tx('مطفية', 'Off')
  if (k === 'suggestionLimit') return tx(`${formatAmount(v, { decimals: 'auto' })} ر.س`, `SAR ${formatAmount(v, { decimals: 'auto' })}`)
  if (k === 'frequency') return FREQ_TEXT[v] ?? tx(v, v)
  if (k === 'language') return LANG_TEXT[v] ?? tx(v, v)
  return tx(String(v), String(v))
}
const fieldsLine = (keys, vals) =>
  tx(keys.map((k) => `${FIELD_TEXT[k].ar}: ${fieldValue(k, vals[k]).ar}`).join('، '), keys.map((k) => `${FIELD_TEXT[k].en}: ${fieldValue(k, vals[k]).en}`).join(', '))

/**
 * Save Noof for Supply (role supply.noof). Auto-send stays off: it is locked for every facility (no role can switch it
 * on). Writes data.supplyNoof + one audit entry (area supply, action supply.noof, before / after of the changed
 * fields). → { changed, auditId, startsKey } or null (no right / invalid / nothing changed).
 */
export function applySupplyNoof(draft, values = {}) {
  const who = currentUser(draft)
  if (!who || !can(who.role, 'supply.noof')) return null
  if (Object.keys(supplyNoofErrors(values)).length) return null
  const cur = draft.data.supplyNoof ?? {}
  const changed = noofChanges(cur, values)
  if (!changed.length) return null
  const before = noofValues(cur)
  const next = {
    ...cur,
    refillSuggestions: Boolean(values.refillSuggestions),
    expiryWarning: { ...(cur.expiryWarning ?? { days: 90 }), on: Boolean(values.expiryWarning) },
    priceCompare: { ...(cur.priceCompare ?? { offers: 3 }), on: Boolean(values.priceCompare) },
    autoSend: cur.autoSendLocked === false ? Boolean(values.autoSend) : false,
    autoSendLocked: cur.autoSendLocked ?? true,
    suggestionLimit: Number(values.suggestionLimit),
    frequency: values.frequency,
    checkAt: cur.checkAt ?? '06:00',
    language: values.language,
    updatedAt: DEMO_NOW,
    updatedBy: who.id,
  }
  const audit = addAudit(draft, {
    area: 'supply',
    section: 'supply',
    kind: 'settings',
    action: 'supply.noof',
    change: tx(`عدّل إعدادات نوف للتوريد (${changed.map((k) => FIELD_TEXT[k].ar).join('، ')})`, `Changed Noof for Supply settings (${changed.map((k) => FIELD_TEXT[k].en).join(', ')})`),
    target: { type: 'settings', id: 'supplyNoof', name: tx('نوف للتوريد', 'Noof for Supply') },
    before: fieldsLine(changed, before),
    after: fieldsLine(changed, noofValues(next)),
    appliesTo: tx('كل المنشآت', 'Every facility'),
    href: '/supply/noof',
  })
  draft.data.supplyNoof = { ...next, auditId: audit.id }
  logEvent(draft, { type: 'supplyNoofSave', changed, auditId: audit.id })
  return { changed, auditId: audit.id, startsKey: noofStartsKey(next.frequency) }
}

/* ------------------------------------------------------------------ message a supplier / facility */

/** Channels, reading order: the Supply portal ✓ · email ✓ · SMS ☐. Never one channel alone (Wave 5 rule). */
export const SUPPLY_CHANNELS = ['portal', 'email', 'sms']
export const DEFAULT_SUPPLY_CHANNELS = ['portal', 'email']

/** → null | 'body' | 'channels' (at least two known channels: channelsError). */
export function supplyMessageError({ body, channels = [] } = {}) {
  if (!String(body ?? '').trim()) return 'body'
  return channelsError((channels ?? []).filter((c) => SUPPLY_CHANNELS.includes(c)))
}

/**
 * Message a supplier or a facility (role supply.message; mocked send = log entry + a note on the record).
 * target: 'supplier' | 'facility'; id; body; channels; about (optional record id: an order / dispute).
 * → { channels, at } or null.
 */
export function applySupplyMessage(draft, { target, id, body, channels = [], about = null }) {
  const who = currentUser(draft)
  if (!who || !can(who.role, 'supply.message')) return null
  const sendTo = SUPPLY_CHANNELS.filter((c) => (channels ?? []).includes(c))
  if (supplyMessageError({ body, channels: sendTo })) return null
  const rec = target === 'supplier' ? supplierById(draft, id) : target === 'facility' ? facilityById(draft, id) : null
  if (!rec) return null
  rec.messages = [{ at: DEMO_NOW, by: who.id, channels: sendTo, about }, ...(rec.messages ?? [])]
  logEvent(draft, { type: 'supplyMessage', target, id, about, body: String(body).trim(), channels: sendTo, by: who.id })
  return { channels: sendTo, at: DEMO_NOW }
}

/* ------------------------------------------------------------------ store forms */

const run = (fn) => (args) => {
  let out = null
  write((d) => {
    out = fn(d, args)
  })
  return out
}
export const logSupplyExport = run(applySupplyExport)
export const changeSupplyCommission = run(applySupplyCommission)
export const saveSupplyNoof = run(applySupplyNoof)
export const messageSupply = run(applySupplyMessage)

/** Weekday name helper for the settlement caption («الأحد 11 رجب»), kept here so pages share one form. */
export const weekdayOf = (iso, locale) => (iso ? weekdayName(iso, locale, locale === 'ar' ? 'long' : 'short') : '')
