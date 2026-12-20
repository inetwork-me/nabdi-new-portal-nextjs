'use client'

// Small pieces shared by the growth compositions (WAVE0_MAP §17, §18). DS primitives only.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { primaryRightmost } from '@/lib/reading-order'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

/**
 * Segmented switch drawn as buttons (template preview C 1008:2452, banner preview 1005:1856): the active option is
 * Secondary sm, the others Outline sm, gap 8. options: [{ value, label }] in READING order. aria-pressed on each.
 */
export function ChannelSwitch({ options = [], value, onChange, label, className }) {
  return (
    <div role="group" aria-label={label} className={cn('flex flex-wrap items-center gap-2', className)}>
      {options.map((o) => {
        const on = o.value === value
        return (
          <Button
            key={o.value}
            type="button"
            size="sm"
            variant={on ? 'secondary' : 'outline'}
            aria-pressed={on}
            onClick={() => onChange?.(o.value)}
          >
            {o.label}
          </Button>
        )
      })}
    </div>
  )
}

/**
 * Chat box + message bubble (C 1008:2453): box `muted` p-4 r14; bubble `card` r10, px 15 py 13, text Body sm,
 * meta Caption muted. The bubble keeps the page direction; links and numbers in the text stay in their own direction
 * (`dir="auto"` on the paragraph).
 */
export function ChatPreview({ text, meta, className }) {
  return (
    <div data-slot="chat-preview" className={cn('rounded-xl bg-muted p-4', className)}>
      <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-card px-4 py-3">
        <p className="type-body-sm whitespace-pre-wrap break-words text-foreground">{text}</p>
        {meta && <p className="type-caption text-muted-foreground">{meta}</p>}
      </div>
    </div>
  )
}

/** Info rows (C 1008:2461): rows h 44, label Body sm muted at the start, value Label sm at the end. rows: [{ key, label, value }]. */
export function InfoRows({ rows = [], className }) {
  return (
    <dl className={cn('flex flex-col', className)}>
      {rows.map((r) => (
        <div key={r.key ?? r.label} className="flex min-h-11 items-center justify-between gap-4">
          <dt className="type-body-sm text-muted-foreground">{r.label}</dt>
          <dd className="text-end type-label-sm text-foreground">{r.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Label (Label sm) → control, gap 6; optional hint (Caption muted) under it, wired with aria-describedby by the caller. */
export function LabeledField({ label, htmlFor, hint, hintId, children, className }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && (
        <p id={hintId} className="type-caption text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  )
}

/** DS Select with a label. options: [{ value, label }]. */
export function SelectField({ label, value, onValueChange, options = [], hint, disabled, className }) {
  const id = React.useId()
  const hintId = hint ? `${id}-hint` : undefined
  return (
    <LabeledField label={label} htmlFor={id} hint={hint} hintId={hintId} className={className}>
      <Select value={value} onValueChange={onValueChange} disabled={disabled}>
        <SelectTrigger id={id} aria-describedby={hintId} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </LabeledField>
  )
}

/**
 * Page action pair at the logical end (template / banner / wizard tops): children in English reading order
 * [outline…, primary]; Arabic puts the primary rightmost.
 */
export function ActionPair({ children, className }) {
  const locale = useLocale()
  return <div className={cn('flex flex-wrap items-center justify-end gap-2', className)}>{primaryRightmost(children, locale)}</div>
}
