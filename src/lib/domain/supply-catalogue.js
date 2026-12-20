// Unified catalogue (Wave 6; B 1027:3049 list · 1032:6369 merge · 1034:6750 no duplicates; WAVE6_MAP §2.7, §9.8,
// §10.7, §12.6 Catalogue, §15 Catalogue, §17 #5).
//   Merge   duplicates matched by barcode (supply.js duplicateGroups). Keep one item (default the group's `primary`,
//           CT-1180): status unified, `offers` = every supplier's price, «من 39 ر.س» (the lowest); the others get
//           `mergedInto: <kept id>`. Audit entry (area supply, action supply.catalogue). Role supply.catalogue.
//   Add     «أضف منتج للكتالوج» (not wired in Figma): name AR + EN, category, barcode (8 / 12 / 13 digits, not already in
//           the catalogue), unit → a new CT- item (unified, no offers yet) + audit entry. Role supply.catalogue.
// Draft forms apply…(draft, args) (unit-tested) and store forms …(args) → write(). The auditor acts on nothing.
import { AGGREGATES } from '@/data/seed'
import { write, logEvent } from '@/lib/store/store'
import { DEMO_NOW } from '@/lib/clock'
import { formatAmount } from '@/lib/money'
import { addAudit, nextId } from './audit'
import { currentUser } from './session'
import { can } from './roles'
import { duplicateGroups, duplicatesCount, shownCatalogue, suspendedSupplierIds } from './supply'

const tx = (ar, en) => ({ ar, en })
const len = (a, f) => (a ?? []).filter(f).length

export const CATEGORIES = ['consumables', 'devices', 'sterilisation', 'lab']
export const UNITS = ['box', 'piece', 'pack', 'device']

/** Catalogue rows shown by the status filter. 'listed' = what Figma draws (duplicates + unified, merged ones gone). */
export const STATUS_FILTERS = ['listed', 'duplicate', 'unified', 'pendingReview']

export const itemById = (state, id) => (state.data.catalogue ?? []).find((c) => c.id === id) ?? null
const live = (c) => !c.mergedInto

/**
 * Rows for a filter (seed order: the duplicate group first, as drawn). Read through shownCatalogue: a suspended
 * supplier's offers are left out and items only they sell are hidden (review S2).
 */
export function catalogueRows(state, { status = 'listed', category = 'all', query = '' } = {}, pickName = (n) => n?.ar ?? '') {
  const q = String(query ?? '').trim().toLowerCase()
  return shownCatalogue(state).filter((c) => {
    if (!live(c)) return false
    if (status === 'listed' ? c.status === 'pendingReview' : c.status !== status) return false
    if (category !== 'all' && c.category !== category) return false
    if (!q) return true
    const names = [c.name?.ar, c.name?.en, pickName(c.name)].filter(Boolean).map((s) => String(s).toLowerCase())
    return c.id.toLowerCase().includes(q) || String(c.barcode ?? '').includes(q) || names.some((n) => n.includes(q))
  })
}

/** How many suppliers sell an item: the merged offers, else the drawn supplierCount, else its supplier ids. */
export const supplierCountOf = (c) => (c?.offers?.length > 1 ? c.offers.length : (c?.supplierCount ?? c?.supplierIds?.length ?? 0))

/** The shown price: «من 39 ر.س» for unified items with several offers, else the item's price. → { price, from } */
export function priceOf(c) {
  const offers = (c?.offers ?? []).filter((o) => typeof o.price === 'number')
  if (offers.length > 1) return { price: Math.min(...offers.map((o) => o.price)), from: true }
  return { price: c?.price ?? null, from: Boolean(c?.priceFrom) }
}

/* ------------------------------------------------------------------ stats */

const SEED_BASE = (AGGREGATES.supply?.catalogue ?? []).find((s) => s.key === 'products')?.value ?? 0

/**
 * «منتجات الكتالوج 3,412»: the platform total + items added in this browser − items merged away − items hidden while
 * their only suppliers are suspended.
 */
export function catalogueTotal(state) {
  const added = len(state.data.catalogue, (c) => c.addedBy)
  const merged = len(state.data.catalogue, (c) => c.mergedInto)
  const hidden = len(state.data.catalogue, live) - len(shownCatalogue(state), live)
  return SEED_BASE + added - merged - hidden
}

export const pendingReviewCount = (state) => len(shownCatalogue(state), (c) => live(c) && c.status === 'pendingReview')

export function catalogueStats(state) {
  return { total: catalogueTotal(state), duplicates: duplicatesCount(state), pendingReview: pendingReviewCount(state) }
}

/* ------------------------------------------------------------------ merge */

/** The group a duplicate item belongs to (by barcode). */
export const groupOf = (state, itemId) => duplicateGroups(state).find((g) => g.items.some((c) => c.id === itemId)) ?? null

/** The item kept by default: the group's `primary` (CT-1180 «الأساسي»), else its first item. */
export const defaultKeep = (group) => (group?.items.find((c) => c.primary) ?? group?.items[0])?.id ?? null

/** Validation → null | 'role' | 'group' | 'keep'. */
export function mergeError(role, state, { barcode, keepId }) {
  if (!can(role, 'supply.catalogue')) return 'role'
  const g = duplicateGroups(state).find((x) => x.barcode === barcode)
  if (!g) return 'group'
  if (!g.items.some((c) => c.id === keepId)) return 'keep'
  return null
}

const sarText = (h) => tx(`${formatAmount(h, { decimals: 'auto' })} ر.س`, `SAR ${formatAmount(h, { decimals: 'auto' })}`)

/**
 * «ادمجها» (B 1032:6369 → toast 10.7). Returns { keptId, mergedIds, count, auditId, item } or null.
 */
export function applyMerge(draft, { barcode, keepId }) {
  const who = currentUser(draft)
  if (!who || mergeError(who.role, draft, { barcode, keepId })) return null
  const g = duplicateGroups(draft).find((x) => x.barcode === barcode)
  const keep = itemById(draft, keepId)
  const others = g.items.filter((c) => c.id !== keepId).map((c) => itemById(draft, c.id))
  const all = [keep, ...others]
  const suspended = suspendedSupplierIds(draft)
  const offers = []
  for (const c of all) {
    const list = c.offers?.length ? c.offers : (c.supplierIds ?? []).map((supplierId) => ({ supplierId, price: c.price }))
    for (const o of list) if (!suspended.has(o.supplierId) && !offers.some((x) => x.supplierId === o.supplierId)) offers.push({ supplierId: o.supplierId, price: o.price, itemId: c.id })
  }
  keep.status = 'unified'
  keep.offers = offers
  keep.supplierIds = offers.map((o) => o.supplierId)
  keep.supplierCount = offers.length
  keep.price = Math.min(...offers.map((o) => o.price))
  keep.priceFrom = true
  keep.mergedFrom = others.map((c) => c.id)
  keep.mergedAt = DEMO_NOW
  keep.mergedBy = who.id
  for (const c of others) {
    c.mergedInto = keep.id
    c.mergedAt = DEMO_NOW
    c.mergedBy = who.id
  }
  const n = all.length
  const audit = addAudit(draft, {
    area: 'supply',
    section: 'supply',
    kind: 'change',
    action: 'supply.catalogue',
    change: tx(`دمج ${n} منتجات تحت ${keep.name.ar}`, `Merged ${n} items under ${keep.name.en}`),
    target: { type: 'catalogue', id: keep.id, name: keep.name },
    before: tx(`${n} منتجات مكررة · الباركود ${barcode}`, `${n} duplicate items · barcode ${barcode}`),
    after: tx(`منتج واحد · ${offers.length} مزوّدين · من ${sarText(keep.price).ar}`, `One item · ${offers.length} suppliers · from ${sarText(keep.price).en}`),
    appliesTo: null,
    href: '/supply/catalogue',
    timeline: [
      { text: tx(`دمجها ${who.name?.ar ?? ''}`.trim(), `Merged by ${who.name?.en ?? ''}`.trim()), at: DEMO_NOW },
      { text: tx(`${others.map((c) => c.id).join('، ')} صارت تحت ${keep.id}`, `${others.map((c) => c.id).join(', ')} now under ${keep.id}`), at: DEMO_NOW },
    ],
  })
  keep.mergeAuditId = audit.id
  logEvent(draft, { type: 'supplyCatalogueMerge', barcode, keptId: keep.id, mergedIds: others.map((c) => c.id), auditId: audit.id })
  return { keptId: keep.id, mergedIds: others.map((c) => c.id), count: n, auditId: audit.id, item: keep }
}

/* ------------------------------------------------------------------ add item */

const ARABIC_DIGITS = /[٠-٩]/g
/** Typed barcode → Latin digits only. */
export const cleanBarcode = (raw) => String(raw ?? '').replace(ARABIC_DIGITS, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/\D/g, '')

/**
 * Validation of «أضف منتج للكتالوج» → { nameAr, nameEn, category, unit: true, barcode: 'required' | 'format' |
 * 'taken' } (empty = valid). `taken` carries the id of the item that has the barcode (errors.takenBy).
 */
export function addItemErrors(state, form = {}) {
  const errors = {}
  if (!String(form.nameAr ?? '').trim()) errors.nameAr = true
  if (!String(form.nameEn ?? '').trim()) errors.nameEn = true
  if (!CATEGORIES.includes(form.category)) errors.category = true
  if (!UNITS.includes(form.unit)) errors.unit = true
  const code = cleanBarcode(form.barcode)
  if (!code) errors.barcode = 'required'
  else if (![8, 12, 13].includes(code.length)) errors.barcode = 'format'
  else {
    const hit = (state.data.catalogue ?? []).find((c) => live(c) && c.barcode === code)
    if (hit) {
      errors.barcode = 'taken'
      errors.takenBy = hit.id
    }
  }
  return errors
}

/** «أضفه» → { id, auditId, item } or null (no right / invalid). */
export function applyAddItem(draft, form) {
  const who = currentUser(draft)
  if (!who || !can(who.role, 'supply.catalogue')) return null
  if (Object.keys(addItemErrors(draft, form)).length) return null
  draft.data.catalogue ??= []
  const id = nextId('CT', draft.data.catalogue)
  const name = tx(String(form.nameAr).trim(), String(form.nameEn).trim())
  const item = {
    id,
    name,
    supplierIds: [],
    status: 'unified',
    price: null,
    category: form.category,
    barcode: cleanBarcode(form.barcode),
    unit: form.unit,
    mergedInto: null,
    offers: [],
    addedOn: DEMO_NOW.slice(0, 10),
    addedBy: who.id,
  }
  draft.data.catalogue.push(item)
  const audit = addAudit(draft, {
    area: 'supply',
    section: 'supply',
    kind: 'create',
    action: 'supply.catalogue',
    change: tx(`أضاف ${name.ar} للكتالوج`, `Added ${name.en} to the catalogue`),
    target: { type: 'catalogue', id, name },
    before: null,
    after: tx(`${id} · الباركود ${item.barcode}`, `${id} · barcode ${item.barcode}`),
    appliesTo: null,
    href: '/supply/catalogue',
  })
  item.auditId = audit.id
  logEvent(draft, { type: 'supplyCatalogueAdd', itemId: id, barcode: item.barcode, auditId: audit.id })
  return { id, auditId: audit.id, item }
}

/* ------------------------------------------------------------------ store form */

const run = (fn) => (args) => {
  let out = null
  write((d) => {
    out = fn(d, args)
  })
  return out
}
export const mergeItems = run(applyMerge)
export const addCatalogueItem = run(applyAddItem)
