'use client'

// Request stepper (WAVE0_MAP §8, DS gap 1; A 19:12730, 768 AR 19:13372, 768 EN 28:14858, charity 34:9391).
// Card "Onboarding steps": padding 16/24, r14, border, no title. StepIndicator (shared): marker 28, done = primary +
// tick-circle, current = solid primary + white number, pending = card + border + muted number; connector h2, primary
// up to the current step. Steps:
//   provider (5): الطلب · المستندات · العقد · التوقيع والختم · التفعيل
//   charity / supplier (3): الطلب · المستندات · الاعتماد
// Labels below 1024: Figma AR 768 shows all labels, Figma EN 768 only the current one (the brief says current only for
// both: Figma wins, flagged in the Wave 0 report). compactLabels 'auto' = EN current-only below lg, AR all labels down
// to md and current-only below md (no room for 5 Arabic labels on a phone).
// StepsCard is the titled variant used by «خطوات التسوية» and «سلّم الموافقات».
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Card } from '@/components/ui/card'
import { StepIndicator } from '@/components/portal/compositions/shared/step-indicator'
import { FLOW_CARD, FlowCardHead } from './info-rows'

export const REQUEST_STEPS = {
  provider: ['request', 'documents', 'contract', 'signature', 'activation'],
  charity: ['request', 'documents', 'approval'],
}

/** Step indicator with the admin label rule. steps: [{ key, label }]. compactLabels: 'auto' | true | false. */
export function FlowSteps({ steps, current = 0, connector = 'line', compactLabels = 'auto', label, className }) {
  const locale = useLocale()
  const arAuto = compactLabels === 'auto' && locale === 'ar'
  const compact = compactLabels === 'auto' ? locale !== 'ar' : Boolean(compactLabels)
  return (
    <StepIndicator
      steps={steps}
      current={current}
      connector={connector}
      compactLabels={compact}
      label={label}
      className={cn(
        // Arabic 'auto': non-current labels go screen-reader-only below md only.
        arAuto && 'max-md:[&_li:not([data-state=current])_.truncate]:sr-only',
        className,
      )}
    />
  )
}

/**
 * RequestStepper. kind: 'provider' (5 steps) | 'charity' (3 steps, also suppliers). current: 0-based index of the current
 * step (steps.length = all done). compactLabels: 'auto' (by locale, Figma) | true | false. bare: no card around it.
 */
export function RequestStepper({ kind = 'provider', current = 1, compactLabels = 'auto', bare = false, className, ...props }) {
  const t = useTranslations('portal.flow.requestSteps')
  const steps = (REQUEST_STEPS[kind] ?? REQUEST_STEPS.provider).map((key) => ({ key, label: t(key) }))
  const indicator = <FlowSteps steps={steps} current={current} compactLabels={compactLabels} label={t('label')} />
  if (bare) return indicator
  return (
    <Card data-slot="request-stepper" data-kind={kind} className={cn(FLOW_CARD, 'py-4 md:py-4', className)} {...props}>
      {indicator}
    </Card>
  )
}

/** StepsCard: Title + FlowSteps (settlement run, refund ladder). Extra content (info rows) via children. */
export function StepsCard({ title, steps, current, connector = 'line', compactLabels = 'auto', children, className, ...props }) {
  return (
    <Card data-slot="steps-card" className={cn(FLOW_CARD, className)} {...props}>
      <FlowCardHead title={title} />
      <FlowSteps steps={steps} current={current} connector={connector} compactLabels={compactLabels} label={title} />
      {children}
    </Card>
  )
}
