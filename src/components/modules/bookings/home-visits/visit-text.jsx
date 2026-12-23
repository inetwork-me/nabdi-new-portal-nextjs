'use client'

// Words shared by the home-visit detail cards (practitioner role word and sex, «قبل 30 ثانية», «ساعتين», the short
// provider name of the toasts). Pure parts live in ./detail-text.js.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useBookingText } from '../shared'
import { agoParts, lateSpan, practitionerSex, roleWord } from './detail-text'

export function useVisitText(rec) {
  const t = useTranslations('bookings.detail.homeVisit')
  const x = useBookingText()
  return React.useMemo(() => {
    const p = rec?.tracking?.practitioner ?? null
    const psex = practitionerSex(p)
    return {
      x,
      p,
      psex,
      /** «الممرضة» / "nurse". */
      role: roleWord(p, x.locale),
      pName: x.pick(p?.name),
      pFirst: String(x.pick(p?.name) ?? '').split(' ')[0],
      /** «ساعتين» / "2 h" · «20 دقيقة» / "20 min". */
      span: (minutes) => {
        const s = lateSpan(minutes)
        return t(`span.${s.unit}`, { n: s.n })
      },
      /** «قبل 30 ثانية» / "30 seconds ago". */
      ago: (seconds) => {
        const a = agoParts(seconds)
        return a ? t(a.unit === 'seconds' ? 'live.agoSeconds' : 'live.agoMinutes', { n: a.n }) : ''
      },
      /** A time with its date («7 رجب · 10:05 ص», «اليوم · 4:18 م») or the time alone («12:00 م»). */
      when: (iso, withDate = true) => (iso ? (withDate ? x.at(iso) : x.time(iso)) : ''),
      km: (n) => (n == null ? '' : String(n)),
      /** «مختبرات دقة» / "Diqqa Labs" (toasts); falls back to the drawn provider name. */
      providerShort: () => (rec && t.has(`providerShort.${rec.providerId}`) ? t(`providerShort.${rec.providerId}`) : x.pick(rec?.providerName)),
    }
  }, [rec, t, x])
}
