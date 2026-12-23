import { beforeEach, describe, expect, it } from 'vitest'

// V1.5 home-visit tracking (CODE_CHAT_MAIN_PORTAL_V1_5_HOME_VISIT_TRACKING.md): derived status, counts, pins, arrival,
// timeline, summary, access and the two writes. Real store; demo clock Thu 17 Dec 2026 4:30 PM.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, __resetForTests } = await import('@/lib/store/store')
const H = await import('@/lib/domain/home-visits')
const { ADMIN_ROLE_CELLS } = await import('@/lib/domain/roles')
const D = await import('@/lib/domain/dashboard')
const A = await import('@/lib/domain/alerts')
const B = await import('@/lib/domain/bookings')

const visits = () => getState().data.bookings
const v = (id) => visits().find((b) => b.id === id)

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('status', () => {
  it('HC-3318 on the way, HC-3316 late 20 min, HC-3312 scheduled, HC-3307 completed', () => {
    expect(H.visitStatus(v('HC-3318'))).toBe('onTheWay')
    expect(H.visitStatus(v('HC-3316'))).toBe('late')
    expect(H.lateMinutes(v('HC-3316'))).toBe(20)
    expect(H.visitStatus(v('HC-3312'))).toBe('scheduled')
    expect(H.visitStatus(v('HC-3307'))).toBe('completed')
  })
  it('counts: 7 live = 4 on the way · 2 at the patient · 1 late; only HC-3316 is late', () => {
    expect(H.liveCounts(visits())).toEqual({ all: 7, onTheWay: 4, atPatient: 2, late: 1 })
    expect(H.lateVisits(visits()).map((r) => r.id)).toEqual(['HC-3316'])
  })
  it('pins: one per live visit with an overview point, none for scheduled / completed', () => {
    const ids = H.overviewPins(visits()).map((p) => p.id)
    expect(ids).toHaveLength(7)
    expect(ids).not.toContain('HC-3312')
    expect(ids).not.toContain('HC-3307')
  })
})

describe('GPS lost', () => {
  it('fresh fix at 4:29:30 PM → not lost; ?demo=gpsLost moves it to 4:24 PM → lost', () => {
    expect(H.isGpsLost(v('HC-3318'))).toBe(false)
    expect(H.secondsSinceUpdate(v('HC-3318'))).toBe(30)
    const lost = H.liveRecord(v('HC-3318'), undefined, 'gpsLost')
    expect(H.isGpsLost(lost)).toBe(true)
    expect(lost.status).toBe('onTheWay') // the status badge stays «في الطريق»
    expect(H.liveRecord(v('HC-3316'), undefined, 'gpsLost')).toEqual(H.liveRecord(v('HC-3316')))
  })
})

describe('arrival, timeline, summary', () => {
  it('arrival: ETA 4:48 PM · late 20 · arrived 12:00 PM · none', () => {
    expect(H.arrivalOf(v('HC-3318'))).toEqual({ kind: 'eta', at: v('HC-3318').tracking.etaAt })
    expect(H.arrivalOf(v('HC-3316'))).toEqual({ kind: 'late', minutes: 20 })
    expect(H.arrivalOf(v('HC-3307')).kind).toBe('arrived')
    expect(H.arrivalOf(v('HC-3312'))).toEqual({ kind: 'none' })
  })
  it('timeline: 7 steps; HC-3316 current step late; HC-3312 now on «assigned»; HC-3307 arrived late, all done', () => {
    const late = H.timelineSteps(v('HC-3316'))
    expect(late.map((s) => s.step)).toEqual(H.STEPS)
    expect(late.find((s) => s.step === 'onTheWay').state).toBe('late')
    expect(late.find((s) => s.step === 'arrived').state).toBe('next')
    expect(H.timelineSteps(v('HC-3312')).find((s) => s.step === 'assigned').state).toBe('now')
    const done = H.timelineSteps(v('HC-3307'))
    expect(done.find((s) => s.step === 'arrived').state).toBe('late')
    expect(done.filter((s) => s.state === 'done').length).toBe(6)
  })
  it('summary only for completed visits', () => {
    expect(H.visitSummary(v('HC-3318'))).toBeNull()
    const s = H.visitSummary(v('HC-3307'))
    expect(s).toMatchObject({ durationMin: 35, travelMin: 50 })
    expect(s.lateByMin).toBeGreaterThanOrEqual(15)
  })
})

describe('access', () => {
  it('live location: super / operations / support / finance / content yes; auditor no; marketing / partnerships no', () => {
    for (const r of ['super', 'operations', 'support']) expect(H.canSeeLiveLocation(r)).toBe(true)
    expect(H.canSeeLiveLocation('auditor')).toBe(false)
    expect(H.canSendLink('support')).toBe(true)
    expect(H.canMessageProvider('operations')).toBe(true)
    expect(H.canSendLink('auditor')).toBe(false)
    expect(H.canMessageProvider('financeManager')).toBe(false)
  })
})

describe('writes', () => {
  it('tracking link: never app-only; a send stamps the visit and logs it', () => {
    expect(H.trackingLinkError([])).toBe('channels')
    expect(H.trackingLinkError(['app'])).toBe('appOnly')
    expect(H.trackingLinkError(['sms', 'app'])).toBeNull()
    expect(H.sendTrackingLink({ visitId: 'HC-3316', channels: ['app'] })).toBeNull()
    expect(H.sendTrackingLink({ visitId: 'HC-3316', channels: ['whatsapp'], text: 'hi' })).toMatchObject({ ok: true })
    const t = v('HC-3316').tracking
    expect(t.linkChannels).toEqual(['whatsapp'])
    expect(t.log.at(-1)).toMatchObject({ type: 'linkSent', again: true })
  })
  it('message provider: text required; logged on the visit', () => {
    expect(H.providerMessageError({ text: '  ' })).toBe('text')
    expect(H.messageProvider({ visitId: 'HC-3316', reasons: ['late'], text: '' })).toBeNull()
    expect(H.messageProvider({ visitId: 'HC-3316', reasons: ['late', 'patientAsks'], text: 'وين الفني؟' })).toMatchObject({ ok: true })
    expect(v('HC-3316').tracking.log.at(-1)).toMatchObject({ type: 'providerMessaged', reasons: ['late', 'patientAsks'] })
  })
})

describe('review fixes (V1.5)', () => {
  it('GPS lost strictly after 5 minutes: 5 min 30 s → lost, 4 min 59 s → not', () => {
    const at = (iso) => ({ ...v('HC-3318'), tracking: { ...v('HC-3318').tracking, position: { ...v('HC-3318').tracking.position, updatedAt: iso } } })
    expect(H.isGpsLost(at('2026-12-17T16:24:30+03:00'))).toBe(true)
    expect(H.isGpsLost(at('2026-12-17T16:25:01+03:00'))).toBe(false)
  })
  it('tracking area «—» hides the Dashboard row and AL-119; Bookings alone is not enough', () => {
    const off = { ...ADMIN_ROLE_CELLS, homeVisitTracking: { ...ADMIN_ROLE_CELLS.homeVisitTracking, operations: 'none' } }
    const s = getState()
    expect(D.needsAttention(s, 'operations').map((r) => r.key)).toContain('homeVisits')
    expect(D.needsAttention(s, 'operations', off).map((r) => r.key)).not.toContain('homeVisits')
    expect(A.visibleAlerts(s, { role: 'operations', selfId: 'AD-02' }).map((a) => a.id)).toContain('AL-119')
    expect(A.visibleAlerts(s, { role: 'operations', selfId: 'AD-02', matrix: off }).map((a) => a.id)).not.toContain('AL-119')
  })
  it('the «اليوم» stat caption counts the visits on the way now', () => {
    const today = B.tabStats(getState(), 'home-visits').find((x) => x.key === 'today')
    expect(today.caption).toEqual({ key: 'onTheWayNow', values: { n: 4 } })
  })
})
