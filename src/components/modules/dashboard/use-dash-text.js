'use client'

// Dashboard text helpers (copy in messages/{ar,en}/dashboard.json): clock «9:41 ص» / "9:41 am", «قبل دقيقتين» / "2 min
// ago", «الأحد 4 رجب» / "Sun 4 Rajab", Hijri dates (Hijri first, never wrapped in LTR), Latin digits.
import { useLocale, useTranslations } from 'next-intl'
import { DEMO_NOW } from '@/lib/clock'
import { formatHijri, weekdayName } from '@/lib/dates'
import { formatNumber, pick } from '@/lib/format'
import { clockParts, minutesAgo, riyadhDay } from '@/lib/domain/dashboard'

export function useDashText() {
  const t = useTranslations('dashboard')
  const locale = useLocale()
  const clock = (iso) => {
    const { h, mm, pm } = clockParts(iso)
    return t('integrations.clock', { time: `${h}:${mm}`, pm: String(pm) })
  }
  const hijri = (iso, opts) => formatHijri(iso, locale, opts)
  // «الأحد» / "Sun" (Figma: «آخر قيد الأحد 4 رجب» / "Last entry Sun 4 Rajab").
  const weekday = (iso, style) => weekdayName(iso, locale, style ?? (locale === 'ar' ? 'long' : 'short'))
  /** When an integration last did something: minutes under an hour, the clock today, else weekday + Hijri day. */
  const when = (iso) => {
    if (!iso) return '—'
    const min = minutesAgo(iso, DEMO_NOW)
    if (min < 60) return t('integrations.ago', { min })
    if (riyadhDay(iso) === riyadhDay(DEMO_NOW)) return clock(iso)
    const day = riyadhDay(iso)
    return t('integrations.day', { weekday: weekday(day), date: hijri(day, { year: false }) })
  }
  return { t, locale, clock, hijri, weekday, when, num: (n) => formatNumber(n), pick: (v) => pick(v, locale) }
}
