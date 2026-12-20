'use client'

// Template editor `/notifications/templates/[id]` + `/notifications/templates/new` (TP-021: AR C 1008:1910 · EN
// 1015:13183; WAVE7_MAP §5, §9.5, §10, §12.4, §14.1, §14.9, §15, §17.8–17.9). Built from the TemplateEditor composition's
// parts (preview, channels card, variable buttons, SMS counter) with this page's own details / text / status cards.
// Crumbs «الرئيسية › الإشعارات (→ Templates) › TP-021» / «قالب جديد». Actions (AR reading order): Primary «احفظ القالب»
// tick-circle · Outline «أرسل تجربة» send-2 (roles template.edit / template.test; others see them disabled + tooltip and
// the form read-only).
// Main 736: Warning alert while WhatsApp reviews it · «تفاصيل القالب» (name · event · recipient) · «النص بالعربي» (variable
// buttons for the event, dir rtl, REAL SMS counter of the text as sent with the sample data: TP-021 = 102 of 134 · 2 SMS)
// · «النص بالإنجليزي» (dir ltr, the same counter) · «القنوات» (patient: SMS or WhatsApp stays on). The Arabic card holds
// the Arabic body in both UIs (§14.9). Side 360: preview (sample data, page language) · «حالة واتساب».
// Save → write (+ audit) → toast «انحفظ القالب · انرسل لواتساب يراجعونه» (no WhatsApp: «يطبّق على الرسائل الجديدة») →
// Templates. Unknown id → Not found.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { usePathname, useRouter } from '@/i18n/navigation'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { formatHijri } from '@/lib/dates'
import { useHydrated, useStore } from '@/lib/store/use-store'
import {
  SAMPLE_DATA,
  TEMPLATE_EVENTS,
  eventRecipient,
  fillBody,
  saveTemplate,
  templateById,
  templateDraft,
  templateErrors,
  variablesFor,
} from '@/lib/domain/notifications'
import { insertAtCaret } from '@/components/portal/compositions/growth/rules'
import { InfoRows } from '@/components/portal/compositions/growth/parts'
import { SmsCounter, TemplateChannelsCard, TemplatePreviewCard, VariableButtons } from '@/components/portal/compositions/growth/template-editor'
import { GroupCard } from '@/components/portal/compositions/shared/form-group'
import { notify } from '@/components/nabdi/notify'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { ActionsRow } from '@/components/portal/page-top'
import { matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { Ltr, useNotifyAccess, useNotifyText, useSettled } from '../shared'
import { TestSendDialog } from './test-dialog'

const TEMPLATES = '/notifications?tab=templates'
const RECIPIENTS = ['patient', 'provider', 'supplier']

/** mode: 'edit' (id from the URL) | 'new'. */
export function TemplatePage({ mode = 'edit' }) {
  const tc = useTranslations('common')
  const tp = useTranslations('pages.notifications')
  const t = useTranslations('notifications.detail.template')
  const pathname = usePathname()
  const hydrated = useHydrated()
  const [id] = mode === 'edit' ? (matchDetail('template', pathname) ?? []) : []
  const tpl = useStore((s) => (id ? templateById(s, id) : null))
  const settled = useSettled(id === PLACEHOLDER, pathname)
  const crumbs = [{ label: tc('home'), href: '/' }, { label: tp('title'), href: TEMPLATES }, { label: mode === 'new' ? t('new') : (tpl?.id ?? id ?? '') }]

  let body
  if (!hydrated || !settled) body = <LoadingCard />
  else if (mode === 'edit' && !tpl) body = <RecordNotFound id={id} back={TEMPLATES} />
  else body = <Editor key={tpl?.id ?? 'new'} template={tpl} />

  return (
    <div data-slot="template-page" data-template={tpl?.id ?? (mode === 'new' ? 'new' : undefined)} className="flex flex-col gap-6 max-lg:gap-4">
      <PageCrumbs items={crumbs} />
      {body}
    </div>
  )
}

function Editor({ template }) {
  const t = useTranslations('notifications.detail.template')
  const tg = useTranslations('portal.growth.template')
  const tn = useTranslations('notifications.actions')
  const router = useRouter()
  const x = useNotifyText()
  const access = useNotifyAccess()
  const uid = React.useId()
  const matrix = useStore((s) => s.data.notificationMatrix)
  const state = React.useMemo(() => ({ data: { notificationMatrix: matrix } }), [matrix])
  const [draft, setDraft] = React.useState(() => {
    const d = templateDraft(state, template)
    return { ...d, nameAr: d.name, nameEn: d.nameEn ?? '' }
  })
  const [tried, setTried] = React.useState(false)
  const [testing, setTesting] = React.useState(false)
  const [preview, setPreview] = React.useState('whatsapp')
  const readOnly = !access.allowed('template.edit')
  const set = (k) => (v) => !readOnly && setDraft((d) => ({ ...d, [k]: v?.target ? v.target.value : v }))
  const nameKey = x.locale === 'ar' ? 'nameAr' : 'nameEn'

  const values = {
    id: draft.id,
    name: draft.nameAr.trim() || draft.nameEn.trim(),
    nameEn: draft.nameEn.trim() || draft.nameAr.trim(),
    event: draft.event,
    recipient: draft.recipient,
    ar: draft.ar,
    en: draft.en,
    channels: draft.channels,
  }
  const errors = templateErrors(values)
  const show = (k) => tried && errors[k]
  const pending = draft.whatsapp?.status === 'pending'
  const textAr = fillBody(draft.ar, SAMPLE_DATA.ar)
  const textEn = fillBody(draft.en, SAMPLE_DATA.en)
  const nameObj = { ar: values.name, en: values.nameEn }

  const save = () => {
    setTried(true)
    if (Object.keys(errors).length) return
    const res = saveTemplate(values)
    if (!res) return notify.error(t('toast.error'))
    if (res.status === 'pending') notify.success(t('toast.review'), { description: t('toast.reviewBody') })
    else notify.success(t('toast.saved'), { description: t('toast.savedBody') })
    router.push(TEMPLATES)
  }

  const actions = {
    secondary: { label: tn('sendTest'), icon: 'send-2', onClick: () => setTesting(true), disabledReason: access.reason('template.test') ?? undefined },
    primary: { label: tn('saveTemplate'), icon: 'tick-circle', compactIcon: 'tick-circle', onClick: save, disabledReason: access.reason('template.edit') ?? undefined },
  }

  const changeEvent = (event) => {
    if (readOnly) return
    setDraft((d) => ({ ...d, event, recipient: eventRecipient(state, event) }))
  }

  return (
    <>
      <ActionsRow actions={actions} />
      <div className="grid min-w-0 items-stretch gap-6 max-lg:gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
          {pending && (
            <Alert variant="warning" icon="danger" data-slot="template-pending">
              <AlertDescription>{tg('pendingAlert')}</AlertDescription>
            </Alert>
          )}
          {tried && Object.keys(errors).length > 0 && (
            <Alert variant="destructive" data-slot="template-errors" live>
              <AlertTitle>{t('errors.title')}</AlertTitle>
              <AlertDescription>
                {['name', 'event', 'ar', 'en', 'channels']
                  .filter((k) => errors[k])
                  .map((k) => t(`errors.${k}`))
                  .join(x.locale === 'ar' ? '، ' : '; ')}
              </AlertDescription>
            </Alert>
          )}
          <GroupCard title={tg('details.title')} className="shadow-none">
            <div className="flex flex-col gap-4">
              <Field data-invalid={show('name') || undefined}>
                <FieldLabel htmlFor={`${uid}-name`}>{tg('details.name')}</FieldLabel>
                <Input id={`${uid}-name`} value={draft[nameKey]} onChange={set(nameKey)} placeholder={t('namePlaceholder')} disabled={readOnly} aria-invalid={show('name') || undefined} />
                {show('name') && <FieldError>{t('errors.name')}</FieldError>}
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field data-invalid={show('event') || undefined}>
                  <FieldLabel htmlFor={`${uid}-event`}>{tg('details.event')}</FieldLabel>
                  <Select value={draft.event || undefined} onValueChange={changeEvent} disabled={readOnly}>
                    <SelectTrigger id={`${uid}-event`} className="w-full" aria-invalid={show('event') || undefined} data-testid="template-event">
                      <SelectValue placeholder={t('eventPlaceholder')} />
                    </SelectTrigger>
                    <SelectContent>
                      {TEMPLATE_EVENTS.map((e) => (
                        <SelectItem key={e} value={e}>
                          {t(`events.${e}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {show('event') && <FieldError>{t('errors.event')}</FieldError>}
                </Field>
                <Field>
                  <FieldLabel htmlFor={`${uid}-recipient`}>{tg('details.recipient')}</FieldLabel>
                  <Select value={draft.recipient} onValueChange={set('recipient')} disabled={readOnly}>
                    <SelectTrigger id={`${uid}-recipient`} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {RECIPIENTS.map((r) => (
                        <SelectItem key={r} value={r}>
                          {t(`recipients.${r}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </div>
            </div>
          </GroupCard>
          <ArabicTextCard value={draft.ar} onChange={set('ar')} event={draft.event} sent={textAr} invalid={show('ar')} readOnly={readOnly} />
          <EnglishTextCard value={draft.en} onChange={set('en')} sent={textEn} invalid={show('en')} readOnly={readOnly} />
          <TemplateChannelsCard channels={draft.channels} onChange={set('channels')} recipient={draft.recipient} className="shadow-none" />
          {show('channels') && <FieldError>{t('errors.channels')}</FieldError>}
        </div>
        <div className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
          <TemplatePreviewCard channel={preview} onChannelChange={setPreview} text={x.locale === 'ar' ? textAr : textEn} time={t('time')} className="shadow-none" />
          <WhatsAppCard whatsapp={draft.whatsapp} marketing={draft.event === 'campaign'} />
        </div>
      </div>
      <TestSendDialog template={{ id: draft.id, name: nameObj, whatsapp: draft.whatsapp }} text={{ ar: textAr, en: textEn }} open={testing} onOpenChange={setTesting} />
    </>
  )
}

/** «النص بالعربي» (C 1008:2273): hint, the event's variable buttons (insert the Arabic token at the caret), Textarea rtl, counter. */
function ArabicTextCard({ value, onChange, event, sent, invalid, readOnly }) {
  const t = useTranslations('portal.growth.template.arabic')
  const tt = useTranslations('notifications.detail.template')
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
    onChange(text)
  }
  return (
    <GroupCard title={t('title')} titleId={`${id}-title`} className="shadow-none" data-slot="template-arabic">
      <p className="-mt-2 type-caption text-muted-foreground">{t('hint')}</p>
      <VariableButtons variables={variablesFor(event || 'bookingConfirmed')} onInsert={insert} disabled={readOnly} />
      <Textarea
        ref={ref}
        dir="rtl"
        lang="ar"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-count`}
        aria-invalid={invalid || undefined}
        placeholder={tt('arPlaceholder')}
        disabled={readOnly}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <SmsCounter id={`${id}-count`} text={sent} className="-mt-2" />
    </GroupCard>
  )
}

/** «النص بالإنجليزي» (C 1008:2361): Textarea ltr + hint, and the same real SMS counter (WAVE7 §17.8). */
function EnglishTextCard({ value, onChange, sent, invalid, readOnly }) {
  const t = useTranslations('portal.growth.template.english')
  const tt = useTranslations('notifications.detail.template')
  const id = React.useId()
  return (
    <GroupCard title={t('title')} titleId={`${id}-title`} className="shadow-none" data-slot="template-english">
      <Textarea
        dir="ltr"
        lang="en"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-hint ${id}-count`}
        aria-invalid={invalid || undefined}
        placeholder={tt('enPlaceholder')}
        disabled={readOnly}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <SmsCounter id={`${id}-count`} text={sent} className="-mt-2" />
      <p id={`${id}-hint`} className="-mt-2 type-caption text-muted-foreground">
        {t('hint')}
      </p>
    </GroupCard>
  )
}

/** «حالة واتساب» (C 1008:2458): Status · Submitted (Hijri) · Usual time · Segment. New: «ما ينرسل للمراجعة لين تحفظ». */
function WhatsAppCard({ whatsapp, marketing }) {
  const t = useTranslations('portal.growth.template.status')
  const tt = useTranslations('notifications.detail.template.status')
  const x = useNotifyText()
  const status = whatsapp?.status ?? null
  const value =
    status === 'approved' ? (
      <Badge variant="success">{t('approved')}</Badge>
    ) : status === 'pending' ? (
      t('pending')
    ) : status === 'notNeeded' ? (
      tt('notNeeded')
    ) : (
      tt('notSent')
    )
  const rows = [
    { key: 'status', label: t('status'), value },
    whatsapp?.submitted && { key: 'submitted', label: t('submitted'), value: <Ltr>{formatHijri(whatsapp.submitted, x.locale).replace(/ʻ/g, '')}</Ltr> },
    status !== 'notNeeded' && { key: 'usual', label: t('usual'), value: t('usualValue') },
    { key: 'segment', label: t('segment'), value: marketing || whatsapp?.category === 'marketing' ? tt('marketing') : t('utility') },
  ].filter(Boolean)
  return (
    <GroupCard title={t('title')} className="shadow-none lg:flex-1" data-slot="template-whatsapp">
      <InfoRows rows={rows} />
    </GroupCard>
  )
}
