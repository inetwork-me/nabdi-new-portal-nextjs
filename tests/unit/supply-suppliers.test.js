import { beforeEach, describe, expect, it } from 'vitest'

// Nabdi Supply suppliers and facilities (WAVE6_MAP §3–§5, §9.1–§9.5, §9.10, §15): SP-0318 2 of 3 → verify → approve,
// return / reject state changes + audit, suspend / unsuspend, block / unblock buying, invite validation, role guards.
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
const { navCounts } = await import('@/lib/domain/counts')
const S = await import('@/lib/domain/supply')
const X = await import('@/lib/domain/supply-suppliers')

const supplier = (id) => getState().data.suppliers.find((s) => s.id === id)
const facility = (id) => getState().data.facilities.find((f) => f.id === id)
const audit = (id) => getState().data.audit.find((a) => a.id === id)
const asRole = (role) => write((s) => void (s.session.asRole = role))

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('SP-0318 request: 2 of 3 → verify → approve', () => {
  it('starts at 2 of 3 with the warehouse licence uploaded, approve disabled', () => {
    const s = supplier('SP-0318')
    expect(S.docsProgress(s)).toMatchObject({ done: 2, total: 3, firstOpen: 'warehouseLicence' })
    expect(X.supplierPhase(s)).toBe('docs')
    expect(S.canApproveSupplier(s)).toBe(false)
    expect(X.approveSupplier({ supplierId: 'SP-0318' })).toBe(false)
    expect(supplier('SP-0318').stage).toBe('new')
  })

  it('«تأكّدت منه» verifies the licence (acting admin, now), no audit; approve turns on', () => {
    const before = getState().data.audit.length
    const res = X.verifySupplierDocument({ supplierId: 'SP-0318', key: 'warehouseLicence' })
    expect(res).toEqual({ key: 'warehouseLicence', done: 3, total: 3, complete: true })
    const s = supplier('SP-0318')
    const doc = s.documents.find((d) => d.key === 'warehouseLicence')
    expect(doc).toMatchObject({ state: 'verified', checkedBy: 'AD-01' })
    expect(doc.checkedAt).toMatch(/^2026-12-17T/)
    expect(X.supplierPhase(s)).toBe('ready')
    expect(S.canApproveSupplier(s)).toBe(true)
    expect(getState().data.audit.length).toBe(before)
    expect(getState().log[0]).toMatchObject({ type: 'supplierDocVerified', supplierId: 'SP-0318' })
    // a verified document can't be verified twice; a missing one can't be verified at all
    expect(X.verifySupplierDocument({ supplierId: 'SP-0318', key: 'warehouseLicence' })).toBe(false)
    expect(X.verifySupplierDocument({ supplierId: 'SP-0315', key: 'warehouseLicence' })).toBe(false)
  })

  it('approve: stage approved today at 4%, audit entry, badge 2 → 1, approved 46 → 47', () => {
    expect(navCounts(getState()).supply).toBe(3)
    expect(S.approvedSuppliersCount(getState())).toBe(46)
    X.verifySupplierDocument({ supplierId: 'SP-0318', key: 'warehouseLicence' })
    const id = X.approveSupplier({ supplierId: 'SP-0318' })
    expect(id).toMatch(/^AU-\d+$/)
    const s = supplier('SP-0318')
    expect(s).toMatchObject({ stage: 'approved', status: 'approved', approvedOn: '2026-12-17', rate: 0.04 })
    expect(s.approval.auditId).toBe(id)
    expect(audit(id)).toMatchObject({ area: 'supply', action: 'supplier.approve', target: { type: 'supplier', id: 'SP-0318' }, href: '/supply/suppliers/SP-0318' })
    expect(audit(id).by.id).toBe('AD-01')
    expect(getState().log[0]).toMatchObject({ type: 'supplierApproved', channels: ['sms', 'email'] })
    expect(S.supplyBadgeCounts(getState()).suppliers).toBe(1)
    expect(navCounts(getState()).supply).toBe(2)
    expect(S.approvedSuppliersCount(getState())).toBe(47)
    expect(X.isRequestStage(s)).toBe(false)
  })
})

describe('return and reject', () => {
  it('return: what is missing + note, the document becomes returned, stage returned, audit', () => {
    expect(X.returnSupplier({ supplierId: 'SP-0318', missing: 'warehouseLicence', note: '' })).toBe(false)
    expect(X.returnSupplier({ supplierId: 'SP-0318', missing: 'nope', note: 'x' })).toBe(false)
    const id = X.returnSupplier({ supplierId: 'SP-0318', missing: 'warehouseLicence', note: 'العنوان ما يطابق السجل' })
    const s = supplier('SP-0318')
    expect(s.stage).toBe('returned')
    expect(X.supplierPhase(s)).toBe('returned')
    expect(X.supplierStatus(s)).toBe('returned')
    expect(s.documents.find((d) => d.key === 'warehouseLicence').state).toBe('returned')
    expect(s.returned).toMatchObject({ missing: 'warehouseLicence', auditId: id })
    expect(audit(id)).toMatchObject({ action: 'supplier.return', reason: { ar: 'رخصة المستودع' }, note: { ar: 'العنوان ما يطابق السجل' } })
    expect(X.isRequestStage(s)).toBe(true)
    expect(S.supplyBadgeCounts(getState()).suppliers).toBe(1)
    // a returned request can't be approved or returned again, but can be reminded and rejected
    expect(X.returnSupplier({ supplierId: 'SP-0318', missing: 'cr', note: 'x' })).toBe(false)
    expect(X.remindSupplier({ supplierId: 'SP-0318' })).toEqual({ channels: ['sms', 'email'] })
    expect(X.rejectSupplier({ supplierId: 'SP-0318', reason: 'docsMismatch' })).toMatch(/^AU-/)
  })

  it('a missing document stays missing when the request is returned for it (SP-0315)', () => {
    X.returnSupplier({ supplierId: 'SP-0315', missing: 'warehouseLicence', note: 'ارفعوا الرخصة' })
    expect(supplier('SP-0315').documents.find((d) => d.key === 'warehouseLicence').state).toBe('missing')
  })

  it('reject: reason required (+ note for «سبب ثاني»), reapply after 90 days, audit', () => {
    expect(X.rejectSupplier({ supplierId: 'SP-0318', reason: '' })).toBe(false)
    expect(X.rejectSupplier({ supplierId: 'SP-0318', reason: 'other', note: ' ' })).toBe(false)
    const id = X.rejectSupplier({ supplierId: 'SP-0318', reason: 'licenceInvalid', note: '' })
    const s = supplier('SP-0318')
    expect(s).toMatchObject({ stage: 'rejected', status: 'rejected' })
    expect(s.rejection).toMatchObject({ reason: 'licenceInvalid', reapplyOn: '2027-03-17', auditId: id, note: null })
    expect(audit(id)).toMatchObject({ action: 'supplier.reject', after: { ar: 'مرفوض' }, reason: { ar: 'رخصة المستودع مو سارية' } })
    expect(X.supplierPhase(s)).toBe('rejected')
    expect(X.rejectSupplier({ supplierId: 'SP-0318', reason: 'other', note: 'x' })).toBe(false)
    expect(navCounts(getState()).supply).toBe(2)
  })
})

describe('supplier profile: SP-0274 score, suspend, unsuspend', () => {
  it('SP-0274 reads 4.8 · 96% · its week line', () => {
    const s = supplier('SP-0274')
    expect(S.supplierScore(s)).toBe(4.8)
    expect(S.onTimePercent(s)).toBe(96)
    const line = S.supplyWeekLines(getState()).find((l) => l.supplierId === 'SP-0274')
    expect(line).toMatchObject({ orders: 52, sales: 14260000, commission: 570400, held: 0, net: 13689600, status: 'ready' })
    expect(X.supplierOrders(getState(), 'SP-0274')[0].id).toBe('SO-20492')
  })

  it('suspend: reason required, stage suspended, open orders noted, audit; unsuspend back to approved', () => {
    expect(X.suspendSupplier({ supplierId: 'SP-0274', reason: 'nope' })).toBe(false)
    const open = X.openOrdersOf(getState(), 'SP-0274').length
    expect(open).toBeGreaterThan(0)
    const id = X.suspendSupplier({ supplierId: 'SP-0274', reason: 'warehouseLicenceExpired' })
    const s = supplier('SP-0274')
    expect(s).toMatchObject({ stage: 'suspended', status: 'suspended', suspendedOn: '2026-12-17' })
    expect(s.suspension).toMatchObject({ reason: 'warehouseLicenceExpired', openOrders: open, auditId: id, text: { ar: 'رخصة المستودع انتهت' } })
    expect(audit(id)).toMatchObject({ action: 'supplier.suspend', appliesTo: { ar: 'الطلبات الجديدة بس' } })
    expect(audit(id).timeline[1].text.en).toBe(`Its open orders (${open}) still deliver`)
    // its open orders are untouched
    expect(X.openOrdersOf(getState(), 'SP-0274').length).toBe(open)
    expect(S.approvedSuppliersCount(getState())).toBe(45)
    const back = X.unsuspendSupplier({ supplierId: 'SP-0274' })
    expect(audit(back)).toMatchObject({ action: 'supplier.unsuspend', before: { en: 'Suspended' }, after: { en: 'Approved' } })
    expect(supplier('SP-0274')).toMatchObject({ stage: 'approved', status: 'approved' })
    expect(supplier('SP-0274').suspension).toBeUndefined()
    expect(supplier('SP-0274').lastSuspension.reason).toBe('warehouseLicenceExpired')
  })

  it('SP-0233 (suspended, licence expired) can be reactivated; an approved supplier cannot be unsuspended', () => {
    expect(X.unsuspendSupplier({ supplierId: 'SP-0251' })).toBe(false)
    const id = X.unsuspendSupplier({ supplierId: 'SP-0233' })
    expect(id).toMatch(/^AU-/)
    expect(supplier('SP-0233').stage).toBe('approved')
    expect(audit(id).reason).toEqual({ ar: 'رخصة المستودع انتهت', en: 'Warehouse licence expired' })
  })
})

describe('facility: FC-0112 block / unblock buying', () => {
  it('reads Noof 72%, status from disputes, latest orders as drawn', () => {
    const st = getState()
    expect(X.noofAcceptedPercent(facility('FC-0112'))).toBe(72)
    expect(X.facilityStatus(st, facility('FC-0112'))).toBe('active')
    expect(X.facilityStatus(st, facility('FC-0094'))).toBe('inDispute')
    expect(X.facilityStatus(st, facility('FC-0158'))).toBe('noOrders')
    expect(X.facilityOrders(st, 'FC-0112').map((o) => o.id)).toEqual(['SO-20488', 'SO-20455', 'SO-20431'])
  })

  it('block → buyingBlocked + audit; twice refused; unblock → back', () => {
    const id = X.blockFacilityBuying({ facilityId: 'FC-0112' })
    expect(id).toMatch(/^AU-/)
    expect(facility('FC-0112').buyingBlocked).toMatchObject({ byId: 'AD-01', auditId: id, openOrders: 1 })
    expect(X.facilityStatus(getState(), facility('FC-0112'))).toBe('buyingBlocked')
    expect(audit(id)).toMatchObject({ action: 'supply.blockBuying', target: { type: 'facility', id: 'FC-0112' }, appliesTo: { en: 'New orders only' } })
    expect(X.blockFacilityBuying({ facilityId: 'FC-0112' })).toBe(false)
    const back = X.unblockFacilityBuying({ facilityId: 'FC-0112' })
    expect(audit(back).action).toBe('supply.unblockBuying')
    expect(facility('FC-0112').buyingBlocked).toBe(false)
    expect(X.unblockFacilityBuying({ facilityId: 'FC-0112' })).toBe(false)
  })
})

describe('invite', () => {
  it('validation: name, Saudi mobile and email are all needed (SMS + email, never one channel)', () => {
    expect(X.inviteErrors({})).toEqual({ name: 'required', mobile: 'required', email: 'required' })
    expect(X.inviteErrors({ name: 'x', mobile: '12345', email: 'nope' })).toEqual({ mobile: 'invalid', email: 'invalid' })
    expect(X.inviteErrors({ name: 'شركة الإمداد الأولى للتوريد', mobile: '50 000 0000', email: 'procurement@alimdad-supply.sa' })).toEqual({})
    expect(X.inviteSupplier({ name: 'x', mobile: '', email: 'a@b.sa' })).toBe(false)
  })

  it('sends by SMS and email, logs it and writes an audit entry', () => {
    const res = X.inviteSupplier({ name: 'شركة الإمداد الأولى للتوريد', mobile: '50 000 0000', email: 'procurement@alimdad-supply.sa' })
    expect(res.channels).toEqual(['sms', 'email'])
    expect(audit(res.auditId)).toMatchObject({ action: 'supplier.invite', area: 'supply' })
    expect(getState().log[0]).toMatchObject({ type: 'supplierInvite', email: 'procurement@alimdad-supply.sa', channels: ['sms', 'email'] })
  })
})

describe('messages', () => {
  it('never one channel alone, never portal + nothing else', () => {
    expect(X.messageErrors({ body: 'x', channels: ['email'] })).toEqual({ channels: true })
    expect(X.messageErrors({ body: 'x', channels: ['portal'] })).toEqual({ channels: true })
    expect(X.messageErrors({ body: '', channels: ['portal', 'email'] })).toEqual({ body: true })
    expect(X.messageSupplyParty({ kind: 'facility', id: 'FC-0112', body: 'مرحبا', channels: ['portal', 'sms'] })).toEqual({ channels: ['portal', 'sms'] })
    expect(getState().log[0]).toMatchObject({ type: 'facilityMessage', facilityId: 'FC-0112' })
  })
})

describe('role guards (domain)', () => {
  for (const role of ['auditor', 'finance', 'financeManager']) {
    it(`${role} is refused every action`, () => {
      asRole(role)
      expect(X.verifySupplierDocument({ supplierId: 'SP-0318', key: 'warehouseLicence' })).toBe(false)
      expect(X.returnSupplier({ supplierId: 'SP-0318', missing: 'warehouseLicence', note: 'x' })).toBe(false)
      expect(X.rejectSupplier({ supplierId: 'SP-0318', reason: 'docsMismatch' })).toBe(false)
      expect(X.suspendSupplier({ supplierId: 'SP-0274', reason: 'quality' })).toBe(false)
      expect(X.unsuspendSupplier({ supplierId: 'SP-0233' })).toBe(false)
      expect(X.blockFacilityBuying({ facilityId: 'FC-0112' })).toBe(false)
      expect(X.inviteSupplier({ name: 'x', mobile: '500000000', email: 'a@b.sa' })).toBe(false)
      expect(X.messageSupplyParty({ kind: 'supplier', id: 'SP-0274', body: 'x', channels: ['portal', 'email'] })).toBe(false)
      expect(supplier('SP-0318').stage).toBe('new')
      expect(supplier('SP-0274').stage).toBe('approved')
      expect(facility('FC-0112').buyingBlocked).toBe(false)
    })
  }
  it('the supply admin view can act (approve after verify)', () => {
    asRole('supply')
    expect(X.verifySupplierDocument({ supplierId: 'SP-0318', key: 'warehouseLicence' })).toBeTruthy()
    expect(X.approveSupplier({ supplierId: 'SP-0318' })).toMatch(/^AU-/)
    expect(supplier('SP-0318').approval.byId).toBe('AD-09')
  })
})
