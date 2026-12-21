'use client'

// Ticket dialogs (B «Bookings & orders · dialogs» 1009:6034; WAVE4_MAP §9.1–9.4, toasts §10):
//   NewTicketDialog   Dialog 512 (1009:6243): user · booking or order · class + response time · owner · description →
//                     toast 10.1 with the NEXT FREE id (Figma's NB-T-2318 is taken). The user isn't messaged.
//                     Exported for the lists builder: open, onOpenChange, prefill { userId, bookingId }, onDone(res).
//   ReassignDialog    Dialog 512 (1009:6522): current owner (disabled Input) · new owner (active support / operations
//                     admins, default the support lead) · note · hint «وقت الرد ما يتغيّر: باقي 3 ساعات.» → toast 10.2.
//   EscalateDialog    Dialog 512 (1009:6643): to (support lead, then the super admin) · reason · note · hint → toast 10.3
//                     (warning).
//   ResolveDialog     Dialog 512 (1009:6760): resolution · message to the user · «أرسلها عبر» SMS ✓ WhatsApp ✓ Email ☐
//                     App ✓ (never app-only; a channel without a contact is disabled with its reason) · hint → toast 10.4.
//                     A provider-opened ticket (NB-T-2310): «رسالة للمزود», rows «بوابة المزود» · email · SMS from the
//                     provider record, and no satisfaction-question line.
// Footers: Outline «إلغاء» + Primary (the DS footer puts the primary rightmost in Arabic, last in English).
// Every change goes through the store (src/lib/domain/tickets.js) before the toast. Drawn copy prefills NB-T-2304 only.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useStore } from '@/lib/store/use-store'
import { userRecords } from '@/lib/domain/users'
import {
  DEFAULT_SLA,
  ESCALATE_REASONS,
  ESCALATE_REASON_TEXT,
  RESOLUTIONS,
  RESOLUTION_TEXT,
  SLA_OPTIONS,
  TICKET_CATEGORIES,
  defaultReassignTarget,
  escalateTicket,
  escalationTargets,
  minutesLeft,
  newTicket,
  newTicketError,
  ownerOptions,
  reassignTargets,
  reassignTicket,
  resolveError,
  resolveTicket,
  ticketOwnerId,
} from '@/lib/domain/tickets'
import { notify } from '@/components/nabdi/notify'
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
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ChannelChoices } from '@/components/portal/compositions/ops'
import { Ltr, useTicketText } from './text'
import { useOpener, useOpenerChannels } from './parts'

const LRE = '‪'
const PDF = '‬'
const DRAWN = 'NB-T-2304'
const DRAWN_NEW = { userId: 'U-20417', bookingId: 'OR-11846' }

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

/** Dialog chrome shared by the 4 dialogs. */
function TicketDialog({ open, onOpenChange, title, description, testId, cancel, submit, onSubmit, children }) {
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid={testId}>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{description}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">{children}</ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{cancel}</Button>
          </ResponsiveDialogClose>
          <Button onClick={onSubmit} data-tour="dialog-confirm">{submit}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/** «‏NB-T-2304 · طلب صيدلية وصل ناقص». */
function TicketLine({ ticket, tail }) {
  return (
    <>
      <Ltr>{ticket.id}</Ltr> · {tail}
    </>
  )
}

/** Labelled DS Select with its error. */
function SelectField({ id, label, hint, value, onChange, options, placeholder, error }) {
  return (
    <Field data-invalid={Boolean(error) || undefined} className="min-w-0 flex-1">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <ResponsiveSelect id={id} value={value} onValueChange={onChange} options={options} placeholder={placeholder} title={label} invalid={Boolean(error)} />
      {hint && !error && <FieldDescription>{hint}</FieldDescription>}
      {error && <FieldError>{error}</FieldError>}
    </Field>
  )
}

const personOption = (x) => (a) => ({ value: a.id, label: x.person(a) })

/* ------------------------------------------------------------------ New ticket */

/** Class Noof would suggest for a linked record: a late / shipping order → Shipping, else Provider. */
function suggestedCategory(rec) {
  if (!rec) return ''
  if (rec.kind === 'pharmacy' && (rec.status === 'late' || rec.status === 'shipping')) return 'shipping'
  return 'provider'
}

export function NewTicketDialog({ open, onOpenChange, prefill, onDone }) {
  const t = useTranslations('bookings.tickets.new')
  const tb = useTranslations('bookings')
  const tErr = useTranslations('common.errors')
  const x = useTicketText()
  const uid = React.useId()
  const users = useStore((s) => s.data.users)
  const bookings = useStore((s) => s.data.bookings)
  const owners = useStore(ownerOptions, (a, b) => a.length === b.length && a.every((v, i) => v === b[i]))
  const defaultOwner = (category) => (owners.find((a) => a.role === (category === 'shipping' ? 'operations' : 'support')) ?? owners[0])?.id ?? ''
  const recordOf = (id) => (bookings ?? []).find((b) => b.id === id) ?? null
  const { form, setForm, set, tried, setTried } = useOpenReset(open, () => {
    const userId = prefill?.userId ?? ''
    const bookingId = prefill?.bookingId ?? ''
    const category = suggestedCategory(recordOf(bookingId))
    const drawn = userId === DRAWN_NEW.userId && bookingId === DRAWN_NEW.bookingId
    return { userId, bookingId: bookingId || 'none', category, slaHours: String(DEFAULT_SLA), ownerId: defaultOwner(category), ownerTouched: false, description: drawn ? t('drawn') : '' }
  })
  const records = React.useMemo(() => (form.userId ? userRecords({ data: { bookings } }, form.userId) : []), [bookings, form.userId])
  const args = { ...form, bookingId: form.bookingId === 'none' ? null : form.bookingId, slaHours: Number(form.slaHours) }
  const error = newTicketError(args)
  const show = (k) => (tried && error === k ? t(`errors.${k}`) : null)
  const kindLabel = (rec) => tb(`tickets.linked.kind.${rec.kind ?? 'booking'}`)
  const userOptions = (users ?? []).filter((u) => u.status !== 'blocked').map((u) => ({ value: u.id, label: `${x.name(u)} · ${LRE}${u.id}${PDF}` }))
  const recordOptions = [{ value: 'none', label: t('recordNone') }, ...records.map((r) => ({ value: r.id, label: `${LRE}${r.id}${PDF} · ${kindLabel(r)}` }))]
  const categoryOptions = TICKET_CATEGORIES.map((k) => ({ value: k, label: tb(`ticketClass.${k}`) }))
  const slaOptions = SLA_OPTIONS.map((n) => ({ value: String(n), label: tb('tickets.response.hours', { n }) }))
  const ownerOpts = owners.map(personOption(x))
  const pickUser = (userId) => setForm((f) => ({ ...f, userId, bookingId: 'none' }))
  const pickRecord = (bookingId) =>
    setForm((f) => {
      const category = f.category || suggestedCategory(recordOf(bookingId))
      return { ...f, bookingId, category, ownerId: f.ownerTouched ? f.ownerId : defaultOwner(category) }
    })
  const pickCategory = (category) => setForm((f) => ({ ...f, category, ownerId: f.ownerTouched ? f.ownerId : defaultOwner(category) }))
  const submit = () => {
    setTried(true)
    if (error) return
    const res = newTicket(args)
    if (!res) return notify.error(tErr('server'))
    const owner = owners.find((a) => a.id === res.ownerId)
    notify.success(t('toast', { id: res.id }), { description: t('toastBody', { sex: x.adminSex(owner?.id), owner: x.name(owner), n: res.slaHours }) })
    onOpenChange(false)
    onDone?.(res)
  }
  return (
    <TicketDialog open={open} onOpenChange={onOpenChange} title={t('title')} description={t('lead')} testId="new-ticket-dialog" cancel={t('cancel')} submit={t('submit')} onSubmit={submit}>
      <SelectField id={`${uid}-user`} label={t('user')} value={form.userId} onChange={pickUser} options={userOptions} placeholder={t('userPlaceholder')} error={show('user')} />
      <SelectField id={`${uid}-record`} label={t('record')} value={form.bookingId} onChange={pickRecord} options={recordOptions} />
      <div className="flex gap-4 max-sm:flex-col">
        <SelectField id={`${uid}-category`} label={t('category')} hint={t('categoryHint')} value={form.category} onChange={pickCategory} options={categoryOptions} placeholder={t('category')} error={show('category')} />
        <SelectField id={`${uid}-sla`} label={t('sla')} value={form.slaHours} onChange={set('slaHours')} options={slaOptions} error={show('sla')} />
      </div>
      <SelectField
        id={`${uid}-owner`}
        label={t('owner')}
        value={form.ownerId}
        onChange={(v) => setForm((f) => ({ ...f, ownerId: v, ownerTouched: true }))}
        options={ownerOpts}
        error={show('owner')}
      />
      <Field data-invalid={Boolean(show('description')) || undefined}>
        <FieldLabel htmlFor={`${uid}-desc`}>{t('details')}</FieldLabel>
        <Textarea id={`${uid}-desc`} value={form.description} onChange={set('description')} placeholder={t('detailsPlaceholder')} aria-invalid={Boolean(show('description')) || undefined} className="min-h-24" />
        {show('description') && <FieldError>{show('description')}</FieldError>}
      </Field>
    </TicketDialog>
  )
}

/* ------------------------------------------------------------------ Reassign */

export function ReassignDialog({ ticket, open, onOpenChange }) {
  const t = useTranslations('bookings.tickets.reassign')
  const tErr = useTranslations('common.errors')
  const x = useTicketText()
  const uid = React.useId()
  const admins = useStore((s) => s.data.admins)
  const targets = useStore((s) => reassignTargets(s, ticket), (a, b) => a.length === b.length && a.every((v, i) => v === b[i]))
  const fallback = useStore((s) => defaultReassignTarget(s, ticket))
  const { form, set, tried, setTried } = useOpenReset(open, () => ({ toId: fallback?.id ?? '', note: ticket.id === DRAWN ? t('drawn') : '' }))
  const current = (admins ?? []).find((a) => a.id === ticketOwnerId(ticket))
  const ml = minutesLeft(ticket.dueAt)
  const error = !targets.some((a) => a.id === form.toId) ? t('errors.to') : null
  const submit = () => {
    setTried(true)
    if (error) return
    const res = reassignTicket({ ticketId: ticket.id, toId: form.toId, note: form.note })
    onOpenChange(false)
    if (!res) return notify.error(tErr('server'))
    const to = (admins ?? []).find((a) => a.id === res.to)
    notify.success(t('toast', { name: x.name(to) }), { description: t('toastBody', { sex: x.adminSex(to?.id) }) })
  }
  return (
    <TicketDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('title')}
      description={<TicketLine ticket={ticket} tail={x.pick(ticket.subject)} />}
      testId="reassign-ticket-dialog"
      cancel={t('cancel')}
      submit={t('submit')}
      onSubmit={submit}
    >
      <Field>
        <FieldLabel htmlFor={`${uid}-current`}>{t('current', { sex: x.adminSex(current?.id) })}</FieldLabel>
        <Input id={`${uid}-current`} value={x.person(current)} disabled readOnly />
      </Field>
      <SelectField id={`${uid}-to`} label={t('to')} value={form.toId} onChange={set('toId')} options={targets.map(personOption(x))} placeholder={t('toPlaceholder')} error={tried ? error : null} />
      <Field>
        <FieldLabel htmlFor={`${uid}-note`}>{t('note')}</FieldLabel>
        <Textarea id={`${uid}-note`} value={form.note} onChange={set('note')} placeholder={t('notePlaceholder')} className="min-h-24" />
      </Field>
      <p className="type-caption text-muted-foreground">{t('hint', { left: ml == null ? '—' : x.sla(ml) })}</p>
    </TicketDialog>
  )
}

/* ------------------------------------------------------------------ Escalate */

export function EscalateDialog({ ticket, open, onOpenChange }) {
  const t = useTranslations('bookings.tickets.escalate')
  const tErr = useTranslations('common.errors')
  const x = useTicketText()
  const uid = React.useId()
  const admins = useStore((s) => s.data.admins)
  const targets = useStore((s) => escalationTargets(s, ticket), (a, b) => a.length === b.length && a.every((v, i) => v === b[i]))
  const drawn = ticket.id === DRAWN
  const { form, set, tried, setTried } = useOpenReset(open, () => ({ toId: targets[0]?.id ?? '', reason: drawn ? 'refundDecision' : '', note: drawn ? t('drawn') : '' }))
  const from = (admins ?? []).find((a) => a.id === ticketOwnerId(ticket))
  const to = (admins ?? []).find((a) => a.id === form.toId)
  const error = !form.reason ? t('errors.reason') : null
  const submit = () => {
    setTried(true)
    if (error) return
    const res = escalateTicket({ ticketId: ticket.id, toId: form.toId, reason: form.reason, note: form.note })
    onOpenChange(false)
    if (!res) return notify.error(tErr('server'))
    notify.warning(t('toast', { to: x.to(x.name(to)) }), { description: t('toastBody', { sex: x.adminSex(to?.id) }) })
  }
  const reasons = ESCALATE_REASONS.map((k) => ({ value: k, label: x.pick(ESCALATE_REASON_TEXT[k]) }))
  return (
    <TicketDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('title')}
      description={<TicketLine ticket={ticket} tail={x.pick(ticket.subject)} />}
      testId="escalate-ticket-dialog"
      cancel={t('cancel')}
      submit={t('submit')}
      onSubmit={submit}
    >
      <SelectField id={`${uid}-to`} label={t('to')} value={form.toId} onChange={set('toId')} options={targets.map(personOption(x))} />
      <SelectField id={`${uid}-reason`} label={t('reason')} value={form.reason} onChange={set('reason')} options={reasons} placeholder={t('reasonPlaceholder')} error={tried ? error : null} />
      <Field>
        <FieldLabel htmlFor={`${uid}-note`}>{t('note')}</FieldLabel>
        <Textarea id={`${uid}-note`} value={form.note} onChange={set('note')} placeholder={t('notePlaceholder')} className="min-h-24" />
      </Field>
      <p className="type-caption text-muted-foreground">{t('hint', { sex: x.adminSex(to?.id), from: x.name(from) })}</p>
    </TicketDialog>
  )
}

/* ------------------------------------------------------------------ Resolve */

export function ResolveDialog({ ticket, open, onOpenChange }) {
  const t = useTranslations('bookings.tickets.resolve')
  const tSend = useTranslations('portal.ops.send')
  const tErr = useTranslations('common.errors')
  const x = useTicketText()
  const uid = React.useId()
  const opener = useOpener(ticket)
  const { rows, defaults, keepOneReason } = useOpenerChannels(ticket)
  const isProvider = opener.kind === 'provider'
  const drawn = ticket.id === DRAWN
  const first = opener.kind === 'user' ? x.pick(opener.name).split(' ')[0] : x.pick(opener.name)
  const { form, set, tried, setTried } = useOpenReset(open, () => ({
    resolution: drawn ? 'itemRefunded' : '',
    message: drawn ? t('drawn') : t(isProvider ? 'messageStartProvider' : 'messageStart', { name: first }),
    channels: defaults,
  }))
  const sendTo = form.channels.filter((k) => rows.some((r) => r.key === k && !r.disabledReason))
  const error = resolveError({ resolution: form.resolution, message: form.message, channels: sendTo })
  const show = (k) => (tried && error === k ? (k === 'channels' ? tSend('noTextChannel') : t(`errors.${k}`)) : null)
  const submit = () => {
    setTried(true)
    if (error) return
    const res = resolveTicket({ ticketId: ticket.id, resolution: form.resolution, message: form.message, channels: sendTo })
    onOpenChange(false)
    if (!res) return notify.error(tErr('server'))
    notify.success(t('toast', { name: first }), { description: x.channels(res.channels) })
  }
  const options = RESOLUTIONS.map((k) => ({ value: k, label: x.pick(RESOLUTION_TEXT[k]) }))
  return (
    <TicketDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('title')}
      description={<TicketLine ticket={ticket} tail={x.pick(opener.name)} />}
      testId="resolve-ticket-dialog"
      cancel={t('cancel')}
      submit={isProvider ? t('submitProvider') : t('submit', { sex: opener.sex })}
      onSubmit={submit}
    >
      <SelectField id={`${uid}-resolution`} label={t('resolution')} value={form.resolution} onChange={set('resolution')} options={options} placeholder={t('resolutionPlaceholder')} error={show('resolution')} />
      <Field data-invalid={Boolean(show('message')) || undefined}>
        <FieldLabel htmlFor={`${uid}-message`}>{isProvider ? t('messageProvider') : t('message', { sex: opener.sex })}</FieldLabel>
        <Textarea id={`${uid}-message`} value={form.message} onChange={set('message')} aria-invalid={Boolean(show('message')) || undefined} className="min-h-28" />
        {show('message') && <FieldError>{show('message')}</FieldError>}
      </Field>
      <ChannelChoices channels={rows} value={sendTo} onChange={set('channels')} keepOneReason={keepOneReason} caption={isProvider ? null : t('hint', { sex: opener.sex })} error={show('channels')} />
    </TicketDialog>
  )
}
