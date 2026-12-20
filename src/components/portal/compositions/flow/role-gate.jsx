'use client'

// Role-only actions inside cards (WAVE0_MAP §24, DS gap 13; brief §6b, §7.11): never hidden, disabled with a DS Tooltip
// naming who can do it («يعتمدها المدير المالي», «توافق عليه المالية: المبلغ فوق 500 ر.س», «تأكّد من رخصة المستودع أول»).
// Same pattern as page-top's `disabledReason` (a disabled button gets no pointer or focus events, so a focusable wrapper
// carries the tooltip and is the one control screen readers meet). `tooltipOpen` draws the tooltip open on first render
// like the Figma frames (B 1019:4059, 1008:5045, 1028:3494); it closes on the first pointer leave / blur.
// ActionGroup: buttons in reading order [⋯/tertiary…, secondary, primary]; primaryRightmost puts the primary visually
// RIGHTMOST in both languages (Arabic: primary, secondary, ⋯ from the right; English: primary last).
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Link } from '@/i18n/navigation'
import { primaryRightmost } from '@/lib/reading-order'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

/** Wraps a disabled control with the role tooltip. reason: who can do it. label: the action's label. */
export function RoleBlocked({ reason, label, tooltipOpen = false, side = 'top', tour, children }) {
  return (
    <Tooltip defaultOpen={tooltipOpen}>
      <TooltipTrigger asChild>
        <span
          tabIndex={0}
          role="button"
          aria-disabled="true"
          aria-label={`${label}. ${reason}`}
          data-disabled-reason={reason}
          data-tour={tour}
          className="inline-flex rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent side={side}>{reason}</TooltipContent>
    </Tooltip>
  )
}

/**
 * One action button. action = { label, icon, variant ('default' | 'outline' | 'destructive' | 'link'), size, onClick,
 * href, disabled, disabledReason, tooltipOpen, loading, tour }.
 */
export function FlowAction({ action, className }) {
  const { label, icon, variant = 'default', size = 'default', onClick, href, disabled, disabledReason, tooltipOpen, loading, tour } = action
  const content = (
    <>
      {icon && <Icon name={icon} size={16} />}
      {label}
    </>
  )
  if (disabledReason) {
    return (
      <RoleBlocked reason={disabledReason} label={label} tooltipOpen={tooltipOpen} tour={tour}>
        <Button variant={variant} size={size} disabled tabIndex={-1} aria-hidden="true" className={className}>
          {content}
        </Button>
      </RoleBlocked>
    )
  }
  if (href) {
    return (
      <Button variant={variant} size={size} asChild className={className}>
        <Link href={href} data-tour={tour}>
          {content}
        </Link>
      </Button>
    )
  }
  return (
    <Button variant={variant} size={size} onClick={onClick} disabled={disabled} loading={loading} data-tour={tour} className={className}>
      {content}
    </Button>
  )
}

/**
 * ActionGroup (in-card action row). actions: reading order [tertiary…, secondary, primary] (falsy entries skipped).
 * align: 'end' (default) | 'start'. Buttons are 44 px tall below 1024 (Button sizes), wrapping when tight.
 */
export function ActionGroup({ actions = [], align = 'end', className }) {
  const locale = useLocale()
  const items = actions.filter(Boolean).map((a, i) => <FlowAction key={a.key ?? i} action={a} />)
  if (!items.length) return null
  return (
    <div data-slot="action-group" className={cn('flex flex-wrap items-center gap-2', align === 'end' ? 'justify-end' : 'justify-start', className)}>
      {primaryRightmost(items, locale)}
    </div>
  )
}
