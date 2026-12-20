'use client'

// Display helpers for Noof › Follow-ups and Noof › Settings (Wave 8 builder C; WAVE8_MAP §4.3–4.4). Hijri first:
// «أمس 7:00 م» / "Yesterday 7:00 pm", «6 رجب 7:00 م», «عُدّل 2 رجب», «3 رجب 1448»; Latin digits; ids LTR (<Ltr>).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { formatTime, pick } from '@/lib/format'
import { DEMO_TODAY, addDays, formatHijri } from '@/lib/dates'
import { hourLabel, hoursRange } from '@/lib/domain/noof-settings'
import { Ltr } from '@/components/modules/providers/shared/text'

export { Ltr }

const clean = (s) => String(s).replace(/ʻ/g, '')
/** The Riyadh calendar day of an ISO datetime (seed times carry +03:00). */
const riyadhDay = (iso) => new Date(new Date(iso).getTime() + 3 * 3600000).toISOString().slice(0, 10)

export function useNoofSettingsText() {
  const locale = useLocale()
  const t = useTranslations('noof.settings.followUps.sent')
  return React.useMemo(() => {
    const clock = (iso) => (iso ? (locale === 'ar' ? formatTime(iso, 'ar') : formatTime(iso, 'en').toLowerCase()) : '')
    const hijri = (iso, opts) => (iso ? clean(formatHijri(riyadhDay(iso), locale, opts)) : '—')
    return {
      locale,
      pick: (v) => pick(v, locale),
      clock,
      /** «2 رجب» / "2 Rajab". */
      day: (iso) => hijri(iso, { year: false }),
      /** «3 رجب 1448» / "3 Rajab 1448" (a date-only ISO works too). */
      dayYear: (iso) => (iso ? clean(formatHijri(String(iso).length > 10 ? riyadhDay(iso) : iso, locale)) : '—'),
      /** «اليوم 9:02 ص» · «أمس 7:00 م» · «6 رجب 7:00 م» (Follow-ups «انرسلت»). */
      sent: (iso) => {
        if (!iso) return '—'
        const d = riyadhDay(iso)
        if (d === DEMO_TODAY) return t('today', { time: clock(iso) })
        if (d === addDays(DEMO_TODAY, -1)) return t('yesterday', { time: clock(iso) })
        return t('day', { day: hijri(iso, { year: false }), time: clock(iso) })
      },
      hour: (h) => hourLabel(h, locale),
      range: (r) => hoursRange(r, locale),
    }
  }, [locale, t])
}
