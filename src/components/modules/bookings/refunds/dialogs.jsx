'use client'

// Refund dialogs (B 1002:2 section 1009:6034; WAVE4_MAP §9.5–§9.7, toasts §10.5–§10.7):
//   RequestRefundDialog  Dialog 512 (1009:6912): amount (DS currency input, capped at what is left to refund) + hint ·
//                        reason Select · provider-fault Choice Row Switch · Info alert with the ladder note that follows
//                        the amount (≤ 500 approved at once · ≤ 2,000 to finance · above to the finance manager) →
//                        toast 10.5 (the real new RF id, not Figma's RF-0915). Opened from OR-11846 and NB-T-2304 too:
//                        props { open, onOpenChange, bookingId, ticketId?, onDone? }.
//   ApproveRefundDialog  AlertDialog 440 (1009:7066) → toast 10.6.
//   DeclineRefundDialog  Dialog 512, destructive (1009:7148): reason Select + note to support (both required) → toast 10.7.
// Footers: [Outline secondary, Primary] in reading order (the DS footer puts the primary rightmost in Arabic).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useStore } from '@/lib/store/use-store'
import { useAccess } from '@/lib/domain/session'
import {
  DECLINE_REASONS,
  REQUEST_REASONS,
  adminById,
  amountError,
  approveRefund,
  declineErrors,
  declineRefund,
  openSettlement,
  providerNameOf,
  refundableLeft,
  refundedSoFar,
  requestOutcome,
  requestRefund,
  settlementOf,
  userOf,
} from '@/lib/domain/refund-flow'
import { notify } from '@/components/nabdi/notify'
import { CurrencyInput } from '@/components/nabdi/currency-input'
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
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { RoleBlocked } from '@/components/portal/compositions/flow'
import { Ltr, useRefundText } from './text'

/** The drawn samples: Request refund on OR-11846 (62 ر.س · «صنف ما وصل»), Decline on RF-0912. */
const DRAWN_REQUEST = { bookingId: 'OR-11846', amount: '62', reason: 'itemMissing' }
const DRAWN_DECLINE = 'RF-0912'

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
  return { form, set, tried, setTried }
}

/** Typed amount → Latin digits + one dot, 2 decimals at most. */
const ARABIC_DIGITS = /[٠-٩]/g
function cleanAmount(raw) {
  const latin = String(raw ?? '').replace(ARABIC_DIGITS, (d) => String(d.charCodeAt(0) - 0x0660))
  const s = latin.replace(/[^\d.]/g, '')
  const [int, ...rest] = s.split('.')
  return rest.length ? `${int}.${rest.join('').slice(0, 2)}` : int
}
/** «62.5» → 6250 halalas; '' → NaN. */
const toHalalas = (s) => (String(s).trim() === '' ? NaN : Math.round(Number(s) * 100))

const LEVEL_KEY = (level) => (level >= 3 ? 'manager' : level === 2 ? 'finance' : 'support')

/** Who may request a refund: roles.js 'refund.request' → { allowed, reason } (reason = the role tooltip bookings.deny.refund). */
export function useRefundRequestAccess() {
  const t = useTranslations('bookings.deny')
  const { can } = useAccess()
  const allowed = can('refund.request')
  return { allowed, reason: allowed ? null : t('refund') }
}

/* ------------------------------------------------------------------ Request refund */

export function RequestRefundDialog({ open, onOpenChange, bookingId, ticketId = null, onDone }) {
  const t = useTranslations('bookings.refunds.request')
  const te = useTranslations('bookings.refunds')
  const x = useRefundText()
  const uid = React.useId()
  const access = useRefundRequestAccess()
  const booking = useStore((s) => (s.data.bookings ?? []).find((b) => b.id === bookingId) ?? null)
  const user = useStore((s) => (booking ? ((s.data.users ?? []).find((u) => u.id === booking.userId) ?? null) : null))
  const max = useStore((s) => refundableLeft(s, bookingId))
  const refunded = useStore((s) => refundedSoFar(s, bookingId))
  const settlement = useStore(openSettlement)
  const providerName = useStore((s) => (booking ? providerNameOf(s, booking) : null))
  const admins = useStore((s) => s.data.admins)
  const { form, set, tried, setTried } = useOpenReset(open, () => {
    const drawn = bookingId === DRAWN_REQUEST.bookingId && toHalalas(DRAWN_REQUEST.amount) <= max
    return { amount: drawn ? DRAWN_REQUEST.amount : '', reason: drawn ? DRAWN_REQUEST.reason : '', fault: true }
  })
  if (!booking) return null

  const amount = toHalalas(form.amount)
  // Same rules as requestErrors() in the domain (which runs again on submit, against the store).
  const errors = {}
  const amountProblem = amountError(amount, max)
  if (amountProblem) errors.amount = amountProblem
  if (!REQUEST_REASONS.includes(form.reason)) errors.reason = true
  const outcome = Number.isFinite(amount) && amount > 0 ? requestOutcome({ data: { admins } }, amount) : null
  const levelKey = outcome ? LEVEL_KEY(outcome.level) : 'support'
  const name = x.first(user?.name) || x.pick(user?.name)
  const provider = x.pick(providerName)
  const amountMsg = tried && errors.amount ? t(`errors.${errors.amount}`, { amount: x.money(max) }) : null
  const reasonMsg = tried && errors.reason ? t('errors.reason') : null
  const none = max <= 0
  const reasons = REQUEST_REASONS.map((k) => ({ value: k, label: t(`reasons.${k}`) }))

  const submit = () => {
    setTried(true)
    if (Object.keys(errors).length || !access.allowed) return
    const res = requestRefund({ bookingId, ticketId, amount, reason: form.reason, providerFault: form.fault })
    if (!res) return notify.error(te('error'))
    onOpenChange(false)
    const rec = res.refund
    const charged = rec.chargedTo === 'provider' ? x.pick(rec.providerName) : x.pick({ ar: 'نبضي', en: 'Nabdi' })
    if (res.status === 'approved') {
      notify.success(t('toast.support', { amount: x.money(amount) }), { description: t('toast.supportBody', { id: res.id, provider: charged }) })
    } else {
      const approver = adminById({ data: { admins } }, rec.detail?.approverId)
      notify.info(t(`toast.${LEVEL_KEY(res.level)}`), { description: t('toast.waitingBody', { id: res.id, amount: x.money(amount), approver: x.pick(approver?.name) }) })
    }
    onDone?.(res)
  }

  const primary = (
    <Button onClick={submit} disabled={none || undefined} data-testid="request-refund-submit" data-tour="dialog-confirm">
      {t(`submit.${levelKey}`)}
    </Button>
  )

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="request-refund-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            <Ltr>{booking.id}</Ltr>
            {` · ${t(`kinds.${booking.kind === 'pharmacy' || booking.kind === 'homeVisit' ? booking.kind : 'booking'}`)} · ${x.money(booking.amount)}`}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field data-invalid={Boolean(amountMsg) || undefined}>
              <FieldLabel htmlFor={`${uid}-amount`}>{t('amount')}</FieldLabel>
              <CurrencyInput
                id={`${uid}-amount`}
                value={form.amount}
                onChange={(e) => set('amount')(cleanAmount(e.target.value))}
                disabled={none}
                aria-invalid={Boolean(amountMsg) || undefined}
                aria-describedby={`${uid}-amount-hint`}
                data-tour="refund-amount"
              />
              <FieldDescription id={`${uid}-amount-hint`}>
                {refunded > 0 ? t('maxRefunded', { amount: x.money(max), refunded: x.money(refunded) }) : t('max', { amount: x.money(max) })}
              </FieldDescription>
              {amountMsg && <FieldError>{amountMsg}</FieldError>}
            </Field>
            <Field data-invalid={Boolean(reasonMsg) || undefined}>
              <FieldLabel htmlFor={`${uid}-reason`}>{t('reason')}</FieldLabel>
              <ResponsiveSelect id={`${uid}-reason`} value={form.reason} onValueChange={set('reason')} options={reasons} placeholder={t('reasonPlaceholder')} title={t('reason')} invalid={Boolean(reasonMsg)} disabled={none} />
              {reasonMsg && <FieldError>{reasonMsg}</FieldError>}
            </Field>
          </div>
          <ChoiceRow
            control="switch"
            label={t('faultLabel')}
            description={
              !form.fault
                ? t('faultOff')
                : settlement
                  ? t('faultOn', { provider, day: x.weekday(settlement.transferOn) })
                  : t('faultOnNoSettlement', { provider })
            }
            checked={form.fault}
            onCheckedChange={(v) => set('fault')(Boolean(v))}
            disabled={none || !booking.providerId}
          />
          {none ? (
            <Alert variant="info" data-testid="refund-none">
              <AlertDescription>{t('none')}</AlertDescription>
            </Alert>
          ) : (
            outcome && (
              <Alert variant="info" data-testid="refund-ladder-note" data-level={outcome.level}>
                <AlertDescription>{t(`ladder.${levelKey}`, { name })}</AlertDescription>
              </Alert>
            )
          )}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('cancel')}</Button>
          </ResponsiveDialogClose>
          {access.allowed ? (
            primary
          ) : (
            <RoleBlocked reason={access.reason} label={t(`submit.${levelKey}`)}>
              <Button disabled tabIndex={-1} aria-hidden="true">
                {t(`submit.${levelKey}`)}
              </Button>
            </RoleBlocked>
          )}
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ------------------------------------------------------------------ Approve */

export function ApproveRefundDialog({ refund, open, onOpenChange, onDone }) {
  const t = useTranslations('bookings.refunds.approve')
  const te = useTranslations('bookings.refunds')
  const x = useRefundText()
  const user = useStore((s) => (refund ? userOf(s, refund) : null))
  const settlement = useStore((s) => (refund ? settlementOf(s, refund) : null))
  if (!refund) return null
  const amount = x.money(refund.amount)
  const provider = refund.chargedTo === 'provider' && settlement
  const body = provider
    ? t('bodyProvider', { name: x.pick(user?.name), provider: x.pick(refund.providerName), day: x.weekday(settlement.transferOn) })
    : t('bodyNabdi', { name: x.pick(user?.name) })
  const confirm = () => {
    const res = approveRefund({ refundId: refund.id })
    if (!res) return notify.error(te('error'))
    const short = x.pick(refund.detail?.providerShort ?? refund.providerName)
    notify.success(t('toast', { amount }), { description: provider ? t('toastProvider', { provider: short, day: x.day(settlement.transferOn) }) : t('toastNabdi') })
    onDone?.(res)
  }
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="confirm" data-testid="approve-refund-dialog" onEscapeKeyDown={() => onOpenChange(false)}>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('title', { amount })}</AlertDialogTitle>
          <AlertDialogDescription>{body}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('back')}</AlertDialogCancel>
          <AlertDialogAction onClick={confirm}>{t('confirm')}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/* ------------------------------------------------------------------ Decline */

export function DeclineRefundDialog({ refund, open, onOpenChange, onDone }) {
  const t = useTranslations('bookings.refunds.decline')
  const te = useTranslations('bookings.refunds')
  const x = useRefundText()
  const uid = React.useId()
  const user = useStore((s) => (refund ? userOf(s, refund) : null))
  const requester = useStore((s) => (refund ? adminById(s, refund.requestedBy) : null))
  const drawn = refund?.id === DRAWN_DECLINE
  const { form, set, tried, setTried } = useOpenReset(open, () => ({ reason: drawn ? 'visitCompleted' : '', note: drawn ? t('drawnNote') : '' }))
  if (!refund) return null
  const errors = declineErrors(form)
  const show = (k) => (tried && errors[k] ? t(`errors.${k}`) : null)
  const patient = x.first(user?.name) || x.pick(user?.name)
  const requesterName = x.pick(requester?.name)
  const sex = x.adminSex(requester)
  const reasons = DECLINE_REASONS.map((k) => ({ value: k, label: t(`reasons.${k}`) }))
  const confirm = () => {
    setTried(true)
    if (Object.keys(errors).length) return
    const res = declineRefund({ refundId: refund.id, reason: form.reason, note: form.note })
    onOpenChange(false)
    if (!res) return notify.error(te('error'))
    notify.info(t('toast'), { description: requester ? t('toastBody', { requester: requesterName, sex, patient }) : undefined })
    onDone?.(res)
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="decline-refund-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            <Ltr>{refund.id}</Ltr>
            {` · ${x.money(refund.amount)} · ${x.pick(user?.name)}`}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Field data-invalid={Boolean(show('reason')) || undefined}>
            <FieldLabel htmlFor={`${uid}-reason`}>{t('reason')}</FieldLabel>
            <ResponsiveSelect id={`${uid}-reason`} value={form.reason} onValueChange={set('reason')} options={reasons} placeholder={t('reasonPlaceholder')} title={t('reason')} invalid={Boolean(show('reason'))} />
            {show('reason') && <FieldError>{show('reason')}</FieldError>}
          </Field>
          <Field data-invalid={Boolean(show('note')) || undefined}>
            <FieldLabel htmlFor={`${uid}-note`}>{t('note')}</FieldLabel>
            <Textarea id={`${uid}-note`} value={form.note} onChange={set('note')} placeholder={t('notePlaceholder')} aria-invalid={Boolean(show('note')) || undefined} className="min-h-24" />
            {show('note') && <FieldError>{show('note')}</FieldError>}
          </Field>
          {requester && <p className="type-caption text-muted-foreground">{t(refund.ticketId ? 'hint' : 'hintNoTicket', { requester: requesterName, sex, patient })}</p>}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('back')}</Button>
          </ResponsiveDialogClose>
          <Button variant="destructive" onClick={confirm}>
            {t('confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
