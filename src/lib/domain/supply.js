// Nabdi Supply read model (Wave 6; WAVE6_MAP §12 + § Lead decisions). Pure reads over the store document; the
// section / detail builders add their apply…(draft) actions next to these (or in their own modules).
//
// Money  orders store itemsValue (pre-VAT), vat, total (facility total with VAT) and rate (stamped at order time).
//        Commission = rate × itemsValue, half up, with no VAT on it, and it comes off the supplier's net.
//        «المبيعات» on Overview / Commissions / profiles = pre-VAT item value; order amounts = facility totals.
// Week   data.supplySettlements: one open week, lines per supplier { supplierId, orders, sales, rate } + `others`
//        (the undrawn suppliers as one total). commission / held / net are computed here. Held = the disputes whose
//        `heldOnSettlement` is that week and whose hold is not released yet («جزء معلّق»): a hold counts as released
//        only once `heldReleasedAt` is at or before now (a Replace stamps the planned day on receipt — review S1).
// Score  supplierScore(scores) = Σ weight × sub-score (30/25/20/15/10), shown to one decimal (4.79 → 4.8).
import { AGGREGATES, SEED } from '@/data/seed'
import { DEMO_TODAY, addDays } from '@/lib/dates'
import { DEMO_NOW } from '@/lib/clock'
import { vat } from '@/lib/money'
import { COMMISSION_RATES, percentOf } from './settlement'
import { rulesAt } from './finance-rules'

const len = (a, f) => (a ?? []).filter(f).length
const sum = (a, f) => (a ?? []).reduce((s, x) => s + f(x), 0)

/* ------------------------------------------------------------------ commission rule */

/** The Supply commission in force on `iso` (rules.commissions.supply + scheduled changes). */
export function supplyRate(state, iso = DEMO_TODAY) {
  return rulesAt(state, iso).commissions?.supply ?? COMMISSION_RATES.supply
}

/* ------------------------------------------------------------------ orders */

/**
 * An order's money → { itemsValue, vat, total, rate, commission, supplierNet }. SO-20488: 16,043.48 + 2,406.52 =
 * 18,450.00; commission 641.74; supplier net 17,808.26.
 */
export function orderAmounts(order) {
  const itemsValue = order.itemsValue ?? 0
  const rate = order.rate ?? COMMISSION_RATES.supply
  const v = order.vat ?? vat(itemsValue)
  const total = itemsValue + v
  const commission = percentOf(itemsValue, rate)
  return { itemsValue, vat: v, total, rate, commission, supplierNet: total - commission }
}

/* ------------------------------------------------------------------ supplier score */

export const SCORE_WEIGHTS = { delivery: 0.3, quality: 0.25, accuracy: 0.2, price: 0.15, response: 0.1 }
export const SCORE_KEYS = Object.keys(SCORE_WEIGHTS)

/** Weighted score, exact (integer maths on tenths × percent): SP-0274 → 4.79. null without scores. */
export function supplierScoreExact(sub) {
  const s = sub?.scores ?? sub
  if (!s || SCORE_KEYS.some((k) => typeof s[k] !== 'number')) return null
  const pts = SCORE_KEYS.reduce((acc, k) => acc + Math.round(SCORE_WEIGHTS[k] * 100) * Math.round(s[k] * 10), 0) // ×1000
  return pts / 1000
}

/** The shown score, one decimal, half up: 4.79 → 4.8 · 4.505 → 4.5. Takes a supplier or its `scores`. */
export function supplierScore(sub) {
  const s = sub?.scores ?? sub
  if (!s || SCORE_KEYS.some((k) => typeof s[k] !== 'number')) return null
  const pts = SCORE_KEYS.reduce((acc, k) => acc + Math.round(SCORE_WEIGHTS[k] * 100) * Math.round(s[k] * 10), 0)
  return Math.round(pts / 100) / 10
}

/** On-time share in whole percent (50 / 52 → 96), or null. */
export const onTimePercent = (supplier) => (supplier?.onTime?.total ? Math.round((supplier.onTime.onTime * 100) / supplier.onTime.total) : null)

/* ------------------------------------------------------------------ supplier documents */

export const DOC_KEYS = ['cr', 'vatCertificate', 'warehouseLicence']

/** → { done, total, open: [doc keys not verified], firstOpen } (SP-0318: 2 of 3, open warehouseLicence). */
export function docsProgress(supplier) {
  const docs = supplier?.documents ?? []
  const open = docs.filter((d) => d.state !== 'verified').map((d) => d.key)
  return { done: docs.length - open.length, total: docs.length || DOC_KEYS.length, open, firstOpen: open[0] ?? null }
}

/** Approve is enabled only when all 3 documents are verified (and the request is still in review). */
export function canApproveSupplier(supplier) {
  if (!supplier || supplier.stage !== 'new') return false
  const p = docsProgress(supplier)
  return p.total === DOC_KEYS.length && p.done === p.total
}

const SEED_APPROVED = len(SEED.data.suppliers, (s) => s.stage === 'approved')
const agg = (section, key) => (AGGREGATES.supply?.[section] ?? []).find((s) => s.key === key) ?? null

/** Approved suppliers = the platform total (46) + approvals − suspensions in this browser (the confirm's «الـ 46»). */
export function approvedSuppliersCount(state) {
  const base = agg('suppliers', 'approved')?.value ?? SEED_APPROVED
  return base + len(state.data.suppliers, (s) => s.stage === 'approved') - SEED_APPROVED
}

/** Join requests (stage new) and how many of them wait for a document («طلبين · وحدة تنتظر مستند»). */
export function joinRequests(state) {
  const fresh = (state.data.suppliers ?? []).filter((s) => s.stage === 'new')
  return { total: fresh.length, missingDocument: len(fresh, (s) => (s.documents ?? []).some((d) => d.state === 'missing')) }
}

/* ------------------------------------------------------------------ disputes */

/**
 * Disputes open for the admin. A dispute past its deadline with no decision is NOT open any more (pure read; the
 * write that closes it as a refund runs from the Supply shell, shared/settle.js — WAVE6 review S9).
 */
export const openDisputes = (state, today = DEMO_TODAY) =>
  (state.data.disputes ?? []).filter((x) => x.kind === 'dispute' && x.status === 'open' && !disputeLapsed(x, today))

/** Whole days to the deadline (10 Rajab − 8 Rajab = 2); negative once passed; null without a deadline. */
export function disputeDaysLeft(dispute, today = DEMO_TODAY) {
  if (!dispute?.deadline) return null
  return Math.round((Date.parse(`${dispute.deadline}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86400000)
}

/** The deadline lapsed with no decision → the held amount goes back to the facility. */
export const disputeLapsed = (dispute, today = DEMO_TODAY) => dispute?.status === 'open' && !dispute.decision && dispute.deadline != null && today > dispute.deadline

/** Opening day + 5 days (brief §6d). */
export const DISPUTE_DAYS = 5
export const deadlineFor = (openedOn) => addDays(openedOn, DISPUTE_DAYS)

/* ------------------------------------------------------------------ catalogue */

const isDuplicate = (c) => c.status === 'duplicate' && !c.mergedInto

/** Ids of suspended suppliers (their offers leave the catalogue while suspended: «منتجاتهم تختفي من الكتالوج»). */
export const suspendedSupplierIds = (state) => new Set((state.data.suppliers ?? []).filter((s) => s.stage === 'suspended').map((s) => s.id))

/**
 * One item as the catalogue shows it, with suspended suppliers' offers left out (read-time; nothing is deleted, so
 * reactivating the supplier brings them back — review S2). → the item (same object when nothing changes), a trimmed
 * copy (supplierIds / offers / supplierCount / «من N» price recomputed), or null when only suspended suppliers sell it.
 * Items with no supplier yet (added by the admin) always show.
 */
export function shownItem(c, suspended) {
  if (!c || !suspended?.size) return c
  const ids = c.supplierIds ?? []
  const offers = c.offers ?? []
  const out = ids.filter((id) => suspended.has(id))
  const outOffers = offers.filter((o) => suspended.has(o.supplierId))
  if (!out.length && !outOffers.length) return c
  const keepIds = ids.filter((id) => !suspended.has(id))
  const keepOffers = offers.filter((o) => !suspended.has(o.supplierId))
  if (!keepIds.length && !keepOffers.length) return null
  const removed = new Set([...out, ...outOffers.map((o) => o.supplierId)]).size
  const next = { ...c, supplierIds: keepIds, offers: keepOffers }
  if (c.supplierCount != null) next.supplierCount = Math.max(keepIds.length, keepOffers.length, c.supplierCount - removed)
  const priced = keepOffers.filter((o) => typeof o.price === 'number')
  if (priced.length) next.price = Math.min(...priced.map((o) => o.price))
  return next
}

/** The catalogue as shown (suspended suppliers' offers out; items only they sell gone). */
export function shownCatalogue(state) {
  const all = state.data.catalogue ?? []
  const suspended = suspendedSupplierIds(state)
  if (!suspended.size) return all
  return all.map((c) => shownItem(c, suspended)).filter(Boolean)
}

/** Catalogue items still flagged as duplicates (not merged), suspended suppliers' items left out. */
export const duplicatesCount = (state) => len(shownCatalogue(state), isDuplicate)

/** Duplicate groups by barcode → [{ barcode, items }] (only groups with 2+ items from different suppliers). */
export function duplicateGroups(state) {
  const by = new Map()
  for (const c of shownCatalogue(state).filter(isDuplicate)) {
    const k = c.barcode ?? c.duplicateGroup
    by.set(k, [...(by.get(k) ?? []), c])
  }
  return [...by.entries()].filter(([, items]) => items.length > 1).map(([barcode, items]) => ({ barcode, items }))
}

/* ------------------------------------------------------------------ side nav counts */

/** Supply side nav [2] [1] [3]: suppliers at stage new · open disputes · catalogue duplicates. */
export function supplyBadgeCounts(state) {
  return {
    suppliers: len(state.data.suppliers, (s) => s.stage === 'new'),
    disputes: openDisputes(state).length,
    catalogue: duplicatesCount(state),
  }
}

/* ------------------------------------------------------------------ supplier settlements */

/** The open Supply week (or the one with `id`). */
export function supplyWeek(state, id) {
  const list = state.data.supplySettlements ?? []
  return (id ? list.find((w) => w.id === id) : list.find((w) => w.status === 'open')) ?? null
}

/** A dispute's hold is released once `heldReleasedAt` is at or before `now` (a planned release still holds). */
export const holdReleased = (d, now = DEMO_NOW) => Boolean(d?.heldReleasedAt) && Date.parse(d.heldReleasedAt) <= Date.parse(now)

/** Open holds on a week for a supplier → { held, disputeIds }. */
export function heldOn(state, weekId, supplierId, now = DEMO_NOW) {
  const ds = (state.data.disputes ?? []).filter((d) => d.heldOnSettlement === weekId && d.supplierId === supplierId && (d.held ?? 0) > 0 && !holdReleased(d, now))
  return { held: sum(ds, (d) => d.held), disputeIds: ds.map((d) => d.id) }
}

/**
 * The week's drawn lines → [{ supplierId, orders, sales, rate, commission, held, disputeIds, net, status }].
 * status 'partOnHold' («جزء معلّق») while held > 0, else 'ready' («جاهزة»). Nukhba: 98,320 − 3,932.80 − 2,400 = 91,987.20.
 */
export function supplyWeekLines(state, weekId) {
  const w = supplyWeek(state, weekId)
  if (!w) return []
  const lines = (w.lines ?? []).map((l) => {
    const rate = l.rate ?? COMMISSION_RATES.supply
    const commission = percentOf(l.sales, rate)
    const { held, disputeIds } = heldOn(state, w.id, l.supplierId)
    const { charges, chargeIds } = supplyChargesOn(state, w.id, l.supplierId)
    return { ...l, rate, commission, held, disputeIds, charges, chargeIds, net: l.sales - commission - held - charges, status: held > 0 ? 'partOnHold' : 'ready' }
  })
  // A supplier charged on a week with no drawn line (e.g. a dispute refund landing on next week) gets a bare line.
  const drawn = new Set(lines.map((l) => l.supplierId))
  const charged = [...new Set((state.data.supplyCharges ?? []).filter((c) => c.weekId === w.id && c.status !== 'cancelled').map((c) => c.supplierId))]
  for (const supplierId of charged) {
    if (drawn.has(supplierId)) continue
    const { charges, chargeIds } = supplyChargesOn(state, w.id, supplierId)
    lines.push({ supplierId, orders: 0, sales: 0, rate: COMMISSION_RATES.supply, commission: 0, held: 0, disputeIds: [], charges, chargeIds, net: -charges, status: 'ready' })
  }
  return lines
}

/**
 * Charges waiting on a LATER week than the open one (a dispute refund lands on next week, SST-1448-29), newest first;
 * optionally for one supplier. Shown on Commissions and the supplier's week card (review S6).
 */
export function upcomingSupplyCharges(state, supplierId) {
  const open = supplyWeek(state)?.id ?? null
  return (state.data.supplyCharges ?? [])
    .filter((c) => c.status !== 'cancelled' && c.weekId && c.weekId !== open && (!supplierId || c.supplierId === supplierId))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
}

/** Supplier charges (dispute refunds) taken from a week → { charges, chargeIds }. */
export function supplyChargesOn(state, weekId, supplierId) {
  const cs = (state.data.supplyCharges ?? []).filter((c) => c.weekId === weekId && c.supplierId === supplierId && c.status !== 'cancelled')
  return { charges: sum(cs, (c) => c.amount ?? 0), chargeIds: cs.map((c) => c.id) }
}

/**
 * The week's totals (drawn lines + the undrawn `others`) → { sales, commission, held, transfer, suppliers, orders,
 * transferOn }. 486,300 − 19,452 − 2,400 = 464,448 to 31 suppliers on Sun 11 Rajab.
 */
export function supplyWeekTotals(state, weekId) {
  const w = supplyWeek(state, weekId)
  if (!w) return null
  const lines = supplyWeekLines(state, w.id)
  const o = w.others ?? { suppliers: 0, orders: 0, sales: 0 }
  const oCommission = percentOf(o.sales ?? 0, o.rate ?? COMMISSION_RATES.supply)
  const sales = sum(lines, (l) => l.sales) + (o.sales ?? 0)
  const commission = sum(lines, (l) => l.commission) + oCommission
  const held = sum(lines, (l) => l.held)
  const charges = sum(lines, (l) => l.charges ?? 0)
  return {
    id: w.id,
    sales,
    commission,
    held,
    charges,
    transfer: sales - commission - held - charges,
    suppliers: lines.length + (o.suppliers ?? 0),
    orders: sum(lines, (l) => l.orders ?? 0) + (o.orders ?? 0),
    transferOn: w.transferOn,
  }
}
