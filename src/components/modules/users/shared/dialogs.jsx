'use client'

// User dialogs (A 2:4 «Users · dialogs» 39:12029; WAVE3_MAP §7, toasts §8):
//   BlockUserDialog     Dialog 512 destructive (39:12238): reason Select + internal note + channels SMS ✓ · Email ✓ ·
//                       WhatsApp ☐ (no app: a blocked user can't sign in), hint → toast 8.1 (warning). The upcoming
//                       bookings of THIS user are cancelled with a full refund (count in the copy).
//   UnblockUserDialog   AlertDialog 440 (39:12448) → toast 8.2.
//   MessageUserDialog   Dialog 512 (39:12530): subject, message, channels SMS ✓ · WhatsApp ✓ · Email ☐ · App ✓ (never
//                       app-only) → toast 8.3 (channel words follow the ticked channels).
//   MessageGroupDialog  Dialog 512 (39:12815): group + city Selects, send on = DS Date Field (Hijri) + DS time Select,
//                       message, channels SMS ✓ · WhatsApp ☐ · Email ✓ · App ✓, reach Info Alert → toast 8.4.
//   AdjustPointsDialog  Dialog 512 (39:12999) → Confirm AlertDialog 440 (39:13107) → toast 8.5. Applies at once.
// Footers: [Outline secondary, Primary] in reading order (the DS footer puts the primary rightmost in Arabic).
// Every send / change goes through the store (src/lib/domain/users.js) before the toast.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { DEMO_TODAY } from '@/lib/dates'
import {
  BLOCK_CHANNELS,
  BLOCK_DEFAULT_CHANNELS,
  BLOCK_REASONS,
  BLOCK_REASON_TEXT,
  DRAWN_SEND,
  GROUPS,
  GROUP_CITIES,
  SEND_TIMES,
  adjustPoints,
  blockUser,
  channelsText,
  groupError,
  groupReach,
  messageError,
  messageGroup,
  messageUser,
  pointsError,
  pointsWorth,
  profileOf,
  sendAtOf,
  unblockUser,
  upcomingBookings,
} from '@/lib/domain/users'
import { useStore } from '@/lib/store/use-store'
import { notify } from '@/components/nabdi/notify'
import { DateField } from '@/components/nabdi/date-field'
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
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ChannelChoices, useUserChannels } from '@/components/portal/compositions/ops'
import { ProviderChannelRows } from '@/components/modules/providers/shared'
import { Ltr, num, useUserText } from './text'

/** The drawn samples: Block is drawn for Khalid (U-17320), Message user + Adjust points for Noura (U-20417). */
const DRAWN_BLOCK = 'U-17320'
const DRAWN_USER = 'U-20417'

/** Reset a form each time the dialog opens (render-time, no effect). */
function useOpenReset(open, init) {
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
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  return { form, setForm, set, tried, setTried }
}

/** Channel words of a toast description: «برسالة نصية وواتساب والتطبيق» / "By SMS, WhatsApp and the app". */
const via = (keys, locale) => channelsText(keys, locale)

/* ------------------------------------------------------------------ Block */

export function BlockUserDialog({ user, open, onOpenChange, onDone }) {
  const t = useTranslations('users')
  const tErr = useTranslations('common.errors')
  const x = useUserText()
  const uid = React.useId()
  const isDrawn = user?.id === DRAWN_BLOCK
  // §6g: a channel the user has no contact for is disabled with its reason (same rows as Message user).
  const contacts = React.useMemo(() => (user ? contactsOf(user) : null), [user])
  const contactRows = useUserChannels(contacts, { showContacts: false })
  const reasonOf = (k) => contactRows.find((r) => r.key === k)?.disabledReason ?? null
  const { form, set, tried, setTried } = useOpenReset(open, () => ({
    reason: isDrawn ? 'abuse' : '',
    note: isDrawn ? t('block.drawnNote') : '',
    channels: BLOCK_DEFAULT_CHANNELS.filter((k) => !reasonOf(k)),
  }))
  const upcoming = useStore((s) => (user ? upcomingBookings(s, user.id).length : 0))
  if (!user) return null
  const name = x.name(user)
  const sex = x.sex(user)
  const female = sex === 'female'
  const errors = { reason: !form.reason && t('block.errors.reason'), channels: !form.channels.length && t('block.errors.channels') }
  const show = (k) => (tried ? errors[k] || null : null)
  const options = BLOCK_REASONS.map((k) => ({ value: k, label: t(`reasons.${k}`) }))
  const channels = BLOCK_CHANNELS.map((k) => ({ key: k, label: t(`channels.${k}`), reason: reasonOf(k) }))
  const confirm = () => {
    setTried(true)
    if (Object.values(errors).some(Boolean)) return
    const res = blockUser({ userId: user.id, reason: form.reason, note: form.note.trim(), channels: BLOCK_CHANNELS.filter((k) => form.channels.includes(k) && !reasonOf(k)) })
    onOpenChange(false)
    if (!res) return notify.error(tErr('server'))
    const count = res.cancelled.length
    notify.warning(t('block.toast', { name }), { description: t(female ? 'block.toastFemale' : 'block.toastMale', { count }) })
    onDone?.(res)
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="block-user-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('block.title', { name })}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {`${t('block.lead', { sex })} ${t(female ? 'block.bookingsFemale' : 'block.bookingsMale', { count: upcoming })}`}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Field data-invalid={Boolean(show('reason')) || undefined} data-tour="block-reason">
            <FieldLabel htmlFor={`${uid}-reason`}>{t('block.reason')}</FieldLabel>
            <ResponsiveSelect id={`${uid}-reason`} value={form.reason} onValueChange={set('reason')} options={options} placeholder={t('block.reasonPlaceholder')} title={t('block.reason')} invalid={Boolean(show('reason'))} />
            {show('reason') && <FieldError>{show('reason')}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor={`${uid}-note`}>{t('block.note')}</FieldLabel>
            <Textarea id={`${uid}-note`} value={form.note} onChange={set('note')} placeholder={t('block.notePlaceholder')} className="min-h-24" />
          </Field>
          <ProviderChannelRows legend={t('block.channels', { sex })} channels={channels} value={form.channels} onChange={set('channels')} error={show('channels')} />
          <p className="type-caption text-muted-foreground">{t('block.hint')}</p>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('block.back')}</Button>
          </ResponsiveDialogClose>
          <Button variant="destructive" onClick={confirm} data-tour="dialog-confirm">
            {t('block.confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/** The block reason in both languages (seed keys). */
export const blockReasonText = (key) => BLOCK_REASON_TEXT[key] ?? null

/* ------------------------------------------------------------------ Unblock */

export function UnblockUserDialog({ user, open, onOpenChange, onDone }) {
  const t = useTranslations('users')
  const tErr = useTranslations('common.errors')
  const x = useUserText()
  if (!user) return null
  const name = x.name(user)
  const sex = x.sex(user)
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="confirm" data-testid="unblock-user-dialog" onEscapeKeyDown={() => onOpenChange(false)}>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('unblock.title', { name })}</AlertDialogTitle>
          <AlertDialogDescription>{t('unblock.body', { sex })}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('unblock.back')}</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              const res = unblockUser({ userId: user.id })
              if (!res) return notify.error(tErr('server'))
              notify.success(t('unblock.toast', { name }), { description: t('unblock.toastBody', { sex }) })
              onDone?.(res)
            }}
          >
            {t('unblock.confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/* ------------------------------------------------------------------ Message user */

/** Contacts for the shared channel block: masked mobile (WhatsApp only when the user is reachable there), email, app. */
function contactsOf(user) {
  const p = profileOf(user)
  return { mobile: user?.mobile ?? p.mobile, whatsapp: p.reach?.includes('whatsapp') ? undefined : false, email: p.email, hasApp: p.hasApp }
}

export function MessageUserDialog({ user, open, onOpenChange }) {
  const t = useTranslations('users')
  const x = useUserText()
  const uid = React.useId()
  const contacts = React.useMemo(() => (user ? contactsOf(user) : null), [user])
  const rows = useUserChannels(contacts, { showContacts: false })
  const isDrawn = user?.id === DRAWN_USER
  const { form, set, tried, setTried } = useOpenReset(open, () => ({
    subject: isDrawn ? t('message.drawn.subject') : '',
    body: isDrawn ? t('message.drawn.body') : '',
    // As drawn: SMS ✓ · WhatsApp ✓ · Email ☐ · App ✓ (only the available ones).
    channels: rows.filter((r) => !r.disabledReason && r.key !== 'email').map((r) => r.key),
  }))
  if (!user) return null
  const name = x.name(user)
  const sendTo = form.channels.filter((k) => rows.some((r) => r.key === k && !r.disabledReason))
  const error = messageError({ subject: form.subject, body: form.body, channels: sendTo })
  const show = (k) => (tried && error === k ? t(`message.errors.${k}`) : null)
  const send = () => {
    setTried(true)
    if (error) return
    messageUser({ userId: user.id, subject: form.subject.trim(), body: form.body.trim(), channels: sendTo })
    notify.success(t('message.toast', { to: x.to(user) }), { description: via(sendTo, x.locale) })
    onOpenChange(false)
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="message-user-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('message.title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {name} · <Ltr>{user.id}</Ltr>
          </ResponsiveDialogDescription>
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
          <ChannelChoices channels={rows} value={sendTo} onChange={set('channels')} error={show('channels')} />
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

/* ------------------------------------------------------------------ Message a group */

const GROUP_DEFAULT_CHANNELS = ['sms', 'email', 'app'] // as drawn: SMS ✓ · WhatsApp ☐ · Email ✓ · App ✓

export function MessageGroupDialog({ open, onOpenChange }) {
  const t = useTranslations('users')
  const x = useUserText()
  const uid = React.useId()
  const { form, set, tried, setTried } = useOpenReset(open, () => ({
    group: 'booked90',
    city: 'riyadh',
    date: DRAWN_SEND.date,
    time: DRAWN_SEND.time,
    body: t('group.drawnBody'),
    channels: GROUP_DEFAULT_CHANNELS,
  }))
  const error = groupError(form)
  const show = (k) => (tried && error === k ? t(`group.errors.${k}`) : null)
  const reach = groupReach(form.group, form.city)
  const timeLabel = (hhmm) => x.time(sendAtOf(DEMO_TODAY, hhmm))
  const groups = GROUPS.map((k) => ({ value: k, label: t(`group.groups.${k}`) }))
  const cities = [{ value: 'all', label: t('group.allCities') }, ...GROUP_CITIES.map((k) => ({ value: k, label: x.cityKey(k) }))]
  const times = SEND_TIMES.map((k) => ({ value: k, label: timeLabel(k) }))
  const send = () => {
    setTried(true)
    if (error) return
    const res = messageGroup({ group: form.group, city: form.city, date: form.date, time: form.time, body: form.body.trim(), channels: form.channels })
    if (!res) return
    notify.success(t('group.toast', { n: num(res.reach) }), { description: t('group.toastBody', { date: x.hijri(form.date, { year: false }), time: timeLabel(form.time) }) })
    onOpenChange(false)
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="message-group-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('group.title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('group.description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2" data-tour="group-audience">
            <Field>
              <FieldLabel htmlFor={`${uid}-group`}>{t('group.group')}</FieldLabel>
              <ResponsiveSelect id={`${uid}-group`} value={form.group} onValueChange={set('group')} options={groups} title={t('group.group')} />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${uid}-city`}>{t('group.city')}</FieldLabel>
              <ResponsiveSelect id={`${uid}-city`} value={form.city} onValueChange={set('city')} options={cities} title={t('group.city')} />
            </Field>
          </div>
          <Field data-invalid={Boolean(show('when')) || undefined}>
            <FieldLabel htmlFor={`${uid}-date`}>{t('group.sendOn')}</FieldLabel>
            <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-2">
              <DateField id={`${uid}-date`} value={form.date} onChange={set('date')} display="month" calendar="hijri" today={DEMO_TODAY} minDate={DEMO_TODAY} invalid={Boolean(show('when'))} className="w-full" />
              <ResponsiveSelect value={form.time} onValueChange={set('time')} options={times} title={t('group.time')} aria-label={t('group.time')} invalid={Boolean(show('when'))} />
            </div>
            <FieldDescription>{x.gregorian(form.date)}</FieldDescription>
            {show('when') && <FieldError>{show('when')}</FieldError>}
          </Field>
          <Field data-invalid={Boolean(show('body')) || undefined}>
            <FieldLabel htmlFor={`${uid}-body`}>{t('group.body')}</FieldLabel>
            <Textarea id={`${uid}-body`} value={form.body} onChange={set('body')} placeholder={t('group.bodyPlaceholder')} aria-invalid={Boolean(show('body')) || undefined} className="min-h-28" />
            {show('body') && <FieldError>{show('body')}</FieldError>}
          </Field>
          <ChannelChoices value={form.channels} onChange={set('channels')} caption={null} error={show('channels')} />
          <Alert variant="info" data-slot="group-reach">
            <AlertDescription>{t('group.reach', { n: num(reach) })}</AlertDescription>
          </Alert>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('group.cancel')}</Button>
          </ResponsiveDialogClose>
          <Button onClick={send} data-tour="dialog-confirm">{t('group.send')}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ------------------------------------------------------------------ Adjust points → Confirm */

export function AdjustPointsDialog({ user, open, onOpenChange }) {
  const t = useTranslations('users')
  const tErr = useTranslations('common.errors')
  const x = useUserText()
  const uid = React.useId()
  const isDrawn = user?.id === DRAWN_USER
  const { form, set, tried, setTried } = useOpenReset(open, () => ({
    type: 'add',
    amount: isDrawn ? '300' : '',
    reason: isDrawn ? t('points.drawnReason') : '',
  }))
  const [confirming, setConfirming] = React.useState(false)
  if (!user) return null
  const name = x.name(user)
  const sex = x.sex(user)
  const balance = user.points ?? 0
  const amount = Number(String(form.amount).replace(/[,\s]/g, ''))
  const error = pointsError({ type: form.type, amount, reason: form.reason, balance })
  const show = (k) => (tried && error === k ? t(`points.errors.${k}`, { balance: num(balance) }) : null)
  const amountError = show('amount') || show('floor')
  const after = form.type === 'add' ? balance + amount : balance - amount
  const types = ['add', 'deduct'].map((k) => ({ value: k, label: t(`points.types.${k}`) }))

  const review = () => {
    setTried(true)
    if (error) return
    setConfirming(true)
  }
  const apply = () => {
    const res = adjustPoints({ userId: user.id, type: form.type, amount, reason: form.reason })
    setConfirming(false)
    onOpenChange(false)
    if (!res) return notify.error(tErr('server'))
    const args = { n: num(amount), name, to: x.to(user), balance: num(res.balance) }
    notify.success(t(`points.toast.${form.type}`, args), { description: t('points.toastBody', args) })
  }

  return (
    <>
      <ResponsiveDialog open={open && !confirming} onOpenChange={(o) => !o && !confirming && onOpenChange(false)}>
        <ResponsiveDialogContent size="default" data-testid="adjust-points-dialog">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>{t('points.title')}</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>{t('points.description', { name, balance: num(balance) })}</ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <ResponsiveDialogBody className="flex flex-col gap-4">
            <Field>
              <FieldLabel htmlFor={`${uid}-type`}>{t('points.type')}</FieldLabel>
              <ResponsiveSelect id={`${uid}-type`} value={form.type} onValueChange={set('type')} options={types} title={t('points.type')} />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor={`${uid}-current`}>{t('points.current')}</FieldLabel>
                <Input id={`${uid}-current`} dir="ltr" value={num(balance)} disabled readOnly className="text-start rtl:text-end" />
              </Field>
              <Field data-invalid={Boolean(amountError) || undefined}>
                <FieldLabel htmlFor={`${uid}-amount`}>{t('points.amount')}</FieldLabel>
                <Input id={`${uid}-amount`} dir="ltr" inputMode="numeric" value={form.amount} onChange={set('amount')} data-tour="points-amount" aria-invalid={Boolean(amountError) || undefined} className="text-start rtl:text-end" />
                <FieldDescription data-slot="points-worth">{t('points.worth', { amount: x.money(pointsWorth(amount)) })}</FieldDescription>
                {amountError && <FieldError>{amountError}</FieldError>}
              </Field>
            </div>
            <Field data-invalid={Boolean(show('reason')) || undefined}>
              <FieldLabel htmlFor={`${uid}-reason`}>{t('points.reason')}</FieldLabel>
              <Textarea id={`${uid}-reason`} value={form.reason} onChange={set('reason')} placeholder={t('points.reasonPlaceholder')} data-tour="points-reason" aria-invalid={Boolean(show('reason')) || undefined} className="min-h-24" />
              {show('reason') && <FieldError>{show('reason')}</FieldError>}
            </Field>
            <Alert variant="info">
              <AlertDescription>{t(`points.info.${form.type}`)}</AlertDescription>
            </Alert>
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <ResponsiveDialogClose asChild>
              <Button variant="outline">{t('points.cancel')}</Button>
            </ResponsiveDialogClose>
            <Button onClick={review} data-tour="points-review">{t('points.review')}</Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
      <AlertDialog open={open && confirming} onOpenChange={(o) => !o && setConfirming(false)}>
        <AlertDialogContent size="confirm" data-testid="confirm-points-dialog" onEscapeKeyDown={() => setConfirming(false)}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('points.confirm.title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t(`points.confirm.${form.type}`, { sex, n: num(amount || 0), name, to: x.to(user), balance: num(Math.max(0, after || 0)) })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('points.confirm.back')}</AlertDialogCancel>
            <AlertDialogAction onClick={apply}>{t('points.confirm.action')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

