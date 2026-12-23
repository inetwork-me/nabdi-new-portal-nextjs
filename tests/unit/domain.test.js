// Wave 1 domain helpers: settlement (ST-1448-28, Taiba), points (5 halalas), refund ladder, roles access, audit writer.
import { beforeEach, describe, expect, it } from 'vitest'
import { sar } from '@/lib/money'
import { providerStatement, settlementTotals, settlementWeek, percentOf } from '@/lib/domain/settlement'
import { pointsValue, pointsEarned, POINT_VALUE_HALALAS } from '@/lib/domain/points'
import { refundLevel, refundApprovers } from '@/lib/domain/refunds'
import { canOpen, can, hiddenModulesFor, ROLES } from '@/lib/domain/roles'
import { nextId, addAudit } from '@/lib/domain/audit'
import { seedState } from '@/lib/store/store'

describe('settlement (brief §6c)', () => {
  it('ST-1448-28 net 1,411,102.57 and transfer 1,378,462.57', () => {
    const t = settlementTotals({ payments: sar(1642380), commission: sar(151860), fees: sar(41059.5), refunds: sar(9420), held: sar(32880), carried: sar(240) })
    expect(t.commissionVat).toBe(sar(22779))
    expect(t.feesVat).toBe(sar(6158.93))
    expect(t.net).toBe(sar(1411102.57))
    expect(t.transfer).toBe(sar(1378462.57))
  })
  it('Taiba statement 181,951.25', () => {
    const s = providerStatement({ gross: sar(214600), rate: 0.1, refunds: sar(1800) })
    expect(s.commission).toBe(sar(21460))
    expect(s.fees).toBe(sar(5365))
    expect(s.net).toBe(sar(181951.25))
  })
  it('percentOf rounds half up', () => expect(percentOf(5, 0.1)).toBe(1))
  it('the demo week is Sun 13 – Sat 19 Dec, transfer Sun 20 Dec', () =>
    expect(settlementWeek('2026-12-17')).toEqual({ start: '2026-12-13', end: '2026-12-19', transfer: '2026-12-20' }))
})

describe('points (user decision: 1 point = 5 halalas)', () => {
  it('1,240 points = 62 SAR', () => {
    expect(POINT_VALUE_HALALAS).toBe(5)
    expect(pointsValue(1240)).toBe(sar(62))
  })
  it('earn 2% of a 500 SAR payment = 10 SAR = 200 points', () => expect(pointsEarned(sar(500))).toBe(200))
})

describe('refund ladder', () => {
  it('levels by amount', () => {
    expect(refundLevel(sar(500))).toBe(1)
    expect(refundLevel(sar(500.01))).toBe(2)
    expect(refundLevel(sar(2000))).toBe(2)
    expect(refundLevel(sar(2000.01))).toBe(3)
    expect(refundLevel(sar(10), { exception: true })).toBe(3)
  })
  it('who may approve', () => {
    expect(refundApprovers(sar(300))).toEqual(['super', 'support', 'finance', 'financeManager'])
    expect(refundApprovers(sar(1800))).toEqual(['super', 'finance', 'financeManager'])
    expect(refundApprovers(sar(5000))).toEqual(['super', 'financeManager'])
    expect(refundApprovers(sar(5000), { automatic: true })).toEqual([])
  })
})

describe('roles access', () => {
  it('super and auditor open every module', () => {
    expect(hiddenModulesFor('super')).toEqual([])
    expect(hiddenModulesFor('auditor')).toEqual([])
  })
  it('marketing sees dashboard, banners, notifications (+ own alerts and help)', () =>
    expect(['dashboard', 'banners', 'notifications', 'alerts', 'help'].every((m) => canOpen('marketing', m))).toBe(true))
  it('support: no Finance, Shipping, Supply, Reports or Settings; Noof yes', () => {
    for (const m of ['finance', 'shipping', 'supply', 'reports', 'settings', 'banners']) expect(canOpen('support', m)).toBe(false)
    expect(canOpen('support', 'noof')).toBe(true)
  })
  it('only the finance manager approves a settlement', () => {
    expect(ROLES.filter((r) => can(r, 'settlement.approve'))).toEqual(['financeManager'])
  })
  it('the auditor never acts except export', () => {
    expect(can('auditor', 'provider.invite')).toBe(false)
    expect(can('auditor', 'report.export')).toBe(true)
  })
})

describe('audit writer', () => {
  let draft
  beforeEach(() => {
    draft = seedState()
  })
  it('nextId keeps the width', () => {
    expect(nextId('AU', [{ id: 'AU-20917' }, { id: 'AU-00012' }])).toBe('AU-20918')
    expect(nextId('PR', [], { width: 4 })).toBe('PR-0001')
  })
  it('adds an entry by the acting admin, newest first', () => {
    const before = draft.data.audit?.length ?? 0
    const e = addAudit(draft, { area: 'commissions', action: 'commission.change', before: '10%', after: '9%' })
    expect(draft.data.audit).toHaveLength(before + 1)
    expect(draft.data.audit[0]).toBe(e)
    expect(e.by.id).toBe('AD-01')
  })
  it('a role view logs the role admin', () => {
    draft.data.admins = draft.data.admins.filter((a) => a.role !== 'financeManager')
    draft.data.admins.push({ id: 'AD-099', role: 'financeManager', status: 'active', name: { ar: 'س', en: 'S' } })
    draft.session.asRole = 'financeManager'
    expect(addAudit(draft, { area: 'commissions' }).by.id).toBe('AD-099')
  })
})

describe('actions fit module access', () => {
  const ACTION_MODULE = { provider: 'providers', charity: 'charities', user: 'users', booking: 'bookings', homeVisit: 'bookings', ticket: 'bookings', refund: 'bookings', settlement: 'finance', rules: 'finance', offNabdi: 'finance', banner: 'banners', template: 'notifications', campaign: 'notifications', notifications: 'notifications', message: ['notifications', 'users'], shipping: 'shipping', zone: 'shipping', noof: 'noof', supplier: 'supply', supply: 'supply', admin: 'settings', platform: 'settings', report: 'reports', roles: 'settings', city: 'settings', invoice: 'settings', integration: 'settings', audit: 'settings', alerts: 'alerts', help: 'help' }
  it('every role allowed an action can open its module (or one of them)', async () => {
    const { ACTIONS, canOpen: open } = await import('@/lib/domain/roles')
    for (const [action, roles] of Object.entries(ACTIONS)) {
      const mod = ACTION_MODULE[action.split('.')[0]]
      expect(mod, action).toBeTruthy()
      const mods = [mod].flat()
      // Wave 9: rights come from the matrix (roles.js can); with the seed matrix = the listed roles that hold the area.
      for (const r of roles.filter((x) => can(x, action))) expect(mods.some((m) => open(r, m)), `${r} → ${action}`).toBe(true)
    }
  })
  it('operations never touches refunds (matrix)', () => expect(can('operations', 'refund.request')).toBe(false))
})

describe('record links are pre-rendered', () => {
  it('every seeded record opens a pre-rendered detail route', async () => {
    const { recordHref } = await import('@/lib/domain/record-href')
    const { ROUTE_IDS } = await import('@/data/static-ids')
    const { SEED } = await import('@/data/seed')
    const rendered = new Set(Object.values(ROUTE_IDS).flatMap((f) => f()))
    for (const coll of ['providers', 'charities', 'suppliers', 'users', 'bookings', 'tickets', 'audit', 'supplyOrders']) {
      for (const rec of SEED.data[coll]) {
        expect(recordHref(coll, rec), rec.id).toBeTruthy()
        expect(rendered.has(rec.id), `${coll} ${rec.id}`).toBe(true)
      }
    }
  })
})
