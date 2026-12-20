'use client'

// Meter bar (WAVE0_MAP §4.4, §4.10, §4.13, §4.15): the 6 px bar drawn in 4 places (register documents 3 of 4, extras cap,
// held "paid out" bar, horizontal bar chart). = DS Progress with the drawn track (muted) and height (6), fill from the
// logical start. `tone` picks the fill token (chart-1 for charts). value 0 shows a 6 px dot (held card, nothing paid yet).
import * as React from 'react'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

const FILL = { primary: '[&_[data-slot=progress-indicator]]:bg-primary', chart1: '[&_[data-slot=progress-indicator]]:bg-chart-1', chart2: '[&_[data-slot=progress-indicator]]:bg-chart-2' }

/** value 0–100. label: aria-label (required when no visible label names the bar). */
export function MeterBar({ value = 0, tone = 'primary', label, dotAtZero = false, className, ...props }) {
  const v = Math.max(0, Math.min(100, Number(value) || 0))
  return (
    <Progress
      value={dotAtZero && v === 0 ? 0.0001 : v}
      aria-label={label}
      className={cn('h-1.5 bg-muted', FILL[tone], dotAtZero && v === 0 && '[&_[data-slot=progress-indicator]]:min-w-1.5', className)}
      {...props}
    />
  )
}
