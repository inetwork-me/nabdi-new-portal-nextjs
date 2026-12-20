'use client'

// Settlement run (WAVE0_MAP §10; B AR 1019:2721 Wafeq · 1019:3166 bank file & statements · 1019:3623 finance manager
// approve · 1019:4059 finance view · 1019:4519 transferred; EN 1024:11816 · 12531 · 13264 · 13980 · 14718).
//   Header card: tile `arrow-swap-horizontal`, «تسوية الأسبوع من 4 لين 10 رجب», meta «ST-1448-28 · من 13 لين 19 ديسمبر
//     2026 · 26 مزود», Soft badge Info «قيد التشغيل» / Warning «بانتظار الاعتماد» / Success «حوّلناها».
//   Run steps card «خطوات التسوية»: 5 steps الاستثناءات · قيود وافق · ملف البنك · الكشوف · اعتماد وتحويل.
//   Run item (DS gap 5, h78): icon tile 40 + title (Label 16) over meta (Body sm muted) + Outline sm action
//     («صدّر ملف البنك» document-download, «أرسل الكشوف» send-2) or Success Soft badge «خلصت» once done.
//   Wafeq entry and transfer: InfoCard (info-rows.jsx).
// Role views (brief §6c): only the finance manager approves and transfers; finance sees the primary disabled with
// «يعتمدها المدير المالي» (ActionGroup / FlowAction `disabledReason`) and an Info alert.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { IconTile } from '@/components/portal/icon-tile'
import { FLOW_CARD, FlowCardHead, RecordHeaderCard } from './info-rows'
import { StepsCard } from './request-stepper'
import { FlowAction } from './role-gate'

export const SETTLEMENT_STEPS = ['exceptions', 'wafeq', 'bankFile', 'statements', 'approve']

const RUN_STATUS = { running: 'info', waiting: 'warning', transferred: 'success' }

/** Header card. status: 'running' | 'waiting' | 'transferred'. title / meta from the run (data copy). */
export function SettlementHeaderCard({ title, meta, status = 'running', ...props }) {
  const t = useTranslations('portal.flow.settlement.status')
  return <RecordHeaderCard icon="arrow-swap-horizontal" title={title} meta={meta} badge={{ label: t(status), variant: RUN_STATUS[status] }} {...props} />
}

/**
 * SettlementStepsCard. step: key from SETTLEMENT_STEPS or a 0-based index (5 = all done, transferred).
 * The Figma 1440 frames use short dash connectors (labels are long); compactLabels follows the admin rule.
 */
export function SettlementStepsCard({ step = 'wafeq', compactLabels = 'auto', ...props }) {
  const t = useTranslations('portal.flow.settlement')
  const current = typeof step === 'number' ? step : Math.max(0, SETTLEMENT_STEPS.indexOf(step))
  const steps = SETTLEMENT_STEPS.map((key) => ({ key, label: t(`steps.${key}`) }))
  return <StepsCard title={t('stepsTitle')} steps={steps} current={current} connector="dash" compactLabels={compactLabels} {...props} />
}

/**
 * RunItem. icon: tile icon. title, meta: strings / nodes. done: shows the «خلصت» badge instead of the action.
 * action: { label, icon, onClick, disabledReason, tooltipOpen } (Outline sm).
 */
export function RunItem({ icon, title, meta, done = false, action, className }) {
  const t = useTranslations('portal.flow.settlement')
  return (
    <div data-slot="run-item" data-done={done || undefined} className={cn('flex min-h-19.5 items-center gap-3 py-3', className)}>
      <IconTile icon={done ? 'tick-circle' : icon} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="type-label text-foreground">{title}</span>
        {meta && <span className="type-body-sm text-muted-foreground">{meta}</span>}
      </div>
      {done ? <Badge variant="success">{t('done')}</Badge> : action && <FlowAction action={{ variant: 'outline', size: 'sm', ...action }} />}
    </div>
  )
}

/** RunItemsCard «ملف البنك والكشوف». items: [{ key, icon, title, meta, done, action }]. */
export function RunItemsCard({ title, items = [], children, className, ...props }) {
  return (
    <Card data-slot="run-items-card" className={cn(FLOW_CARD, 'h-full gap-2', className)} {...props}>
      <FlowCardHead title={title} />
      <div className="flex flex-col">
        {items.map((it, i) => (
          <RunItem key={it.key ?? i} {...it} />
        ))}
      </div>
      {children}
    </Card>
  )
}
