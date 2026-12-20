'use client'

// Activity timeline with 24 px icon dots (WAVE0_MAP §13, DS gap 2): ticket trail «مسار التذكرة» (B 1007:3656 /
// escalated 1007:4890), booking «السجل» (BK-48172 1004:2858), order activity (OR-11846 1004:3678), settlement
// Activity (1019:2721) and the supplier «Request path» (1028:3494). One component for all of them.
// Rail 24 wide: dot 24 + 2 px line (flex), gap 4. Text pt 2 / pb 16: title Label sm, desc Caption muted.
//   done:    primary fill + `tick-circle` 14 (primary-foreground), line primary
//   current: primary-soft fill + 1 px primary border + `clock` 14 primary, line border
//   future:  card fill + 1 px border, line border, title muted
// Booking and order frames add an Info / Warning Alert under the list: pass it as `footer`.
import * as React from 'react'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'

const DOT = {
  done: 'bg-primary text-primary-foreground',
  current: 'border border-primary bg-primary-soft text-primary',
  future: 'border border-border bg-card',
}

/**
 * steps: [{ key, title, desc, state: 'done' | 'current' | 'future' }] (desc may hold <bdi> for IDs).
 * label: aria-label of the list.
 */
export function ActivityTimeline({ steps = [], label, className }) {
  return (
    <ol data-slot="activity-timeline" aria-label={label} className={cn('flex flex-col', className)}>
      {steps.map((s, i) => {
        const state = s.state ?? 'future'
        const last = i === steps.length - 1
        return (
          <li key={s.key ?? i} data-state={state} aria-current={state === 'current' ? 'step' : undefined} className="flex gap-3">
            <span aria-hidden="true" className="flex w-6 shrink-0 flex-col items-center gap-1">
              <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-full', DOT[state])}>
                {state === 'done' && <Icon name="tick-circle" size={14} />}
                {state === 'current' && <Icon name="clock" size={14} />}
              </span>
              {!last && <span className={cn('w-0.5 flex-1 rounded-full', state === 'done' ? 'bg-primary' : 'bg-border')} />}
            </span>
            <div className={cn('flex min-w-0 flex-col pt-0.5', !last && 'pb-4')}>
              <span className={cn('type-label-sm', state === 'future' ? 'text-muted-foreground' : 'text-foreground')}>{s.title}</span>
              {s.desc && <span className="type-caption text-muted-foreground">{s.desc}</span>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/**
 * The timeline in a card with a Title («مسار التذكرة», «السجل»). description: optional line under the title.
 * footer: optional node under the list (the Info / Warning Alert of the booking and order frames).
 */
export function ActivityTimelineCard({ title, description, steps, footer, className, ...props }) {
  return (
    <Card data-slot="activity-timeline-card" className={cn('h-full gap-4', className)} {...props}>
      <div className="flex flex-col gap-1">
        <CardTitle as="h3">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </div>
      <ActivityTimeline steps={steps} label={typeof title === 'string' ? title : undefined} />
      {footer}
    </Card>
  )
}
