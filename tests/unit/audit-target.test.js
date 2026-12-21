import { beforeEach, describe, expect, it } from 'vitest'

// WAVE10 m9: the «سجل التدقيق» links on history cards filter the Audit log on the record's own audit target
// (`?section=…&target=…`, exact target.id), not a text search: `?q=supply` also matched AU-20871 (a team invite).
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
const { auditQueryFilters, auditRows, auditTargetHref } = await import('@/lib/domain/audit-log')
const { SUPPLY_COMMISSION_TARGET, applySupplyCommission } = await import('@/lib/domain/supply-sections')
const { applyCommissionChange, commissionHistory } = await import('@/lib/domain/providers')
const { applySettingsChange } = await import('@/lib/domain/charities')
const { fromHijri } = await import('@/lib/dates')

const SHABAN_1 = fromHijri(1448, 8, 1)
const rowsFor = (href) => auditRows(getState(), auditQueryFilters(new URL(href, 'http://x').searchParams)).rows.map((r) => r.id)

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('auditTargetHref / ?target=', () => {
  it('builds section + target; the filter shows the target in the search box and matches target.id exactly', () => {
    expect(auditTargetHref('PR-0009', 'providers')).toBe('/settings/audit?section=providers&target=PR-0009')
    expect(auditTargetHref('x', 'nope')).toBe('/settings/audit?target=x')
    expect(auditQueryFilters(new URLSearchParams('section=supply&target=supply-commission'))).toEqual({ q: 'supply-commission', section: 'supply', period: 'all', target: 'supply-commission' })
    // An explicit search or entry id wins; no exact target then.
    expect(auditQueryFilters(new URLSearchParams('q=AU-1&target=x'))).toEqual({ q: 'AU-1', section: 'all', period: 'all' })
  })

  it('Supply commission: the seeded AU-20790 at load (not the AU-20871 team invite), the new change on top after the flow', () => {
    const href = auditTargetHref(SUPPLY_COMMISSION_TARGET, 'supply')
    expect(rowsFor(href)).toEqual(['AU-20790'])
    write((s) => void (s.session.asRole = 'super'))
    let res
    write((d) => void (res = applySupplyCommission(d, { rate: 0.035, appliesFrom: SHABAN_1, reason: 'market' })))
    expect(res?.auditId).toBeTruthy()
    expect(rowsFor(href)).toEqual([res.auditId, 'AU-20790'])
  })

  it('Taiba commission history: no audit-backed rows at load → honest empty; after the change → its entry', () => {
    const href = auditTargetHref('PR-0009', 'providers')
    expect(commissionHistory(getState().data.providers.find((p) => p.id === 'PR-0009')).some((h) => h.auditId)).toBe(false)
    expect(rowsFor(href)).toEqual([])
    let res
    write((d) => void (res = applyCommissionChange(d, { providerId: 'PR-0009', item: 'bookings', to: 0.09, appliesFrom: '2027-01-09', reason: 'x' })))
    expect(rowsFor(href)).toEqual([res.auditId])
  })

  it('Wasl settings log: no audit-backed rows at load → honest empty; after the change → its entry', () => {
    const href = auditTargetHref('CHR-0007', 'charities')
    const wasl = getState().data.charities.find((c) => c.id === 'CHR-0007')
    expect((wasl.profile?.settingsLog ?? wasl.settingsLog ?? []).some((h) => h.auditId)).toBe(false)
    expect(rowsFor(href)).toEqual([])
    let res
    write((d) => void (res = applySettingsChange(d, { charityId: 'CHR-0007', commission: true, hold: true, caseLimit: 75000, appliesFrom: '2027-01-09', reason: 'x' })))
    expect(res?.auditId).toBeTruthy()
    expect(rowsFor(href)).toEqual([res.auditId])
  })
})
