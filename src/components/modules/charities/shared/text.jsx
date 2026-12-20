'use client'

// Shared charity display helpers (Charities list, profile and — via this folder — the request page). Keep the API stable.
// useCharityText(): name / city / status labels, Hijri dates as Figma writes them («3 صفر 1447», "3 Safar 1447"),
// money («312,400 ر.س» / "SAR 312,400"), case counts («14 حالة» / "14 cases").
// CharityMeta: «‏CHR-0007 · الرياض» (id LTR first). CharityStatusBadge: DS Badge Soft in the WAVE3_MAP §3.3 tones.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { hijriMonthName, toHijri } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { CHARITY_STATUS_TONE } from '@/lib/domain/charities'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { hijriText, Ltr } from '@/components/modules/providers/shared/text'

export { hijriText, Ltr }

export function useCharityText() {
  const locale = useLocale()
  const td = useTranslations('data')
  const t = useTranslations('charities')
  return React.useMemo(
    () => ({
      locale,
      name: (c) => pick(c?.name, locale),
      pick: (v) => pick(v, locale),
      city: (c) => (c?.city ? td(`city.${c.city}`) : ''),
      /** data.status.charities key → label (readyToApprove · approved · rejected · suspended). */
      status: (s) => td(`status.charities.${s}`),
      hijri: (iso, opts) => hijriText(iso, locale, opts),
      /** «صفر 1447» / "Safar 1447" (Hijri month + year, no day). */
      monthYear: (iso) => {
        if (!iso) return '—'
        const h = toHijri(iso)
        return `${String(hijriMonthName(h.month, locale)).replace(/ʻ/g, '')} ${h.year}`
      },
      /** halalas → «312,400 ر.س» / "SAR 312,400". */
      money: (h) => formatMoney(h, locale, { decimals: 'auto' }),
      /** «14 حالة» / "14 cases". */
      cases: (n) => t('common.cases', { count: n ?? 0 }),
    }),
    [locale, td, t],
  )
}

/** «‏CHR-0007 · الرياض» — the id first (LTR), then the city (or `tail`, e.g. the request's type + district). */
export function CharityMeta({ charity, tail, className }) {
  const x = useCharityText()
  const rest = tail ?? x.city(charity)
  return (
    <span className={className}>
      <Ltr>{charity.id}</Ltr>
      {rest ? ` · ${rest}` : ''}
    </span>
  )
}

/** Status badge (DS Badge Soft): ready / approved = success, rejected = destructive, suspended = secondary. */
export function CharityStatusBadge({ status, className }) {
  const x = useCharityText()
  if (!status) return null
  return (
    <Badge variant={CHARITY_STATUS_TONE[status] ?? 'secondary'} className={cn(className)}>
      {x.status(status)}
    </Badge>
  )
}
