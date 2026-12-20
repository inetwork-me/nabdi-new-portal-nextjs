'use client'

// Vertical timeline (WAVE0_MAP §4.11, B 2009:8754 case stages, 2021:2820 case progress; dispute steps side card).
// Step row gap 12. Rail 24 wide: dot 24 + 2 px line (flex), gap 4. Text pt 2, pb 16; title Label sm, desc Caption muted.
//   done:    primary fill + `tick-circle` 14 white, line primary
//   current: primary-soft fill + 1 px primary + `clock` 14, line border
//   future:  card fill + 1 px border, line border, text muted
import * as React from 'react'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { MONEY_CARD } from './stage-card'

const DOT = {
  done: 'bg-primary text-primary-foreground',
  current: 'border border-primary bg-primary-soft text-primary',
  future: 'border border-border bg-card',
}

/** steps: [{ key, title, desc, state: 'done' | 'current' | 'future' }]. label: aria-label of the list. */
export function Timeline({ steps = [], label, className }) {
  return (
    <ol data-slot="timeline" aria-label={label} className={cn('flex flex-col', className)}>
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
 * Timeline in a card with a Title («سير الحالة», «خطوات الاعتراض»). description: optional line under the title
 * («يحدّثها المزود بعد كل زيارة.», treatment plan B 2021:1437).
 */
export function TimelineCard({ title, description, steps, className, ...props }) {
  return (
    <Card data-slot="timeline-card" className={cn(MONEY_CARD, 'h-full', className)} {...props}>
      {description ? (
        <div className="flex flex-col gap-1">
          <CardTitle as="h3">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
      ) : (
        <CardTitle as="h3">{title}</CardTitle>
      )}
      <Timeline steps={steps} label={typeof title === 'string' ? title : undefined} />
    </Card>
  )
}
