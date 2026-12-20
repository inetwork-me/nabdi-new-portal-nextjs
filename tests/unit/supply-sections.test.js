import { beforeEach, describe, expect, it } from 'vitest'

// Nabdi Supply › sections (WAVE6_MAP §2.1, §2.4, §2.6, §2.8, §6, §9.6–9.7, §17): order filters + export rows (no
// patient details), the export audit, the Supply commission change (validation, roles, scheduled + history + audit),
// the Noof for Supply save (locked auto-send, audit) and the supplier / facility message (never one channel alone).
// Real store, in-memory localStorage.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, write, __resetForTests } = await import('@/lib/store/store')
const S = await import('@/lib/domain/supply-sections')
const { orderAmounts, supplyRate, supplyWeekTotals } = await import('@/lib/domain/supply')
const { rulesAt } = await import('@/lib/domain/finance-rules')
const { DEMO_TODAY, addDays, fromHijri, toHijri } = await import('@/lib/dates')

const SAR = (r) => Math.round(r * 100)
const asRole = (role) => write((s) => void (s.session.asRole = role))
const SHABAN_1 = fromHijri(1448, 8, 1)

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('orders list', () => {
  it('23 orders (5 drawn + SO-20455 / 20431 + 16 waiting): the 5 drawn rows first in Figma order, then the rest newest first', () => {
    const rows = S.orderRows(getState())
    expect(rows).toHaveLength(23)
    expect(rows.slice(0, 5).map((o) => o.id)).toEqual(['SO-20488', 'SO-20481', 'SO-20476', 'SO-20470', 'SO-20462'])
    const rest = rows.slice(5).map((o) => o.at)
    expect([...rest].sort().reverse()).toEqual(rest)
  })

  it('filters by status, supplier and search (order id · facility · supplier, AR or EN)', () => {
    const s = getState()
    const rows = S.orderRows(s)
    expect(S.filterOrders(s, rows, { status: 'waitingSupplier' })).toHaveLength(17)
    expect(S.filterOrders(s, rows, { status: 'shipped' }).map((o) => o.id)).toEqual(['SO-20488'])
    expect(S.filterOrders(s, rows, { q: 'so-20470' }).map((o) => o.id)).toEqual(['SO-20470'])
    expect(S.filterOrders(s, rows, { q: 'الريحان' }).map((o) => o.id).sort()).toEqual(['SO-20431', 'SO-20455', 'SO-20488'])
    expect(S.filterOrders(s, rows, { q: 'Gulf' }).every((o) => o.supplierId === 'SP-0274')).toBe(true)
    const nukhba = S.filterOrders(s, rows, { supplier: 'SP-0251', status: 'disputed' })
    expect(nukhba.map((o) => o.id)).toEqual(['SO-20470'])
    expect(S.filterOrders(s, rows, { q: 'nothing-like-this' })).toEqual([])
  })

  it('stats: 412 orders · 486,300 this week; 17 waiting, the oldest yesterday; 38 shipped (platform)', () => {
    const st = Object.fromEntries(S.orderStats(getState()).map((x) => [x.key, x]))
    expect(st.ordersThisWeek.value).toBe(412)
    expect(st.ordersThisWeek.caption.values.amount).toBe(SAR(486300))
    expect(st.waitingSupplier.value).toBe(17)
    expect(st.waitingSupplier.caption.values.days).toBe(1)
    expect(st.inShipping.value).toBe(38)
  })

  it('export rows carry no patient or person fields, and the money ties (SO-20488)', () => {
    const s = getState()
    const rows = S.supplyExportRows(s, 'orders', S.orderRows(s))
    expect(rows).toHaveLength(23)
    const so = rows.find((r) => r.id === 'SO-20488')
    expect(so).toMatchObject({ itemsValue: 16043.48, vat: 2406.52, total: 18450, commission: 641.74, supplierNet: 17808.26, status: 'shipped', items: 24 })
    const keys = new Set(rows.flatMap((r) => Object.keys(r)))
    for (const k of ['userId', 'patient', 'patientName', 'orderedBy', 'contact', 'mobile', 'email']) expect(keys.has(k)).toBe(false)
  })

  it('export file name and audit entry (area supply); every role that opens Supply may export, others may not', () => {
    expect(S.supplyExportFileName('orders', toHijri(DEMO_TODAY))).toBe('supply-orders-1448-07-08.xlsx')
    const before = getState().data.audit.length
    expect(S.logSupplyExport({ file: 'supply-orders-1448-07-08.xlsx', section: 'orders', rows: 21 })).toMatchObject({ area: 'supply', action: 'supply.export', rows: 21 })
    expect(getState().data.audit.length).toBe(before + 1)
    asRole('auditor')
    expect(S.logSupplyExport({ file: 'a.xlsx', section: 'orders', rows: 1 })).not.toBeNull()
    asRole('support')
    expect(S.logSupplyExport({ file: 'a.xlsx', section: 'orders', rows: 1 })).toBeNull()
    expect(S.canExportSupply('operations')).toBe(false)
    expect(S.canExportSupply('supply')).toBe(true)
  })
})

describe('order detail', () => {
  it('SO-20488 amounts: 16,043.48 + 2,406.52 = 18,450; commission 641.74; net 17,808.26', () => {
    const o = S.supplyOrderById(getState(), 'SO-20488')
    expect(orderAmounts(o)).toMatchObject({ itemsValue: SAR(16043.48), vat: SAR(2406.52), total: SAR(18450), commission: SAR(641.74), supplierNet: SAR(17808.26) })
    const items = S.orderItems(o)
    expect(items.lines).toHaveLength(4)
    expect(items.other).toMatchObject({ count: 20, amount: SAR(2903.48) })
    expect(items.count).toBe(24)
  })

  it('order path: SO-20488 has 4 steps done, «في الشحن» current, 2 future; others derive from their status', () => {
    const s = getState()
    const tl = S.orderTimeline(S.supplyOrderById(s, 'SO-20488'))
    expect(tl.map((x) => x.state)).toEqual(['done', 'done', 'done', 'done', 'current', 'future', 'future'])
    const waiting = S.orderTimeline(S.supplyOrderById(s, 'SO-20476'))
    expect(waiting.find((x) => x.state === 'current').key).toBe('supplierAccepted')
    expect(S.orderTimeline(S.supplyOrderById(s, 'SO-20462')).every((x) => x.state === 'done')).toBe(true)
  })

  it('orders with a dispute / return link to it (SO-20470 → DR-0142, SO-20431 → RT-0388); others have none', () => {
    const s = getState()
    expect(S.orderCase(s, S.supplyOrderById(s, 'SO-20470'))?.id).toBe('DR-0142')
    expect(S.orderCase(s, S.supplyOrderById(s, 'SO-20431'))?.id).toBe('RT-0388')
    expect(S.orderCase(s, S.supplyOrderById(s, 'SO-20488'))).toBeNull()
    expect(S.supplyOrderById(s, 'SO-99999')).toBeNull()
  })
})

describe('overview + commissions numbers', () => {
  it('overview: approved 46 with «2 new requests», 412 orders, latest orders SO-20488 · 20481 · 20470', () => {
    const s = getState()
    const st = Object.fromEntries(S.overviewStats(s).map((x) => [x.key, x]))
    expect(st.approvedSuppliers.value).toBe(46)
    expect(st.approvedSuppliers.caption.values.n).toBe(2)
    expect(st.ordersThisWeek.value).toBe(412)
    expect(S.latestOrders(s).map((o) => o.id)).toEqual(['SO-20488', 'SO-20481', 'SO-20470'])
    const w = S.thisWeek(s)
    expect(w).toMatchObject({ sales: SAR(486300), commission: SAR(19452), average: SAR(1180.34), deliveryDays: 2, openDisputes: 1 })
  })

  it('needs attention: SP-0318 (2 of 3), DR-0142 (2 days left), the nitrile duplicates (3 items, 3 suppliers)', () => {
    const items = S.needsAttention(getState())
    expect(items.map((x) => `${x.kind}:${x.id}`)).toEqual(['supplier:SP-0318', 'dispute:DR-0142', 'duplicates:6281100294417'])
    expect(items[0]).toMatchObject({ done: 2, total: 3 })
    expect(items[1].daysLeft).toBe(2)
    expect(items[2]).toMatchObject({ count: 3, suppliers: 3, group: 'nitrile-m' })
  })

  it('commissions: 4% · 74,400 this month · transfer 464,448 to 31 suppliers; Nukhba part on hold 91,987.20', () => {
    const s = getState()
    const st = Object.fromEntries(S.commissionStats(s).map((x) => [x.key, x]))
    expect(st.rate.value).toBe(0.04)
    expect(st.rate.upcoming).toBeNull()
    expect(st.commissionThisMonth.value).toBe(SAR(74400))
    expect(st.weekSettlement.value).toBe(SAR(464448))
    expect(st.weekSettlement.caption.values.n).toBe(31)
    const rows = S.settlementRows(s)
    const nukhba = rows.find((l) => l.supplierId === 'SP-0251')
    expect(nukhba).toMatchObject({ status: 'partOnHold', held: SAR(2400), commission: SAR(3932.8), net: SAR(91987.2) })
    expect(rows.find((l) => l.supplierId === 'SP-0274')).toMatchObject({ status: 'ready', net: SAR(136896) })
    expect(S.supplyExportRows(s, 'commissions', rows).find((r) => r.supplierId === 'SP-0251')).toMatchObject({ net: 91987.2, held: 2400, status: 'partOnHold' })
  })
})

describe('commission change', () => {
  const ok = { rate: 0.035, appliesFrom: SHABAN_1, reason: 'market' }

  it('validation: 2%–8% in basis points, date ≥ today + 7, a reason, a real change', () => {
    const s = getState()
    expect(S.supplyCommissionErrors(s, ok)).toEqual({})
    expect(S.supplyCommissionErrors(s, { ...ok, rate: 0.01 }).rate).toBe('range')
    expect(S.supplyCommissionErrors(s, { ...ok, rate: 0.09 }).rate).toBe('range')
    expect(S.supplyCommissionErrors(s, { ...ok, rate: 0.03555 }).rate).toBe('range')
    expect(S.supplyCommissionErrors(s, { ...ok, rate: NaN }).rate).toBe('range')
    expect(S.supplyCommissionErrors(s, { ...ok, appliesFrom: '' }).appliesFrom).toBe('required')
    expect(S.supplyCommissionErrors(s, { ...ok, appliesFrom: addDays(DEMO_TODAY, 6) }).appliesFrom).toBe('min')
    expect(S.supplyCommissionErrors(s, { ...ok, appliesFrom: addDays(DEMO_TODAY, 7) }).appliesFrom).toBeUndefined()
    expect(S.supplyCommissionErrors(s, { ...ok, reason: '' }).reason).toBe(true)
    expect(S.supplyCommissionErrors(s, { ...ok, rate: 0.04 }).unchanged).toBe(true)
  })

  it('confirm → scheduled + history + one audit entry (area supply); in force only from 1 Sha’ban; suppliers told', () => {
    const before = getState().data.audit.length
    const res = S.changeSupplyCommission({ ...ok, note: '  agreed in the supplier forum  ' })
    expect(res).toMatchObject({ before: 0.04, after: 0.035, appliesFrom: SHABAN_1, suppliers: 46 })
    const s = getState()
    const sched = s.data.rules.scheduled.find((x) => x.id === res.id)
    expect(sched).toMatchObject({ group: 'supply', appliesFrom: SHABAN_1, reason: 'market', note: 'agreed in the supplier forum', changes: [{ rule: 'commissions.supply', before: 0.04, after: 0.035 }] })
    expect(s.data.rules.history[0]).toMatchObject({ id: res.id, rule: 'commissions.supply', before: 0.04, after: 0.035 })
    expect(s.data.audit.length).toBe(before + 1)
    const audit = s.data.audit.find((a) => a.id === res.auditId)
    expect(audit).toMatchObject({ area: 'supply', action: 'supply.commission', appliesFrom: SHABAN_1, appliesTo: S.SUPPLY_APPLIES_TO })
    expect(audit.change.ar).toContain('3.5%')
    expect(audit.note).toEqual({ ar: 'agreed in the supplier forum', en: 'agreed in the supplier forum' })
    // Today the old rate holds; from 1 Sha'ban the new one (orders keep their stamped rate).
    expect(supplyRate(s)).toBe(0.04)
    expect(supplyRate(s, SHABAN_1)).toBe(0.035)
    expect(rulesAt(s, SHABAN_1).commissions.supply).toBe(0.035)
    expect(S.upcomingSupplyRate(s)).toEqual({ after: 0.035, appliesFrom: SHABAN_1 })
    expect(S.commissionStats(s)[0].upcoming).toEqual({ after: 0.035, appliesFrom: SHABAN_1 })
    // This week's money is untouched.
    expect(supplyWeekTotals(s).transfer).toBe(SAR(464448))
    expect(s.log.find((e) => e.type === 'suppliersNotice')).toMatchObject({ suppliers: 46, appliesFrom: SHABAN_1, notifyOn: addDays(SHABAN_1, -7) })
  })

  it('roles: super and supply only; finance, finance manager and the auditor are refused; invalid → null', () => {
    expect(S.changeSupplyCommission({ ...ok, reason: 'nope' })).toBeNull()
    for (const role of ['finance', 'financeManager', 'auditor', 'operations']) {
      asRole(role)
      expect(S.changeSupplyCommission(ok)).toBeNull()
    }
    asRole('supply')
    expect(S.changeSupplyCommission(ok)).not.toBeNull()
  })
})

describe('Noof for Supply', () => {
  const values = () => S.noofValues(getState().data.supplyNoof)

  it('form values from the seed: 3 switches on, auto-send off, 5,000 SAR, daily, the user’s language', () => {
    expect(values()).toEqual({ refillSuggestions: true, expiryWarning: true, priceCompare: true, autoSend: false, suggestionLimit: SAR(5000), frequency: 'daily', language: 'user' })
  })

  it('validation: limit 1 … 100,000 SAR in whole halalas, known frequency and language', () => {
    expect(S.supplyNoofErrors(values())).toEqual({})
    expect(S.supplyNoofErrors({ ...values(), suggestionLimit: 0 }).suggestionLimit).toBe('range')
    expect(S.supplyNoofErrors({ ...values(), suggestionLimit: NaN }).suggestionLimit).toBe('range')
    expect(S.supplyNoofErrors({ ...values(), suggestionLimit: SAR(100001) }).suggestionLimit).toBe('range')
    expect(S.supplyNoofErrors({ ...values(), frequency: 'hourly' }).frequency).toBe(true)
    expect(S.supplyNoofErrors({ ...values(), language: 'fr' }).language).toBe(true)
  })

  it('save → data.supplyNoof + audit (before / after of the changed fields); nothing changed → null', () => {
    expect(S.saveSupplyNoof(values())).toBeNull()
    const before = getState().data.audit.length
    const res = S.saveSupplyNoof({ ...values(), suggestionLimit: SAR(7500), frequency: 'twiceDaily' })
    expect(res).toMatchObject({ changed: ['suggestionLimit', 'frequency'], startsKey: 'thisEvening' })
    const s = getState()
    expect(s.data.supplyNoof).toMatchObject({ suggestionLimit: SAR(7500), frequency: 'twiceDaily', autoSend: false, autoSendLocked: true, updatedBy: expect.any(String) })
    expect(s.data.audit.length).toBe(before + 1)
    const a = s.data.audit.find((x) => x.id === res.auditId)
    expect(a).toMatchObject({ area: 'supply', action: 'supply.noof' })
    expect(a.before.ar).toContain('5,000')
    expect(a.after.ar).toContain('7,500')
    expect(S.noofStartsKey('daily')).toBe('tomorrowMorning')
    expect(S.noofStartsKey('weekly')).toBe('sundayMorning')
  })

  it('auto-send stays off: it is locked for every facility, whatever the form says', () => {
    const res = S.saveSupplyNoof({ ...values(), autoSend: true, refillSuggestions: false })
    expect(res.changed).toEqual(['refillSuggestions'])
    expect(getState().data.supplyNoof.autoSend).toBe(false)
  })

  it('roles: supply.noof (super + supply) only', () => {
    for (const role of ['finance', 'financeManager', 'auditor']) {
      asRole(role)
      expect(S.saveSupplyNoof({ ...values(), language: 'ar' })).toBeNull()
    }
    asRole('supply')
    expect(S.saveSupplyNoof({ ...values(), language: 'ar' })).toMatchObject({ changed: ['language'] })
  })
})

describe('message a supplier / facility', () => {
  it('needs a body and at least two channels (never portal-only)', () => {
    expect(S.supplyMessageError({ body: '', channels: ['portal', 'email'] })).toBe('body')
    expect(S.supplyMessageError({ body: 'hi', channels: ['portal'] })).toBe('channels')
    expect(S.supplyMessageError({ body: 'hi', channels: ['portal', 'whatsapp'] })).toBe('channels')
    expect(S.supplyMessageError({ body: 'hi', channels: ['portal', 'email'] })).toBeNull()
    expect(S.supplyMessageError({ body: 'hi', channels: ['sms', 'email'] })).toBeNull()
  })

  it('sends to a supplier or a facility (log + a note on the record); unknown record / one channel → null', () => {
    expect(S.messageSupply({ target: 'supplier', id: 'SP-0274', body: 'About SO-20488', channels: ['portal', 'email'], about: 'SO-20488' })).toMatchObject({ channels: ['portal', 'email'] })
    expect(S.supplierById(getState(), 'SP-0274').messages[0]).toMatchObject({ about: 'SO-20488', channels: ['portal', 'email'] })
    expect(S.messageSupply({ target: 'facility', id: 'FC-0112', body: 'Hello', channels: ['email', 'sms', 'portal'] })).toMatchObject({ channels: ['portal', 'email', 'sms'] })
    expect(S.messageSupply({ target: 'supplier', id: 'SP-0274', body: 'x', channels: ['portal'] })).toBeNull()
    expect(S.messageSupply({ target: 'supplier', id: 'SP-9999', body: 'x', channels: ['portal', 'email'] })).toBeNull()
  })

  it('roles: supply.message (super + supply); the auditor and finance are refused', () => {
    for (const role of ['auditor', 'finance', 'financeManager']) {
      asRole(role)
      expect(S.messageSupply({ target: 'supplier', id: 'SP-0274', body: 'x', channels: ['portal', 'email'] })).toBeNull()
    }
  })
})
