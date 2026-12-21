'use client'

// Provider dialogs (A 2:3 «Providers · Overlays» 24:11108; WAVE2_MAP §7, toasts §9):
//   InviteProviderDialog   Dialog 512 (24:11317): type · city / name / mobile · email, channels SMS · WhatsApp · Email
//                          (all ticked), hint → toast 9.1. A channel without its contact is disabled with the reason.
//   MessageProviderDialog  Dialog 512 (26:12218): subject, message, channels portal ✓ · email ✓ · SMS ☐ → toast 9.10.
//   SuspendProviderDialog  Dialog 512 destructive (25:11738): reason Select + note, hint → toast 9.8 (warning).
//   ReactivateProviderDialog  AlertDialog 440 (gap, same style as Activate 25:11314) → toast (new copy).
// Footers: [Outline secondary, Primary] in reading order (the DS footer puts the primary rightmost in Arabic).
// Every send / change goes through the store (src/lib/domain/providers.js) before the toast.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { arTo } from '@/lib/format'
import { inviteProvider, joinChannels, messageProvider, profileOf, reactivateProvider, suspendProvider, SUSPEND_REASONS } from '@/lib/domain/providers'
import { notify } from '@/components/nabdi/notify'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useProviderText } from './text'

export const PROVIDER_TYPES = ['hospital', 'medicalComplex', 'clinic', 'dental', 'eye', 'lab', 'pharmacy', 'physio', 'homeCare']
export const PROVIDER_CITIES = ['riyadh', 'jeddah', 'makkah', 'madinah', 'dammam', 'khobar', 'abha', 'taif', 'hail']

/** Saudi mobile: 05XXXXXXXX / 5XXXXXXXX / +9665XXXXXXXX (spaces allowed). */
export const isMobile = (v) => /^(?:\+?966|0)?5\d{8}$/.test(String(v ?? '').replace(/[\s-]/g, ''))
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v ?? '').trim())

/** «ل» + name in Arabic, the bare name in English (toast titles «أرسلنا الدعوة لمستشفى …» / "Invite sent to …"). */
const toName = (name, locale) => (locale === 'ar' ? arTo(name) : name)

/**
 * Channel Choice Rows in one row (3 columns from sm). channels: [{ key, label, reason }] — a reason disables the row
 * and shows under its label (brief §6g: never hidden). value: ticked keys (unavailable ones are ignored).
 */
export function ProviderChannelRows({ legend, channels, value, onChange, error, tour }) {
  const id = React.useId()
  return (
    <fieldset className="flex flex-col gap-3" aria-describedby={error ? `${id}-err` : undefined} data-tour={tour}>
      <legend className="mb-3 type-label-sm text-foreground">{legend}</legend>
      <div className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-3">
        {channels.map((c) => (
          <ChoiceRow
            key={c.key}
            id={`${id}-${c.key}`}
            label={c.label}
            description={c.reason ?? undefined}
            disabled={Boolean(c.reason)}
            checked={!c.reason && value.includes(c.key)}
            onCheckedChange={(on) => onChange(on === true ? [...new Set([...value, c.key])] : value.filter((k) => k !== c.key))}
            className="min-h-11 md:min-h-0"
          />
        ))}
      </div>
      {error && <FieldError id={`${id}-err`}>{error}</FieldError>}
    </fieldset>
  )
}

/* ------------------------------------------------------------------ Invite */

export function InviteProviderDialog({ open, onOpenChange }) {
  const t = useTranslations('providers')
  const td = useTranslations('data')
  const x = useProviderText()
  const uid = React.useId()
  const drawn = React.useCallback(() => {
    const d = t.raw('invite.drawn')
    return { type: d.type, city: d.city, name: d.name, mobile: d.mobile, email: d.email, channels: ['sms', 'whatsapp', 'email'] }
  }, [t])
  const [form, setForm] = React.useState(drawn)
  const [tried, setTried] = React.useState(false)
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setForm(drawn())
      setTried(false)
    }
  }
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))

  const mobileOk = isMobile(form.mobile)
  const emailOk = isEmail(form.email)
  const channels = [
    { key: 'sms', label: t('channels.sms'), reason: mobileOk ? null : t('invite.reason.noMobile') },
    { key: 'whatsapp', label: t('channels.whatsapp'), reason: mobileOk ? null : t('invite.reason.noMobile') },
    { key: 'email', label: t('channels.email'), reason: emailOk ? null : t('invite.reason.noEmail') },
  ]
  const sendTo = channels.filter((c) => !c.reason && form.channels.includes(c.key)).map((c) => c.key)
  const errors = {
    type: !form.type && t('invite.errors.type'),
    city: !form.city && t('invite.errors.city'),
    name: !form.name.trim() && t('invite.errors.name'),
    mobile: form.mobile.trim() && !mobileOk && t('invite.errors.mobile'),
    email: form.email.trim() && !emailOk && t('invite.errors.email'),
    channels: !sendTo.length && t('invite.errors.channels'),
  }
  const show = (k) => (tried ? errors[k] || null : null)

  const send = () => {
    setTried(true)
    if (Object.values(errors).some(Boolean)) return
    inviteProvider({ name: form.name.trim(), type: form.type, city: form.city, mobile: form.mobile.trim(), email: form.email.trim(), channels: sendTo })
    const via = { sms: { [x.locale]: t('via.sms') }, whatsapp: { [x.locale]: t('via.whatsapp') }, email: { [x.locale]: t('via.email') } }
    notify.success(t('invite.toast', { to: toName(form.name.trim(), x.locale) }), { description: joinChannels(sendTo, via, x.locale) })
    onOpenChange(false)
  }

  const typeOptions = PROVIDER_TYPES.map((k) => ({ value: k, label: td(`providerType.${k}`) }))
  const cityOptions = PROVIDER_CITIES.map((k) => ({ value: k, label: td(`city.${k}`) }))

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="invite-provider-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('invite.title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('invite.description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field data-invalid={Boolean(show('type')) || undefined}>
              <FieldLabel htmlFor={`${uid}-type`}>{t('invite.type')}</FieldLabel>
              <ResponsiveSelect id={`${uid}-type`} value={form.type} onValueChange={set('type')} options={typeOptions} placeholder={t('invite.typePlaceholder')} title={t('invite.type')} invalid={Boolean(show('type'))} />
              {show('type') && <FieldError>{show('type')}</FieldError>}
            </Field>
            <Field data-invalid={Boolean(show('city')) || undefined}>
              <FieldLabel htmlFor={`${uid}-city`}>{t('invite.city')}</FieldLabel>
              <ResponsiveSelect id={`${uid}-city`} value={form.city} onValueChange={set('city')} options={cityOptions} placeholder={t('invite.cityPlaceholder')} title={t('invite.city')} invalid={Boolean(show('city'))} />
              {show('city') && <FieldError>{show('city')}</FieldError>}
            </Field>
          </div>
          <Field data-invalid={Boolean(show('name')) || undefined}>
            <FieldLabel htmlFor={`${uid}-name`}>{t('invite.name')}</FieldLabel>
            <Input id={`${uid}-name`} value={form.name} onChange={set('name')} aria-invalid={Boolean(show('name')) || undefined} autoComplete="organization" />
            {show('name') && <FieldError>{show('name')}</FieldError>}
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field data-invalid={Boolean(show('mobile')) || undefined}>
              <FieldLabel htmlFor={`${uid}-mobile`}>{t('invite.mobile')}</FieldLabel>
              <Input id={`${uid}-mobile`} dir="ltr" inputMode="tel" autoComplete="tel" value={form.mobile} onChange={set('mobile')} aria-invalid={Boolean(show('mobile')) || undefined} className="text-start rtl:text-end" />
              {show('mobile') && <FieldError>{show('mobile')}</FieldError>}
            </Field>
            <Field data-invalid={Boolean(show('email')) || undefined}>
              <FieldLabel htmlFor={`${uid}-email`}>{t('invite.email')}</FieldLabel>
              <Input id={`${uid}-email`} dir="ltr" inputMode="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} aria-invalid={Boolean(show('email')) || undefined} className="text-start rtl:text-end" />
              {show('email') && <FieldError>{show('email')}</FieldError>}
            </Field>
          </div>
          <ProviderChannelRows legend={t('invite.channels')} channels={channels} value={form.channels} onChange={set('channels')} error={show('channels')} tour="provider-invite-channels" />
          <p className="type-caption text-muted-foreground">{t('invite.hint')}</p>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('invite.cancel')}</Button>
          </ResponsiveDialogClose>
          <Button onClick={send} data-tour="dialog-confirm">{t('invite.send')}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ------------------------------------------------------------------ Message provider */

/** Toast description (9.10): «في بوابة المزود والبريد» / "In the provider portal and by email". */
function messageVia(keys, t, locale) {
  const hasPortal = keys.includes('portal')
  const rest = keys.filter((k) => k !== 'portal')
  if (locale === 'ar') {
    const words = rest.map((k) => t(`via.${k}`))
    if (hasPortal) return [t('via.portal'), ...words].join(' و')
    return words.length ? `ب${words.join(' و')}` : ''
  }
  const parts = [...(hasPortal ? [t('via.portal')] : []), ...rest.map((k) => `by ${t(`via.${k}`)}`)]
  const s = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : (parts[0] ?? '')
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function MessageProviderDialog({ provider, open, onOpenChange }) {
  const t = useTranslations('providers')
  const x = useProviderText()
  const uid = React.useId()
  const contact = profileOf(provider).contact
  const isDrawn = provider?.id === 'PR-0009'
  const initial = React.useCallback(
    () => ({ subject: isDrawn ? t('message.drawn.subject') : '', body: isDrawn ? t('message.drawn.body') : '', channels: ['portal', 'email'] }),
    [isDrawn, t],
  )
  const [form, setForm] = React.useState(initial)
  const [tried, setTried] = React.useState(false)
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setForm(initial())
      setTried(false)
    }
  }
  if (!provider) return null
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const channels = [
    { key: 'portal', label: t('channels.portal'), reason: null },
    { key: 'email', label: t('channels.email'), reason: contact?.email ? null : t('message.reason.noEmail') },
    { key: 'sms', label: t('channels.sms'), reason: contact?.mobile ? null : t('message.reason.noMobile') },
  ]
  const sendTo = channels.filter((c) => !c.reason && form.channels.includes(c.key)).map((c) => c.key)
  const errors = {
    subject: !form.subject.trim() && t('message.errors.subject'),
    body: !form.body.trim() && t('message.errors.body'),
    channels: !sendTo.length && t('message.errors.channels'),
  }
  const show = (k) => (tried ? errors[k] || null : null)
  const name = x.name(provider)

  const send = () => {
    setTried(true)
    if (Object.values(errors).some(Boolean)) return
    messageProvider({ providerId: provider.id, subject: form.subject.trim(), body: form.body.trim(), channels: sendTo })
    notify.success(t('message.toast', { to: toName(name, x.locale) }), { description: messageVia(sendTo, t, x.locale) })
    onOpenChange(false)
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="message-provider-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('message.title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{[name, x.pick(contact?.name)].filter(Boolean).join(' · ')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Field data-invalid={Boolean(show('subject')) || undefined}>
            <FieldLabel htmlFor={`${uid}-subject`}>{t('message.subject')}</FieldLabel>
            <Input id={`${uid}-subject`} value={form.subject} onChange={set('subject')} placeholder={t('message.subjectPlaceholder')} aria-invalid={Boolean(show('subject')) || undefined} />
            {show('subject') && <FieldError>{show('subject')}</FieldError>}
          </Field>
          <Field data-invalid={Boolean(show('body')) || undefined}>
            <FieldLabel htmlFor={`${uid}-body`}>{t('message.body')}</FieldLabel>
            <Textarea id={`${uid}-body`} value={form.body} onChange={set('body')} placeholder={t('message.bodyPlaceholder')} aria-invalid={Boolean(show('body')) || undefined} className="min-h-28" />
            {show('body') && <FieldError>{show('body')}</FieldError>}
          </Field>
          <ProviderChannelRows legend={t('message.channels')} channels={channels} value={form.channels} onChange={set('channels')} error={show('channels')} tour="message-channels" />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('message.cancel')}</Button>
          </ResponsiveDialogClose>
          <Button onClick={send} data-tour="dialog-confirm">{t('message.send')}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ------------------------------------------------------------------ Suspend */

export function SuspendProviderDialog({ provider, open, onOpenChange, onDone }) {
  const t = useTranslations('providers')
  const tErr = useTranslations('common.errors')
  const x = useProviderText()
  const uid = React.useId()
  const isDrawn = provider?.id === 'PR-0009'
  const initial = React.useCallback(() => ({ reason: isDrawn ? 'licenceExpired' : '', note: isDrawn ? t('suspend.drawnNote') : '' }), [isDrawn, t])
  const [form, setForm] = React.useState(initial)
  const [tried, setTried] = React.useState(false)
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setForm(initial())
      setTried(false)
    }
  }
  if (!provider) return null
  const name = x.name(provider)
  const errors = {
    reason: !form.reason && t('suspend.errors.reason'),
    note: form.reason === 'other' && !form.note.trim() && t('suspend.errors.note'),
  }
  const show = (k) => (tried ? errors[k] || null : null)
  const options = SUSPEND_REASONS.map((k) => ({ value: k, label: t(`suspend.reasons.${k}`) }))
  const confirm = () => {
    setTried(true)
    if (Object.values(errors).some(Boolean)) return
    const res = suspendProvider({
      providerId: provider.id,
      reason: form.reason,
      reasonLabel: { ar: tReason(t, form.reason, 'ar'), en: tReason(t, form.reason, 'en') },
      note: form.note.trim(),
    })
    onOpenChange(false)
    if (!res) return notify.error(tErr('server'))
    notify.warning(t('suspend.toast', { name }), { description: t('suspend.toastBody') })
    onDone?.(res)
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="suspend-provider-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('suspend.title', { name })}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('suspend.description', { count: profileOf(provider).confirmedBookings ?? 0 })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Field data-invalid={Boolean(show('reason')) || undefined} data-tour="suspend-reason">
            <FieldLabel htmlFor={`${uid}-reason`}>{t('suspend.reason')}</FieldLabel>
            <ResponsiveSelect id={`${uid}-reason`} value={form.reason} onValueChange={(v) => setForm((f) => ({ ...f, reason: v }))} options={options} placeholder={t('suspend.reasonPlaceholder')} title={t('suspend.reason')} invalid={Boolean(show('reason'))} />
            {show('reason') && <FieldError>{show('reason')}</FieldError>}
          </Field>
          <Field data-invalid={Boolean(show('note')) || undefined}>
            <FieldLabel htmlFor={`${uid}-note`}>{t('suspend.note')}</FieldLabel>
            <Textarea id={`${uid}-note`} value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} placeholder={t('suspend.notePlaceholder')} aria-invalid={Boolean(show('note')) || undefined} className="min-h-24" />
            {show('note') && <FieldError>{show('note')}</FieldError>}
          </Field>
          <p className="type-caption text-muted-foreground">{t('suspend.hint')}</p>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('suspend.back')}</Button>
          </ResponsiveDialogClose>
          <Button variant="destructive" onClick={confirm} data-tour="dialog-confirm">
            {t('suspend.confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/** The reason label in both languages for the audit entry (the dialog only has the active locale's messages). */
const REASON_TEXT = {
  licenceExpired: { ar: 'ترخيص وزارة الصحة منتهي', en: 'Ministry of Health licence expired' },
  complaints: { ar: 'شكاوى متكررة من المرضى', en: 'Repeated patient complaints' },
  contractBreach: { ar: 'مخالفة بنود العقد', en: 'Breach of contract terms' },
  providerRequest: { ar: 'المزود طلب الإيقاف بنفسه', en: 'The provider asked to be suspended' },
  other: { ar: 'سبب ثاني', en: 'Another reason' },
}
const tReason = (t, key, locale) => REASON_TEXT[key]?.[locale] ?? t(`suspend.reasons.${key}`)
export const suspendReasonText = (key) => REASON_TEXT[key] ?? null

/* ------------------------------------------------------------------ Reactivate */

export function ReactivateProviderDialog({ provider, open, onOpenChange, onDone }) {
  const t = useTranslations('providers')
  const tErr = useTranslations('common.errors')
  const x = useProviderText()
  if (!provider) return null
  const name = x.name(provider)
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="confirm" data-testid="reactivate-provider-dialog" onEscapeKeyDown={() => onOpenChange(false)}>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('reactivate.title', { name })}</AlertDialogTitle>
          <AlertDialogDescription>{t('reactivate.description')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('reactivate.back')}</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              const res = reactivateProvider({ providerId: provider.id })
              if (!res) return notify.error(tErr('server'))
              notify.success(t('reactivate.toast', { name }), { description: t('reactivate.toastBody') })
              onDone?.(res)
            }}
          >
            {t('reactivate.confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
