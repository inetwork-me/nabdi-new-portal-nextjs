'use client'

// Template editor (WAVE0_MAP §17; file C AR 1008:1910 / EN 1015:13183). Two columns at 1440: the form in the main
// column (736), the preview + WhatsApp status on the side (360, the logical end). Below lg the side drops under the form.
// Copy: messages portal.growth.template. Template data comes in through props (the seed / showcase sample).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { formatHijri } from '@/lib/dates'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { GroupCard } from '@/components/portal/compositions/shared/form-group'
import { ActionPair, ChannelSwitch, ChatPreview, InfoRows, LabeledField, SelectField } from './parts'
import { lockedTextChannel } from '@/components/portal/compositions/ops/channels'
import { TEMPLATE_VARIABLES, fillTemplate, insertAtCaret, smsLength } from './rules'

const PREVIEW_CHANNELS = ['whatsapp', 'sms', 'app']

/**
 * Preview card (C 1008:2420): title, channel switch (WhatsApp · SMS · App), chat box, note «المعاينة ببيانات تجريبية».
 * Figma reading order of the switch: AR التطبيق · نصية · واتساب, EN WhatsApp · SMS · App (WhatsApp is the left button
 * in both frames). text: the message with sample data filled in. time: «9:41 ص» / "9:41 am".
 */
export function TemplatePreviewCard({ channel = 'whatsapp', onChannelChange, text, time, className, 'data-tour': tour }) {
  const t = useTranslations('portal.growth.template.preview')
  const locale = useLocale()
  const order = locale === 'ar' ? [...PREVIEW_CHANNELS].reverse() : PREVIEW_CHANNELS
  return (
    <GroupCard title={t('title')} className={cn('gap-3', className)} data-tour={tour}>
      <ChannelSwitch label={t('switchLabel')} value={channel} onChange={onChannelChange} options={order.map((c) => ({ value: c, label: t(c) }))} />
      <ChatPreview text={text} meta={time ? t('meta', { time }) : undefined} />
      <p className="type-caption text-muted-foreground">{t('note')}</p>
    </GroupCard>
  )
}

/**
 * WhatsApp status card (C 1008:2458): Status · Submitted (Hijri) · Usual time · Segment.
 * status: 'pending' | 'approved'. submitted: ISO date.
 */
export function WhatsAppStatusCard({ status = 'pending', submitted, className }) {
  const t = useTranslations('portal.growth.template.status')
  const locale = useLocale()
  const rows = [
    {
      key: 'status',
      label: t('status'),
      value: status === 'approved' ? <Badge variant="success">{t('approved')}</Badge> : t('pending'),
    },
    submitted && { key: 'submitted', label: t('submitted'), value: <bdi>{formatHijri(submitted, locale)}</bdi> },
    { key: 'usual', label: t('usual'), value: t('usualValue') },
    { key: 'segment', label: t('segment'), value: t('utility') },
  ].filter(Boolean)
  return (
    <GroupCard title={t('title')} className={cn('h-full gap-1', className)}>
      <InfoRows rows={rows} />
    </GroupCard>
  )
}

/** Template details (C 1008:2234): name Input, then Event + Recipient Selects in one row (stacked below sm). */
export function TemplateDetailsCard({ name, onNameChange, event, onEventChange, events = [], recipient, onRecipientChange, recipients = [], className }) {
  const t = useTranslations('portal.growth.template.details')
  const id = React.useId()
  return (
    <GroupCard title={t('title')} className={className}>
      <div className="flex flex-col gap-4">
        <LabeledField label={t('name')} htmlFor={`${id}-name`}>
          <Input id={`${id}-name`} value={name ?? ''} onChange={(e) => onNameChange?.(e.target.value)} />
        </LabeledField>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label={t('event')} value={event} onValueChange={onEventChange} options={events} />
          <SelectField label={t('recipient')} value={recipient} onValueChange={onRecipientChange} options={recipients} />
        </div>
      </div>
    </GroupCard>
  )
}

/**
 * Variable buttons (C 1008:2277): Outline sm, gap 8, one per variable. The label follows the page language
 * («{اسم_المريض}» / "{patient_name}"); `onInsert(variable)` gets the variable object.
 */
export function VariableButtons({ variables = TEMPLATE_VARIABLES, onInsert, disabled, className, 'data-tour': tour }) {
  const t = useTranslations('portal.growth.template.arabic')
  const locale = useLocale()
  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)} data-tour={tour}>
      {variables.map((v) => {
        const label = v[locale] ?? v.en
        return (
          <Button key={v.key} type="button" variant="outline" size="sm" disabled={disabled} aria-label={t('insert', { variable: label })} onClick={() => onInsert?.(v)}>
            <bdi>{label}</bdi>
          </Button>
        )
      })}
    </div>
  )
}

/**
 * SMS counter line: «102 حرف من 134 · رسالتين نصيّتين» / "102 of 134 characters · 2 SMS". text = the message as sent.
 * Arabic count via ICU plural: 1 رسالة نصيّة · 2 رسالتين نصيّتين · 3–10 {n} رسائل نصيّة · 11+ {n} رسالة نصيّة ({count} = Latin digits).
 */
export function SmsCounter({ text, id, className }) {
  const t = useTranslations('portal.growth.template')
  const len = smsLength(text)
  return (
    <p id={id} aria-live="polite" data-encoding={len.encoding} className={cn('type-caption text-muted-foreground', className)}>
      {t('counter', { chars: len.units, limit: len.limit, segments: len.segments, count: String(len.segments) })}
    </p>
  )
}

/**
 * Arabic text card (C 1008:2273): hint, variable buttons (insert the Arabic token at the caret, the caret moves after
 * it and focus returns to the text), Textarea (dir rtl), SMS counter on the text as sent (variables filled with
 * `samples`).
 */
export function TemplateTextCard({ value = '', onChange, samples, className }) {
  const t = useTranslations('portal.growth.template.arabic')
  const id = React.useId()
  const ref = React.useRef(null)
  const caret = React.useRef(null)
  React.useLayoutEffect(() => {
    if (caret.current == null || !ref.current) return
    ref.current.focus()
    ref.current.setSelectionRange(caret.current, caret.current)
    caret.current = null
  }, [value])
  const insert = (v) => {
    const el = ref.current
    const { text, caret: next } = insertAtCaret(value, v.ar, el?.selectionStart ?? value.length, el?.selectionEnd ?? value.length)
    caret.current = next
    onChange?.(text)
  }
  return (
    <GroupCard title={t('title')} titleId={`${id}-title`} className={className}>
      <p className="-mt-2 type-caption text-muted-foreground">{t('hint')}</p>
      <VariableButtons onInsert={insert} />
      <Textarea
        ref={ref}
        dir="rtl"
        lang="ar"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-count`}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
      />
      <SmsCounter id={`${id}-count`} text={fillTemplate(value, samples)} className="-mt-2" />
    </GroupCard>
  )
}

/** English text card (C 1008:2361): Textarea (dir ltr) + hint. */
export function TemplateEnglishCard({ value = '', onChange, className }) {
  const t = useTranslations('portal.growth.template.english')
  const id = React.useId()
  return (
    <GroupCard title={t('title')} titleId={`${id}-title`} className={className}>
      <Textarea dir="ltr" lang="en" aria-labelledby={`${id}-title`} aria-describedby={`${id}-hint`} value={value} onChange={(e) => onChange?.(e.target.value)} />
      <p id={`${id}-hint`} className="-mt-2 type-caption text-muted-foreground">
        {t('hint')}
      </p>
    </GroupCard>
  )
}

const CHANNEL_KEYS = ['app', 'sms', 'whatsapp', 'email']

/**
 * Channels card (C 1008:2368): App · SMS · WhatsApp · Email checkboxes, Separator, the never-app-only caption.
 * For a patient recipient the last of SMS / WhatsApp that is on can't be switched off (disabled, the caption says why).
 * channels: { app, sms, whatsapp, email }. disabled: read-only (role without edit rights) → every row disabled.
 */
export function TemplateChannelsCard({ channels, onChange, recipient = 'patient', disabled = false, className }) {
  const t = useTranslations('portal.growth.template.channels')
  const id = React.useId()
  return (
    <GroupCard title={t('title')} className={className}>
      <div className="flex flex-col gap-2">
        {CHANNEL_KEYS.map((k) => {
          const locked = recipient === 'patient' && k === lockedTextChannel(channels)
          return (
            <ChoiceRow
              key={k}
              className="min-h-6"
              label={t(k)}
              checked={!!channels[k]}
              disabled={disabled || locked}
              controlProps={locked ? { 'aria-describedby': `${id}-never` } : undefined}
              onCheckedChange={(v) => onChange?.({ ...channels, [k]: v === true })}
            />
          )
        })}
      </div>
      {recipient === 'patient' && (
        <>
          <Separator />
          <p id={`${id}-never`} className="-mt-1 type-caption text-muted-foreground">
            {t('never')}
          </p>
        </>
      )}
    </GroupCard>
  )
}

/**
 * The whole editor. template = { id, name, event, recipient, ar, en, channels, whatsapp: { status, submitted } }.
 * events / recipients: Select options. samples: { patient_name, provider_name, appointment, booking_link } per locale
 * ({ ar: {…}, en: {…} }). time: preview time per locale ({ ar, en }). onSave(template) / onSendTest(template).
 */
export function TemplateEditor({ template, events, recipients, samples = {}, time = {}, onSave, onSendTest, className }) {
  const t = useTranslations('portal.growth.template')
  const locale = useLocale()
  const [draft, setDraft] = React.useState(template)
  const [channel, setChannel] = React.useState('whatsapp')
  const set = (k) => (v) => setDraft((d) => ({ ...d, [k]: v }))
  const pending = draft.whatsapp?.status === 'pending'
  const previewText = fillTemplate(locale === 'ar' ? draft.ar : draft.en, samples[locale] ?? samples)
  return (
    <div data-slot="template-editor" className={cn('flex flex-col gap-6', className)}>
      <ActionPair>
        <Button variant="outline" onClick={() => onSendTest?.(draft)}>
          <Icon name="send-2" size={16} className="rtl:-scale-x-100" />
          {t('sendTest')}
        </Button>
        <Button onClick={() => onSave?.(draft)}>
          <Icon name="tick-circle" size={16} />
          {t('save')}
        </Button>
      </ActionPair>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          {pending && (
            <Alert variant="warning">
              <AlertDescription>{t('pendingAlert')}</AlertDescription>
            </Alert>
          )}
          <TemplateDetailsCard
            name={draft.name}
            onNameChange={set('name')}
            event={draft.event}
            onEventChange={set('event')}
            events={events}
            recipient={draft.recipient}
            onRecipientChange={set('recipient')}
            recipients={recipients}
          />
          <TemplateTextCard value={draft.ar} onChange={set('ar')} samples={samples.ar ?? samples} />
          <TemplateEnglishCard value={draft.en} onChange={set('en')} />
          <TemplateChannelsCard channels={draft.channels} onChange={set('channels')} recipient={draft.recipient} />
        </div>
        <div className="flex min-w-0 flex-col gap-4 lg:self-stretch">
          <TemplatePreviewCard channel={channel} onChannelChange={setChannel} text={previewText} time={time[locale] ?? time} />
          {draft.whatsapp && <WhatsAppStatusCard status={draft.whatsapp.status} submitted={draft.whatsapp.submitted} className="lg:flex-1" />}
        </div>
      </div>
    </div>
  )
}
