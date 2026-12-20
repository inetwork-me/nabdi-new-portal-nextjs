'use client'

// Step indicator (WAVE0_MAP §4.1 3 steps: Register A 16:5086, Publish B 2009:5458; §4.2 5 steps: payment stage card
// B 2021:644). The DS Booking Stepper is fixed at 5 booking steps, so this is drawn from DS tokens (brief §5a).
// Row h 28 gap 12. Step = marker 28 circle + label (Label sm) gap 8.
//   current: primary fill, white number (Inter Medium 14), label foreground
//   pending: card fill, 1 px border, muted number, label muted
//   done:    primary fill + `tick-circle` 16 white, label muted
// connector="line" (3 steps): flex-1 h 2, border while pending, primary once passed.
// connector="dash" (5 steps): never narrower than its label; the dash shrinks to ~6 px when labels are long (EN 1440, B 2023:7675); a flex line from 1024 up (stage cards 2021:64 / 2021:2347 draw ~40–55 px), a short 16 px dash below.
// compactLabels: below 1024 (the 768 frames) only the current step shows its label (brief §5a: "at 768 only the current step shows its
// label"); the others keep it for screen readers.
import * as React from 'react'
import { Icon } from '@/components/icons'
import { cn } from '@/lib/utils'

/** steps: [{ key, label }]. current: index of the current step (0-based); steps before it are done. */
export function StepIndicator({ steps, current = 0, connector = 'line', compactLabels = false, label, className }) {
  return (
    <ol aria-label={label} data-slot="step-indicator" className={cn('flex min-h-7 items-center', connector === 'line' ? 'gap-3' : 'gap-2 md:gap-3', className)}>
      {steps.map((s, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'pending'
        const last = i === steps.length - 1
        return (
          <li
            key={s.key ?? i}
            data-state={state}
            aria-current={state === 'current' ? 'step' : undefined}
            className={cn('flex items-center', connector === 'line' ? 'min-w-0 gap-3' : 'min-w-fit gap-2', !last && (connector === 'line' ? 'flex-1' : 'lg:flex-auto'))}
          >
            <span className="flex min-w-0 shrink-0 items-center gap-2">
              <span
                aria-hidden="true"
                className={cn(
                  'inline-flex size-7 shrink-0 items-center justify-center rounded-full type-label-sm tabular-nums',
                  state === 'pending' ? 'border border-border bg-card text-muted-foreground' : 'bg-primary text-primary-foreground',
                )}
              >
                {state === 'done' ? <Icon name="tick-circle" size={16} /> : i + 1}
              </span>
              <span
                className={cn(
                  'truncate type-label-sm',
                  state === 'current' ? 'text-foreground' : 'text-muted-foreground',
                  compactLabels && state !== 'current' && 'max-lg:sr-only',
                )}
              >
                {s.label}
              </span>
            </span>
            {!last &&
              (connector === 'line' ? (
                <span aria-hidden="true" className={cn('h-0.5 min-w-4 flex-1 rounded-full', i < current ? 'bg-primary' : 'bg-border')} />
              ) : (
                <span aria-hidden="true" className={cn('h-0.5 w-2.5 shrink-0 rounded-full lg:w-auto lg:min-w-1.5 lg:flex-1', i < current ? 'bg-primary' : 'bg-border')} />
              ))}
          </li>
        )
      })}
    </ol>
  )
}
