'use client'

// «أرسل رابط التتبع» / "Send tracking link" (B 1077:13612 · EN 1086:17612): Dialog 512 (Bottom Sheet below md), the
// description «منيرة السبيعي · ‪HC-3318‬», Textarea «الرسالة اللي توصلها» (prefilled «هلا منيرة، الممرضة منى الغامدي في
// الطريق لك وتوصل 4:48 م تقريبًا. تتابعها من هنا: nabdi.sa/t/3318»), channels «أرسله عبر» SMS ✓ · WhatsApp ✓ · Email
// (disabled «ما عندنا إيميل لها» when the patient has none) · Nabdi app ✓, the hint «الرابط يشتغل لين تخلص الزيارة،
// وبعدها يقفل.», footer Outline «إلغاء» + Primary «أرسل الرابط». Never app-only (trackingLinkError → 'appOnly').
// Send → sendTrackingLink (store + log) → toast «أرسلنا رابط التتبع لمنيرة» · «برسالة نصية وواتساب».
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { patientContacts } from '@/lib/domain/bookings'
import { sendTrackingLink, trackingLinkError } from '@/lib/domain/home-visits'
import { notify } from '@/components/nabdi/notify'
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
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { ChannelChoices, defaultUserChannels, useUserChannels } from '@/components/portal/compositions/ops'
import { Ltr } from '../shared'
import { useVisitText } from './visit-text'

/** rec: the home visit (live record). user: its patient. onSent(res) after the write and the toast. */
export function SendLinkDialog({ rec, user, open, onOpenChange, onSent }) {
  const t = useTranslations('bookings.detail.homeVisit.sendLink')
  const v = useVisitText(rec)
  const { x } = v
  const uid = React.useId()
  const sex = x.sex(user)
  const contacts = React.useMemo(() => patientContacts(user), [user])
  const base = useUserChannels(contacts, { showContacts: false })
  const rows = React.useMemo(() => base.map((r) => (r.key === 'email' && r.disabledReason ? { ...r, disabledReason: t('noEmail', { sex }) } : r)), [base, sex, t])
  const init = React.useCallback(() => {
    const tr = rec?.tracking ?? {}
    const args = { first: x.first(user), role: v.role, name: v.pName, psex: v.psex, link: tr.link ?? '' }
    return {
      text: tr.etaAt ? t('prefill', { ...args, time: x.time(tr.etaAt) }) : t('prefillNoEta', args),
      channels: defaultUserChannels(rows),
    }
  }, [rec, user, rows, t, v, x])
  const [form, setForm] = React.useState(init)
  const [tried, setTried] = React.useState(false)
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setForm(init())
      setTried(false)
    }
  }
  if (!rec || !user) return null
  // row order, not click order (re-ticking a channel must not move it to the end of the toast / log)
  const sendTo = rows.filter((r) => !r.disabledReason && form.channels.includes(r.key)).map((r) => r.key)
  const error = !String(form.text ?? '').trim() ? 'text' : trackingLinkError(sendTo)
  const show = (k) => (tried && error === k ? t(`errors.${k}`) : null)
  const channelError = show('channels') ?? show('appOnly')
  const send = () => {
    setTried(true)
    if (error) return
    const res = sendTrackingLink({ visitId: rec.id, channels: sendTo, text: form.text })
    if (!res) return
    notify.success(t('toast', { to: x.to(user) }), { description: x.channels(sendTo) })
    onOpenChange?.(false)
    onSent?.(res)
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="send-link-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {x.name(user)} · <Ltr>{rec.id}</Ltr>
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Field data-invalid={Boolean(show('text')) || undefined}>
            <FieldLabel htmlFor={`${uid}-text`}>{t('body', { sex })}</FieldLabel>
            <Textarea
              id={`${uid}-text`}
              value={form.text}
              onChange={(e) => setForm((f) => ({ ...f, text: e.target.value }))}
              placeholder={t('placeholder')}
              aria-invalid={Boolean(show('text')) || undefined}
              className="min-h-28"
            />
            {show('text') && <FieldError>{show('text')}</FieldError>}
          </Field>
          <ChannelChoices
            channels={rows}
            value={sendTo}
            onChange={(next) => setForm((f) => ({ ...f, channels: next }))}
            neverAppOnly={false}
            legend={t('legend')}
            caption={t('hint')}
            error={channelError}
            tour="send-channels"
          />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button onClick={send} data-tour="dialog-confirm">
            {t('send')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
