import { beforeEach, describe, expect, it } from 'vitest'

// Wave 6 disputes & returns + unified catalogue (WAVE6_MAP §7, §9.8, §9.9, §12.3, §17 #2 #4 #5): the three decisions
// (status, hold released, audit, refund charge on the next supply week), the deadline lapse, «اطلب صور زيادة», the
// merge (mergedInto, offers, audit), «أضف منتج للكتالوج» validation, and the role guards (auditor + finance refused).
// Runs on the real store with an in-memory localStorage.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, write, __resetForTests } = await import('@/lib/store/store')
const D = await import('@/lib/domain/supply-disputes')
const C = await import('@/lib/domain/supply-catalogue')
const S = await import('@/lib/domain/supply')
const SS = await import('@/lib/domain/supply-sections')
const { DEMO_NOW } = await import('@/lib/clock')
const { fromHijri } = await import('@/lib/dates')

const SAR = (r) => Math.round(r * 100)
const dispute = (id) => getState().data.disputes.find((d) => d.id === id)
const item = (id) => getState().data.catalogue.find((c) => c.id === id)
const nukhba = (weekId) => S.supplyWeekLines(getState(), weekId).find((l) => l.supplierId === 'SP-0251')
const asRole = (role) => write((s) => void (s.session.asRole = role))

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('disputes list and DR-0142 as seeded', () => {
  it('rows: open DR-0142, RT-0388 collecting, then the closed RT-0381 / DR-0137', () => {
    expect(D.disputeRows(getState()).map((d) => d.id)).toEqual(['DR-0142', 'RT-0388', 'RT-0381', 'DR-0137'])
    expect(D.disputeBadge(dispute('DR-0142'))).toEqual({ key: 'open', resolution: null, tone: 'warning' })
    expect(D.disputeBadge(dispute('RT-0388')).tone).toBe('info')
    expect(D.disputeBadge(dispute('RT-0381'))).toEqual({ key: 'closed', resolution: 'refund', tone: 'success' })
  })
  it('stat: 1 open, 2 days left; RT-0388 belongs to SO-20431', () => {
    expect(D.openDisputeStat(getState())).toEqual({ count: 1, daysLeft: 2 })
    expect(D.orderOf(getState(), dispute('RT-0388')).id).toBe('SO-20431')
    expect(D.facilityOf(getState(), dispute('DR-0142')).id).toBe('FC-0094')
    expect(D.supplierOf(getState(), dispute('DR-0142')).id).toBe('SP-0251')
  })
  it('timeline while open: delivered ✓ · opened ✓ · waiting (current) · release (future)', () => {
    expect(D.disputeTrail(getState(), dispute('DR-0142')).map((s) => [s.key, s.state])).toEqual([
      ['delivered', 'done'],
      ['opened', 'done'],
      ['waiting', 'current'],
      ['release', 'future'],
    ])
    expect(D.disputeTrail(getState(), dispute('RT-0388')).map((s) => s.state)).toEqual(['done', 'current', 'future'])
  })
})

describe('resolve DR-0142', () => {
  it('replace: closed · replaced, still held until receipt (10 Rajab): Nukhba «جزء معلّق» 91,987.20, audit, no charge', () => {
    expect(nukhba().status).toBe('partOnHold')
    const res = D.resolveDispute({ disputeId: 'DR-0142', decision: 'replace' })
    expect(res).toMatchObject({ decision: 'replace', chargeId: null })
    const d = dispute('DR-0142')
    expect(d).toMatchObject({ status: 'closed', resolution: 'replace' })
    expect(d.decision).toMatchObject({ key: 'replace', at: DEMO_NOW, by: 'AD-01', releaseOn: fromHijri(1448, 7, 10) })
    expect(d.heldReleasedAt.slice(0, 10)).toBe(fromHijri(1448, 7, 10))
    // Review S1: the 2,400 stays held until the replacement arrives (planned 10 Rajab), released before the Sun 11 transfer.
    expect(S.holdReleased(d)).toBe(false)
    expect(nukhba()).toMatchObject({ held: SAR(2400), net: SAR(91987.2), status: 'partOnHold' })
    expect(S.heldOn(getState(), 'SST-1448-28', 'SP-0251', `${fromHijri(1448, 7, 10)}T12:00:00+03:00`)).toEqual({ held: 0, disputeIds: [] })
    const a = getState().data.audit[0]
    expect(a).toMatchObject({ id: res.auditId, area: 'supply', action: 'supply.dispute', target: { id: 'DR-0142' } })
    expect(a.after.ar).toBe('انقفل · استبدال')
    expect(getState().data.supplyCharges ?? []).toHaveLength(0)
    expect(S.supplyBadgeCounts(getState()).disputes).toBe(0)
    expect(getState().data.facilities.find((f) => f.id === 'FC-0094').status).toBe('active')
    expect(getState().data.supplyOrders.find((o) => o.id === 'SO-20470').status).toBe('delivered')
  })

  it('refund: released now + a 2,400 charge on Nukhba’s NEXT supply week SST-1448-29', () => {
    const res = D.resolveDispute({ disputeId: 'DR-0142', decision: 'refund' })
    expect(res).toMatchObject({ decision: 'refund', weekId: 'SST-1448-29' })
    const d = dispute('DR-0142')
    expect(d).toMatchObject({ status: 'closed', resolution: 'refund', heldReleasedAt: DEMO_NOW })
    expect(d.decision).toMatchObject({ key: 'refund', chargeId: res.chargeId, weekId: 'SST-1448-29' })
    const charge = getState().data.supplyCharges.find((c) => c.id === res.chargeId)
    expect(charge).toMatchObject({ id: 'SSC-0001', kind: 'disputeRefund', status: 'pending', supplierId: 'SP-0251', weekId: 'SST-1448-29', raisedIn: 'SST-1448-28', amount: SAR(2400), source: { type: 'dispute', id: 'DR-0142' }, auditId: res.auditId })
    // This week: Nukhba back to ready 94,387.20, transfer 466,848 (the hold is gone).
    expect(nukhba()).toMatchObject({ held: 0, net: SAR(94387.2), status: 'ready' })
    expect(S.supplyWeekTotals(getState()).transfer).toBe(SAR(466848))
    // Review S6: the charge is listed as upcoming (next week) for Commissions and Nukhba's week card.
    expect(S.upcomingSupplyCharges(getState()).map((c) => c.id)).toEqual(['SSC-0001'])
    expect(S.upcomingSupplyCharges(getState(), 'SP-0274')).toEqual([])
    // Nit 5: refund → the order reads closed, not «وصل».
    expect(getState().data.supplyOrders.find((o) => o.id === 'SO-20470').status).toBe('closed')
    // Next week exists (7 days later, upcoming) and carries −2,400 for Nukhba; the open week is still SST-1448-28.
    const next = getState().data.supplySettlements.find((w) => w.id === 'SST-1448-29')
    expect(next).toMatchObject({ status: 'upcoming', weekStart: fromHijri(1448, 7, 11), transferOn: fromHijri(1448, 7, 18), financeSettlementId: 'ST-1448-29' })
    expect(S.supplyWeek(getState()).id).toBe('SST-1448-28')
    expect(D.supplyChargesOn(getState(), 'SST-1448-29', 'SP-0251')).toEqual({ charges: SAR(2400), chargeIds: ['SSC-0001'] })
    expect(D.supplierWeekLine(getState(), 'SST-1448-29', 'SP-0251')).toMatchObject({ sales: 0, charges: SAR(2400), net: -SAR(2400) })
    expect(getState().data.audit[0]).toMatchObject({ action: 'supply.dispute', appliesTo: { ar: 'تسوية SST-1448-29' } })
  })

  it('reject: released now, the supplier gets the full amount, no charge', () => {
    const res = D.resolveDispute({ disputeId: 'DR-0142', decision: 'reject' })
    expect(res.chargeId).toBeNull()
    expect(dispute('DR-0142')).toMatchObject({ status: 'closed', resolution: 'rejected', heldReleasedAt: DEMO_NOW })
    expect(nukhba()).toMatchObject({ held: 0, net: SAR(94387.2), status: 'ready' })
    expect(getState().data.audit[0].after.en).toBe('Closed · rejected')
    expect(D.disputeTrail(getState(), dispute('DR-0142')).map((s) => s.key)).toContain('decided.reject')
  })

  it('a closed dispute cannot be decided again; unknown decisions are refused', () => {
    expect(D.resolveDispute({ disputeId: 'DR-0142', decision: 'maybe' })).toBeNull()
    D.resolveDispute({ disputeId: 'DR-0142', decision: 'reject' })
    expect(D.resolveDispute({ disputeId: 'DR-0142', decision: 'refund' })).toBeNull()
    expect(D.resolveDispute({ disputeId: 'RT-0388', decision: 'refund' })).toBeNull()
  })
})

describe('deadline lapse (10 Rajab)', () => {
  it('reads are pure: a lapsed dispute is no longer open (badge / needs attention) before anything writes', () => {
    const later = fromHijri(1448, 7, 11)
    expect(S.openDisputes(getState()).map((d) => d.id)).toEqual(['DR-0142'])
    expect(S.openDisputes(getState(), later)).toEqual([])
    expect(dispute('DR-0142').status).toBe('open')
  })

  it('never fires on 8 Rajab; on 11 Rajab DR-0142 closes as a refund to the facility with the charge', () => {
    expect(D.hasLapsed(getState())).toBe(false)
    expect(D.settleLapsedDisputes({})).toEqual([])
    expect(dispute('DR-0142').status).toBe('open')
    const later = fromHijri(1448, 7, 11)
    expect(D.hasLapsed(getState(), later)).toBe(true)
    expect(D.settleLapsedDisputes({ today: later })).toEqual(['DR-0142'])
    const d = dispute('DR-0142')
    expect(d).toMatchObject({ status: 'closed', resolution: 'refund', decision: { key: 'lapsed', by: null } })
    expect(getState().data.supplyCharges[0]).toMatchObject({ supplierId: 'SP-0251', weekId: 'SST-1448-29', amount: SAR(2400) })
    expect(nukhba().status).toBe('ready')
  })
})

describe('ask for more photos (shared MessageDialog → messageSupply, about = the dispute)', () => {
  it('a message to FC-0094 about DR-0142 shows on the case path', () => {
    const res = SS.messageSupply({ target: 'facility', id: 'FC-0094', body: 'صور أوضح لو سمحتوا', channels: ['portal', 'sms'], about: 'DR-0142' })
    expect(res).toBeTruthy()
    expect(D.photoRequestsOf(getState(), dispute('DR-0142'))).toHaveLength(1)
    expect(D.disputeTrail(getState(), dispute('DR-0142')).map((s) => s.key)).toEqual(['delivered', 'opened', 'photosAsked', 'waiting', 'release'])
  })
})

describe('catalogue: a suspended supplier’s offers are hidden (review S2)', () => {
  const suspend = (id) => write((s) => void (s.data.suppliers.find((x) => x.id === id).stage = 'suspended'))
  const unsuspend = (id) => write((s) => void (s.data.suppliers.find((x) => x.id === id).stage = 'approved'))
  it('Gulf suspended: CT-1180 (only Gulf) leaves, CT-0914 / CT-0420 lose one supplier; reactivating brings them back', () => {
    suspend('SP-0274')
    const rows = C.catalogueRows(getState())
    expect(rows.map((c) => c.id)).toEqual(['CT-2207', 'CT-2251', 'CT-0914', 'CT-0420'])
    expect(rows.find((c) => c.id === 'CT-0914')).toMatchObject({ supplierIds: ['SP-0251', 'SP-0262'], supplierCount: 5 })
    expect(rows.find((c) => c.id === 'CT-0420')).toMatchObject({ supplierIds: ['SP-0251'], supplierCount: 3 })
    expect(S.duplicatesCount(getState())).toBe(2)
    expect(C.pendingReviewCount(getState())).toBe(8)
    expect(item('CT-1180').supplierIds).toEqual(['SP-0274']) // nothing deleted
    unsuspend('SP-0274')
    expect(C.catalogueRows(getState()).map((c) => c.id)).toEqual(['CT-1180', 'CT-2207', 'CT-2251', 'CT-0914', 'CT-0420'])
    expect(S.duplicatesCount(getState())).toBe(3)
  })
  it('a unified item recomputes «من N» without the suspended offer', () => {
    const offers = [{ supplierId: 'SP-0251', price: 3900 }, { supplierId: 'SP-0274', price: 3500 }]
    const shown = S.shownItem({ id: 'X', supplierIds: ['SP-0251', 'SP-0274'], offers, price: 3500, priceFrom: true }, new Set(['SP-0274']))
    expect(shown).toMatchObject({ supplierIds: ['SP-0251'], offers: [offers[0]], price: 3900 })
    expect(S.shownItem({ id: 'Y', supplierIds: [], offers: [] }, new Set(['SP-0274']))).toMatchObject({ id: 'Y' })
  })
})

describe('catalogue merge', () => {
  it('seed: one group of 3 by barcode 6281100294417, default keep CT-1180', () => {
    const groups = S.duplicateGroups(getState())
    expect(groups).toHaveLength(1)
    expect(groups[0].barcode).toBe('6281100294417')
    expect(C.defaultKeep(groups[0])).toBe('CT-1180')
    expect(C.catalogueStats(getState())).toEqual({ total: 3412, duplicates: 3, pendingReview: 12 })
    expect(C.catalogueRows(getState()).map((c) => c.id)).toEqual(['CT-1180', 'CT-2207', 'CT-2251', 'CT-0914', 'CT-0420'])
  })
  it('keeps CT-1180 unified with 3 offers «من 39», the others mergedInto CT-1180, audit, no duplicates left', () => {
    const res = C.mergeItems({ barcode: '6281100294417', keepId: 'CT-1180' })
    expect(res).toMatchObject({ keptId: 'CT-1180', mergedIds: ['CT-2207', 'CT-2251'], count: 3 })
    const keep = item('CT-1180')
    expect(keep.status).toBe('unified')
    expect(keep.offers.map((o) => [o.supplierId, o.price])).toEqual([
      ['SP-0274', SAR(42)],
      ['SP-0251', SAR(39)],
      ['SP-0318', SAR(44)],
    ])
    expect(C.priceOf(keep)).toEqual({ price: SAR(39), from: true })
    expect(C.supplierCountOf(keep)).toBe(3)
    expect(item('CT-2207').mergedInto).toBe('CT-1180')
    expect(item('CT-2251').mergedInto).toBe('CT-1180')
    expect(S.duplicatesCount(getState())).toBe(0)
    expect(S.duplicateGroups(getState())).toEqual([])
    expect(S.supplyBadgeCounts(getState()).catalogue).toBe(0)
    expect(C.catalogueRows(getState()).map((c) => c.id)).toEqual(['CT-1180', 'CT-0914', 'CT-0420'])
    expect(C.catalogueTotal(getState())).toBe(3410)
    expect(getState().data.audit[0]).toMatchObject({ id: res.auditId, area: 'supply', action: 'supply.catalogue', target: { type: 'catalogue', id: 'CT-1180' } })
  })
  it('refuses an unknown group or a keep id outside the group', () => {
    expect(C.mergeItems({ barcode: '000', keepId: 'CT-1180' })).toBeNull()
    expect(C.mergeItems({ barcode: '6281100294417', keepId: 'CT-0914' })).toBeNull()
  })
  it('filters: status, category, search', () => {
    expect(C.catalogueRows(getState(), { status: 'pendingReview' })).toHaveLength(12)
    expect(C.catalogueRows(getState(), { status: 'listed', category: 'devices' }).map((c) => c.id)).toEqual(['CT-0420'])
    expect(C.catalogueRows(getState(), { query: 'nitrile' }).map((c) => c.id)).toEqual(['CT-1180', 'CT-2207'])
    expect(C.catalogueRows(getState(), { query: 'CT-0914' }).map((c) => c.id)).toEqual(['CT-0914'])
  })
})

describe('add catalogue item', () => {
  const ok = { nameAr: 'قفازات لاتكس L', nameEn: 'Latex gloves L', category: 'consumables', barcode: '6281100294424', unit: 'box' }
  it('validation: every field, barcode length and a barcode already in the catalogue', () => {
    expect(C.addItemErrors(getState(), {})).toEqual({ nameAr: true, nameEn: true, category: true, unit: true, barcode: 'required' })
    expect(C.addItemErrors(getState(), { ...ok, barcode: '12345' }).barcode).toBe('format')
    expect(C.addItemErrors(getState(), { ...ok, barcode: '٦٢٨١١٠٠٢٩٤٤١٧' })).toEqual({ barcode: 'taken', takenBy: 'CT-1180' })
    expect(C.addItemErrors(getState(), ok)).toEqual({})
  })
  it('adds CT-3413 (unified, no offers yet) with an audit entry; the total goes up', () => {
    const res = C.addCatalogueItem(ok)
    expect(res.id).toBe('CT-3413')
    expect(item('CT-3413')).toMatchObject({ status: 'unified', category: 'consumables', barcode: '6281100294424', unit: 'box', offers: [], addedBy: 'AD-01' })
    expect(getState().data.audit[0]).toMatchObject({ action: 'supply.catalogue', target: { id: 'CT-3413' } })
    expect(C.catalogueTotal(getState())).toBe(3413)
    expect(C.addCatalogueItem({ ...ok, nameAr: '' })).toBeNull()
  })
})

describe('role guards (domain): the auditor and finance act on nothing here', () => {
  for (const role of ['auditor', 'finance', 'financeManager']) {
    it(`${role} refused`, () => {
      asRole(role)
      const before = getState().data.audit.length
      expect(D.resolveDispute({ disputeId: 'DR-0142', decision: 'replace' })).toBeNull()
      expect(SS.messageSupply({ target: 'facility', id: 'FC-0094', body: 'صور', channels: ['portal', 'email'], about: 'DR-0142' })).toBeNull()
      expect(C.mergeItems({ barcode: '6281100294417', keepId: 'CT-1180' })).toBeNull()
      expect(C.addCatalogueItem({ nameAr: 'أ', nameEn: 'A', category: 'lab', barcode: '12345678', unit: 'box' })).toBeNull()
      expect(dispute('DR-0142').status).toBe('open')
      expect(S.duplicatesCount(getState())).toBe(3)
      expect(getState().data.audit.length).toBe(before)
      expect(D.decisionError(role, dispute('DR-0142'), 'replace')).toBe('role')
      expect(D.canDecideDispute(role, dispute('DR-0142'))).toBe(false)
    })
  }
  it('the supply admin can decide', () => {
    asRole('supply')
    expect(D.canDecideDispute('supply', dispute('DR-0142'))).toBe(true)
    expect(D.resolveDispute({ disputeId: 'DR-0142', decision: 'reject' })).not.toBeNull()
  })
})
