'use client'

// Shared Supply display helpers (the Sections, Suppliers & facilities and Disputes & catalogue builders import these;
// keep the exports stable). useSupplyText(): money in halalas («18,450 ر.س» / "SAR 16,043.48", ".00" dropped; compact
// «1.86 مليون ر.س» / "SAR 1.86M"), percents («4%», LTR), Hijri first («7 رجب», «7 رجب 1448», «7 رجب · 11:20 ص»,
// «الأحد 11 رجب»), names (full / short), city, facility type, category, counts with Figma's Arabic plurals («14 فرع»,
// «3 فروع», «فرعين», «فرع واحد»; «24 صنف», «9 أصناف»), statuses + Badge tones, the channel line («على البوابة والإيميل»).
// Latin digits everywhere; ids / amounts / percents stay LTR inside Arabic (<Ltr>).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { arTo, formatTime, pick } from '@/lib/format'
import { formatGregorian, hijriMonthName, toHijri, weekdayName } from '@/lib/dates'
import { formatAmount, formatMoney } from '@/lib/money'
import { supplierScore } from '@/lib/domain/supply'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Ltr } from '@/components/modules/providers/shared/text'

export { Ltr }

const clean = (s) => String(s ?? '').replace(/ʻ/g, '')
/** "1,284" (Latin digits). */
export const num = (n) => Number(n ?? 0).toLocaleString('en-US')
/** 0.04 → "4%", 0.035 → "3.5%". */
export const pct = (rate) => `${String(Math.round(Number(rate ?? 0) * 10000) / 100)}%`
/** 4.79 → "4.8" (one decimal). */
export const scoreText = (v) => (v == null ? '—' : (Math.round(Number(v) * 10) / 10).toFixed(1))

/**
 * Status Badge tones per collection (WAVE6_MAP §2): data.status.<kind>.<status> labels (+ supply.status overrides).
 * kinds: suppliers · facilities · supplyOrders · disputes · catalogue · supplierSettlements.
 */
export const SUPPLY_TONE = {
  suppliers: { newRequest: 'info', missingDocument: 'warning', approved: 'success', suspended: 'destructive', returned: 'warning', rejected: 'destructive' },
  facilities: { active: 'success', inDispute: 'warning', noOrders: 'secondary', buyingBlocked: 'destructive' },
  supplyOrders: { shipped: 'info', delivered: 'success', waitingSupplier: 'warning', disputed: 'warning', closed: 'secondary', hasReturn: 'warning' },
  disputes: { open: 'warning', collecting: 'info', closed: 'success' },
  catalogue: { duplicate: 'warning', unified: 'success', pendingReview: 'info' },
  supplierSettlements: { ready: 'info', partOnHold: 'warning' },
}

export function useSupplyText() {
  const locale = useLocale()
  const t = useTranslations('supply')
  const td = useTranslations('data')
  return React.useMemo(() => {
    const p = (v) => pick(v, locale)
    const month = (m) => clean(hijriMonthName(m, locale))
    const day = (iso) => {
      if (!iso) return '—'
      const h = toHijri(String(iso).slice(0, 10))
      return `${h.day} ${month(h.month)}`
    }
    const time = (iso) => {
      if (!iso || String(iso).length <= 10) return ''
      const s = formatTime(iso, locale)
      return locale === 'ar' ? s : s.replace(/\s?(AM|PM)$/i, (m) => ` ${m.trim().toLowerCase()}`)
    }
    const list = (words) => {
      if (words.length < 2) return words[0] ?? ''
      if (locale === 'ar') return words.join(' و')
      return `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`
    }
    const count = (key, n) => t(`count.${key}`, { n: Number(n ?? 0), num: num(n) })
    const status = (kind, key) => {
      if (!key) return ''
      if (t.has(`status.${kind}.${key}`)) return t(`status.${kind}.${key}`)
      return td.has(`status.${kind}.${key}`) ? td(`status.${kind}.${key}`) : key
    }
    return {
      locale,
      pick: p,
      num,
      pct,
      /** An id inside an Arabic string, isolated LTR («⁦SST-1448-29⁩»); bare in English. */
      isolate: (s) => (locale === 'ar' && s ? `\u2066${s}\u2069` : (s ?? '')),
      /** «‪4%‬» inside Arabic (LTR-embedded), "4%" in English — for plain strings (toasts, titles). */
      pctText: (rate) => (locale === 'ar' ? `‪${pct(rate)}‬` : pct(rate)),
      /** «18,450 ر.س» / "SAR 16,043.48". */
      money: (h) => formatMoney(h ?? 0, locale, { decimals: 'auto' }),
      /** «1.86 مليون ر.س» / "SAR 1.86M". */
      compact: (h) => formatMoney(h ?? 0, locale, { compact: true }),
      /** Number only «16,043.48». */
      amount: (h) => formatAmount(h ?? 0, { decimals: 'auto' }),
      /** «7 رجب» / "7 Rajab". */
      day,
      /** «7 رجب 1448» / "7 Rajab 1448". */
      hijri: (iso) => {
        if (!iso) return '—'
        const h = toHijri(String(iso).slice(0, 10))
        return `${h.day} ${month(h.month)} ${h.year}`
      },
      /** «11:20 ص» / "11:20 am" (Riyadh); '' for a date without a time. */
      time,
      /** «7 رجب · 11:20 ص» / "7 Rajab · 11:20 am" (the day alone when there is no time). */
      dayTime: (iso) => (time(iso) ? t('dates.dayTime', { day: day(iso), time: time(iso) }) : day(iso)),
      /** «الأحد 11 رجب» / "Sun 11 Rajab". */
      weekday: (iso) => (iso ? `${weekdayName(String(iso).slice(0, 10), locale, locale === 'ar' ? 'long' : 'short')} ${day(iso)}` : '—'),
      /** «20 ديسمبر 2026» / "20 Dec 2026". */
      gregorian: (iso, opts) => (iso ? formatGregorian(String(iso).slice(0, 10), locale, opts) : '—'),
      /** Full name of a supplier / facility record. */
      name: (rec) => p(rec?.name),
      /** Short name («الخليج للمستلزمات» / "Gulf Supplies"), else the full name. */
      short: (rec) => p(rec?.shortName ?? rec?.name),
      /** «ل» + name in Arabic, the bare name in English (toast titles). */
      to: (name) => (locale === 'ar' ? arTo(name) : name),
      /** City label (data.city) or the record's own text («الرياض ومكة»). */
      city: (rec) => (rec?.city ? td(`city.${rec.city}`) : p(rec?.cityText)),
      /** Facility type («صيدلية», «مجمع عيادات» / "Clinics complex"). */
      facilityType: (rec) => (rec?.type ? (t.has(`facilityType.${rec.type}`) ? t(`facilityType.${rec.type}`) : td(`providerType.${rec.type}`)) : ''),
      /** Catalogue category («مستهلكات» / "Consumables"). */
      category: (key) => (key && t.has(`category.${key}`) ? t(`category.${key}`) : (key ?? '')),
      /** «14 فرع» · «24 صنف» · «52 طلب» · «يومين» · «6 مزوّدين». key: branches | items | orders | days | suppliers. */
      count,
      /** Status label (supply.status overrides, then data.status). */
      status,
      tone: (kind, key) => SUPPLY_TONE[kind]?.[key] ?? 'secondary',
      /** «4.8» from a supplier (weighted score) or a number. */
      score: (sOrN) => scoreText(typeof sOrN === 'number' ? sOrN : supplierScore(sOrN)),
      channel: (k) => t(`channels.${k}`),
      /** «على البوابة والإيميل» / "By portal and email" (ticked channels, reading order). */
      via: (keys = []) => t('via.prefix', { list: list(keys.map((k) => t(`via.${k}`))) }),
    }
  }, [locale, t, td])
}

/**
 * Status Badge (Soft). kind: suppliers | facilities | supplyOrders | disputes | catalogue | supplierSettlements.
 * status: its key. resolution (disputes, closed): «انقفل · استرداد» / "Closed · refunded" from data.disputeResolution.
 */
export function SupplyStatusBadge({ kind, status, resolution, className }) {
  const x = useSupplyText()
  const t = useTranslations('supply.status.disputes')
  const td = useTranslations('data.disputeResolution')
  if (!status) return null
  const label = kind === 'disputes' && status === 'closed' && resolution && td.has(resolution) ? t('closedWith', { resolution: td(resolution) }) : x.status(kind, status)
  return (
    <Badge data-slot="supply-status" data-kind={kind} data-status={status} variant={x.tone(kind, status)} className={cn(className)}>
      {label}
    </Badge>
  )
}
