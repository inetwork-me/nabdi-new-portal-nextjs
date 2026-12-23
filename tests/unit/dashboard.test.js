import { beforeEach, describe, expect, it } from 'vitest'

// Dashboard domain (Wave 10 builder A; WAVE10_MAP §1.5 computed column, §1.7 roles, lead decisions 1–5, 8): the
// numbers at seed load, the per-role rows / buttons / links, and how they move with the demo (PR-0143 activated,
// Tamara renewed, ST-1448-28 transferred, a new sensitive audit entry), plus the one-shot Loading after sign-in.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, seedState, write, __resetForTests } = await import('@/lib/store/store')
const D = await import('@/lib/domain/dashboard')
const { navCounts, FIGMA_COUNTS } = await import('@/lib/domain/counts')
const { ADMIN_ROLE_CELLS } = await import('@/lib/domain/roles')
const fs = await import('node:fs')

const json = (p) => JSON.parse(fs.readFileSync(new URL(`../../messages/${p}`, import.meta.url), 'utf8'))
const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`])).sort()
const M = ADMIN_ROLE_CELLS
const rowsOf = (s, role) => D.needsAttention(s, role, M)
const byKey = (rows) => Object.fromEntries(rows.map((r) => [r.key, r]))

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('messages', () => {
  it('AR and EN dashboard.json have the same keys', () => {
    expect(keys(json('ar/dashboard.json'))).toEqual(keys(json('en/dashboard.json')))
  })
})

describe('numbers at seed load (super admin)', () => {
  const s = seedState()

  it('stat cards: 612 · 1,638,900 SAR · 186 in 14 cities · 4.7 of 38,120', () => {
    const k = Object.fromEntries(D.dashboardKpis(s).map((x) => [x.key, x]))
    expect(D.dashboardKpis(s).map((x) => x.key)).toEqual(['bookingsToday', 'orderValueRajab', 'activeProviders', 'satisfaction'])
    expect(k.bookingsToday.value).toBe(612)
    expect(k.orderValueRajab.value).toBe(163890000)
    expect(k.activeProviders).toMatchObject({ value: 186, cities: 14 })
    expect(k.satisfaction.value).toBe(4.7)
  })

  it('needs attention: 5 rows in Figma order (V1.5 late home visit after complaints), equal to the sidebar badges', () => {
    const rows = rowsOf(s, 'super')
    expect(rows.map((r) => r.key)).toEqual(['providers', 'bookings', 'homeVisits', 'noof', 'finance'])
    const r = byKey(rows)
    expect(r.providers).toMatchObject({ count: 4, missing: 2, ready: 1, oldestDays: 2, href: '/providers?tab=new' })
    expect(r.providers.count).toBe(navCounts(s).providers)
    expect(r.bookings).toMatchObject({ count: 3, escalated: 0, nearestMin: 212, href: '/bookings?tab=tickets' })
    expect(r.bookings.count).toBe(FIGMA_COUNTS.bookings)
    expect(r.homeVisits).toMatchObject({ count: 1, id: 'HC-3316', lateMinutes: 20, hasTicket: true, href: '/bookings?tab=home-visits&filter=late' })
    expect(r.noof).toMatchObject({ count: 12, waiting: 8, withStaff: 4, oldestMin: 18, href: '/noof?tab=handed-over' })
    expect(r.finance).toMatchObject({
      id: 'ST-1448-28',
      weekEnd: '2026-12-19',
      transferOn: '2026-12-20',
      providers: 24,
      transfer: 137846257,
      exceptions: 3,
      prepare: true,
      href: '/finance/settlements/ST-1448-28',
    })
  })

  it('integrations: store names, Tamara warns (12 days) and links to renew', () => {
    const rows = D.integrationRows(s, 'super', M)
    expect(rows.map((r) => r.key)).toEqual(['myfatoorah', 'tamara', 'wafeq', 'oto', 'whatsapp', 'unifonic'])
    expect(rows.filter((r) => r.warning).map((r) => r.key)).toEqual(['tamara'])
    const tamara = rows[1]
    expect(tamara).toMatchObject({ daysLeft: 12, href: '/settings/integrations?renew=tamara' })
    expect(tamara.name.ar).toBe('تمارا · قسّمها')
    expect(tamara.badge.variant).toBe('warning')
    expect(rows.find((r) => r.key === 'unifonic').balance).toBe(48200)
    expect(rows.filter((r) => !r.warning).every((r) => r.href === null && r.badge.variant === 'success')).toBe(true)
  })

  it('integration meta times: 2 min · 1 min ago, 9:41 am, Sunday', () => {
    const at = Object.fromEntries(D.integrationRows(s, 'super', M).map((r) => [r.key, r.lastEventAt]))
    expect(D.minutesAgo(at.myfatoorah)).toBe(2)
    expect(D.minutesAgo(at.whatsapp)).toBe(1)
    expect(D.clockParts(at.oto)).toEqual({ h: 9, mm: '41', pm: false })
    expect(D.riyadhDay(at.wafeq)).toBe('2026-12-13')
  })

  it('recent sensitive changes: the newest 3 fee / commission / limit / rule entries', () => {
    const list = D.recentChanges(s)
    expect(list.map((e) => e.id)).toEqual(['AU-20884', 'AU-20860', 'AU-20822'])
    expect(list.every((e) => D.SENSITIVE_KINDS.has(e.kind))).toBe(true)
    expect(D.dayWord('2026-12-17T09:12:00+03:00')).toBe('today')
    expect(D.dayWord('2026-12-16T14:14:00+03:00')).toBe('yesterday')
    expect(D.dayWord('2026-12-15T14:14:00+03:00')).toBe(null)
  })

  it('trend: 12 days, today unfinished, Friday 2 Rajab quietest, Wednesday 7 Rajab peak 629', () => {
    const days = D.trendDays()
    expect(days).toHaveLength(12)
    expect(days.map((d) => d.value)).toEqual([548, 571, 592, 603, 566, 412, 489, 584, 597, 618, 629, 612])
    expect(days.at(-1).current).toBe(true)
    const f = D.trendFoot(days)
    expect(f.low).toMatchObject({ date: '2026-12-11', value: 412 })
    expect(f.peak).toMatchObject({ date: '2026-12-16', value: 629 })
  })
})

describe('per role (lead decision 5, WAVE10_MAP §1.7)', () => {
  const s = seedState()
  const cases = {
    super: ['providers', 'bookings', 'homeVisits', 'noof', 'finance'],
    auditor: ['providers', 'bookings', 'homeVisits', 'noof', 'finance'],
    operations: ['providers', 'bookings', 'homeVisits', 'noof'],
    support: ['providers', 'bookings', 'homeVisits', 'noof'],
    finance: ['providers', 'bookings', 'homeVisits', 'finance'],
    financeManager: ['providers', 'bookings', 'homeVisits', 'finance'],
    marketing: [],
    supply: [],
  }
  for (const [role, keys] of Object.entries(cases)) {
    it(`${role}: rows ${keys.join(' · ') || 'none (Empty)'}`, () => {
      expect(rowsOf(s, role).map((r) => r.key)).toEqual(keys)
    })
  }

  it('settlement button: prepare → the run for super / finance / FM; the auditor views Finance › Weekly', () => {
    for (const role of ['super', 'finance', 'financeManager']) expect(byKey(rowsOf(s, role)).finance).toMatchObject({ prepare: true, href: '/finance/settlements/ST-1448-28' })
    expect(byKey(rowsOf(s, 'auditor')).finance).toMatchObject({ prepare: false, href: '/finance?tab=weekly' })
  })

  it('Tamara warning: renew for super, Integrations (view) for the auditor, plain text for the rest', () => {
    const tamara = (role) => D.integrationRows(s, role, M).find((r) => r.key === 'tamara').href
    expect(tamara('super')).toBe('/settings/integrations?renew=tamara')
    expect(tamara('auditor')).toBe('/settings/integrations')
    for (const role of ['operations', 'support', 'finance', 'financeManager', 'marketing', 'supply']) expect(tamara(role)).toBe(null)
  })

  it('audit card rows only for super, finance manager and auditor', () => {
    const open = ['super', 'financeManager', 'auditor']
    for (const role of Object.keys(cases)) expect(D.canSeeAudit(role, M)).toBe(open.includes(role))
  })

  it('stat cards only for areas the role can view (all 4 for super and auditor)', () => {
    const kpis = D.dashboardKpis(s)
    expect(D.visibleKpis(kpis, 'super', M)).toHaveLength(4)
    expect(D.visibleKpis(kpis, 'auditor', M)).toHaveLength(4)
    expect(D.visibleKpis(kpis, 'supply', M).map((k) => k.key)).toEqual([])
    for (const role of Object.keys(cases)) {
      for (const k of D.visibleKpis(kpis, role, M)) expect(Object.keys(D.KPI_MODULES)).toContain(k.key)
    }
  })
})

describe('moves with the demo', () => {
  it('PR-0143 activated → row 1 = 3, active providers 187', () => {
    const s = seedState()
    s.data.providers.find((p) => p.id === 'PR-0143').stage = 'active'
    const r = byKey(rowsOf(s, 'super'))
    expect(r.providers.count).toBe(3)
    expect(r.providers.ready).toBe(0)
    expect(D.dashboardKpis(s).find((k) => k.key === 'activeProviders').value).toBe(187)
  })

  it('Tamara renewed → no warning, no link', () => {
    const s = seedState()
    s.data.integrations.find((i) => i.key === 'tamara').keyExpiresOn = '2027-12-08'
    const rows = D.integrationRows(s, 'super', M)
    expect(rows.some((r) => r.warning)).toBe(false)
    expect(rows.every((r) => r.href === null)).toBe(true)
  })

  it('ST-1448-28 transferred → the settlement row hides while the next week has no lines', () => {
    const s = seedState()
    s.data.settlements.find((x) => x.id === 'ST-1448-28').status = 'transferred'
    expect(rowsOf(s, 'super').map((r) => r.key)).not.toContain('finance')
  })

  it('a new sensitive audit entry goes on top', () => {
    const s = seedState()
    s.data.audit.push({ id: 'AU-20900', kind: 'commission', at: '2026-12-17T16:30:00+03:00', change: { ar: 'x', en: 'x' }, by: { name: { ar: 'هند السالم', en: 'Hind Al-Salem' } } })
    expect(D.recentChanges(s)[0].id).toBe('AU-20900')
  })
})

describe('Loading after sign-in (lead decision 8)', () => {
  it('fresh seed: no Loading', () => {
    expect(D.justSignedIn(getState())).toBe(false)
  })

  it('the sign-in event turns it on once; marking it shown turns it off without a new log entry', () => {
    write((s) => void s.log.unshift({ type: 'signIn', at: '2026-12-17T16:30:00+03:00' }))
    expect(D.justSignedIn(getState())).toBe(true)
    const n = getState().log.length
    D.markDashboardShown()
    expect(D.justSignedIn(getState())).toBe(false)
    expect(getState().log.length).toBe(n)
  })

  it('a session.justSignedIn flag (if the auth flow sets one) works the same way', () => {
    write((s) => void (s.session.justSignedIn = true))
    expect(D.justSignedIn(getState())).toBe(true)
    D.markDashboardShown()
    expect(D.justSignedIn(getState())).toBe(false)
  })
})

describe('first-visit Alert promises only what the role sees (WAVE10_REVIEW m7)', () => {
  it('parts per role at seed', () => {
    const s = seedState()
    const parts = Object.fromEntries(['super', 'operations', 'support', 'finance', 'financeManager', 'marketing', 'supply', 'auditor'].map((r) => [r, D.firstVisitParts(s, r, ADMIN_ROLE_CELLS)]))
    expect(parts.super).toEqual(['numbers', 'attention', 'integrations', 'trend', 'changes'])
    expect(parts.marketing).toEqual(['integrations', 'trend'])
    expect(parts.supply).toEqual(['integrations', 'trend'])
    for (const l of ['ar', 'en']) for (const k of ['numbers', 'attention', 'integrations', 'trend', 'changes']) expect(json(`${l}/dashboard.json`).firstVisit.parts[k]).toBeTruthy()
  })
  it('the escalation line and the count share one list (counts.ticketsCloseToSlaList)', () => {
    const s = seedState()
    expect(D.ticketsRow(s).count).toBe(navCounts(s).bookings)
  })
})
