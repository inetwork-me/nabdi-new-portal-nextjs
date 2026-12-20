'use client'

// Campaign wizard (WAVE0_MAP §17; file C AR 1009:2529 Audience / 1009:2976 Review, EN 1015:14654 / 1015:15369).
// 4 steps on the admin StepIndicator (الجمهور · الرسالة · الموعد · المراجعة). Figma draws steps 1 and 4; steps 2 and 3
// are filled from the review rows (same labels) with DS fields. Cost = pure campaignCost() in halalas.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { formatMoney } from '@/lib/money'
import { formatHijri } from '@/lib/dates'
import { formatNumber } from '@/components/ui/chart'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { DateField } from '@/components/nabdi/date-field'
import { StepIndicator } from '@/components/portal/compositions/shared/step-indicator'
import { GroupCard } from '@/components/portal/compositions/shared/form-group'
import { ActionPair, ChatPreview, InfoRows, LabeledField, SelectField } from './parts'
import { campaignCost } from './rules'

export const CAMPAIGN_STEPS = ['audience', 'message', 'schedule', 'review']

/** The 4-step stepper in a card (C 1009:2529: card p 16/24, line connectors). current: 0–3. */
export function CampaignStepper({ current = 0, className }) {
  const t = useTranslations('portal.growth.campaign')
  return (
    <Card className={cn('gap-0 py-4 md:px-6 md:py-4', className)}>
      <StepIndicator
        label={t('stepsLabel')}
        current={current}
        compactLabels
        steps={CAMPAIGN_STEPS.map((k) => ({ key: k, label: t(`steps.${k}`) }))}
      />
    </Card>
  )
}

/**
 * Reach card (C 1009:2529 side): title, total (30 SemiBold = type-h2), caption, Separator, three rows
 * (have WhatsApp · SMS only · skipped). reach = { total, whatsapp, sms, skipped }.
 */
export function ReachCard({ reach = {}, className }) {
  const t = useTranslations('portal.growth.campaign.reach')
  return (
    <GroupCard title={t('title')} className={cn('gap-3', className)}>
      <div className="flex flex-col">
        <span className="type-h2 tabular-nums text-foreground">
          <bdi dir="ltr">{formatNumber(reach.total ?? 0)}</bdi>
        </span>
        <span className="type-caption text-muted-foreground">{t('caption')}</span>
      </div>
      <Separator />
      <InfoRows
        rows={[
          { key: 'wa', label: t('whatsapp'), value: <bdi dir="ltr">{formatNumber(reach.whatsapp ?? 0)}</bdi> },
          { key: 'sms', label: t('sms'), value: <bdi dir="ltr">{formatNumber(reach.sms ?? 0)}</bdi> },
          { key: 'skip', label: t('skipped'), value: <bdi dir="ltr">{formatNumber(reach.skipped ?? 0)}</bdi> },
        ]}
      />
    </GroupCard>
  )
}

/**
 * Review summary card (C 1009:2976): title + Outline sm «عدّل» at the logical end, info rows.
 * rows: [{ key, label, value }]. onEdit → back to that step.
 */
export function ReviewSummaryCard({ title, rows = [], onEdit, className }) {
  const t = useTranslations('portal.growth.campaign')
  return (
    <GroupCard
      title={title}
      className={cn('gap-2', className)}
      action={
        onEdit && (
          <Button variant="outline" size="sm" onClick={onEdit} aria-label={t('editLabel', { section: title })}>
            {t('edit')}
          </Button>
        )
      }
    >
      <InfoRows rows={rows} />
    </GroupCard>
  )
}

/**
 * Expected cost card (C 1009:2976 side): WhatsApp «27,940 × 0.05 ر.س» · SMS «3,540 × 0.08 ر.س» · total.
 * reach = { whatsapp, sms } (users per channel). Amounts from campaignCost() in halalas.
 */
export function ExpectedCostCard({ reach = {}, className }) {
  const t = useTranslations('portal.growth.campaign.cost')
  const locale = useLocale()
  const cost = campaignCost(reach)
  const line = (l) => (
    <bdi>
      <bdi dir="ltr">{formatNumber(l.count)}</bdi> × {formatMoney(l.rate, locale)}
    </bdi>
  )
  return (
    <GroupCard title={t('title')} className={cn('gap-2', className)}>
      <InfoRows
        rows={[
          { key: 'wa', label: t('whatsapp'), value: line(cost.whatsapp) },
          { key: 'sms', label: t('sms'), value: line(cost.sms) },
          { key: 'total', label: t('total'), value: <bdi className="type-price">{formatMoney(cost.total, locale, { decimals: 'auto' })}</bdi> },
        ]}
      />
    </GroupCard>
  )
}

/**
 * The wizard. campaign = {
 *   name, segment, city, age, active, consent, skipRecent,              // step 1
 *   template, leadsTo,                                                   // step 2
 *   sendDay (ISO), time, pace,                                           // step 3
 *   reach: { total, whatsapp, sms, skipped }, preview: { text, meta } }  // computed by the page / seed
 * options = { segment, city, age, active, template, leadsTo, time, pace } → Select options [{ value, label }].
 * step / onStepChange: controlled step (optional). onCancel, onSchedule(campaign).
 */
export function CampaignWizard({ campaign, options = {}, step: stepProp, onStepChange, onCancel, onSchedule, today, className }) {
  const t = useTranslations('portal.growth.campaign')
  const locale = useLocale()
  const [own, setOwn] = React.useState(0)
  const step = stepProp ?? own
  const go = (s) => (onStepChange ? onStepChange(s) : setOwn(s))
  const [c, setC] = React.useState(campaign)
  const set = (k) => (v) => setC((d) => ({ ...d, [k]: v }))
  const id = React.useId()
  const label = (k, v) => options[k]?.find((o) => o.value === v)?.label ?? v

  const side =
    step === 3 ? (
      <>
        <GroupCard title={t('preview')} className="gap-3">
          <ChatPreview text={c.preview?.text} meta={c.preview?.meta} />
        </GroupCard>
        <ExpectedCostCard reach={c.reach} className="flex-1" />
      </>
    ) : (
      <>
        <ReachCard reach={c.reach} className="flex-1" />
        <Alert variant="info">
          <AlertDescription>{t('neverAlert')}</AlertDescription>
        </Alert>
      </>
    )

  return (
    <div data-slot="campaign-wizard" className={cn('flex flex-col gap-6', className)}>
      <ActionPair>
        <Button variant="outline" onClick={() => (step === 0 ? onCancel?.() : go(step - 1))}>
          {step === 0 ? t('cancel') : t('previous')}
        </Button>
        {step < 3 ? (
          <Button onClick={() => go(step + 1)}>{t('next')}</Button>
        ) : (
          <Button onClick={() => onSchedule?.(c)}>
            <Icon name="send-2" size={16} className="rtl:-scale-x-100" />
            {t('schedule')}
          </Button>
        )}
      </ActionPair>
      <CampaignStepper current={step} />
      <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          {step === 0 && (
            <>
              <GroupCard title={t('name.title')}>
                <LabeledField label={t('name.label')} htmlFor={`${id}-name`}>
                  <Input id={`${id}-name`} value={c.name ?? ''} onChange={(e) => set('name')(e.target.value)} />
                </LabeledField>
              </GroupCard>
              <GroupCard title={t('who.title')}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <SelectField label={t('who.segment')} value={c.segment} onValueChange={set('segment')} options={options.segment} />
                  <SelectField label={t('who.city')} value={c.city} onValueChange={set('city')} options={options.city} />
                  <SelectField label={t('who.age')} value={c.age} onValueChange={set('age')} options={options.age} />
                  <SelectField label={t('who.active')} value={c.active} onValueChange={set('active')} options={options.active} />
                </div>
                <Separator />
                <div className="flex flex-col gap-2">
                  <ChoiceRow className="min-h-6" label={t('who.consent')} checked={!!c.consent} onCheckedChange={(v) => set('consent')(v === true)} />
                  <ChoiceRow className="min-h-6" label={t('who.skipRecent')} checked={!!c.skipRecent} onCheckedChange={(v) => set('skipRecent')(v === true)} />
                </div>
              </GroupCard>
            </>
          )}
          {step === 1 && (
            <GroupCard title={t('steps.message')}>
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField label={t('review.template')} value={c.template} onValueChange={set('template')} options={options.template} />
                <SelectField label={t('review.leadsTo')} value={c.leadsTo} onValueChange={set('leadsTo')} options={options.leadsTo} />
              </div>
            </GroupCard>
          )}
          {step === 2 && (
            <GroupCard title={t('steps.schedule')}>
              <div className="grid gap-4 sm:grid-cols-2">
                <LabeledField label={t('review.sendDay')} htmlFor={`${id}-day`}>
                  <DateField id={`${id}-day`} display="month" value={c.sendDay} onChange={set('sendDay')} minDate={today} today={today} />
                </LabeledField>
                <SelectField label={t('review.time')} value={c.time} onValueChange={set('time')} options={options.time} />
                <SelectField label={t('review.pace')} value={c.pace} onValueChange={set('pace')} options={options.pace} />
              </div>
            </GroupCard>
          )}
          {step === 3 && (
            <>
              <ReviewSummaryCard
                title={t('steps.audience')}
                onEdit={() => go(0)}
                rows={[
                  { key: 'seg', label: t('review.segment'), value: `${label('segment', c.segment)} · ${label('city', c.city)}` },
                  { key: 'age', label: t('review.age'), value: label('age', c.age) },
                  { key: 'reach', label: t('review.reaches'), value: t('review.reachesValue', { n: formatNumber(c.reach?.total ?? 0) }) },
                ]}
              />
              <ReviewSummaryCard
                title={t('steps.message')}
                onEdit={() => go(1)}
                rows={[
                  { key: 'tpl', label: t('review.template'), value: <bdi>{label('template', c.template)}</bdi> },
                  { key: 'ch', label: t('review.channels'), value: t('review.channelsValue') },
                  { key: 'to', label: t('review.leadsTo'), value: label('leadsTo', c.leadsTo) },
                ]}
              />
              <ReviewSummaryCard
                title={t('steps.schedule')}
                onEdit={() => go(2)}
                rows={[
                  { key: 'day', label: t('review.sendDay'), value: c.sendDay ? <bdi>{formatHijri(c.sendDay, locale, { weekday: true })}</bdi> : null },
                  { key: 'time', label: t('review.time'), value: label('time', c.time) },
                  { key: 'pace', label: t('review.pace'), value: label('pace', c.pace) },
                ]}
              />
            </>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          {side}
        </div>
      </div>
    </div>
  )
}
