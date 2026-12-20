'use client'

// Shipping display helpers (WAVE8_MAP §2–3): names ({ar,en}), Latin digits, Hijri-first times — «اليوم 6:00 م» /
// "Today 6:00 pm", «أمس 8:00 م», «بكرة 8:00 م», other days «6 رجب 8:00 م»; «اليوم قبل 8:00 م» for a next attempt;
// tracking steps «الثلاثاء 6 رجب · 3:12 م» / "Tue 6 Rajab · 3:12 pm". Money «25 ر.س» / "SAR 25" (halalas, VAT-incl.).
// Ids, waybills, mobiles stay LTR inside Arabic (<Ltr>). Badges: shipment status (late from the demo clock, lead
// decision 5) and zone status.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { formatTime, pick } from '@/lib/format'
import { formatGregorian, formatHijri, weekdayName } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { relativeDay, shipmentBadge, zoneStatus, CARRIER_NAME } from '@/lib/domain/shipping'
import { Badge } from '@/components/ui/badge'
import { Ltr } from '@/components/modules/providers/shared/text'

export { Ltr }

export const num = (n) => Number(n ?? 0).toLocaleString('en-US')

export function useShipText() {
  const locale = useLocale()
  const t = useTranslations('shipping')
  const td = useTranslations('data')
  return React.useMemo(() => {
    const clock = (iso) => {
      const s = formatTime(iso, locale)
      return locale === 'ar' ? s : s.replace(/\s?(AM|PM)$/i, (m) => ` ${m.trim().toLowerCase()}`)
    }
    /** «6 رجب» / "6 Rajab". */
    const day = (iso, year = false) => formatHijri(String(iso).slice(0, 10), locale, { year }).replace(/ʻ/g, '')
    const rel = (iso, set) => {
      const r = relativeDay(iso)
      const time = clock(iso)
      return r ? t(`${set}.${r}`, { time }) : t(`${set}.day`, { day: day(iso), time })
    }
    return {
      locale,
      pick: (v) => pick(v, locale),
      num,
      /** «25 ر.س» / "SAR 25"; null → «—». */
      money: (h) => (h == null ? '—' : formatMoney(h, locale, { decimals: 'auto' })),
      day,
      /** «15 رجب 1448». */
      hijri: (iso) => (iso ? day(iso, true) : '—'),
      /** «24 ديسمبر 2026» / "24 Dec 2026". */
      gregorian: (iso) => (iso ? formatGregorian(String(iso).slice(0, 10), locale) : ''),
      clock: (iso) => (iso ? clock(iso) : ''),
      /** Absolute Hijri day + time for files that outlive the day: «7 رجب 1448 8:00 م» / "7 Rajab 1448 8:00 pm". */
      absolute: (iso) => (iso ? `${day(iso, true)} ${clock(iso)}` : ''),
      /** «اليوم 6:00 م» / "Today 6:00 pm". */
      when: (iso) => (iso ? rel(iso, 'time') : '—'),
      /** «اليوم قبل 8:00 م» / "today before 8:00 pm". */
      before: (iso) => (iso ? rel(iso, 'before') : '—'),
      /** The same as a caption on its own: «اليوم قبل 8:00 م» / "Today before 8:00 pm" (Figma 1023:6717). */
      beforeCaption: (iso) => {
        const s = iso ? rel(iso, 'before') : '—'
        return s.charAt(0).toUpperCase() + s.slice(1)
      },
      /** «الثلاثاء 6 رجب · 3:12 م» / "Tue 6 Rajab · 3:12 pm". */
      stamp: (iso) => `${weekdayName(String(iso).slice(0, 10), locale, locale === 'ar' ? 'long' : 'short')} ${day(iso)} · ${clock(iso)}`,
      carrier: (k) => pick(CARRIER_NAME[k] ?? { ar: k, en: k }, locale),
      city: (k) => (t.has(`cityShort.${k}`) ? t(`cityShort.${k}`) : td(`city.${k}`)),
      speed: (k) => t(`speed.${k}`),
      late: (days) => t('late', { days }),
      status: (k) => td(`status.shipments.${k}`),
    }
  }, [locale, t, td])
}

/** Shipment status Badge (Soft): late ones from the demo clock (today Warning «متأخرة», earlier Destructive «متأخرة يوم»). */
export function ShipmentBadge({ shipment, className }) {
  const x = useShipText()
  const b = shipmentBadge(shipment)
  const label = b.status === 'late' ? x.late(b.days) : x.status(b.status)
  return (
    <Badge data-slot="shipment-status" data-status={b.status} data-tone={b.tone} variant={b.tone} className={className}>
      {label}
    </Badge>
  )
}

/** Zone Badge: Success «شغّالة» / Info «تبدأ 15 رجب». */
export function ZoneBadge({ zone, className }) {
  const x = useShipText()
  const td = useTranslations('data')
  const st = zoneStatus(zone)
  return (
    <Badge data-slot="zone-status" data-status={st.key} variant={st.key === 'scheduled' ? 'info' : 'success'} className={className}>
      {td(`status.zones.${st.key}`, { date: st.from ? x.day(st.from) : '' })}
    </Badge>
  )
}
