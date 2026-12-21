'use client'

// Campaign wizard (C 1009:2529 step 1 / 1009:2976 step 4, EN 1015:14654 / 1015:15369; WAVE7_MAP §7, §9.6, §10, §15,
// §17.5–17.7). Built here from the Wave 0 composition's parts (CampaignStepper, ReachCard, ReviewSummaryCard,
// ExpectedCostCard, SelectField, ChatPreview, InfoRows) because the composition keeps its own state and a fixed reach;
// this one computes the reach live (campaignReach) and validates each step.
//   Actions (page top, full buttons at every width): AR primary rightmost «التالي» · «إلغاء»/«السابق» · «احفظ كمسودة»;
//   EN Cancel/Previous · Save as draft · Next. Step 4 primary «جدول الحملة» `send-2` → Schedule alert → «جدولها» →
//   toast «انجدولت الحملة · الأحد 11 رجب · 10:00 ص» → the Campaigns tab. A resumed draft adds «احذف المسودة».
//   1 Audience: name (placeholder = Figma value), segment · city · children age (families only) · last active; consent
//     = a real Checkbox that blocks Next / Schedule when unticked (brief §6f, map §14.8); skip-recent adds the skipped
//     back when unticked. Side: reach (live) + «الحملات ما تطلع بالتطبيق لحاله».
//   2 Message (not drawn): marketing template (TP-040) · where it leads · channels line (WhatsApp, SMS fallback; fixed).
//     Side: preview + the never-app-only alert.
//   3 Schedule (not drawn): Hijri Date Field (min today) · time (9:00 ص … 9:00 م Riyadh) · pace. Side: reach + cost.
//   4 Review: three summary cards with «عدّل» → the step. Side: preview + expected cost (1,680.20 for the drawn combo).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { DEMO_TODAY } from '@/lib/clock'
import { useStore } from '@/lib/store/use-store'
import {
  CAMPAIGN_PACES,
  CAMPAIGN_TIMES,
  CHILDREN_AGE_FACTORS,
  CITY_FACTORS,
  LAST_ACTIVE_FACTORS,
  LEADS_TO,
  SEGMENT_FACTORS,
  audienceText,
  campaignErrors,
  campaignPreviewText,
  campaignReach,
  firstInvalidStep,
  marketingTemplates,
  saveCampaignDraft,
  scheduleCampaign,
  sendAtOf,
} from '@/lib/domain/notifications-campaigns'
import { notify } from '@/components/nabdi/notify'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { DateField } from '@/components/nabdi/date-field'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { PageActions } from '@/components/portal/page-top'
import { GroupCard } from '@/components/portal/compositions/shared/form-group'
import { CampaignStepper, ExpectedCostCard, ReachCard, ReviewSummaryCard } from '@/components/portal/compositions/growth/campaign-wizard'
import { ChatPreview, InfoRows, LabeledField, SelectField } from '@/components/portal/compositions/growth/parts'
import { DeleteDraftAlert, ScheduleCampaignAlert } from './dialogs'
import { TAB_HREF, useCampaignText } from './text'
import { useCampaignAccess } from './access'

const STEP_KEYS = [['name', 'consent', 'reach'], ['template', 'leadsTo'], ['sendAt'], []]
const templatesOf = (s) => s.data.templates

/** Inline field error (Caption destructive), announced. */
function FieldError({ id, children }) {
  if (!children) return null
  return (
    <p id={id} role="alert" className="type-caption text-destructive">
      {children}
    </p>
  )
}

function useOptions(form) {
  const tw = useTranslations('notifications.campaign.wizard')
  const td = useTranslations('data')
  const x = useCampaignText()
  const templates = useStore(templatesOf)
  return React.useMemo(() => {
    const opt = (keys, label) => keys.map((value) => ({ value, label: label(value) }))
    return {
      segment: opt(Object.keys(SEGMENT_FACTORS), (k) => tw(`options.segment.${k}`)),
      city: opt(Object.keys(CITY_FACTORS), (k) => (k === 'all' ? tw('options.city.all') : td(`city.${k}`))),
      age: opt(Object.keys(CHILDREN_AGE_FACTORS), (k) => tw(`options.age.${k}`)),
      active: opt(Object.keys(LAST_ACTIVE_FACTORS), (k) => tw(`options.active.${k}`)),
      template: marketingTemplates({ data: { templates } }).map((tp) => ({ value: tp.id, label: tw('templateOption', { id: tp.id, name: x.pick(tp.name) }) })),
      leadsTo: LEADS_TO.map((l) => ({ value: l.ref, label: x.pick(l.label) })),
      time: CAMPAIGN_TIMES.map((v) => ({ value: v, label: x.clock(`${form.sendDay ?? DEMO_TODAY}T${v}:00+03:00`) })),
      pace: opt(CAMPAIGN_PACES, (k) => tw(`options.pace.${k}`)),
    }
  }, [tw, td, x, templates, form.sendDay])
}

/**
 * initial = the form (blankCampaignForm / campaignForm). draftId = the resumed draft (CP-0090) or null. initialStep 0–3.
 */
export function CampaignWizard({ initial, draftId = null, initialStep = 0 }) {
  const t = useTranslations('notifications.campaign')
  const tg = useTranslations('portal.growth.campaign')
  const router = useRouter()
  const x = useCampaignText()
  const access = useCampaignAccess()
  const state = useStore((s) => s)
  const uid = React.useId()
  const [form, setForm] = React.useState(initial)
  const [step, setStep] = React.useState(initialStep)
  const [shown, setShown] = React.useState(() => new Set()) // steps whose errors are shown
  const [dialog, setDialog] = React.useState(null) // schedule | delete
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }))
  const options = useOptions(form)
  const label = (k, v) => options[k]?.find((o) => o.value === v)?.label ?? '—'

  const reach = campaignReach(form)
  const errors = campaignErrors(state, form, 2)
  const sendAt = sendAtOf(form)
  const err = (key) => {
    const s = STEP_KEYS.findIndex((keys) => keys.includes(key))
    if (!shown.has(s) || !errors[key]) return null
    if (key === 'sendAt' && errors.sendAt === 'past') return t('wizard.errors.past')
    return t(`wizard.errors.${key}`)
  }
  const show = (s) => setShown((prev) => new Set(prev).add(s))
  const stepOk = (s) => !STEP_KEYS[s].some((k) => errors[k])
  const top = () => typeof window !== 'undefined' && window.scrollTo?.({ top: 0 })
  const go = (s) => {
    setStep(s)
    top()
  }

  const next = () => {
    if (!stepOk(step)) return show(step)
    go(step + 1)
  }
  const schedule = () => {
    const bad = firstInvalidStep(state, form)
    if (bad >= 0) {
      show(bad)
      return go(bad)
    }
    setDialog('schedule')
  }
  const confirmSchedule = () => {
    const res = scheduleCampaign({ form, draftId })
    setDialog(null)
    if (!res) return notify.error(t('toasts.error'))
    notify.success(t('toasts.scheduled'), { description: t('toasts.scheduledWhen', { day: x.day(res.sendAt), time: x.clock(res.sendAt) }) })
    router.push(TAB_HREF)
  }
  const saveDraft = () => {
    const id = saveCampaignDraft({ form, draftId, step })
    if (!id) {
      show(0)
      return go(0)
    }
    notify.success(t('toasts.draft'), { description: t('toasts.draftBody') })
    router.push(TAB_HREF)
  }

  const actions = {
    export: draftId ? { label: t('wizard.deleteDraft'), icon: 'trash', onClick: () => setDialog('delete'), disabledReason: access.reason('campaign.send') } : undefined,
    secondary: step === 0 ? { label: tg('cancel'), href: TAB_HREF } : { label: tg('previous'), onClick: () => go(step - 1) },
    after: { label: t('wizard.saveDraft'), icon: 'document-text', onClick: saveDraft, disabledReason: access.reason('campaign.send') },
    primary:
      step < 3
        ? { tour: 'wizard-next', label: tg('next'), onClick: next }
        : { label: tg('schedule'), icon: 'send-2', onClick: schedule, disabledReason: access.reason('campaign.schedule') },
  }

  const preview = (
    <GroupCard title={tg('preview')} className="gap-3" data-slot="campaign-preview">
      <ChatPreview text={campaignPreviewText(state, form, x.locale)} meta={t('wizard.previewMeta', { time: x.clock(sendAt) })} />
    </GroupCard>
  )
  const never = (
    <Alert variant="info">
      <AlertDescription>{tg('neverAlert')}</AlertDescription>
    </Alert>
  )
  const reachCard = <ReachCard reach={reach} className="flex-1" />
  const side = [
    <>
      {reachCard}
      {never}
    </>,
    <>
      <div className="flex flex-1 flex-col">{preview}</div>
      {never}
    </>,
    <>
      <ReachCard reach={reach} />
      <ExpectedCostCard reach={reach} className="flex-1" />
    </>,
    <>
      {preview}
      <ExpectedCostCard reach={reach} className="flex-1" />
    </>,
  ][step]

  return (
    <div data-slot="campaign-wizard" data-step={step} data-draft={draftId ?? undefined} className="flex flex-col gap-6">
      <div className="flex justify-end">
        <PageActions actions={actions} collapse={false} />
      </div>
      <CampaignStepper current={step} />
      <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_22.5rem]">
        <div className="flex min-w-0 flex-col gap-4">
          {step === 0 && (
            <>
              <GroupCard title={tg('name.title')}>
                <LabeledField label={tg('name.label')} htmlFor={`${uid}-name`}>
                  <Input
                    id={`${uid}-name`}
                    value={form.name ?? ''}
                    placeholder={t('wizard.namePlaceholder')}
                    onChange={(e) => set('name')(e.target.value)}
                    aria-invalid={err('name') ? true : undefined}
                    aria-describedby={err('name') ? `${uid}-name-error` : undefined}
                    data-testid="campaign-name"
                  />
                  <FieldError id={`${uid}-name-error`}>{err('name')}</FieldError>
                </LabeledField>
              </GroupCard>
              <GroupCard title={tg('who.title')}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <SelectField label={tg('who.segment')} value={form.segment} onValueChange={set('segment')} options={options.segment} />
                  <SelectField label={tg('who.city')} value={form.city} onValueChange={set('city')} options={options.city} />
                  <SelectField
                    label={tg('who.age')}
                    value={form.segment === 'families' ? form.childrenAge : 'any'}
                    onValueChange={set('childrenAge')}
                    options={options.age}
                    disabled={form.segment !== 'families'}
                  />
                  <SelectField label={tg('who.active')} value={form.lastActive} onValueChange={set('lastActive')} options={options.active} />
                </div>
                <Separator />
                <div className="flex flex-col gap-2">
                  <ChoiceRow
                    className="min-h-11"
                    label={tg('who.consent')}
                    checked={form.consent === true}
                    onCheckedChange={(v) => set('consent')(v === true)}
                    controlProps={{ 'aria-invalid': err('consent') ? true : undefined, 'data-testid': 'campaign-consent' }}
                  />
                  <FieldError>{err('consent')}</FieldError>
                  <ChoiceRow
                    className="min-h-11"
                    label={tg('who.skipRecent')}
                    checked={form.skipRecent !== false}
                    onCheckedChange={(v) => set('skipRecent')(v === true)}
                    controlProps={{ 'data-testid': 'campaign-skip-recent' }}
                  />
                </div>
                <FieldError>{err('reach')}</FieldError>
              </GroupCard>
            </>
          )}
          {step === 1 && (
            <GroupCard title={tg('steps.message')}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <SelectField label={tg('review.template')} value={form.templateId ?? undefined} onValueChange={set('templateId')} options={options.template} />
                  <FieldError>{err('template')}</FieldError>
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <SelectField label={tg('review.leadsTo')} value={form.leadsTo ?? undefined} onValueChange={set('leadsTo')} options={options.leadsTo} />
                  <FieldError>{err('leadsTo')}</FieldError>
                </div>
              </div>
              <Separator />
              <InfoRows rows={[{ key: 'ch', label: tg('review.channels'), value: tg('review.channelsValue') }]} />
              <p className="type-caption text-muted-foreground">{t('wizard.channelsHint')}</p>
            </GroupCard>
          )}
          {step === 2 && (
            <GroupCard title={tg('steps.schedule')}>
              <div className="grid gap-4 sm:grid-cols-2">
                <LabeledField label={tg('review.sendDay')} htmlFor={`${uid}-day`}>
                  <DateField
                    id={`${uid}-day`}
                    display="month"
                    value={form.sendDay}
                    onChange={set('sendDay')}
                    minDate={DEMO_TODAY}
                    today={DEMO_TODAY}
                    invalid={Boolean(err('sendAt'))}
                  />
                </LabeledField>
                <SelectField label={tg('review.time')} value={form.time} onValueChange={set('time')} options={options.time} hint={t('wizard.timeHint')} />
                <SelectField label={tg('review.pace')} value={form.pace} onValueChange={set('pace')} options={options.pace} />
              </div>
              <FieldError>{err('sendAt')}</FieldError>
            </GroupCard>
          )}
          {step === 3 && (
            <>
              <ReviewSummaryCard
                title={tg('steps.audience')}
                onEdit={() => go(0)}
                rows={[
                  { key: 'seg', label: tg('review.segment'), value: x.pick(audienceText(form)) },
                  form.segment === 'families' && { key: 'age', label: tg('review.age'), value: label('age', form.childrenAge) },
                  { key: 'reach', label: tg('review.reaches'), value: <bdi>{tg('review.reachesValue', { n: x.num(reach.total) })}</bdi> },
                ].filter(Boolean)}
              />
              <ReviewSummaryCard
                title={tg('steps.message')}
                onEdit={() => go(1)}
                rows={[
                  { key: 'tpl', label: tg('review.template'), value: <bdi>{label('template', form.templateId)}</bdi> },
                  { key: 'ch', label: tg('review.channels'), value: tg('review.channelsValue') },
                  { key: 'to', label: tg('review.leadsTo'), value: label('leadsTo', form.leadsTo) },
                ]}
              />
              <ReviewSummaryCard
                title={tg('steps.schedule')}
                onEdit={() => go(2)}
                rows={[
                  { key: 'day', label: tg('review.sendDay'), value: x.dayYear(sendAt) },
                  { key: 'time', label: tg('review.time'), value: t('wizard.timeValue', { time: x.clock(sendAt) }) },
                  { key: 'pace', label: tg('review.pace'), value: label('pace', form.pace) },
                ]}
              />
            </>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-4">{side}</div>
      </div>
      <ScheduleCampaignAlert reach={reach} sendAt={sendAt} open={dialog === 'schedule'} onOpenChange={(o) => !o && setDialog(null)} onConfirm={confirmSchedule} />
      {draftId && (
        <DeleteDraftAlert campaignId={draftId} open={dialog === 'delete'} onOpenChange={(o) => !o && setDialog(null)} onDone={() => router.push(TAB_HREF)} />
      )}
    </div>
  )
}

