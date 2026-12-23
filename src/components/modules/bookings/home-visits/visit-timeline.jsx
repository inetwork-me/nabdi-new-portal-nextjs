'use client'

// «خط سير الزيارة» / "Visit timeline" (B 1077:13112 HC-3318 · 1077:13312 HC-3316 · 1077:13412 HC-3312 · 1077:13462
// HC-3307): 7 rows, 12 px dot at the start, title + description.
//   done = success dot · now = primary dot with a 4 px primary-soft ring on a primary-soft/50 row · late = warning dot
//   with a warning-soft ring, warning text, warning-soft/60 row when current · next = border dot, muted text.
// A description shows the date only when the day differs from the step before (detail-text.js dateShown).
// live = false (the auditor): no ETA in the on-the-way row, the window only.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { DEMO_NOW } from '@/lib/clock'
import { timelineSteps, visitSummary } from '@/lib/domain/home-visits'
import { cn } from '@/lib/utils'
import { Card } from '@/components/ui/card'
import { FLOW_CARD, FlowCardHead } from '@/components/portal/compositions/flow'
import { dateShown } from './detail-text'
import { useVisitText } from './visit-text'

const DOT = {
  done: 'bg-success',
  now: 'bg-primary ring-4 ring-primary-soft',
  late: 'bg-warning ring-4 ring-warning-soft',
  next: 'border-2 border-border bg-card',
}

/** rec: the live record (liveRecord with ?demo). live: the role sees ETA. gpsLost. refundHold: a refund is still open. */
export function VisitTimeline({ rec, live = true, gpsLost = false, refundHold = false, now = DEMO_NOW, className }) {
  const t = useTranslations('bookings.detail.homeVisit.timeline')
  const v = useVisitText(rec)
  const { x } = v
  const steps = React.useMemo(() => timelineSteps(rec, now), [rec, now])
  const summary = React.useMemo(() => visitSummary(rec), [rec])
  const status = rec.status
  const shown = dateShown(steps.map((s) => (s.step === 'onTheWay' ? null : s.at)))
  const window = x.time(rec.at)
  const events = rec.tracking?.events ?? []

  const describe = (s, i) => {
    const current = s.state === 'now' || (s.state === 'late' && s.step !== 'arrived')
    const at = (iso) => v.when(iso, shown[i])
    switch (s.step) {
      case 'requested':
        return at(s.at)
      case 'assigned': {
        if (!s.at) return t('next.onTheWay', { when: x.at(rec.at) })
        const e = events.find((ev) => ev.step === 'assigned')
        const who = t(e?.auto ? 'auto' : 'coordinator', { name: v.pName })
        return `${at(s.at)} · ${who}`
      }
      case 'left':
        return s.at ? at(s.at) : t('next.left')
      case 'onTheWay': {
        if (current) {
          if (!live) return t('window', { window })
          if (gpsLost && rec.tracking?.etaAt) return t('lost', { time: x.time(rec.tracking.etaAt), window })
          if (rec.tracking?.etaAt) return t('eta', { time: x.time(rec.tracking.etaAt), window })
          return t('window', { window })
        }
        if (s.state === 'done' && summary?.travelMin != null) return t('travel', { n: summary.travelMin })
        if (s.state === 'done') {
          const arrived = events.find((ev) => ev.step === 'arrived')?.at
          const left = events.find((ev) => ev.step === 'left')?.at
          if (arrived && left) return t('travel', { n: Math.round((Date.parse(arrived) - Date.parse(left)) / 60000) })
        }
        return t('next.onTheWay', { when: x.at(rec.at) })
      }
      case 'arrived':
        if (!s.at) return t('next.arrived')
        if (s.state === 'late') {
          const late = summary?.lateByMin ?? Math.round((Date.parse(s.at) - Date.parse(rec.at)) / 60000)
          return t('arrivedLate', { time: at(s.at), window, late: v.span(late) })
        }
        return at(s.at)
      case 'confirmed':
        return s.at ? at(s.at) : t('next.confirmed')
      case 'done':
        if (!s.at) return t('next.done')
        return refundHold ? t('doneHold', { time: at(s.at) }) : at(s.at)
      default:
        return ''
    }
  }

  return (
    <Card data-slot="visit-timeline" data-tour="visit-timeline" data-status={status} className={cn(FLOW_CARD, className)}>
      <FlowCardHead title={t('title')} />
      <ol className="flex flex-col">
        {steps.map((s, i) => {
          const current = s.state === 'now' || (s.state === 'late' && s.step !== 'arrived')
          const lateRow = s.state === 'late'
          const title = s.step === 'onTheWay' && lateRow && status === 'late' ? t('lateTitle', { n: rec.lateMinutes ?? 0 }) : t(`steps.${s.step}`)
          return (
            <li
              key={s.step}
              data-step={s.step}
              data-state={s.state}
              aria-current={current ? 'step' : undefined}
              className={cn(
                'flex items-start gap-3 py-2',
                current && 'rounded-md px-3',
                current && (lateRow ? 'bg-warning-soft/60' : 'bg-primary-soft/50'),
              )}
            >
              <span aria-hidden="true" className={cn('mt-1.5 size-3 shrink-0 rounded-full', DOT[s.state] ?? DOT.next)} />
              <span className="flex min-w-0 flex-col">
                <span className={cn('type-label-sm', s.state === 'next' ? 'text-muted-foreground' : lateRow ? 'text-warning-soft-foreground' : 'text-foreground')}>{title}</span>
                <span className={cn('type-body-sm', lateRow ? 'text-warning-soft-foreground' : 'text-muted-foreground')}>{describe(s, i)}</span>
              </span>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}
