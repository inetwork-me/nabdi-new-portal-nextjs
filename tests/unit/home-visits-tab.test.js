// V1.5 Bookings › Home visits tab: live-card chips, pins, labels, row / card actions (home-visits/logic.js) over the
// seed at the demo clock (CODE_CHAT V1.5 §5a, §6c, §6e).
import { describe, expect, it } from 'vitest'
import { bookings } from '@/data/seed/bookings'
import { tabRows } from '@/lib/domain/bookings'
import { DEMO_NOW } from '@/lib/clock'
import { arrivalOf, canSeeLiveLocation } from '@/lib/domain/home-visits'
import {
  CHIPS,
  cardActionKind,
  chipCounts,
  chipFromFilter,
  chipStatus,
  labelFlips,
  pinLabelKinds,
  pinsForChip,
  rowActionKind,
  rowsForChip,
} from '@/components/modules/bookings/home-visits/logic'

const state = { data: { bookings } }
const rows = tabRows(state, 'home-visits')
const byId = (id) => rows.find((r) => r.id === id)

describe('live card chips', () => {
  it('counts 7 = 4 on the way + 2 at the patient + 1 late', () => {
    expect(chipCounts(rows, DEMO_NOW)).toEqual({ all: 7, onTheWay: 4, atPatient: 2, late: 1 })
    expect(CHIPS).toEqual(['all', 'onTheWay', 'atPatient', 'late'])
  })

  it('?filter= preselects a chip; live / unknown start on «الكل»', () => {
    expect(chipFromFilter('late')).toBe('late')
    expect(chipFromFilter('onTheWay')).toBe('onTheWay')
    expect(chipFromFilter('live')).toBe('all')
    expect(chipFromFilter(null)).toBe('all')
    expect(chipFromFilter('nope')).toBe('all')
  })

  it('«الكل» keeps every row (scheduled + completed too) unless the page came with ?filter=live', () => {
    expect(rowsForChip(rows, chipStatus('all', null))).toHaveLength(rows.length)
    const live = rowsForChip(rows, chipStatus('all', 'live'))
    expect(live).toHaveLength(7)
    expect(live.map((r) => r.id)).not.toContain('HC-3312')
    expect(live.map((r) => r.id)).not.toContain('HC-3307')
  })

  it('the late chip narrows the table to HC-3316 and the map to its pin', () => {
    expect(rowsForChip(rows, chipStatus('late', 'late')).map((r) => r.id)).toEqual(['HC-3316'])
    expect(pinsForChip(rows, 'late', DEMO_NOW).map((p) => p.id)).toEqual(['HC-3316'])
    expect(pinsForChip(rows, 'all', DEMO_NOW)).toHaveLength(7)
  })
})

describe('pins', () => {
  it('only the first page carries labels: HC-3318 its id, HC-3316 «· متأخرة»', () => {
    const first = rows.slice(0, 4).map((r) => r.id)
    expect(first).toEqual(['HC-3318', 'HC-3316', 'HC-3312', 'HC-3307'])
    expect(pinLabelKinds(pinsForChip(rows, 'all', DEMO_NOW), first)).toEqual({ 'HC-3318': 'id', 'HC-3316': 'late' })
  })

  it('a label flips before the pin when it would leave the map', () => {
    // HC-3318 GPS lost on the 686 route map: pin at 0.71, «منى الغامدي · آخر موقع 4:24 م» ~163 px fits; 200 px doesn't.
    expect(labelFlips({ x: 0.71, boxWidth: 686, labelWidth: 163 })).toBe(false)
    expect(labelFlips({ x: 0.71, boxWidth: 686, labelWidth: 200 })).toBe(true)
    expect(labelFlips({ x: 0.5, boxWidth: 0, labelWidth: 200 })).toBe(false)
  })
})

describe('rows and cards', () => {
  it('row action: gps on every visit but completed; eye on HC-3307', () => {
    expect(rowActionKind(byId('HC-3318'))).toBe('track')
    expect(rowActionKind(byId('HC-3316'))).toBe('track')
    expect(rowActionKind(byId('HC-3312'))).toBe('track')
    expect(rowActionKind(byId('HC-3307'))).toBe('view')
  })

  it('card button: «تتبّع» live, «افتح الزيارة» scheduled, «اعرض التفاصيل» completed', () => {
    expect(cardActionKind(byId('HC-3318'))).toBe('track')
    expect(cardActionKind(byId('HC-3316'))).toBe('track')
    expect(cardActionKind(byId('HC-3312'))).toBe('open')
    expect(cardActionKind(byId('HC-3307'))).toBe('view')
  })

  it('arrival lines: eta / late 20 / none / arrived 12:00', () => {
    expect(arrivalOf(byId('HC-3318'), DEMO_NOW)).toMatchObject({ kind: 'eta' })
    expect(arrivalOf(byId('HC-3316'), DEMO_NOW)).toEqual({ kind: 'late', minutes: 20 })
    expect(arrivalOf(byId('HC-3312'), DEMO_NOW)).toEqual({ kind: 'none' })
    const done = arrivalOf(byId('HC-3307'), DEMO_NOW)
    expect(done.kind).toBe('arrived')
    expect(done.at).toMatch(/T12:00/)
  })

  it('the auditor gets no live location (no map, pins or ETA on the tab)', () => {
    expect(canSeeLiveLocation('auditor')).toBe(false)
    expect(canSeeLiveLocation('operations')).toBe(true)
    expect(canSeeLiveLocation('finance')).toBe(true)
  })
})
