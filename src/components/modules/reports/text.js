'use client'

// Reports display helpers: numbers (Latin digits), money (halalas → «38,640,200 ر.س» / "SAR 38,640,200"), percents,
// Hijri month labels for the chart axis, the period line. One hook so the page, the dialogs and the files agree.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { hijriMonthName } from '@/lib/dates'
import { pick } from '@/lib/format'
import { formatMoney, formatPercent } from '@/lib/money'
import { periodRange } from '@/lib/domain/reports'

export function useReportText() {
  const t = useTranslations('reports')
  const locale = useLocale()
  return React.useMemo(() => {
    const num = (n) => Number(n ?? 0).toLocaleString('en-US')
    const money = (h) => formatMoney(h, locale, { decimals: false })
    const pct = (v, decimals = 0) => formatPercent(v * 100, { decimals, locale })
    const millions = (h) =>
      (h / 1e8).toLocaleString('en-US', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      })
    const monthShort = (m) => t(`month.short.${m}`)
    const monthLong = (m) => hijriMonthName(m, locale)
    const periodLine = (period) => t('period', periodRange(period, locale))
    return {
      t,
      locale,
      pick: (v) => pick(v, locale),
      num,
      money,
      pct,
      millions,
      monthShort,
      monthLong,
      periodLine,
    }
  }, [t, locale])
}
