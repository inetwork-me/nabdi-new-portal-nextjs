import { describe, expect, it } from 'vitest'
import {
  agoParts,
  dateShown,
  lateSpan,
  offersTrackingLink,
  practitionerSex,
  presetReasons,
  refundState,
  roleWord,
  settlementState,
} from '@/components/modules/bookings/home-visits/detail-text'

const nurse = { role: { ar: 'ممرضة', en: 'Nurse' } }
const tech = { role: { ar: 'فني مختبر', en: 'Lab technician' } }
const physio = { role: { ar: 'أخصائي علاج طبيعي', en: 'Physiotherapist' } }

describe('home-visit detail text helpers', () => {
  it('derives the practitioner sex from the Arabic role', () => {
    expect(practitionerSex(nurse)).toBe('female')
    expect(practitionerSex(tech)).toBe('male')
    expect(practitionerSex(physio)).toBe('male')
  })

  it('builds the role word', () => {
    expect(roleWord(nurse, 'ar')).toBe('الممرضة')
    expect(roleWord(tech, 'ar')).toBe('الفني')
    expect(roleWord(physio, 'ar')).toBe('الأخصائي')
    expect(roleWord(tech, 'en')).toBe('technician')
    expect(roleWord(nurse, 'en')).toBe('nurse')
  })

  it('shows a date only when the day changes', () => {
    const times = ['2026-12-15T20:40:00+03:00', '2026-12-16T10:05:00+03:00', '2026-12-17T16:18:00+03:00', '2026-12-17T16:18:00+03:00', null]
    expect(dateShown(times)).toEqual([true, true, true, false, false])
    // HC-3307: left / arrived / confirmed / done on 2 Rajab → date on «طلع» only.
    expect(dateShown(['2026-12-11T11:10:00+03:00', '2026-12-11T12:00:00+03:00', '2026-12-11T12:35:00+03:00'])).toEqual([true, false, false])
  })

  it('formats the last update and late spans', () => {
    expect(agoParts(30)).toEqual({ unit: 'seconds', n: 30 })
    expect(agoParts(360)).toEqual({ unit: 'minutes', n: 6 })
    expect(agoParts(null)).toBeNull()
    expect(lateSpan(120)).toEqual({ unit: 'hours', n: 2 })
    expect(lateSpan(20)).toEqual({ unit: 'minutes', n: 20 })
  })

  it('presets the provider reasons as drawn', () => {
    expect(presetReasons({ id: 'HC-3316', status: 'late' })).toEqual(['late', 'patientAsks'])
    expect(presetReasons({ id: 'HC-3318', status: 'onTheWay' })).toEqual(['patientAsks'])
    expect(presetReasons({ id: 'HC-3312', status: 'scheduled' })).toEqual([])
    expect(presetReasons({ id: 'HC-9999', status: 'late' })).toEqual(['late'])
  })

  it('offers the tracking link only on live visits', () => {
    expect(offersTrackingLink('onTheWay')).toBe(true)
    expect(offersTrackingLink('late')).toBe(true)
    expect(offersTrackingLink('scheduled')).toBe(false)
    expect(offersTrackingLink('completed')).toBe(false)
  })

  it('maps refund and settlement states', () => {
    expect(refundState({ status: 'waitingFinance' })).toBe('waiting')
    expect(refundState({ status: 'approved' })).toBe('approved')
    expect(settlementState('completed', [{ status: 'waitingFinance' }])).toBe('hold')
    expect(settlementState('completed', [])).toBe('in')
    expect(settlementState('onTheWay', [])).toBe('joins')
  })
})
