'use client'

// Settings display helpers (Wave 9 builder B, WAVE9_MAP §2–3): Hijri first, Latin digits, «ص / م» in Arabic and
// "am / pm" in English. «اليوم 9:12 ص» / "Today 9:12 am" for today, «7 رجب 2:14 م» otherwise (the audit meta line);
// «الأربعاء 7 رجب 1448 · 2:14 م» / "Wed 7 Rajab 1448 · 2:14 pm" (entry «الوقت»); «1 شعبان 1448 · 9 يناير 2027» /
// "1 Shaaban 1448 · 9 Jan 2027" (entry «يطبّق من»). Ids stay LTR inside Arabic (<Ltr>).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { DEMO_TODAY, formatGregorian, formatHijri, weekdayName } from '@/lib/dates'
import { formatTime, pick } from '@/lib/format'

export const num = (n) => Number(n ?? 0).toLocaleString('en-US')

/** An id / number that stays LTR inside Arabic text. */
export function Ltr({ children }) {
  return <bdi dir="ltr">{children}</bdi>
}

const dayOf = (iso) => String(iso ?? '').slice(0, 10)

export function useSettingsText() {
  const locale = useLocale()
  const t = useTranslations('settings.audit.time')
  return React.useMemo(() => {
    const clock = (iso) => {
      const s = formatTime(iso, locale)
      return locale === 'ar' ? s : s.replace(/\s?(AM|PM)$/i, (m) => ` ${m.trim().toLowerCase()}`)
    }
    const day = (iso, year = false) => formatHijri(dayOf(iso), locale, { year })
    const midnight = (iso) => /T00:00(:00)?/.test(String(iso ?? ''))
    return {
      locale,
      pick: (v) => pick(v, locale),
      num,
      clock: (iso) => (iso ? clock(iso) : ''),
      day,
      /** «15 رجب 1448». */
      hijri: (iso) => (iso ? day(iso, true) : '—'),
      /** «9 يناير 2027» / "9 Jan 2027". */
      gregorian: (iso) => (iso ? formatGregorian(dayOf(iso), locale) : ''),
      /** «1 شعبان 1448 · 9 يناير 2027». */
      twin: (iso) => (iso ? t('twin', { hijri: day(iso, true), gregorian: formatGregorian(dayOf(iso), locale) }) : '—'),
      /** «اليوم 9:12 ص» / «7 رجب 2:14 م». */
      when: (iso) => (!iso ? '—' : dayOf(iso) === DEMO_TODAY ? t('today', { time: clock(iso) }) : t('day', { day: day(iso), time: clock(iso) })),
      /** «الأربعاء 7 رجب 1448 · 2:14 م». */
      stamp: (iso) => (iso ? t('stamp', { weekday: weekdayName(dayOf(iso), locale, locale === 'ar' ? 'long' : 'short'), day: day(iso, true), time: clock(iso) }) : '—'),
      /** Timeline step: «7 رجب · 1:50 م»; a midnight step (takes effect) = «1 شعبان 1448». */
      step: (iso) => (!iso ? '' : midnight(iso) ? day(iso, true) : t('step', { day: day(iso), time: clock(iso) })),
      weekday: (iso) => weekdayName(dayOf(iso), locale, locale === 'ar' ? 'long' : 'short'),
    }
  }, [locale, t])
}
