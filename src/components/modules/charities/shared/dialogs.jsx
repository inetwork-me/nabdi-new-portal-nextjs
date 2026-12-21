'use client'

// Charity dialogs (A 2:4 «Charities · Overlays» 40:12219; WAVE3_MAP §9, toasts §10):
//   InviteCharityDialog     Dialog 512 (40:12427): name / contact person · mobile (DS Phone input) / email, channels
//                           SMS ✓ · WhatsApp ✓ · Email ✓, hint → toast 10.1. A channel without its contact is disabled.
//   MessageCharityDialog    Dialog 512 (40:13147): subject, message, channels Charity Portal ✓ · Email ✓ · SMS ☐ → toast
//                           10.6. Never the portal alone (§6g): at least one of email / SMS. Shared with the request page
//                           (pass `contact` there: the applicant).
//   SuspendCharityDialog    Dialog 512 destructive (40:13034): reason Select + note, hint → toast 10.5 (warning).
//   ReactivateCharityDialog AlertDialog 440 (gap, like the providers' reactivate) → toast (new copy).
// Footers: [Outline secondary, Primary] in reading order (the DS footer puts the primary rightmost in Arabic).
// Every send / change goes through the store (src/lib/domain/charities.js) before the toast.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { arTo } from '@/lib/format'
import {
  CHARITY_CHANNELS,
  inviteCharity,
  joinChannels,
  messageCharity,
  messageErrors,
  profileOf,
  reactivateCharity,
  suspendCharity,
  SUSPEND_REASONS,
} from '@/lib/domain/charities'
import { notify } from '@/components/nabdi/notify'
import { PhoneInput } from '@/components/nabdi/phone-input'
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
import { isEmail, isMobile, ProviderChannelRows } from '@/components/modules/providers/shared/dialogs'
import { useCharityText } from './text'

export { CHARITY_CHANNELS }

/** Channel Choice Rows in one row (same part as the providers' dialogs). */
export const CharityChannelRows = ProviderChannelRows

/** «ل» + name in Arabic («لجمعية وصل»), the bare name in English. */
const toName = (name, locale) => (locale === 'ar' ? arTo(name) : name)

/**
 * Toast description for the ticked channels: AR «في بوابة الجمعيات والبريد» / «بالبريد والرسائل النصية»;
 * EN "In the Charity Portal and by email" / "By email and SMS". t = useTranslations('charities').
 */
export function channelsVia(keys, t, locale) {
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

/** Reset a dialog's form each time it opens (render-time, no effect). */
function useOpenReset(open, reset) {
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) reset()
  }
}

/* ------------------------------------------------------------------ Invite */

export function InviteCharityDialog({ open, onOpenChange }) {
  const t = useTranslations('charities')
  const x = useCharityText()
  const uid = React.useId()
  // The drawn values (40:12427) are a sample prefill, not a seed row (WAVE3_MAP §11).
  const drawn = React.useCallback(() => ({ ...t.raw('invite.drawn'), channels: ['sms', 'whatsapp', 'email'] }), [t])
  const [form, setForm] = React.useState(drawn)
  const [tried, setTried] = React.useState(false)
  useOpenReset(open, () => {
    setForm(drawn())
    setTried(false)
  })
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
    name: !form.name.trim() && t('invite.errors.name'),
    mobile: form.mobile.trim() && !mobileOk && t('invite.errors.mobile'),
    email: form.email.trim() && !emailOk && t('invite.errors.email'),
    channels: !sendTo.length && t('invite.errors.channels'),
  }
  const show = (k) => (tried ? errors[k] || null : null)

  const send = () => {
    setTried(true)
    if (Object.values(errors).some(Boolean)) return
    inviteCharity({ name: form.name.trim(), contact: form.contact.trim(), mobile: form.mobile.trim(), email: form.email.trim(), channels: sendTo })
    const via = Object.fromEntries(['sms', 'whatsapp', 'email'].map((k) => [k, { [x.locale]: t(`via.${k}`) }]))
    notify.success(t('invite.toast', { to: toName(form.name.trim(), x.locale) }), { description: joinChannels(sendTo, via, x.locale) })
    onOpenChange(false)
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="invite-charity-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('invite.title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('invite.description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Field data-invalid={Boolean(show('name')) || undefined}>
            <FieldLabel htmlFor={`${uid}-name`}>{t('invite.name')}</FieldLabel>
            <Input id={`${uid}-name`} value={form.name} onChange={set('name')} aria-invalid={Boolean(show('name')) || undefined} autoComplete="organization" />
            {show('name') && <FieldError>{show('name')}</FieldError>}
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor={`${uid}-contact`}>{t('invite.contact')}</FieldLabel>
              <Input id={`${uid}-contact`} value={form.contact} onChange={set('contact')} autoComplete="name" />
            </Field>
            <Field data-invalid={Boolean(show('mobile')) || undefined}>
              <FieldLabel htmlFor={`${uid}-mobile`}>{t('invite.mobile')}</FieldLabel>
              <PhoneInput id={`${uid}-mobile`} value={form.mobile} onChange={set('mobile')} aria-label={t('invite.mobile')} aria-invalid={Boolean(show('mobile')) || undefined} />
              {show('mobile') && <FieldError>{show('mobile')}</FieldError>}
            </Field>
          </div>
          <Field data-invalid={Boolean(show('email')) || undefined}>
            <FieldLabel htmlFor={`${uid}-email`}>{t('invite.email')}</FieldLabel>
            <Input id={`${uid}-email`} dir="ltr" inputMode="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} aria-invalid={Boolean(show('email')) || undefined} className="text-start rtl:text-end" />
            {show('email') && <FieldError>{show('email')}</FieldError>}
          </Field>
          <CharityChannelRows legend={t('invite.channels')} channels={channels} value={form.channels} onChange={set('channels')} error={show('channels')} />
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

/* ------------------------------------------------------------------ Message charity */

/**
 * charity: the record. contact (optional): { name, mobile, email } — defaults to the profile contact (the request page
 * passes its applicant). drawn: prefill the drawn Wasl sample (default: charity is CHR-0007).
 */
export function MessageCharityDialog({ charity, contact: contactProp, open, onOpenChange, onDone }) {
  const t = useTranslations('charities')
  const x = useCharityText()
  const uid = React.useId()
  const contact = contactProp ?? (charity ? profileOf(charity).contact : null)
  const isDrawn = charity?.id === 'CHR-0007'
  const initial = React.useCallback(
    () => ({ subject: isDrawn ? t('message.drawn.subject') : '', body: isDrawn ? t('message.drawn.body') : '', channels: ['portal', 'email'] }),
    [isDrawn, t],
  )
  const [form, setForm] = React.useState(initial)
  const [tried, setTried] = React.useState(false)
  useOpenReset(open, () => {
    setForm(initial())
    setTried(false)
  })
  if (!charity) return null
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const channels = [
    { key: 'portal', label: t('channels.portal'), reason: null },
    { key: 'email', label: t('channels.email'), reason: contact?.email ? null : t('message.reason.noEmail') },
    { key: 'sms', label: t('channels.sms'), reason: contact?.mobile ? null : t('message.reason.noMobile') },
  ]
  const sendTo = channels.filter((c) => !c.reason && form.channels.includes(c.key)).map((c) => c.key)
  const problems = messageErrors({ subject: form.subject, body: form.body, channels: sendTo })
  const errors = {
    subject: problems.subject && t('message.errors.subject'),
    body: problems.body && t('message.errors.body'),
    channels: (problems.channels && t('message.errors.channels')) || (problems.external && t('message.errors.external')),
  }
  const show = (k) => (tried ? errors[k] || null : null)
  const name = x.name(charity)
  const short = x.pick(profileOf(charity).shortName) || name

  const send = () => {
    setTried(true)
    if (Object.values(errors).some(Boolean)) return
    const res = messageCharity({ charityId: charity.id, subject: form.subject, body: form.body, channels: sendTo })
    if (!res) return
    notify.success(t('message.toast', { to: toName(short, x.locale) }), { description: channelsVia(sendTo, t, x.locale) })
    onOpenChange(false)
    onDone?.(res)
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="message-charity-dialog">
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
          <CharityChannelRows legend={t('message.channels')} channels={channels} value={form.channels} onChange={set('channels')} error={show('channels')} />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('message.cancel')}</Button>
          </ResponsiveDialogClose>
          <Button onClick={send}>{t('message.send')}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ------------------------------------------------------------------ Suspend */

export function SuspendCharityDialog({ charity, open, onOpenChange, onDone }) {
  const t = useTranslations('charities')
  const tErr = useTranslations('common.errors')
  const x = useCharityText()
  const uid = React.useId()
  const isDrawn = charity?.id === 'CHR-0007'
  const initial = React.useCallback(() => ({ reason: isDrawn ? 'licenceExpired' : '', note: isDrawn ? t('suspend.drawnNote') : '' }), [isDrawn, t])
  const [form, setForm] = React.useState(initial)
  const [tried, setTried] = React.useState(false)
  useOpenReset(open, () => {
    setForm(initial())
    setTried(false)
  })
  if (!charity) return null
  const name = x.name(charity)
  const errors = {
    reason: !form.reason && t('suspend.errors.reason'),
    note: form.reason === 'other' && !form.note.trim() && t('suspend.errors.note'),
  }
  const show = (k) => (tried ? errors[k] || null : null)
  const options = SUSPEND_REASONS.map((k) => ({ value: k, label: t(`suspend.reasons.${k}`) }))
  const confirm = () => {
    setTried(true)
    if (Object.values(errors).some(Boolean)) return
    const res = suspendCharity({ charityId: charity.id, reason: form.reason, note: form.note.trim() })
    onOpenChange(false)
    if (!res) return notify.error(tErr('server'))
    notify.warning(t('suspend.toast', { name }), { description: t('suspend.toastBody') })
    onDone?.(res)
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="suspend-charity-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('suspend.title', { name })}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('suspend.description', { count: charity.activeCases ?? 0 })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Field data-invalid={Boolean(show('reason')) || undefined}>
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
          <Button variant="destructive" onClick={confirm}>
            {t('suspend.confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ------------------------------------------------------------------ Reactivate (gap) */

export function ReactivateCharityDialog({ charity, open, onOpenChange, onDone }) {
  const t = useTranslations('charities')
  const tErr = useTranslations('common.errors')
  const x = useCharityText()
  if (!charity) return null
  const name = x.name(charity)
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="confirm" data-testid="reactivate-charity-dialog" onEscapeKeyDown={() => onOpenChange(false)}>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('reactivate.title', { name })}</AlertDialogTitle>
          <AlertDialogDescription>{t('reactivate.description')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('reactivate.back')}</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              const res = reactivateCharity({ charityId: charity.id })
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
