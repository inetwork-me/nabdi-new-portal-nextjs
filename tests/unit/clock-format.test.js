// Wave 7: spoken Saudi clock («9:40 الصبح», «4:10 العصر») and «الحين / اليوم / أمس» labels (Team, Notifications).
import { describe, expect, it } from 'vitest'
import { dayPart, formatClock, relativeClock } from '@/lib/format'

const NOW = '2026-12-15T16:30:00+03:00'
describe('formatClock', () => {
  it('AR spoken parts of day, EN AM/PM', () => {
    expect(formatClock('2026-12-15T09:40:00+03:00', 'ar')).toBe('9:40 الصبح')
    expect(formatClock('2026-12-15T16:10:00+03:00', 'ar')).toBe('4:10 العصر')
    expect(formatClock('2026-12-14T18:20:00+03:00', 'ar')).toBe('6:20 المغرب')
    expect(formatClock('2026-12-15T12:05:00+03:00', 'ar')).toBe('12:05 الظهر')
    expect(formatClock('2026-12-15T09:40:00+03:00', 'en')).toMatch(/^9:40\sAM$/)
    expect(dayPart(23)).toBe('الليل')
  })
})
describe('relativeClock', () => {
  it('now / today / yesterday / older', () => {
    expect(relativeClock('2026-12-15T16:28:00+03:00', 'ar', NOW)).toBe('الحين')
    expect(relativeClock('2026-12-15T09:40:00+03:00', 'ar', NOW)).toBe('اليوم 9:40 الصبح')
    expect(relativeClock('2026-12-14T18:20:00+03:00', 'ar', NOW)).toBe('أمس 6:20 المغرب')
    expect(relativeClock('2026-12-14T18:20:00+03:00', 'en', NOW)).toMatch(/^Yesterday 6:20\sPM$/)
    expect(relativeClock('2026-12-12T10:00:00+03:00', 'ar', NOW)).toBeNull()
  })
})

describe('fromHijri at a year end', () => {
  it('29 Dhu al-Hijjah 1447 = 15 Jun 2026; 1 Muharram 1448 the next day', async () => {
    const { fromHijri, toHijri } = await import('@/lib/dates')
    expect(fromHijri(1447, 12, 29)).toBe('2026-06-15')
    expect(fromHijri(1448, 1, 1)).toBe('2026-06-16')
    for (const [y, m] of [[1447, 12], [1448, 1], [1448, 6], [1448, 9]]) {
      for (const d of [1, 15, 29]) expect(toHijri(fromHijri(y, m, d))).toEqual({ year: y, month: m, day: d })
    }
  })
})
