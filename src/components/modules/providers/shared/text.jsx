'use client'

// Shared provider display helpers (Providers list, profile and — via this folder — the request pages).
// useProviderText(): name / type / city labels, the «‏PR-0142 · مجمع طبي · الرياض» meta line, Hijri dates as Figma writes
// them («6 رجب 1448», "6 Rajab 1448"; EN without ICU's ʻ: "Rabi II"), week ranges («من 1 لين 7 رجب 1448» /
// "1–7 Rajab 1448") and weekday days («الأحد 11 رجب» / "Sunday 11 Rajab"). Latin digits; ids / % / amounts LTR.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { formatHijri, hijriMonthName, toHijri, weekdayName } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { percent } from '@/lib/domain/providers'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { STATUS_TONE } from '@/lib/domain/providers'

const clean = (s) => String(s).replace(/ʻ/g, '')

/** "6 رجب 1448" / "6 Rajab 1448" (year: false → "6 رجب"). */
export function hijriText(iso, locale, { year = true } = {}) {
  if (!iso) return '—'
  return clean(formatHijri(iso, locale, { year }))
}

export function useProviderText() {
  const locale = useLocale()
  const td = useTranslations('data')
  const tp = useTranslations('providers.profile')
  return React.useMemo(() => {
    const month = (m) => clean(hijriMonthName(m, locale))
    return {
      locale,
      name: (p) => pick(p?.name, locale),
      pick: (v) => pick(v, locale),
      type: (p) => (p?.type ? td(`providerType.${p.type}`) : ''),
      city: (p) => (p?.city ? td(`city.${p.city}`) : ''),
      status: (s) => td(`status.providers.${s}`),
      hijri: (iso, opts) => hijriText(iso, locale, opts),
      /** «من 1 لين 7 رجب 1448» / "1–7 Rajab 1448"; across months «من 26 جمادى الآخرة لين 3 رجب 1448». */
      range: (start, end) => {
        if (!start || !end) return '—'
        const a = toHijri(start)
        const b = toHijri(end)
        if (a.month === b.month && a.year === b.year) return tp('range.same', { from: a.day, to: b.day, month: month(a.month), year: String(a.year) })
        return tp('range.cross', { from: `${a.day} ${month(a.month)}`, to: `${b.day} ${month(b.month)}`, year: String(b.year) })
      },
      /** «الأحد 11 رجب» / "Sunday 11 Rajab". */
      weekday: (iso) => `${weekdayName(iso, locale, 'long')} ${hijriText(iso, locale, { year: false })}`,
      money: (h) => formatMoney(h, locale, { decimals: 'auto' }),
      pct: (rate) => (rate == null ? '—' : percent(rate)),
    }
  }, [locale, td, tp])
}

/** Value that stays LTR inside Arabic (ids, %, phones, contract numbers). */
export function Ltr({ children, className }) {
  return (
    <bdi dir="ltr" className={className}>
      {children}
    </bdi>
  )
}

/** «‏PR-0142 · مجمع طبي · الرياض» — the id first, LTR; then type · city (or the profile's location). */
export function ProviderMeta({ provider, location, className }) {
  const x = useProviderText()
  const tail = location ? x.pick(location) : x.city(provider)
  return (
    <span className={className}>
      <Ltr>{provider.id}</Ltr>
      {` · ${x.type(provider)}${tail ? ` · ${tail}` : ''}`}
    </span>
  )
}

/** Status badge (DS Badge Soft, tones of WAVE2_MAP §3.3). status = data.status.providers key. */
export function ProviderStatusBadge({ status, className }) {
  const x = useProviderText()
  if (!status) return null
  return (
    <Badge variant={STATUS_TONE[status] ?? 'secondary'} className={cn(className)}>
      {x.status(status)}
    </Badge>
  )
}
