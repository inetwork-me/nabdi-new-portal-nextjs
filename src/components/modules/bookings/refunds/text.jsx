'use client'

// Refund display helpers (local: the Bookings shared folder isn't there yet — swap for its useBookingText / Ltr once it is).
// Dates as the refund frames write them: «8 رجب 11:20 ص» / "8 Rajab 11:20 am" (header), «8 رجب · 11:20 ص» (activity),
// «الأحد 11 رجب» / "Sunday 11 Rajab" (settlement day). Money «1,800 ر.س» / "SAR 1,800". First names for the copy
// that speaks of the patient («لبطاقة نورة»). Gender of admins from isShe(), of patients from the user profile.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { pick, formatTime } from '@/lib/format'
import { weekdayName } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { isShe } from '@/lib/domain/providers'
import { ROLE_LABELS } from '@/lib/domain/roles'
import { patientSex } from '@/lib/domain/refund-flow'
import { hijriText, Ltr } from '@/components/modules/providers/shared/text'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'

export { Ltr }

export function useRefundText() {
  const locale = useLocale()
  return React.useMemo(() => {
    const p = (v) => pick(v, locale)
    const time = (iso) => (locale === 'ar' ? formatTime(iso, locale) : formatTime(iso, locale).toLowerCase())
    return {
      locale,
      pick: p,
      money: (h) => formatMoney(h, locale, { decimals: 'auto' }),
      /** «8 رجب» / "8 Rajab". */
      day: (iso) => hijriText(iso, locale, { year: false }),
      /** «8 رجب 11:20 ص» / "8 Rajab 11:20 am". */
      when: (iso) => (iso ? `${hijriText(iso, locale, { year: false })} ${time(iso)}` : '—'),
      /** «8 رجب · 11:20 ص» / "8 Rajab · 11:20 am". */
      whenDot: (iso) => (iso ? `${hijriText(iso, locale, { year: false })} · ${time(iso)}` : '—'),
      /** «الأحد 11 رجب» / "Sunday 11 Rajab" (style 'short' in EN → "Sun 11 Rajab"). */
      weekday: (iso, style = 'long') => (iso ? `${weekdayName(iso, locale, locale === 'ar' ? 'long' : style)} ${hijriText(iso, locale, { year: false })}` : '—'),
      first: (name) => String(p(name) ?? '').split(' ')[0],
      adminSex: (admin) => (admin && isShe(admin.id) ? 'female' : 'male'),
      adminRole: (admin) => (admin ? p(admin.title ?? ROLE_LABELS[admin.role]) : ''),
      patientSex,
    }
  }, [locale])
}

/** In-row link (ids LTR inside Arabic). */
export function RowLink({ href, ltr = false, children, className }) {
  return (
    <Link href={href} className={cn('text-primary underline-offset-4 hover:underline focus-visible:underline', className)}>
      {ltr ? <Ltr>{children}</Ltr> : children}
    </Link>
  )
}
