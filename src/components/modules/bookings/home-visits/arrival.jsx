'use client'

// The arrival line of a home visit (B 1003:3285 table «الموعد والوصول» 2nd line; 768 1080:13712 «Line · Arrival»):
//   on the way «يوصل 4:48 م» primary (gps) · late «متأخرة 20 د» warning (timer-1) · arrived «وصل 12:00 م» success
//   (location-tick) · scheduled «—» in the table, «التتبّع يبدأ وقت الزيارة» muted (clock) on the cards.
// live = false (the auditor, canSeeLiveLocation): no ETA — an on-the-way visit reads «—». Late minutes count from the
// window start, so they stay.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { DEMO_NOW } from '@/lib/clock'
import { arrivalOf } from '@/lib/domain/home-visits'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { useBookingText } from '../shared'

const TONE = {
  eta: 'text-primary',
  late: 'text-warning-soft-foreground',
  arrived: 'text-success-soft-foreground',
  none: 'text-muted-foreground',
  scheduled: 'text-muted-foreground',
}
const ICON = { eta: 'gps', late: 'timer-1', arrived: 'location-tick', none: 'clock', scheduled: 'clock' }

/** → (record, { live, variant }) => { kind, text, tone, icon }. variant 'cell' (table) | 'line' (cards). */
export function useArrival() {
  const t = useTranslations('bookings.list.homeVisits.arrival')
  const x = useBookingText()
  return React.useCallback(
    (rec, { live = true, variant = 'cell', now = DEMO_NOW } = {}) => {
      const a = arrivalOf(rec, now)
      let kind = a.kind
      if (kind === 'eta' && !live) kind = 'none'
      if (kind === 'none' && rec?.status === 'scheduled' && variant === 'line') kind = 'scheduled'
      const text =
        kind === 'eta'
          ? t('eta', { time: x.time(a.at) })
          : kind === 'late'
            ? t('late', { n: a.minutes })
            : kind === 'arrived'
              ? t('arrived', { time: x.time(a.at) })
              : kind === 'scheduled'
                ? t('startsAtVisit')
                : '—'
      return { kind, text, tone: TONE[kind], icon: ICON[kind] }
    },
    [t, x],
  )
}

/**
 * <Arrival record={r} /> — the table cell's 2nd line (span). variant="line": the card line (li, icon 16 + Body sm).
 */
export function Arrival({ record, live = true, variant = 'cell', className }) {
  const arrival = useArrival()
  const a = arrival(record, { live, variant })
  if (variant === 'line') {
    return (
      <li data-slot="visit-arrival" data-arrival={a.kind} className={cn('flex items-center gap-2', className)}>
        <Icon name={a.icon} size={16} aria-hidden="true" className={cn('shrink-0', a.kind === 'none' || a.kind === 'scheduled' ? 'text-muted-foreground' : a.tone)} />
        <span className={cn('min-w-0', a.tone)}>{a.text}</span>
      </li>
    )
  }
  return (
    <span data-slot="visit-arrival" data-arrival={a.kind} className={cn(a.tone, className)}>
      {a.text}
    </span>
  )
}
