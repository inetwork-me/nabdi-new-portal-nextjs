'use client'

// Message patient (B 9.8 BK-48172 1009:7263 / EN 1014:20346 · 9.9 OR-11846 1013:6224 / EN 1014:20640; WAVE4_MAP §9.8–9.9):
// Dialog 512 (Bottom Sheet below md): title «راسل المريض» (gendered from the patient), description «<name> · ‪BK-48172‬»,
// Textarea «الرسالة» (the drawn text for BK-48172 / OR-11846, empty for other records), channels SMS ✓ · WhatsApp ✓ ·
// Email ☐ · Nabdi app ✓ with the legend «أرسلها عبر» and the caption «ما نرسل للمريض عبر التطبيق بس، دايم معه قناة
// ثانية.» (never app-only), footer Outline «إلغاء» + Primary «أرسل الرسالة» (primary rightmost in AR). Send → store
// (messagePatient: write() + logEvent) → toast 10.8 / 10.12 «أرسلنا رسالتك لعبدالرحمن · برسالة نصية وواتساب والتطبيق»
// (the channel words follow the ticked channels).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { messagePatient, patientContacts, patientMessageError } from '@/lib/domain/bookings'
import { useStore } from '@/lib/store/use-store'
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
import { ChannelChoices, useUserChannels } from '@/components/portal/compositions/ops'
import { Ltr, useBookingText } from './text'

/**
 * record: the booking / home visit / order (data.bookings). user: its patient (looked up when not passed).
 * open / onOpenChange: controlled. onSent({ channels }): after the store write and the toast.
 */
export function MessagePatientDialog({ record, user, open, onOpenChange, onSent }) {
  const t = useTranslations('bookings.message')
  const x = useBookingText()
  const uid = React.useId()
  const stored = useStore((s) => (user || !record?.userId ? null : ((s.data.users ?? []).find((u) => u.id === record.userId) ?? null)))
  const patient = user ?? stored
  const contacts = React.useMemo(() => patientContacts(patient), [patient])
  const rows = useUserChannels(contacts, { showContacts: false })
  const init = React.useCallback(
    () => ({
      body: record && t.has(`drawn.${record.id}`) ? t(`drawn.${record.id}`) : '',
      // As drawn: SMS ✓ · WhatsApp ✓ · Email ☐ · App ✓ (only the available ones).
      channels: rows.filter((r) => !r.disabledReason && r.key !== 'email').map((r) => r.key),
    }),
    [record, rows, t],
  )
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
  if (!record || !patient) return null
  const sex = x.sex(patient)
  const sendTo = form.channels.filter((k) => rows.some((r) => r.key === k && !r.disabledReason))
  const error = patientMessageError({ body: form.body, channels: sendTo })
  const show = (k) => (tried && error === k ? t(`errors.${k}`) : null)
  const send = () => {
    setTried(true)
    if (error) return
    const res = messagePatient({ recordId: record.id, body: form.body, channels: sendTo })
    if (!res) return
    notify.success(t('toast', { to: x.to(patient) }), { description: x.channels(sendTo) })
    onOpenChange?.(false)
    onSent?.(res)
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="message-patient-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title', { sex })}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {x.name(patient)} · <Ltr>{record.id}</Ltr>
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Field data-invalid={Boolean(show('body')) || undefined}>
            <FieldLabel htmlFor={`${uid}-body`}>{t('body')}</FieldLabel>
            <Textarea
              id={`${uid}-body`}
              value={form.body}
              onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
              placeholder={t('placeholder')}
              aria-invalid={Boolean(show('body')) || undefined}
              className="min-h-28"
            />
            {show('body') && <FieldError>{show('body')}</FieldError>}
          </Field>
          <ChannelChoices channels={rows} value={sendTo} onChange={(v) => setForm((f) => ({ ...f, channels: v }))} caption={t('caption', { sex })} error={show('channels')} />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button onClick={send} data-tour="dialog-confirm">{t('send')}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
