// Wave 6 Supply plumbing (WAVE6_MAP §12 + § Lead decisions): order money ties, the supplier week (Nukhba held),
// scores, side nav counts, SP-0318 documents, DR-0142, the catalogue duplicates, FC-0112's latest orders, Noof.
import { describe, expect, it } from 'vitest'
import { SEED } from '@/data/seed'
import { seedState } from '@/lib/store/store'
import { sar, withVat } from '@/lib/money'
import { addDays, fromHijri } from '@/lib/dates'
import { ROUTE_IDS } from '@/data/static-ids'
import { can } from '@/lib/domain/roles'
import { navCounts } from '@/lib/domain/counts'
import * as S from '@/lib/domain/supply'

const d = SEED.data
const byId = (list, id) => list.find((x) => x.id === id)
const state = seedState()

describe('orders: pre-VAT items, VAT half up, 4% commission off the supplier net', () => {
  it('SO-20488: 16,043.48 + 2,406.52 = 18,450 · commission 641.74 · net 17,808.26', () => {
    const o = byId(d.supplyOrders, 'SO-20488')
    expect(S.orderAmounts(o)).toEqual({ itemsValue: sar(16043.48), vat: sar(2406.52), total: sar(18450), rate: 0.04, commission: sar(641.74), supplierNet: sar(17808.26) })
    const lines = o.lines.reduce((s, l) => s + l.amount, 0)
    expect(lines).toBe(sar(13140))
    expect(lines + o.otherItems.amount).toBe(o.itemsValue)
    expect(o.lines.length + o.otherItems.count).toBe(o.items)
  })
  it('every order stores itemsValue / vat / total / rate that tie; drawn totals kept (SO-20476 6,980.01 cannot tie)', () => {
    for (const o of d.supplyOrders) {
      expect(o.total, o.id).toBe(withVat(o.itemsValue))
      expect(o.rate, o.id).toBe(0.04)
    }
    const drawn = { 'SO-20488': 18450, 'SO-20481': 42300, 'SO-20470': 12760, 'SO-20462': 3240, 'SO-20455': 9860, 'SO-20431': 3200 }
    for (const [id, t] of Object.entries(drawn)) expect(byId(d.supplyOrders, id).total, id).toBe(sar(t))
    expect(byId(d.supplyOrders, 'SO-20476').total).toBe(sar(6980.01))
  })
  it('still 17 waiting for the supplier, oldest 7 Rajab', () => {
    const w = d.supplyOrders.filter((o) => o.status === 'waitingSupplier')
    expect(w).toHaveLength(17)
    expect(w.map((o) => o.at).sort()[0].slice(0, 10)).toBe(fromHijri(1448, 7, 7))
  })
})

describe('supplier week SST-1448-28 (4–10 Rajab, transfer Sun 11 Rajab)', () => {
  it('lines: Gulf ready · Nukhba part on hold 91,987.20 · Al Seha ready', () => {
    const lines = Object.fromEntries(S.supplyWeekLines(state).map((l) => [l.supplierId, l]))
    expect(lines['SP-0274']).toMatchObject({ sales: sar(142600), commission: sar(5704), held: 0, net: sar(136896), status: 'ready' })
    expect(lines['SP-0251']).toMatchObject({ sales: sar(98320), commission: sar(3932.8), held: sar(2400), net: sar(91987.2), status: 'partOnHold', disputeIds: ['DR-0142'] })
    expect(lines['SP-0262']).toMatchObject({ sales: sar(61450), commission: sar(2458), held: 0, net: sar(58992), status: 'ready' })
  })
  it('totals: 486,300 − 19,452 − 2,400 = 464,448 to 31 suppliers (Figma 466,848 has no hold)', () => {
    const t = S.supplyWeekTotals(state)
    expect(t).toMatchObject({ sales: sar(486300), commission: sar(19452), held: sar(2400), transfer: sar(464448), suppliers: 31, orders: 412, transferOn: fromHijri(1448, 7, 11) })
    const w = S.supplyWeek(state)
    expect(w).toMatchObject({ weekStart: fromHijri(1448, 7, 4), weekEnd: fromHijri(1448, 7, 10), financeSettlementId: 'ST-1448-28' })
  })
  it('releasing the hold puts Nukhba back to ready at 94,387.20', () => {
    const s = seedState()
    s.data.disputes.find((x) => x.id === 'DR-0142').heldReleasedAt = '2026-12-17T16:30:00+03:00'
    expect(S.supplyWeekLines(s).find((l) => l.supplierId === 'SP-0251')).toMatchObject({ held: 0, net: sar(94387.2), status: 'ready' })
  })
  it('the Supply commission is a rule (4%) and Finance ST-1448-28 has no supplier lines', () => {
    expect(d.rules.commissions.supply).toBe(0.04)
    expect(S.supplyRate(state)).toBe(0.04)
    expect(byId(d.settlements, 'ST-1448-28').lines.some((l) => /^SP-/.test(l.providerId))).toBe(false)
  })
})

describe('supplier scores (30/25/20/15/10)', () => {
  it('every drawn supplier comes out as drawn', () => {
    const drawn = { 'SP-0274': 4.8, 'SP-0251': 4.5, 'SP-0262': 4.6, 'SP-0233': 3.9 }
    for (const [id, r] of Object.entries(drawn)) expect(S.supplierScore(byId(d.suppliers, id)), id).toBe(r)
    expect(S.supplierScoreExact(byId(d.suppliers, 'SP-0274'))).toBe(4.79)
    expect(S.supplierScore(byId(d.suppliers, 'SP-0318'))).toBeNull()
    expect(S.onTimePercent(byId(d.suppliers, 'SP-0274'))).toBe(96)
    for (const s of d.suppliers) expect(s.rating, s.id).toBeUndefined()
  })
})

describe('side nav counts and requests', () => {
  it('suppliers [2] · disputes [1] · catalogue [3]; sidebar Supply 3', () => {
    expect(S.supplyBadgeCounts(state)).toEqual({ suppliers: 2, disputes: 1, catalogue: 3 })
    expect(S.duplicatesCount(state)).toBe(3)
    expect(navCounts(state).supply).toBe(3)
    expect(S.joinRequests(state)).toEqual({ total: 2, missingDocument: 1 })
    expect(S.approvedSuppliersCount(state)).toBe(46)
  })
  it('SP-0318: 2 of 3 verified, the warehouse licence uploaded and pending; Approve disabled', () => {
    const sp = byId(d.suppliers, 'SP-0318')
    expect(S.docsProgress(sp)).toEqual({ done: 2, total: 3, open: ['warehouseLicence'], firstOpen: 'warehouseLicence' })
    expect(sp.documents.find((x) => x.key === 'warehouseLicence').state).toBe('uploaded')
    expect(S.canApproveSupplier(sp)).toBe(false)
    const ready = { ...sp, documents: sp.documents.map((x) => ({ ...x, state: 'verified' })) }
    expect(S.canApproveSupplier(ready)).toBe(true)
    // Checked by an admin with Supply access (Reem), never support's Sara.
    for (const x of sp.documents.filter((y) => y.checkedBy)) expect(x.checkedBy).toBe('AD-01')
  })
  it('SP-0315 misses the warehouse licence; SP-0233 is suspended for the expired licence', () => {
    expect(S.docsProgress(byId(d.suppliers, 'SP-0315')).open).toEqual(['warehouseLicence'])
    expect(byId(d.suppliers, 'SP-0233').suspension.text.en).toBe('Warehouse licence expired')
    expect(byId(d.audit, 'AU-20833').reason.en).toBe('Warehouse licence expired')
  })
})

describe('DR-0142, returns, catalogue, FC-0112, Noof', () => {
  it('DR-0142: deadline = opened + 5 days, 2 days left, 2,400 held, 3 claims, 7 files, no decision', () => {
    const dr = byId(d.disputes, 'DR-0142')
    expect(dr.deadline).toBe(addDays(dr.openedOn, 5))
    expect(S.disputeDaysLeft(dr)).toBe(2)
    expect(S.disputeLapsed(dr)).toBe(false)
    expect(S.disputeLapsed(dr, addDays(dr.deadline, 1))).toBe(true)
    expect(dr).toMatchObject({ held: sar(2400), decision: null, heldOnSettlement: 'SST-1448-28' })
    expect(dr.claims.map((c) => c.party)).toEqual(['facility', 'supplier', 'carrier'])
    expect(dr.attachments.flatMap((a) => a.files)).toHaveLength(7)
  })
  it('RT-0388 belongs to SO-20431 (same facility and supplier)', () => {
    const rt = byId(d.disputes, 'RT-0388')
    const so = byId(d.supplyOrders, rt.orderId)
    expect(so).toMatchObject({ id: 'SO-20431', facilityId: rt.facilityId, supplierId: rt.supplierId, returnId: 'RT-0388', status: 'hasReturn' })
  })
  it('duplicates share barcode 6281100294417 (pre-merge), each with its own offer', () => {
    const [g] = S.duplicateGroups(state)
    expect(g.barcode).toBe('6281100294417')
    expect(g.items.map((c) => c.id)).toEqual(['CT-1180', 'CT-2207', 'CT-2251'])
    for (const c of g.items) expect(c.offers).toHaveLength(1)
    for (const c of d.catalogue) expect(c.category, c.id).toBeTruthy()
  })
  it('FC-0112: latest orders are SO-20488 · SO-20455 · SO-20431; buying not blocked', () => {
    const fc = byId(d.facilities, 'FC-0112')
    const latest = d.supplyOrders.filter((o) => o.facilityId === 'FC-0112').sort((a, b) => b.at.localeCompare(a.at)).map((o) => o.id)
    expect(latest).toEqual(['SO-20488', 'SO-20455', 'SO-20431'])
    expect(fc).toMatchObject({ buyingBlocked: false, monthlyLimit: sar(300000), payment: { terms: 'net30' } })
    expect(Math.round((fc.noofSuggestions.accepted * 100) / fc.noofSuggestions.total)).toBe(72)
  })
  it('Noof for Supply: drawn values, auto-send off and locked', () => {
    expect(d.supplyNoof).toMatchObject({ refillSuggestions: true, expiryWarning: { on: true, days: 90 }, priceCompare: { on: true, offers: 3 }, autoSend: false, autoSendLocked: true, suggestionLimit: sar(5000), checkAt: '06:00', language: 'user' })
  })
})

describe('routes and roles', () => {
  it('every supplier (requests included) pre-renders under /supply/suppliers; RT- returns under disputes', () => {
    const sup = ROUTE_IDS.suppliers()
    for (const id of ['SP-0318', 'SP-0315', 'SP-0274']) expect(sup).toContain(id)
    expect(ROUTE_IDS.supplierRequests()).toEqual(['SP-0318', 'SP-0315'])
    expect(ROUTE_IDS.supplyOrders()).toEqual(expect.arrayContaining(['SO-20488', 'SO-20455', 'SO-20431']))
    expect(ROUTE_IDS.disputes()).toEqual(expect.arrayContaining(['DR-0142', 'RT-0388']))
    expect(ROUTE_IDS.facilities()).toContain('FC-0112')
  })
  it('every Supply action: super + supply only', () => {
    const actions = ['supplier.review', 'supplier.invite', 'supplier.suspend', 'supply.blockBuying', 'supply.commission', 'supply.catalogue', 'supply.dispute', 'supply.noof', 'supply.message']
    for (const a of actions) {
      expect(can('super', a), a).toBe(true)
      expect(can('supply', a), a).toBe(true)
      for (const r of ['operations', 'support', 'finance', 'financeManager', 'marketing', 'auditor']) expect(can(r, a), `${r} ${a}`).toBe(false)
    }
  })
})
