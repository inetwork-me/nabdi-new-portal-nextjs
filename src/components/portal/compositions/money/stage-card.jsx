'use client'

// Stage card (WAVE0_MAP §4.3, B 2021:64 / EN 2023:3683; invoice 2021:2347; dispute 2021:3270; 768 B 2021:831) with the
// 5-step payment indicator (§4.2). Card gap 16, px 24 py 20, no shadow. Top row gap 12: icon tile 40 (tone by variant),
// text (Title + Body sm muted), status chip at the end (warning-soft, radius full, px 10 py 4, Label xs, icon 14).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Card } from '@/components/ui/card'
import { IconTile } from '@/components/portal/icon-tile'
import { StepIndicator } from '@/components/portal/compositions/shared/step-indicator'

export const PAYMENT_STEPS = ['offerChosen', 'dateConfirmed', 'deposit', 'treatment', 'finalInvoice']

/** Card chrome shared by the money compositions (§4 shared card note). */
export const MONEY_CARD = 'gap-4 shadow-none md:py-5'

const VARIANT = {
  // booked (CH-0312, B 2021:1437): `calendar-tick` on a primary tile.
  booked: { icon: 'calendar-tick', tone: 'primary' },
  deposit: { icon: 'wallet-money', tone: 'warning' },
  invoice: { icon: 'receipt-2', tone: 'warning' },
  dispute: { icon: 'warning-2', tone: 'warning' },
  completed: { icon: 'tick-circle', tone: 'success' },
}

const CHIP_ICON = { timer: 'timer-1', shield: 'shield-tick' }

/**
 * Status chip. icon: 'timer' | 'shield' | null. ltr: the label is an id (DP-0047) and stays LTR inside Arabic.
 * tone: 'warning' (default) | 'success' | 'info' | 'destructive'.
 */
export function StageChip({ label, icon = 'timer', ltr = false, tone = 'warning', className }) {
  const tones = {
    warning: 'bg-warning-soft text-warning-soft-foreground',
    success: 'bg-success-soft text-success-soft-foreground',
    info: 'bg-info-soft text-info-soft-foreground',
    destructive: 'bg-destructive-soft text-destructive-soft-foreground',
  }
  return (
    <span
      data-slot="stage-chip"
      className={cn('inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 type-label-xs whitespace-nowrap', tones[tone], className)}
    >
      {icon && <Icon name={CHIP_ICON[icon] ?? icon} size={14} aria-hidden="true" />}
      {ltr ? <bdi dir="ltr">{label}</bdi> : label}
    </span>
  )
}

/**
 * The 5-step payment indicator. step: key from PAYMENT_STEPS, or an index (5 = every step done, the completed case).
 * Labels (map §3 / §9.4): English hides the non-current labels below lg (EN 768 2023:4738 shows only the current one);
 * Arabic keeps all 5 labels at 768 (AR 2021:831) and compacts only below md. compactLabels: 'auto' (default, by
 * locale) | true (below lg, the old behaviour) | false (never).
 */
export function PaymentSteps({ step = 'deposit', compactLabels = 'auto', className }) {
  const t = useTranslations('portal.money.steps')
  const locale = useLocale()
  const current = typeof step === 'number' ? step : Math.max(0, PAYMENT_STEPS.indexOf(step))
  const steps = PAYMENT_STEPS.map((key) => ({ key, label: t(key) }))
  const rtlAuto = compactLabels === 'auto' && locale === 'ar'
  return (
    <StepIndicator
      steps={steps}
      current={current}
      connector="dash"
      compactLabels={rtlAuto ? false : Boolean(compactLabels)}
      label={t('label')}
      className={cn(
        'flex-wrap gap-y-2',
        // Arabic: the non-current labels go screen-reader-only below md only.
        rtlAuto && 'max-md:[&_li:not([data-state=current])_.truncate]:sr-only',
        className,
      )}
    />
  )
}

/**
 * StageCard. variant: 'booked' | 'deposit' | 'invoice' | 'dispute' | 'completed' (icon + tone; override with icon / tone).
 * title, text: strings (data copy). chip: { label, icon: 'timer'|'shield'|null, ltr } | null.
 * step: current payment step key (PAYMENT_STEPS) or index (5 = all done) — pass `null` to hide the indicator. Extra content via children.
 */
export function StageCard({ variant = 'deposit', icon, tone, title, text, chip, step = 'deposit', as: Heading = 'h3', children, className, ...props }) {
  const v = VARIANT[variant] ?? VARIANT.deposit
  return (
    <Card data-slot="stage-card" data-variant={variant} className={cn(MONEY_CARD, className)} {...props}>
      <div className="flex items-start gap-3">
        <IconTile icon={icon ?? v.icon} tone={tone ?? v.tone} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <Heading className="type-title text-foreground">{title}</Heading>
          {text && <p className="type-body-sm text-muted-foreground">{text}</p>}
        </div>
        {chip && <StageChip {...chip} />}
      </div>
      {step != null && <PaymentSteps step={step} />}
      {children}
    </Card>
  )
}
