'use client'

// Shared Finance display helpers (the Tabs, Run + statement and Rules builders import from here; keep stable).
// useFinanceText(): money in halalas («1,642,380 ر.س» / "SAR 47,218.43", ".00" dropped; compact «1.41 مليون ر.س» /
// "SAR 1.41M"), percents («10%», LTR), Hijri first («4 رجب», «السبت 10 رجب», «11:59 م»), Gregorian twins
// («20 ديسمبر» / "20 Dec"), week ranges («من 4 لين 10 رجب» / "4–10 Rajab"; across months «من 26 جمادى الآخرة لين 3 رجب»
// / "26 Jumada II – 3 Rajab"), provider names (a line's drawn Finance name), line / run / refund status labels + Badge
// tones, refund levels and the provider channel line («على البوابة والبريد» / "By portal and email").
// Latin digits everywhere; ids / amounts / percents stay LTR inside Arabic (<Ltr>).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { formatTime, pick } from '@/lib/format'
import { formatGregorian, gregorianMonthName, hijriMonthName, parseISO, toHijri, weekdayName } from '@/lib/dates'
import { formatAmount, formatMoney } from '@/lib/money'
import { REFUND_TONE } from '@/lib/domain/refund-flow'
import { LINE_TONE, RUN_STATUS_TONE, lineStatus, refundLevelKey, refundStatusKey, runStatus } from '@/lib/domain/finance-tabs'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Ltr } from '@/components/modules/providers/shared/text'

export { Ltr }

const clean = (s) => String(s ?? '').replace(/ʻ/g, '')
/** "1,284" (Latin digits). */
export const num = (n) => Number(n ?? 0).toLocaleString('en-US')
/** 0.1 → "10%", 0.025 → "2.5%". */
export const pct = (rate) => `${Number((Number(rate ?? 0) * 100).toFixed(2)).toString()}%`

export function useFinanceText() {
  const locale = useLocale()
  const t = useTranslations('finance')
  return React.useMemo(() => {
    const p = (v) => pick(v, locale)
    const month = (m) => clean(hijriMonthName(m, locale))
    const day = (iso) => {
      if (!iso) return '—'
      const h = toHijri(String(iso).slice(0, 10))
      return `${h.day} ${month(h.month)}`
    }
    const time = (iso) => {
      if (!iso) return ''
      const s = formatTime(iso, locale)
      return locale === 'ar' ? s : s.replace(/\s?(AM|PM)$/i, (m) => ` ${m.trim().toLowerCase()}`)
    }
    const weekday = (iso) => (iso ? `${weekdayName(String(iso).slice(0, 10), locale, locale === 'ar' ? 'long' : 'short')} ${day(iso)}` : '—')
    const list = (words) => {
      if (words.length < 2) return words[0] ?? ''
      if (locale === 'ar') return words.join(' و')
      return `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`
    }
    return {
      locale,
      pick: p,
      num,
      pct,
      /** «1,642,380 ر.س» / "SAR 47,218.43". */
      money: (h) => formatMoney(h ?? 0, locale, { decimals: 'auto' }),
      /** «1.41 مليون ر.س» / "SAR 1.41M". */
      compact: (h) => formatMoney(h ?? 0, locale, { compact: true }),
      /** Number only «1,411,102.57». */
      amount: (h) => formatAmount(h ?? 0, { decimals: 'auto' }),
      /** «4 رجب» / "4 Rajab". */
      day,
      /** «4 رجب 1448» / "4 Rajab 1448". */
      hijri: (iso) => {
        if (!iso) return '—'
        const h = toHijri(String(iso).slice(0, 10))
        return `${h.day} ${month(h.month)} ${h.year}`
      },
      /** «السبت 10 رجب» / "Sat 10 Rajab". */
      weekday,
      /** «11:59 م» / "11:59 pm" (Riyadh). */
      time,
      /** «السبت 10 رجب 11:59 م». */
      weekdayTime: (iso) => t('dates.dayTime', { day: weekday(iso), time: time(iso) }),
      /** «20 ديسمبر» / "20 Dec" (year: true → «20 ديسمبر 2026»). */
      gregorian: (iso, { year = false } = {}) => (iso ? formatGregorian(String(iso).slice(0, 10), locale, { year }) : '—'),
      /** «الأحد 11 رجب (20 ديسمبر)» / "Sun 11 Rajab (20 Dec)". */
      weekdayTwin: (iso) => t('dates.dayGregorian', { day: weekday(iso), gregorian: formatGregorian(String(iso).slice(0, 10), locale, { year: false }) }),
      /** «من 4 لين 10 رجب» / "4–10 Rajab"; across months «من 26 جمادى الآخرة لين 3 رجب» / "26 Jumada II – 3 Rajab". */
      range: (start, end) => {
        if (!start || !end) return '—'
        const a = toHijri(String(start).slice(0, 10))
        const b = toHijri(String(end).slice(0, 10))
        if (a.month === b.month) return t('dates.rangeSameMonth', { from: String(a.day), to: String(b.day), month: month(a.month) })
        return t('dates.range', { from: day(start), to: day(end) })
      },
      /** «من 13 لين 19 ديسمبر 2026» / "13–19 Dec 2026". */
      gregorianRange: (start, end) => {
        if (!start || !end) return '—'
        const a = parseISO(start)
        const b = parseISO(end)
        const style = locale === 'ar' ? 'long' : 'short'
        if (a.getUTCMonth() === b.getUTCMonth()) {
          return t('dates.rangeSameMonth', { from: String(a.getUTCDate()), to: String(b.getUTCDate()), month: `${gregorianMonthName(b.getUTCMonth() + 1, locale, style)} ${b.getUTCFullYear()}` })
        }
        return t('dates.range', { from: formatGregorian(start, locale, { year: false }), to: formatGregorian(end, locale) })
      },
      /** A line's provider name as Finance draws it («مستشفى طيبة التخصصي»). */
      providerName: (line) => p(line?.providerName),
      /** «عمولة 10%» / "10% commission" (the percent LTR in Arabic). */
      rate: (r) => t('rate', { rate: locale === 'ar' ? `‪${pct(r)}‬` : pct(r) }),
      providers: (n) => t('providers', { n, num: num(n) }),
      lineStatus: (l) => t(`lineStatus.${lineStatus(l)}`),
      lineTone: (l) => LINE_TONE[lineStatus(l)] ?? 'secondary',
      runStatus: (st) => {
        const k = runStatus(st)
        return k ? t(`runStatus.${k}`) : ''
      },
      runTone: (st) => RUN_STATUS_TONE[runStatus(st)] ?? 'secondary',
      refundStatus: (r) => {
        const k = refundStatusKey(r)
        return k && t.has(`refundStatus.${k}`) ? t(`refundStatus.${k}`) : (k ?? '')
      },
      refundTone: (r) => REFUND_TONE[refundStatusKey(r)] ?? 'secondary',
      refundLevel: (r) => t(`refundLevel.${refundLevelKey(r)}`),
      /** Who a refund comes off: the provider's short name («مستشفى طيبة») or «نبضي». */
      chargedTo: (r) => (r?.chargedTo === 'provider' && r.providerName ? p(r.providerName) : t('nabdi')),
      channel: (k) => t(`channels.${k}`),
      /** «على البوابة والبريد» / "By portal and email" (ticked channels, reading order). */
      via: (keys = []) => t('via.prefix', { list: list(keys.map((k) => t(`via.${k}`))) }),
    }
  }, [locale, t])
}

/** Line status Badge (Soft): Ready · On hold · Disputed · Carried over. */
export function LineStatusBadge({ line, className }) {
  const x = useFinanceText()
  return (
    <Badge data-slot="line-status" data-status={lineStatus(line)} variant={x.lineTone(line)} className={cn(className)}>
      {x.lineStatus(line)}
    </Badge>
  )
}

/** Settlement status Badge (Soft): Running · Waiting for approval · Not posted · Transferred. */
export function RunStatusBadge({ settlement, className }) {
  const x = useFinanceText()
  if (!settlement) return null
  return (
    <Badge data-slot="run-status" data-status={runStatus(settlement)} variant={x.runTone(settlement)} className={cn(className)}>
      {x.runStatus(settlement)}
    </Badge>
  )
}

/** Refund status Badge (Wave 4 tones; EN «With manager» as Finance draws it). */
export function RefundStatusBadge({ refund, className }) {
  const x = useFinanceText()
  if (!refund) return null
  return (
    <Badge data-slot="refund-status" data-status={refundStatusKey(refund)} variant={x.refundTone(refund)} className={cn(className)}>
      {x.refundStatus(refund)}
    </Badge>
  )
}
