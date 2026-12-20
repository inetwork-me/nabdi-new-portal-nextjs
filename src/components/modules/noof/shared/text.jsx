'use client'

// Noof display helpers (WAVE8_MAP §4–5): names ({ar,en}), Latin digits, Hijri-first times («اليوم · 4:19 م» / "Today ·
// 4:19 pm", other days «7 رجب · 9:02 ص»), minutes («11 دقيقة» / "11 min"), channel and status words, gender keys for
// the Arabic copy (users: stored gender via userSexKey; admins: isShe). Ids and mobiles stay LTR inside Arabic (<Ltr>).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { formatTime, pick } from '@/lib/format'
import { DEMO_TODAY, hijriMonthName, toHijri } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { cn } from '@/lib/utils'
import { HANDOVER_TONE, STATUS_TONE } from '@/lib/domain/noof'
import { isShe } from '@/lib/domain/providers'
import { userSexKey } from '@/lib/domain/users'
import { Badge } from '@/components/ui/badge'
import { Ltr } from '@/components/modules/providers/shared/text'

export { Ltr }

export const num = (n) => Number(n ?? 0).toLocaleString('en-US')
const riyadhDay = (iso) => new Date(new Date(iso).getTime() + 3 * 3600000).toISOString().slice(0, 10)
const yesterday = () => new Date(Date.parse(`${DEMO_TODAY}T12:00:00Z`) - 86400000).toISOString().slice(0, 10)

export function useNoofText() {
  const locale = useLocale()
  const t = useTranslations('noof')
  const td = useTranslations('data')
  return React.useMemo(() => {
    const clock = (iso) => {
      const s = formatTime(iso, locale)
      return locale === 'ar' ? s : s.replace(/\s?(AM|PM)$/i, (m) => ` ${m.trim().toLowerCase()}`)
    }
    const day = (iso) => {
      const h = toHijri(riyadhDay(iso))
      return `${h.day} ${hijriMonthName(h.month, locale).replace(/ʻ/g, '')}`
    }
    const pk = (v) => pick(v, locale)
    return {
      locale,
      pick: pk,
      num,
      clock: (iso) => (iso ? clock(iso) : ''),
      /** Absolute Hijri day + time for exported files: «8 رجب 1448 4:19 م» / "8 Rajab 1448 4:19 pm". */
      absolute: (iso) => {
        if (!iso) return ''
        const h = toHijri(riyadhDay(iso))
        return `${day(iso)} ${h.year} ${clock(iso)}`
      },
      /** «اليوم · 4:19 م» / "Today · 4:19 pm"; «أمس · …»; another day «7 رجب · 9:02 ص». */
      when: (iso) => {
        if (!iso) return '—'
        const d = riyadhDay(iso)
        if (d === DEMO_TODAY) return t('time.today', { time: clock(iso) })
        if (d === yesterday()) return t('time.yesterday', { time: clock(iso) })
        return t('time.day', { day: day(iso), time: clock(iso) })
      },
      /** «11 دقيقة» / "11 min". */
      minutes: (n) => t('minutes', { n: Number(n ?? 0) }),
      money: (h) => formatMoney(h ?? 0, locale, { decimals: 'auto' }),
      /** «‪87%‬» / "87%". */
      pct: (r) => {
        const s = `${Number((Number(r ?? 0) * 100).toFixed(1))}%`
        return locale === 'ar' ? `‪${s}‬` : s
      },
      channel: (k) => td(`channel.${k}`),
      status: (k) => td(`status.conversations.${k}`),
      handoverState: (k) => td(`status.handovers.${k}`),
      rule: (k) => (k ? t(`rules.${k}`) : null),
      first: (name) => String(pk(name) ?? '').trim().split(/\s+/)[0] ?? '',
      userSex: (u) => userSexKey(u),
      adminSex: (id) => (isShe(id) ? 'female' : 'male'),
      ticketClass: (k) => td(`ticketClassShort.${k}`),
      team: (k) => td(`ticketTeam.${k}`),
    }
  }, [locale, t, td])
}

export function ConversationStatusBadge({ status, className }) {
  const x = useNoofText()
  return (
    <Badge data-slot="conversation-status" data-status={status} variant={STATUS_TONE[status] ?? 'secondary'} className={cn('whitespace-nowrap', className)}>
      {x.status(status)}
    </Badge>
  )
}

export function HandoverBadge({ state, className }) {
  const x = useNoofText()
  return (
    <Badge data-slot="handover-status" data-state={state} variant={HANDOVER_TONE[state] ?? 'secondary'} className={cn('whitespace-nowrap', className)}>
      {x.handoverState(state)}
    </Badge>
  )
}
