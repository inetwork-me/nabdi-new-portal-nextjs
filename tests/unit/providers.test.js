import { beforeEach, describe, expect, it } from 'vitest'

// Providers list + profile (brief §6d, WAVE2_MAP §6–§11): the commission change (scheduled history row + AU-20917
// audit entry + alert in one write), suspend / reactivate with their audit entries, the list counts after a suspend,
// filters and the channel sentence. Runs on the real store with an in-memory localStorage.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, write, __resetForTests } = await import('@/lib/store/store')
const P = await import('@/lib/domain/providers')
const { fromHijri } = await import('@/lib/dates')

const provider = (id) => getState().data.providers.find((p) => p.id === id)
const asRole = (role) => write((s) => void (s.session.asRole = role))
const SHAABAN_1 = fromHijri(1448, 8, 1)

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('commission change', () => {
  it('1 Shaaban 1448 is 2027-01-09', () => {
    expect(SHAABAN_1).toBe('2027-01-09')
  })

  it('schedules 9% for Taiba, keeps 10% current, writes AU-20917 + the alert in the same write', () => {
    asRole('financeManager')
    const before = getState()
    expect(P.commissionRate(provider('PR-0009'), 'bookings')).toBe(0.1)
    const res = P.changeCommission({ providerId: 'PR-0009', item: 'bookings', to: 0.09, appliesFrom: SHAABAN_1, reason: 'تخفيض متفق عليه' })
    expect(res.auditId).toBe('AU-20917')
    expect(res.alertId).toBe('AL-113')

    const s = getState()
    expect(s).not.toBe(before)
    const audit = s.data.audit.find((a) => a.id === 'AU-20917')
    expect(audit.area).toBe('commissions')
    expect(audit.href).toBe('/providers/PR-0009?tab=contract')
    const alert = s.data.alerts.find((a) => a.id === 'AL-113')
    expect(alert.href).toBe('/settings/audit/AU-20917')
    expect(alert.text.ar).toContain('غيّرت عمولة مستشفى طيبة')

    const p = provider('PR-0009')
    const history = P.commissionHistory(p)
    expect(history[0]).toMatchObject({ item: 'bookings', from: 0.1, to: 0.09, appliesFrom: SHAABAN_1, scheduled: true, auditId: 'AU-20917' })
    expect(history.slice(1).every((h) => !h.scheduled)).toBe(true)
    expect(P.commissionRate(p, 'bookings')).toBe(0.1)
    expect(P.commissionRate(p, 'bookings', SHAABAN_1)).toBe(0.09)
    expect(P.mainRate(p)).toBe(0.1)
  })

  it('a second change gets fresh ids', () => {
    P.changeCommission({ providerId: 'PR-0009', item: 'bookings', to: 0.09, appliesFrom: SHAABAN_1, reason: 'a' })
    const res = P.changeCommission({ providerId: 'PR-0009', item: 'lab', to: 0.07, appliesFrom: SHAABAN_1, reason: 'b' })
    expect(res.auditId).not.toBe('AU-20917')
    expect(res.alertId).not.toBe('AL-113')
    expect(P.commissionHistory(provider('PR-0009')).filter((h) => h.scheduled)).toHaveLength(2)
  })

  it('home care reads its own rate (12%), not the main item', () => {
    const p = provider('PR-0009')
    expect(P.commissionRate(p, 'homeCare')).toBe(0.12)
    P.changeCommission({ providerId: 'PR-0009', item: 'homeCare', to: 0.11, appliesFrom: SHAABAN_1, reason: 'x' })
    const h = P.commissionHistory(provider('PR-0009'))[0]
    expect(h).toMatchObject({ item: 'homeCare', from: 0.12, to: 0.11 })
  })

  it('two changes on the same date: the newer one wins, and records the scheduled rate as "from"', () => {
    P.changeCommission({ providerId: 'PR-0009', item: 'bookings', to: 0.09, appliesFrom: SHAABAN_1, reason: 'a' })
    P.changeCommission({ providerId: 'PR-0009', item: 'bookings', to: 0.08, appliesFrom: SHAABAN_1, reason: 'b' })
    const p = provider('PR-0009')
    expect(P.commissionRate(p, 'bookings', SHAABAN_1)).toBe(0.08)
    expect(P.commissionHistory(p)[0]).toMatchObject({ to: 0.08, from: 0.09 })
  })

  it('only the drawn values reuse AU-20917; out-of-range rates are refused', () => {
    const other = P.changeCommission({ providerId: 'PR-0009', item: 'bookings', to: 0.085, appliesFrom: SHAABAN_1, reason: 'a' })
    expect(other.auditId).not.toBe('AU-20917')
    expect(P.changeCommission({ providerId: 'PR-0009', item: 'bookings', to: 0, appliesFrom: SHAABAN_1, reason: 'a' })).toBeNull()
    expect(P.changeCommission({ providerId: 'PR-0009', item: 'bookings', to: 1.5, appliesFrom: SHAABAN_1, reason: 'a' })).toBeNull()
  })
})

describe('suspend / reactivate', () => {
  it('suspends, audits, moves the counts, then reactivates', () => {
    const start = P.providerStats(getState())
    expect(start.suspended).toBe(0)

    const res = P.suspendProvider({ providerId: 'PR-0009', reason: 'complaints', reasonLabel: { ar: 'شكاوى متكررة', en: 'Repeated complaints' }, note: '' })
    expect(res.auditId).toBeTruthy()
    let p = provider('PR-0009')
    expect(p.stage).toBe('suspended')
    expect(P.tabOf(p)).toBe('suspended')
    expect(getState().data.audit.find((a) => a.id === res.auditId)).toMatchObject({ area: 'providers', action: 'provider.suspend' })

    const stats = P.providerStats(getState())
    expect(stats.suspended).toBe(1)
    expect(stats.active).toBe(start.active - 1)
    expect(P.tabRows(getState(), 'suspended').map((x) => x.id)).toEqual(['PR-0009'])
    expect(P.tabRows(getState(), 'active').some((x) => x.id === 'PR-0009')).toBe(false)

    const back = P.reactivateProvider({ providerId: 'PR-0009' })
    expect(getState().data.audit.find((a) => a.id === back.auditId)).toMatchObject({ action: 'provider.reactivate' })
    p = provider('PR-0009')
    expect(p.stage).toBe('active')
    expect(P.providerStats(getState())).toMatchObject({ suspended: 0, active: start.active })
  })

  it('refuses to suspend a request or reactivate an active provider', () => {
    const req = getState().data.providers.find((p) => p.stage === 'new')
    expect(P.suspendProvider({ providerId: req.id, reason: 'other', note: 'x' })).toBeNull()
    expect(P.reactivateProvider({ providerId: 'PR-0009' })).toBeNull()
  })
})

describe('list helpers', () => {
  it('maps tabs to stages and counts the seed', () => {
    expect(P.TAB_STAGE).toEqual({ new: 'new', waiting: 'contract', active: 'active', suspended: 'suspended' })
    const stats = P.providerStats(getState())
    expect(stats).toMatchObject({ new: 4, waiting: 2, active: 186, suspended: 0 })
  })

  it('filters by search, city and type', () => {
    const rows = P.tabRows(getState(), 'active')
    expect(P.filterProviders(rows, { q: 'طيبة' }).map((p) => p.id)).toContain('PR-0009')
    expect(P.filterProviders(rows, { q: 'PR-0009' }).map((p) => p.id)).toEqual(['PR-0009'])
    expect(P.filterProviders(rows, { q: 'zzzz-nothing' })).toHaveLength(0)
    const taiba = provider('PR-0009')
    expect(P.filterProviders(rows, { city: taiba.city, type: taiba.type }).every((p) => p.city === taiba.city && p.type === taiba.type)).toBe(true)
  })

  it('joins channels in Saudi Arabic and English', () => {
    const words = { email: { ar: 'البريد', en: 'email' }, sms: { ar: 'رسالة نصية', en: 'SMS' }, whatsapp: { ar: 'واتساب', en: 'WhatsApp' } }
    expect(P.joinChannels(['sms', 'email'], words, 'ar')).toBe('برسالة نصية والبريد')
    expect(P.joinChannels(['sms', 'whatsapp', 'email'], words, 'en')).toBe('By SMS, WhatsApp and email')
    expect(P.joinChannels([], words, 'en')).toBe('')
  })
})
