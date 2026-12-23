import { beforeEach, describe, expect, it } from 'vitest'

// My alerts actions (WAVE9_MAP §4.1–4.2, §10 toast «read», §12.7, §15; lead decision 5): mark read, mark all read (the
// toast counts what it actually marked: 4 at load), the delivery switches, role views. Real store.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, write, __resetForTests } = await import('@/lib/store/store')
const A = await import('@/lib/domain/alerts')

const asRole = (role) => write((s) => void (s.session.asRole = role))
const al = (id) => getState().data.alerts.find((a) => a.id === id)

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('mark read', () => {
  it('one alert: AL-118 read, the unread count drops 5 → 4 (V1.5 AL-119)', () => {
    expect(A.alertCounts(getState(), A.viewerOf(getState())).unread).toBe(5)
    expect(A.markAlertRead({ id: 'AL-118' })).toMatchObject({ id: 'AL-118', readBy: ['AD-01'] })
    expect(A.isReadBy(al('AL-118'), 'AD-01')).toBe(true)
    expect(A.alertCounts(getState(), A.viewerOf(getState())).unread).toBe(4)
  })
  it('mark all read: count = 5 at load (4 + V1.5 AL-119), then 0; a second run marks nothing', () => {
    const res = A.markAllAlertsRead()
    expect(res.count).toBe(5)
    expect(res.ids.sort()).toEqual(['AL-114', 'AL-116', 'AL-117', 'AL-118', 'AL-119'])
    expect(A.alertsForTab(getState(), 'unread', A.viewerOf(getState()))).toHaveLength(0)
    expect(A.markAllAlertsRead().count).toBe(0)
    // needs action stays live (not cleared by reading)
    expect(A.alertCounts(getState(), A.viewerOf(getState())).action).toBe(7)
  })
  it('role views: support does not see the shipping alert and marks only what it sees', () => {
    asRole('support')
    const seen = A.visibleAlerts(getState(), A.viewerOf(getState())).map((a) => a.id)
    expect(seen).not.toContain('AL-118')
    expect(A.markAlertRead({ id: 'AL-118' })).toBeNull()
    const res = A.markAllAlertsRead()
    expect(res.ids).not.toContain('AL-118')
    expect(al('AL-118').read).toBe(false)
    expect(al('AL-118').readBy).toBeUndefined()
  })
  it('reads are per admin: Reem marks all read, the finance view (Hind) still has its unread alerts', () => {
    asRole('financeManager')
    const before = A.unreadIds(getState(), A.viewerOf(getState()))
    expect(before.length).toBeGreaterThan(0)
    asRole(null)
    A.markAllAlertsRead()
    expect(A.unreadIds(getState(), A.viewerOf(getState()))).toHaveLength(0)
    asRole('financeManager')
    expect(A.unreadIds(getState(), A.viewerOf(getState()))).toEqual(before)
  })
})

describe('header bell dot (counts.hasUnread)', () => {
  it('follows the viewing role: marketing sees no alerts → no dot; super has 4 unread → dot', async () => {
    const { hasUnread } = await import('@/lib/domain/counts')
    expect(hasUnread(getState())).toBe(true)
    asRole('marketing')
    expect(A.visibleAlerts(getState(), A.viewerOf(getState()))).toHaveLength(0)
    expect(hasUnread(getState())).toBe(false)
    asRole(null)
    A.markAllAlertsRead()
    expect(hasUnread(getState())).toBe(false)
  })
})

describe('delivery switches (alerts.prefs, no audit)', () => {
  it('turns the daily email off for the admin acting only', () => {
    const audit = getState().data.audit.length
    expect(A.saveAlertPref({ key: 'dailyEmail', on: false })).toEqual({ bell: true, dailyEmail: false, urgentSms: true })
    expect(A.alertPrefsOf(getState(), 'AD-01').dailyEmail).toBe(false)
    expect(A.alertPrefsOf(getState(), 'AD-02').dailyEmail).toBe(true)
    expect(getState().data.audit.length).toBe(audit)
    expect(A.saveAlertPref({ key: 'nope', on: false })).toBeNull()
  })
})
