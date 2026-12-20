import { beforeEach, describe, expect, it } from 'vitest'

// Users list + profile (brief §6b, §6c, §6g; WAVE3_MAP §1, §2, §7, §8): block (status, audit, upcoming bookings
// cancelled with an automatic full refund), unblock, points add / deduct (ledger row, balance, audit, floor at 0,
// 1 point = 5 halalas), message validation (never app-only), group reach, tab filters, profile reads from the store.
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
const U = await import('@/lib/domain/users')
const { fromHijri } = await import('@/lib/dates')

const user = (id) => getState().data.users.find((u) => u.id === id)
const booking = (id) => getState().data.bookings.find((b) => b.id === id)
const asRole = (role) => write((s) => void (s.session.asRole = role))

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('seed + profile', () => {
  it('Noura has the drawn profile: balance 1,240 = SAR 62, 4 ledger rows, family of 2', () => {
    const n = user('U-20417')
    expect(n.points).toBe(1240)
    expect(U.pointsValue(n.points)).toBe(6200)
    const p = U.profileOf(n)
    expect(p.pointsLedger.map((r) => r.points)).toEqual([125, -500, 200, 225])
    expect(p.pointsLedger[2].by.ar).toBe('عبير السالم · الدعم')
    expect(p.family.map((f) => f.relation)).toEqual(['son', 'mother'])
    expect(p.forFamily['HC-3307']).toBe('mother')
  })

  it('every user has a profile with the same shape', () => {
    const keys = Object.keys(U.profileOf(user('U-20417'))).filter((k) => k !== 'lastBookingAt').sort()
    for (const u of getState().data.users) {
      const p = U.profileOf(u)
      for (const k of keys) expect(p, `${u.id}.${k}`).toHaveProperty(k)
    }
  })

  it('bookings & orders tab reads the store, newest first, every record', () => {
    const rows = U.userOrders(getState(), 'U-20417')
    expect(rows.map((r) => r.id)).toEqual(['BK-48211', 'OR-11846', 'OR-11820', 'HC-3307', 'BK-47930', 'BK-47512'])
    expect(rows[0].id).toBe('BK-48211')
    expect(rows.every((r) => r.userId === 'U-20417')).toBe(true)
    const dates = rows.map((r) => r.at)
    expect([...dates].sort().reverse()).toEqual(dates)
  })

  it('complaints: open first, hours left from dueAt vs the demo clock (NB-T-2304 = 3 h, opened 8:02 pm)', () => {
    const list = U.userTickets(getState(), 'U-20417')
    expect(list[0].id).toBe('NB-T-2304')
    expect(U.hoursLeft(list[0].dueAt)).toBe(3)
    const closed = list.filter((t) => t.status === 'resolved').map((t) => t.id)
    expect(closed).toEqual(expect.arrayContaining(['NB-T-2231', 'NB-T-1988']))
    const s = U.profileStats(getState(), user('U-20417'))
    expect(s.points).toBe(1240)
    expect(s.pointsHalalas).toBe(6200)
    expect(U.hoursLeft(s.soonestDueAt)).toBe(3)
  })
})

describe('list', () => {
  it('tabs: all = every user, active = not blocked, blocked = 7 newest first (Salman 2 Rajab)', () => {
    const s = getState()
    expect(U.tabRows(s, 'all')).toHaveLength(s.data.users.length)
    expect(U.tabRows(s, 'active').some((u) => u.status === 'blocked')).toBe(false)
    const blocked = U.tabRows(s, 'blocked')
    expect(blocked).toHaveLength(7)
    expect(blocked[0].id).toBe('U-18742')
    const stats = U.userStats(s)
    expect(stats.blocked).toBe(7)
    expect(stats.lastBlockedOn).toBe(fromHijri(1448, 7, 2))
    expect(stats.all).toBe(48210)
    expect(U.tabRows(s, 'all').slice(0, 6).map((u) => u.id)).toEqual(['U-20417', 'U-17320', 'U-19866', 'U-21003', 'U-20951', 'U-18742'])
  })

  it('filters by name, id, mobile digits, city and status', () => {
    const rows = U.tabRows(getState(), 'all')
    expect(U.filterUsers(rows, { q: 'نورة' }).map((u) => u.id)).toContain('U-20417')
    expect(U.filterUsers(rows, { q: 'noura' }).map((u) => u.id)).toEqual(['U-20417'])
    expect(U.filterUsers(rows, { q: 'U-17320' }).map((u) => u.id)).toEqual(['U-17320'])
    expect(U.filterUsers(rows, { q: '0551 420 214' }).map((u) => u.id)).toEqual(['U-20417'])
    expect(U.filterUsers(rows, { city: 'khobar' }).every((u) => u.city === 'khobar')).toBe(true)
    expect(U.filterUsers(rows, { status: 'new' }).map((u) => u.id)).toEqual(['U-21003'])
    expect(U.filterUsers(rows, { q: 'zzzz-nothing' })).toHaveLength(0)
  })

  it('count line: platform totals without filters, row count with them', () => {
    const s = getState()
    expect(U.tabTotal(s, 'all', 3, false)).toBe(48210)
    expect(U.tabTotal(s, 'active', 3, false)).toBe(12486)
    expect(U.tabTotal(s, 'blocked', 3, false)).toBe(7)
    expect(U.tabTotal(s, 'all', 3, true)).toBe(3)
  })
})

describe('block / unblock', () => {
  it('Khalid has 2 upcoming bookings (the drawn template)', () => {
    expect(U.upcomingBookings(getState(), 'U-17320').map((b) => b.id).sort()).toEqual(['BK-48207', 'BK-48213'])
  })

  it('block: status, blocked tab, audit, upcoming bookings cancelled with an automatic full refund', () => {
    const refundsBefore = getState().data.refunds.length
    const res = U.blockUser({ userId: 'U-17320', reason: 'abuse', note: 'n', channels: ['sms', 'email'] })
    expect(res.cancelled.sort()).toEqual(['BK-48207', 'BK-48213'])
    const k = user('U-17320')
    expect(k.status).toBe('blocked')
    expect(k.blockReason).toBe('abuse')
    expect(k.blockedOn).toBe('2026-12-17')
    expect(U.tabRows(getState(), 'blocked')[0].id).toBe('U-17320')
    expect(U.userStats(getState()).blocked).toBe(8)
    for (const id of ['BK-48207', 'BK-48213']) {
      const b = booking(id)
      expect(b.status).toBe('cancelled')
      expect(b.refunded).toBe(true)
      const rf = getState().data.refunds.find((r) => r.id === b.refundId)
      expect(rf).toMatchObject({ bookingId: id, userId: 'U-17320', level: 0, status: 'auto', amount: b.amount })
    }
    expect(getState().data.refunds.length).toBe(refundsBefore + 2)
    // The pharmacy order in shipping is not a booking: it stays.
    expect(booking('OR-11858').status).toBe('shipping')
    const audit = getState().data.audit.find((a) => a.id === res.auditId)
    expect(audit).toMatchObject({ area: 'users', action: 'user.block', target: { id: 'U-17320' } })
    expect(audit.reason.ar).toBe('إساءة لموظفي المزود')
    expect(getState().log[0]).toMatchObject({ type: 'userBlock', userId: 'U-17320', channels: ['sms', 'email'] })
  })

  it('block needs a known reason and at least one channel; a blocked user cannot be blocked again', () => {
    expect(U.blockUser({ userId: 'U-20417', reason: 'x', channels: ['sms'] })).toBeNull()
    expect(U.blockUser({ userId: 'U-20417', reason: 'abuse', channels: [] })).toBeNull()
    expect(U.blockUser({ userId: 'U-18742', reason: 'abuse', channels: ['sms'] })).toBeNull()
    expect(user('U-20417').status).toBe('active')
  })

  it('unblock: back to the previous status, audit entry, SMS + email', () => {
    U.blockUser({ userId: 'U-21003', reason: 'repeatedNoShows', channels: ['sms'] })
    expect(user('U-21003').status).toBe('blocked')
    const res = U.unblockUser({ userId: 'U-21003' })
    expect(res.channels).toEqual(['sms', 'email'])
    expect(user('U-21003').status).toBe('new')
    expect(user('U-21003').blockedOn).toBeNull()
    expect(getState().data.audit.find((a) => a.id === res.auditId)).toMatchObject({ area: 'users', action: 'user.unblock' })
    // A seeded block (Salman) lifts to active.
    U.unblockUser({ userId: 'U-18742' })
    expect(user('U-18742').status).toBe('active')
    expect(U.userStats(getState()).blocked).toBe(6)
  })
})

describe('points', () => {
  it('add 300 → 1,540 (= SAR 77), ledger row by the signed-in admin, audit before / after', () => {
    const res = U.adjustPoints({ userId: 'U-20417', type: 'add', amount: 300, reason: 'تعويض' })
    expect(res.balance).toBe(1540)
    const n = user('U-20417')
    expect(n.points).toBe(1540)
    expect(U.pointsValue(n.points)).toBe(7700)
    const row = U.profileOf(n).pointsLedger[0]
    expect(row).toMatchObject({ points: 300, kind: 'manualAdd', byId: 'AD-01', on: '2026-12-17' })
    expect(row.by.ar).toBe('ريم الحربي · مشرف عام')
    expect(U.profileOf(n).pointsLedger).toHaveLength(5)
    const audit = getState().data.audit.find((a) => a.id === res.auditId)
    expect(audit).toMatchObject({ area: 'users', points: { before: 1240, after: 1540, delta: 300, halalas: 1500 } })
    expect(audit.reason.ar).toBe('تعويض')
  })

  it('deduct: balance down, never below 0', () => {
    expect(U.adjustPoints({ userId: 'U-20417', type: 'deduct', amount: 1241, reason: 'x' })).toBeNull()
    expect(U.pointsError({ type: 'deduct', amount: 1241, reason: 'x', balance: 1240 })).toBe('floor')
    const res = U.adjustPoints({ userId: 'U-20417', type: 'deduct', amount: 1240, reason: 'x' })
    expect(res.balance).toBe(0)
    expect(U.profileOf(user('U-20417')).pointsLedger[0].points).toBe(-1240)
  })

  it('validation: whole positive amount and a reason', () => {
    expect(U.pointsError({ type: 'add', amount: 0, reason: 'x', balance: 0 })).toBe('amount')
    expect(U.pointsError({ type: 'add', amount: 1.5, reason: 'x', balance: 0 })).toBe('amount')
    expect(U.pointsError({ type: 'add', amount: 10, reason: '  ', balance: 0 })).toBe('reason')
    expect(U.pointsError({ type: 'add', amount: 10, reason: 'x', balance: 0 })).toBeNull()
    expect(U.pointsWorth(300)).toBe(1500)
  })

  it('a user without a seeded ledger gets one', () => {
    const res = U.adjustPoints({ userId: 'U-19866', type: 'add', amount: 50, reason: 'x' })
    expect(res.balance).toBe(370)
    expect(U.profileOf(user('U-19866')).pointsLedger).toHaveLength(1)
  })
})

describe('messages', () => {
  it('never app-only', () => {
    expect(U.messageError({ subject: 's', body: 'b', channels: ['app'] })).toBe('channels')
    expect(U.messageError({ subject: 's', body: 'b', channels: [] })).toBe('channels')
    expect(U.messageError({ subject: 's', body: 'b', channels: ['app', 'sms'] })).toBeNull()
    expect(U.messageError({ subject: '', body: 'b', channels: ['sms'] })).toBe('subject')
    expect(U.messageUser({ userId: 'U-20417', subject: 's', body: 'b', channels: ['app'] })).toBeNull()
    expect(U.messageUser({ userId: 'U-20417', subject: 's', body: 'b', channels: ['sms', 'whatsapp', 'app'] })).toEqual({ channels: ['sms', 'whatsapp', 'app'] })
    expect(getState().log[0]).toMatchObject({ type: 'userMessage', userId: 'U-20417' })
  })

  it('group: drawn combo reaches 3,214; others are deterministic; 10 Rajab 1448 = 19 Dec 2026', () => {
    expect(U.groupReach('booked90', 'riyadh')).toBe(3214)
    expect(U.groupReach('booked90', 'jeddah')).toBe(U.groupReach('booked90', 'jeddah'))
    expect(U.groupReach('booked90', 'jeddah')).not.toBe(3214)
    expect(U.groupReach('all', 'all')).toBeGreaterThan(U.groupReach('all', 'riyadh'))
    expect(U.DRAWN_SEND.date).toBe('2026-12-19')
  })

  it('group: time must be after now, never app-only; logs the scheduled send', () => {
    const base = { group: 'booked90', city: 'riyadh', body: 'b', channels: ['sms', 'email', 'app'] }
    expect(U.groupError({ ...base, date: '2026-12-17', time: '09:00' })).toBe('when')
    expect(U.groupError({ ...base, date: U.DRAWN_SEND.date, time: U.DRAWN_SEND.time, channels: ['app'] })).toBe('channels')
    const res = U.messageGroup({ ...base, date: U.DRAWN_SEND.date, time: U.DRAWN_SEND.time })
    expect(res).toEqual({ reach: 3214, sendAt: '2026-12-19T19:00:00+03:00' })
    expect(getState().log[0]).toMatchObject({ type: 'userGroupMessage', reach: 3214, status: 'scheduled' })
  })

  it('roles: support and super act; the auditor and finance do not', async () => {
    const { can } = await import('@/lib/domain/roles')
    for (const a of ['user.block', 'user.points', 'user.message']) {
      expect(can('super', a)).toBe(true)
      expect(can('support', a)).toBe(true)
      expect(can('auditor', a)).toBe(false)
      expect(can('finance', a)).toBe(false)
    }
    asRole('support')
    const res = U.adjustPoints({ userId: 'U-20417', type: 'add', amount: 10, reason: 'x' })
    expect(U.profileOf(user('U-20417')).pointsLedger[0].byId).toBe('AD-07')
    expect(res.balance).toBe(1250)
  })
})
