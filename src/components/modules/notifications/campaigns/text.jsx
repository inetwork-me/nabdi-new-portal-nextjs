'use client'

// Display helpers for Notifications › Campaigns (Wave 7, builder C; WAVE7_MAP §4.3, §7, §9.6, §9.8, §10).
// Dates Hijri as Figma writes them («الأحد 11 رجب», «3 رجب · 6:00 م», «27 جمادى الآخرة»); times «10:00 ص» / "10:00 am";
// money in halalas with real decimals («1,680.20 ر.س», §17.6); ids, counts and % LTR via <Ltr>.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick, formatNumber, formatTime } from '@/lib/format'
import { formatHijri, toHijri } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { DEMO_TODAY } from '@/lib/clock'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Ltr } from '@/components/modules/providers/shared/text'

export { Ltr }

export const CAMPAIGN_TONE = { draft: 'secondary', scheduled: 'info', sent: 'success', cancelled: 'secondary' }
export const TAB_HREF = '/notifications?tab=campaigns'

const clean = (s) => String(s).replace(/ʻ/g, '')
const dayOf = (at) => (at ? String(at).slice(0, 10) : null)

export function useCampaignText() {
  const locale = useLocale()
  const td = useTranslations('data')
  const t = useTranslations('notifications.campaign')
  return React.useMemo(() => {
    const hijri = (iso, opts) => (iso ? clean(formatHijri(dayOf(iso), locale, opts)) : '—')
    const clock = (at) => (at ? (locale === 'ar' ? formatTime(at, 'ar') : formatTime(at, 'en').toLowerCase()) : '')
    return {
      locale,
      pick: (v) => pick(v, locale),
      num: (n) => formatNumber(n ?? 0),
      hijri,
      clock,
      /** «الأحد 11 رجب» / "Sun 11 Rajab" (dialog, toast). */
      day: (at) => hijri(at, { weekday: true, year: false }),
      /** «الأحد 11 رجب 1448» / "Sun 11 Rajab 1448" (review). */
      dayYear: (at) => hijri(at, { weekday: true }),
      /**
       * The list's send time (C 1007:1549): scheduled «الأحد 11 رجب · 10:00 ص»; sent this Hijri month «3 رجب · 6:00 م»;
       * older «27 جمادى الآخرة».
       */
      sendTime: (c) => {
        if (!c?.sendAt || c.status === 'draft') return '—'
        if (c.status === 'scheduled') return `${hijri(c.sendAt, { weekday: true, year: false })} · ${clock(c.sendAt)}`
        const a = toHijri(dayOf(c.sendAt))
        const now = toHijri(DEMO_TODAY)
        const same = a.month === now.month && a.year === now.year
        return same ? `${hijri(c.sendAt, { year: false })} · ${clock(c.sendAt)}` : hijri(c.sendAt, { year: false })
      },
      money: (h) => formatMoney(h ?? 0, locale, { decimals: 'auto' }),
      status: (s) => (s ? td(`status.campaigns.${s}`) : ''),
      /** «واتساب ونصية» / "WhatsApp and SMS" (meta under the name). */
      channels: (list = []) => {
        const names = list.map((k) => t(`channels.${k}`))
        if (!names.length) return ''
        if (names.length === 1) return names[0]
        const out = names.slice(1).reduce((a, b) => t('channels.join', { a, b }), names[0])
        return out.charAt(0).toUpperCase() + out.slice(1)
      },
    }
  }, [locale, td, t])
}

export function CampaignStatusBadge({ status, className }) {
  const x = useCampaignText()
  if (!status) return null
  return (
    <Badge variant={CAMPAIGN_TONE[status] ?? 'secondary'} className={cn(className)} data-status={status}>
      {x.status(status)}
    </Badge>
  )
}

/** «‏CP-0088 · واتساب ونصية» — the id first (LTR), then the rest. */
export function IdMeta({ id, rest, className }) {
  return (
    <span className={className}>
      <Ltr>{id}</Ltr>
      {rest ? ` · ${rest}` : ''}
    </span>
  )
}
