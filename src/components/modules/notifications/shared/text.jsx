'use client'

// Notifications display helpers: names ({ar,en}), Latin digits, Hijri-first times («اليوم · 9:02 ص» / "Today ·
// 9:02 am", other days «7 رجب · 9:02 ص»), channel names, message / template status Badges (Soft tones). Ids and
// contacts stay LTR inside Arabic (<Ltr>).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { formatTime, pick } from '@/lib/format'
import { DEMO_TODAY, hijriMonthName, toHijri } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Ltr } from '@/components/modules/providers/shared/text'

export { Ltr }

export const num = (n) => Number(n ?? 0).toLocaleString('en-US')
const riyadhDay = (iso) => new Date(new Date(iso).getTime() + 3 * 3600000).toISOString().slice(0, 10)

export const MESSAGE_TONE = { failed: 'destructive', delivered: 'success', read: 'success', sending: 'info' }
export const TEMPLATE_TONE = { approved: 'success', pending: 'warning', notNeeded: 'secondary' }

export function useNotifyText() {
  const locale = useLocale()
  const t = useTranslations('notifications')
  const td = useTranslations('data')
  return React.useMemo(() => {
    const clock = (iso) => {
      const s = formatTime(iso, locale)
      return locale === 'ar' ? s : s.replace(/\s?(AM|PM)$/i, (m) => ` ${m.trim().toLowerCase()}`)
    }
    const day = (iso) => {
      const h = toHijri(String(iso).slice(0, 10))
      return `${h.day} ${hijriMonthName(h.month, locale).replace(/ʻ/g, '')}`
    }
    return {
      locale,
      pick: (v) => pick(v, locale),
      num,
      /** «18,420 ر.س» / "SAR 18,420". */
      money: (h) => formatMoney(h ?? 0, locale, { decimals: 'auto' }),
      /** «‪98.9%‬» / "98.9%". */
      pct: (r) => {
        const s = `${Number((Number(r ?? 0) * 100).toFixed(1))}%`
        return locale === 'ar' ? `‪${s}‬` : s
      },
      /** «4 رجب» / "4 Rajab". */
      day: (iso) => (iso ? day(iso) : '—'),
      clock: (iso) => (iso ? clock(iso) : ''),
      /** «اليوم · 9:02 ص» / "Today · 9:02 am"; another day «7 رجب · 9:02 ص». */
      when: (iso) => {
        if (!iso) return '—'
        if (riyadhDay(iso) === DEMO_TODAY) return t('time.today', { time: clock(iso) })
        return t('time.day', { day: day(iso), time: clock(iso) })
      },
      channel: (k) => t(`channels.${k}`),
      channelShort: (k) => t(`channelsShort.${k}`),
      messageStatus: (k) => td(`status.messages.${k}`),
      templateStatus: (k) => td(`status.templates.${k}`),
    }
  }, [locale, t, td])
}

export function MessageStatusBadge({ status, className }) {
  const x = useNotifyText()
  return (
    <Badge data-slot="message-status" data-status={status} variant={MESSAGE_TONE[status] ?? 'secondary'} className={cn(className)}>
      {x.messageStatus(status)}
    </Badge>
  )
}

export function TemplateStatusBadge({ status, className }) {
  const x = useNotifyText()
  const k = status ?? 'notNeeded'
  return (
    <Badge data-slot="template-status" data-status={k} variant={TEMPLATE_TONE[k] ?? 'secondary'} className={cn(className)}>
      {x.templateStatus(k)}
    </Badge>
  )
}
