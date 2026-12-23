import { beforeEach, describe, expect, it } from 'vitest'

// Bookings & orders lists + booking / order pages (WAVE4_MAP §1, §3, §4, §8, §9.8–9.9, §11): tab rows and filters,
// stats ([A] from the store, [P] from aggregates), the badge mapping, row targets (HC-3307 → RF-0912), detail slices
// (BK-48172 / OR-11846 word for word, every other record the same shape), the record view (refunds, ticket, settlement)
// and the Message patient validation (never app-only) through the store.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, write, __resetForTests } = await import('@/lib/store/store')
const B = await import('@/lib/domain/bookings')
const { toHijri } = await import('@/lib/dates')

const ids = (rows) => rows.map((r) => r.id)
const rec = (id) => getState().data.bookings.find((b) => b.id === id)

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('list tabs', () => {
  it('the drawn rows come first on each tab, in Figma order', () => {
    const s = getState()
    expect(ids(B.tabRows(s, 'bookings')).slice(0, 5)).toEqual(['BK-48211', 'BK-48207', 'BK-48190', 'BK-48172', 'BK-48166'])
    expect(ids(B.tabRows(s, 'home-visits')).slice(0, 4)).toEqual(['HC-3318', 'HC-3316', 'HC-3312', 'HC-3307'])
    expect(B.tabRows(s, 'home-visits')).toHaveLength(9) // V1.5: + 5 fictional live visits
    expect(ids(B.tabRows(s, 'pharmacy')).slice(0, 4)).toEqual(['OR-11846', 'OR-11851', 'OR-11858', 'OR-11820'])
  })

  it('tickets: 24 open (V1.5 NB-T-2327), most urgent first; resolved ones left out', () => {
    const rows = B.tabRows(getState(), 'tickets')
    expect(rows).toHaveLength(24)
    expect(rows.every(B.isOpenTicket)).toBe(true)
    expect(ids(rows).slice(0, 2)).toEqual(['NB-T-2309', 'NB-T-2304'])
    expect(ids(rows)).toContain('NB-T-2311')
    expect(ids(rows)).not.toContain('NB-T-2296')
    // After an escalation the owner shown is the one it went to (NB-T-2309 → Nawal AD-03).
    expect(B.ticketOwnerId(rows[0])).toBe('AD-03')
    expect(B.ticketOwnerId(rows[1])).toBe('AD-07')
  })

  it('filters by id, patient name (AR/EN), mobile digits, city and status; BK-49930 finds nothing', () => {
    const s = getState()
    const rows = B.tabRows(s, 'bookings')
    expect(B.filterRows(s, rows, { q: 'BK-49930' })).toHaveLength(0)
    expect(ids(B.filterRows(s, rows, { q: 'bk-48172' }))).toEqual(['BK-48172'])
    expect(ids(B.filterRows(s, rows, { q: 'الزهراني' }))).toEqual(['BK-48172'])
    expect(ids(B.filterRows(s, rows, { q: 'Zahrani' }))).toEqual(['BK-48172'])
    expect(ids(B.filterRows(s, rows, { q: '0567 230' }))).toEqual(['BK-48172'])
    expect(ids(B.filterRows(s, rows, { city: 'jeddah' }))).toEqual(['BK-48172'])
    expect(ids(B.filterRows(s, rows, { status: 'noShow' }))).toEqual(['BK-48166'])
    const tickets = B.tabRows(s, 'tickets')
    expect(ids(B.filterRows(s, tickets, { q: 'وصل ناقص' }))).toContain('NB-T-2304')
    expect(ids(B.filterRows(s, tickets, { status: 'escalated' }))).toEqual(['NB-T-2309'])
  })
})

describe('stats', () => {
  const byKey = (list) => Object.fromEntries(list.map((s) => [s.key, s]))
  it('bookings come from aggregates (1,284 · SAR 2,416,800 · 46 · 94%)', () => {
    const s = byKey(B.tabStats(getState(), 'bookings'))
    expect(s.today.value).toBe(1284)
    expect(s.today.trend).toBe('up')
    expect(s.valueThisMonth.value).toBe(241680000)
    expect(s.cancelledThisWeek.value).toBe(46)
    expect(s.attendance.value).toBe(0.94)
  })
  it('home visits: 1 late, team 20 min late (store)', () => {
    const s = byKey(B.tabStats(getState(), 'home-visits'))
    expect(s.late.value).toBe(1)
    expect(s.late.caption).toEqual({ key: 'teamLate', values: { n: 20 } })
    expect(s.today.value).toBe(18)
  })
  it('pharmacy: 3 late since 6 Rajab, 2 incomplete (store)', () => {
    const s = byKey(B.tabStats(getState(), 'pharmacy'))
    expect(s.late.value).toBe(3)
    const day = s.late.caption.values.day
    expect(toHijri(day)).toMatchObject({ month: 7, day: 6 })
    expect(s.incomplete.value).toBe(2)
  })
  it('tickets: 24 open · 9 new today (V1.5 NB-T-2327, user 2026-12-23) · 3 close to SLA · 1 past · 5.2 h', () => {
    const s = byKey(B.tabStats(getState(), 'tickets'))
    expect(s.open.value).toBe(24)
    expect(s.open.caption.values.n).toBe(9)
    expect(s.close.value).toBe(3)
    expect(s.past.value).toBe(1)
    expect(s.avgResolution.value).toBe(5.2)
  })
  it('count lines: 1,284 today · 86 this week · 312 this week · 24 open', () => {
    const s = getState()
    expect(['bookings', 'home-visits', 'pharmacy', 'tickets'].map((t) => B.tabTotal(s, t))).toEqual([1284, 86, 312, 24])
  })
})

describe('badges, SLA and row targets', () => {
  it('maps statuses as WAVE4_MAP §11.1 (confirmed = Success; late depends on the kind)', () => {
    const tone = (id) => B.statusTone(rec(id))
    expect(tone('BK-48211')).toBe('success')
    expect(tone('BK-48190')).toBe('info')
    expect(tone('BK-48172')).toBe('destructive')
    expect(tone('BK-48166')).toBe('secondary')
    expect(tone('HC-3318')).toBe('info')
    expect(tone('HC-3316')).toBe('warning')
    expect(tone('HC-3312')).toBe('secondary')
    expect(tone('HC-3307')).toBe('success')
    expect(tone('OR-11846')).toBe('warning')
    expect(tone('OR-11851')).toBe('destructive')
    expect(tone('OR-11858')).toBe('info')
    expect(tone('OR-11820')).toBe('success')
  })
  it('SLA from dueAt vs the demo clock: NB-T-2304 3 h 28 min left, NB-T-2309 1 h 50 min over', () => {
    const t = (id) => getState().data.tickets.find((x) => x.id === id)
    expect(B.minutesLeft(t('NB-T-2304').dueAt)).toBe(212)
    expect(B.minutesLeft(t('NB-T-2309').dueAt)).toBe(-110)
  })
  it('rows open their record; HC-3307 opens its refund RF-0912', () => {
    expect(B.bookingHref(rec('BK-48172'))).toBe('/bookings/BK-48172')
    expect(B.bookingHref(rec('OR-11846'))).toBe('/bookings/orders/OR-11846')
    expect(B.bookingHref(rec('HC-3318'))).toBe('/bookings/HC-3318')
    expect(B.bookingHref(rec('HC-3307'))).toBe('/bookings/refunds/RF-0912')
    expect(B.recordPageHref(rec('HC-3307'))).toBe('/bookings/HC-3307')
  })
  it('export file per tab follows the drawn name', () => {
    const h = { year: 1448, month: 7, day: 8 }
    expect(B.exportFileName('bookings', h)).toBe('bookings-1448-07-08.xlsx')
    expect(B.exportFileName('pharmacy', h)).toBe('pharmacy-orders-1448-07-08.xlsx')
    expect(B.exportFileName('tickets', h)).toBe('tickets-1448-07-08.xlsx')
  })
})

describe('detail slices + record view', () => {
  it('BK-48172 as drawn: doctor, branch, mada, 10% commission, 5 done steps, RF-0908, 11 Rajab settlement', () => {
    const v = B.recordView(getState(), 'BK-48172')
    expect(v.detail.doctor.ar).toBe('د. ماجد الحارثي')
    expect(v.detail.branch.en).toBe('Al Olaya')
    expect(v.detail.payment).toMatchObject({ method: 'mada', rate: 0.1, commission: 13500 })
    expect(v.detail.activity.map((s) => s.kind)).toEqual(['booked', 'paid', 'providerCancelled', 'autoRefund', 'notified'])
    expect(v.detail.activity.every((s) => s.state === 'done')).toBe(true)
    expect(v.refunds.map((r) => r.id)).toEqual(['RF-0908'])
    expect(v.refunded).toBe(135000)
    expect(toHijri(v.settlement.transferOn)).toMatchObject({ month: 7, day: 11 })
    expect(v.user.profile.mobile).toBe('0567 230 118')
  })
  it('OR-11846 as drawn: 4 items = 186, Cetaphil missing, OTO waybill, NB-T-2304, RF-0915 already refunded', () => {
    const r = rec('OR-11846')
    const sum = B.itemsSummary(r)
    expect(sum.total).toBe(18600)
    expect(sum.missing.map((i) => i.key)).toEqual(['cetaphil'])
    const v = B.recordView(getState(), 'OR-11846')
    expect(v.detail.shipping.waybill).toBe('OTO-77120458')
    expect(v.ticket.id).toBe('NB-T-2304')
    expect(v.refunds.map((x) => x.id)).toEqual(['RF-0915'])
    expect(v.refunded).toBe(6200)
    expect(v.detail.activity.at(-1)).toMatchObject({ kind: 'reportedMissing', state: 'current', ref: 'NB-T-2304' })
  })
  it('every other booking / order has the same shape; order items add up to the amount', () => {
    for (const b of getState().data.bookings) {
      const d = B.detailOf(b)
      expect(d.title, b.id).toBeTruthy()
      expect(d.payment?.method, b.id).toBeTruthy()
      expect(d.activity.length, b.id).toBeGreaterThan(1)
      if (b.kind === 'pharmacy') {
        expect(d.items).toHaveLength(b.items)
        expect(B.itemsSummary(b).total, b.id).toBe(b.amount)
        expect(d.shipping.carrier).toBe('OTO')
      }
    }
  })
  it('unknown id → null', () => {
    expect(B.recordView(getState(), 'BK-00000')).toBeNull()
  })
})

describe('message patient (never app-only)', () => {
  it('validates body and a text channel', () => {
    expect(B.patientMessageError({ body: '', channels: ['sms'] })).toBe('body')
    expect(B.patientMessageError({ body: 'هلا', channels: ['app'] })).toBe('channels')
    expect(B.patientMessageError({ body: 'هلا', channels: ['email', 'app'] })).toBe('channels')
    expect(B.patientMessageError({ body: 'هلا', channels: ['whatsapp', 'app'] })).toBeNull()
  })
  it('logs the send through the store with the record and channels', () => {
    const res = B.messagePatient({ recordId: 'BK-48172', body: 'هلا عبدالرحمن', channels: ['sms', 'whatsapp', 'app'] })
    expect(res).toMatchObject({ userId: 'U-19866' })
    expect(getState().log[0]).toMatchObject({ type: 'patientMessage', recordId: 'BK-48172', userId: 'U-19866', channels: ['sms', 'whatsapp', 'app'] })
    expect(B.messagePatient({ recordId: 'BK-48172', body: 'x', channels: ['app'] })).toBeNull()
    expect(B.messagePatient({ recordId: 'BK-00000', body: 'x', channels: ['sms'] })).toBeNull()
  })
  it('role booking.message: the auditor and finance are refused in the domain (S1)', () => {
    for (const role of ['auditor', 'finance']) {
      write((d) => void (d.session.asRole = role))
      expect(B.messagePatient({ recordId: 'BK-48172', body: 'هلا', channels: ['sms'] }), role).toBeNull()
    }
    expect(getState().log.some((e) => e.type === 'patientMessage')).toBe(false)
  })
  it('contacts come from the profile: WhatsApp only when reachable there', () => {
    const u = getState().data.users.find((x) => x.id === 'U-20417')
    expect(B.patientContacts(u)).toMatchObject({ mobile: '0551 420 214', hasApp: true })
  })
})

describe('export (S8)', () => {
  it('every export writes an audit entry, area bookings, with the file name and row count', () => {
    const file = B.exportFileName('pharmacy', toHijri('2026-12-17'))
    const entry = B.logBookingsExport({ file, tab: 'pharmacy', rows: 12 })
    expect(entry).toMatchObject({ area: 'bookings', action: 'bookings.export', file, rows: 12, change: { ar: 'صدّر ملف طلبات الصيدلية', en: 'Exported the pharmacy orders file' } })
    expect(entry.after.ar).toBe(`${file} · 12 صف`)
    expect(getState().data.audit[0].id).toBe(entry.id)
    expect(getState().log.some((e) => e.type === 'bookingsExport' && e.file === file)).toBe(true)
  })
})
