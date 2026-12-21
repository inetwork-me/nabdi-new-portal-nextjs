'use client'

// Refund `/bookings/refunds/[id]` (B 1002:2 RF-0912: finance view 1008:4583 / EN 1014:16436 · support view 1008:5045 /
// EN 1014:17166 · 768 1008:5534 / EN 1014:17921; WAVE4_MAP §7). Every refund opens this layout with its own ladder state.
// Page top (no tabs): Outline «ارفض» (close-circle, the `export` slot = "Tab end", WAVE4_MAP §7.1) + Primary «وافق على
// الاسترداد» (tick-circle); below 1024 a round primary + ⋯ (Decline). A role that can't decide sees both disabled with
// the tooltip: a ladder role below the level gets the amount reason («توافق عليه المالية: المبلغ فوق 500 ر.س») and the
// Info alert under the header (support view); a role off the ladder (auditor…) gets the role reason and no alert.
// Decided refunds: an Outline «افتح التسوية» instead. The provider-fault switch confirms first (AlertDialog) and writes
// an audit entry (brief §7 rule 11).
// Layout 1440: Main (header · alert · ladder · details · who pays) + Side 360 (patient · activity); one column below 1024
// in the 768 order. Column heights are not equal (stacks, WAVE4_MAP §12 #17).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { usePathname } from '@/i18n/navigation'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { useAccess } from '@/lib/domain/session'
import { recordHref } from '@/lib/domain/record-href'
import { REFUND_LEVELS, SUPPORT_CEILING, FINANCE_CEILING } from '@/lib/domain/refunds'
import {
  REFUND_TONE,
  adminById,
  approversOf,
  bookingOf,
  canDecide,
  denyKey,
  isPending,
  ladderState,
  openSettlement,
  providerNameOf,
  refundById,
  refundOf,
  refundTitle,
  refundTrail,
  setProviderFault,
  settlementOf,
  statusKey,
  userOf,
} from '@/lib/domain/refund-flow'
import { notify } from '@/components/nabdi/notify'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { Alert, AlertDescription } from '@/components/ui/alert'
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
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { ActionsRow } from '@/components/portal/page-top'
import { FLOW_CARD, FlowCardHead, InfoCard, InfoRows, RecordHeaderCard, RefundLadderCard } from '@/components/portal/compositions/flow'
import { ActivityTimelineCard } from '@/components/portal/compositions/ops'
import { matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { ApproveRefundDialog, DeclineRefundDialog } from './dialogs'
import { RowLink, useRefundText } from './text'

/** Waits one short beat on a `_` URL so <RestorePath> can put the real id back before we say Not found. */
function useSettled(waiting, pathname) {
  const [waited, setWaited] = React.useState(null)
  React.useEffect(() => {
    if (!waiting) return
    const id = setTimeout(() => setWaited(pathname), 300)
    return () => clearTimeout(id)
  }, [waiting, pathname])
  return !waiting || waited === pathname
}

export function RefundPage() {
  const tc = useTranslations('common')
  const tp = useTranslations('pages.bookings')
  const pathname = usePathname()
  const hydrated = useHydrated()
  const [id] = matchDetail('refund', pathname) ?? []
  const refund = useStore((s) => (id ? refundById(s, id) : null))
  const settled = useSettled(id === PLACEHOLDER, pathname)
  const crumbs = [{ label: tc('home'), href: '/' }, { label: tp('title'), href: '/bookings' }, { label: refund?.id ?? id ?? '' }]

  let body
  if (!hydrated || !settled) body = <LoadingCard />
  else if (!refund) body = <RecordNotFound id={id} back="/bookings" />
  else body = <RefundView refund={refund} />

  return (
    <div data-slot="refund-page" data-refund={refund?.id} data-status={refund?.status} className="flex flex-col gap-6">
      <PageCrumbs items={crumbs} />
      {body}
    </div>
  )
}

function RefundView({ refund }) {
  const t = useTranslations('bookings.refunds')
  const td = useTranslations('data.status.refunds')
  const x = useRefundText()
  const { role, denyFor } = useAccess()
  const [dialog, setDialog] = React.useState(null) // approve | decline
  const user = useStore((s) => userOf(s, refund))
  const requester = useStore((s) => adminById(s, refund.requestedBy))
  const pending = isPending(refund)
  const deny = denyKey(role, refund)
  // Amount-ladder reasons stay the module's; a role off the ladder reads the shared who-can sentence (WAVE10_REVIEW m4).
  const reason = deny === 'role' ? denyFor(approversOf(refund), 'refund.approve') : deny ? t(`deny.${deny}`) : undefined
  const settlement = useStore((s) => settlementOf(s, refund))
  const title = useStore((s) => refundTitle(s, refund))

  const actions = pending
    ? {
        export: { label: t('actions.decline'), icon: 'close-circle', onClick: () => setDialog('decline'), disabledReason: reason },
        primary: { label: t('actions.approve'), icon: 'tick-circle', onClick: () => setDialog('approve'), disabledReason: reason },
      }
    : settlement && refund.status !== 'declined'
      ? { secondary: { label: t('actions.openSettlement'), icon: 'wallet-money', href: `/finance/settlements/${encodeURIComponent(settlement.id)}` } }
      : null

  const key = statusKey(refund)
  const name = x.pick(user?.name) || refund.userId
  const meta = requester
    ? t('header.requested', { name, sex: x.adminSex(requester), by: x.pick(requester.name), when: x.when(refund.requestedAt) })
    : t('header.auto', { name, when: x.when(refund.requestedAt) })
  const close = (o) => !o && setDialog(null)

  return (
    <>
      {actions && <ActionsRow actions={actions} />}
      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <RecordHeaderCard
            data-testid="refund-header"
            icon="money"
            title={x.pick(title)}
            meta={meta}
            badge={key ? { label: td(key), variant: REFUND_TONE[key] ?? 'secondary' } : null}
          />
          {deny && deny !== 'role' && (
            <Alert variant="info" data-testid="refund-role-alert">
              <AlertDescription>{t(`alert.${deny}`)}</AlertDescription>
            </Alert>
          )}
          {refund.status === 'declined' && refund.settlementRelease && (
            <Alert variant="info" data-testid="refund-declined-alert">
              <AlertDescription>{t('alert.declined')}</AlertDescription>
            </Alert>
          )}
          <Ladder refund={refund} />
          <Details refund={refund} />
          <WhoPays refund={refund} role={role} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <PatientCard refund={refund} user={user} />
          <Activity refund={refund} user={user} />
        </div>
      </div>
      <ApproveRefundDialog refund={refund} open={dialog === 'approve'} onOpenChange={close} />
      <DeclineRefundDialog refund={refund} open={dialog === 'decline'} onOpenChange={close} />
    </>
  )
}

/* ------------------------------------------------------------------ ladder */

const CEILING = { support: SUPPORT_CEILING, finance: FINANCE_CEILING, financeManager: FINANCE_CEILING }

function Ladder({ refund }) {
  const t = useTranslations('bookings.refunds.ladder')
  const x = useRefundText()
  const { current, here } = ladderState(refund)
  const rows = REFUND_LEVELS.map((k, i) => {
    const value = k === 'auto' ? t('values.auto') : t(`values.${k}`, { amount: x.money(CEILING[k]) })
    return { key: k, label: t(`rows.${k}`), value: here === i ? t('here', { value }) : value }
  })
  return <RefundLadderCard data-testid="refund-ladder-card" data-tour="refund-ladder" level={current} rows={rows} compactLabels />
}

/* ------------------------------------------------------------------ details */

function Details({ refund }) {
  const t = useTranslations('bookings.refunds.details')
  const tm = useTranslations('bookings.refunds.methods')
  const x = useRefundText()
  const booking = useStore((s) => bookingOf(s, refund))
  const of = useStore((s) => refundOf(s, refund))
  const decider = useStore((s) => adminById(s, refund.decidedBy))
  const method = refund.detail?.method ?? 'mada'
  const rows = [
    { key: 'amount', label: t('amount'), amount: refund.amount },
    {
      key: 'of',
      label: t('of'),
      value: (
        <>
          {of != null ? x.money(of) : '—'}
          {booking && (
            <>
              {' · '}
              <RowLink href={recordHref('bookings', booking)} ltr>
                {booking.id}
              </RowLink>
            </>
          )}
        </>
      ),
    },
    { key: 'reason', label: t('reason'), value: x.pick(refund.detail?.reasonDetail ?? refund.reason) || '—' },
    refund.ticketId && {
      key: 'ticket',
      label: t('ticket'),
      value: (
        <RowLink href={`/bookings/tickets/${encodeURIComponent(refund.ticketId)}`} ltr>
          {refund.ticketId}
        </RowLink>
      ),
    },
    { key: 'refundedTo', label: t('refundedTo'), value: t('refundedToValue', { method: tm(method) }) },
    refund.decidedAt && refund.status !== 'auto' && {
      key: 'decided',
      label: t('decided'),
      value: `${x.whenDot(refund.decidedAt)}${decider ? ` · ${x.pick(decider.name)}` : ''}`,
    },
    refund.status === 'declined' && { key: 'declineReason', label: t('declineReason'), value: x.pick(refund.declineReason) || '—' },
    refund.status === 'declined' && refund.declineNote && { key: 'declineNote', label: t('declineNote'), value: refund.declineNote },
  ].filter(Boolean)
  return <InfoCard data-testid="refund-details" title={t('title')} rows={rows} className="h-auto" />
}

/* ------------------------------------------------------------------ who pays */

function WhoPays({ refund, role }) {
  const t = useTranslations('bookings.refunds.fault')
  const { denyFor } = useAccess()
  const td = useTranslations('bookings.refunds.deny')
  const x = useRefundText()
  const uid = React.useId()
  const [asking, setAsking] = React.useState(null) // null | true (charge the provider) | false (charge Nabdi)
  const settlement = useStore((s) => settlementOf(s, refund))
  const fault = refund.chargedTo === 'provider'
  const can = canDecide(role, refund)
  const deny = denyKey(role, refund)
  const blocked = can ? null : deny === 'role' ? denyFor(approversOf(refund), 'refund.approve') : deny ? td(deny) : t('decided')
  const provider = x.pick(refund.providerName)
  const description = !fault ? t('off') : settlement ? t('on', { provider, day: x.weekday(settlement.transferOn) }) : t('onNoSettlement')
  const row = <ChoiceRow id={`${uid}-fault`} control="switch" label={t('label')} description={description} checked={fault} onCheckedChange={(v) => setAsking(Boolean(v))} disabled={!can} />
  const released = refund.status === 'declined' && refund.settlementRelease
  return (
    <Card data-testid="refund-who-pays" className={FLOW_CARD}>
      <FlowCardHead title={t('title')} />
      {blocked ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <div tabIndex={0} aria-disabled="true" data-disabled-reason={blocked} aria-label={`${t('label')}. ${blocked}`} className="rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
              {row}
            </div>
          </TooltipTrigger>
          <TooltipContent>{blocked}</TooltipContent>
        </Tooltip>
      ) : (
        row
      )}
      {fault && settlement && (
        <>
          <Separator />
          <InfoRows
            rows={[
              {
                key: 'settlement',
                label: t('settlement'),
                // «الأحد 11 رجب · ST-1448-28» / "Sun 11 Rajab · ST-1448-28": the day first, then the id (1008:4583).
                value: (
                  <>
                    {`${x.weekday(settlement.transferOn, 'short')} · `}
                    <RowLink href={`/finance/settlements/${encodeURIComponent(settlement.id)}`} ltr>
                      {settlement.id}
                    </RowLink>
                  </>
                ),
              },
              { key: 'deducted', label: released ? t('released') : t('deducted'), amount: refund.amount },
            ]}
          />
        </>
      )}
      <FaultConfirm refund={refund} on={asking} onOpenChange={(o) => !o && setAsking(null)} />
    </Card>
  )
}

/**
 * Confirm of the provider-fault switch (new: Figma draws no confirm; brief §7 rule 11 sensitive change → confirm → toast
 * → audit). on: true = charge the provider (off the open settlement), false = Nabdi pays; null = closed.
 */
function FaultConfirm({ refund, on: asked, onOpenChange }) {
  const t = useTranslations('bookings.refunds.fault')
  // Keep the last choice while the dialog animates out (asked turns null on close).
  const [last, setLast] = React.useState(asked)
  if (asked !== null && asked !== last) setLast(asked)
  const on = asked ?? last
  const te = useTranslations('bookings.refunds')
  const x = useRefundText()
  const current = useStore((s) => settlementOf(s, refund))
  const open = useStore(openSettlement)
  const providerName = useStore((s) => {
    const b = bookingOf(s, refund)
    return (b ? providerNameOf(s, b) : null) ?? refund.providerName
  })
  const provider = x.pick(providerName)
  const settlement = current ?? open
  const amount = x.money(refund.amount)
  const ltr = (id) => `\u202A${id}\u202C`
  const body = on
    ? settlement
      ? t('confirm.bodyOn', { amount, provider, settlement: ltr(settlement.id), day: x.weekday(settlement.transferOn) })
      : t('confirm.bodyOnNoSettlement', { amount, provider })
    : t('confirm.bodyOff', { amount, provider })
  const confirm = () => {
    const res = setProviderFault({ refundId: refund.id, providerFault: Boolean(on) })
    if (!res) return notify.error(te('error'))
    notify.success(res.chargedTo === 'provider' ? t('toastOn', { provider }) : t('toastOff'), { description: t('toastBody') })
  }
  return (
    <AlertDialog open={asked !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent size="confirm" data-testid="refund-fault-confirm" onEscapeKeyDown={() => onOpenChange(false)}>
        <AlertDialogHeader>
          <AlertDialogTitle>{on ? t('confirm.titleOn', { provider }) : t('confirm.titleOff')}</AlertDialogTitle>
          <AlertDialogDescription>{body}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('confirm.back')}</AlertDialogCancel>
          <AlertDialogAction onClick={confirm}>{on ? t('confirm.confirmOn') : t('confirm.confirmOff')}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/* ------------------------------------------------------------------ side */

function PatientCard({ refund, user }) {
  const t = useTranslations('bookings.refunds.patient')
  const x = useRefundText()
  const rows = [
    { key: 'name', label: t('name'), value: user ? <RowLink href={`/users/${encodeURIComponent(user.id)}`}>{x.pick(user.name)}</RowLink> : '—' },
    { key: 'userId', label: t('userId'), value: refund.userId ?? '—', ltr: true },
    { key: 'mobile', label: t('mobile'), value: user?.profile?.mobile ?? user?.mobile ?? '—', ltr: true },
    { key: 'provider', label: t('provider'), value: x.pick(refund.detail?.provider ?? refund.providerName) || '—' },
  ]
  return <InfoCard data-testid="refund-patient" title={t('title', { sex: x.patientSex(user) })} rows={rows} className="h-auto" />
}

function Activity({ refund, user }) {
  const t = useTranslations('bookings.refunds.trail')
  const x = useRefundText()
  const trail = useStore((s) => refundTrail(s, refund))
  const admins = useStore((s) => s.data.admins)
  const admin = (id) => (admins ?? []).find((a) => a.id === id) ?? null
  const sex = x.patientSex(user)
  const patient = x.first(user?.name)
  const copy = (s) => {
    const by = admin(s.by)
    switch (s.key) {
      case 'requested':
        return { title: t('requested', { sex: x.adminSex(by), name: x.pick(by?.name) }), desc: t('requestedDesc', { when: x.whenDot(s.at), role: x.adminRole(by) }) }
      case 'aboveSupport':
      case 'aboveFinance':
      case 'underSupport':
        return { title: t(s.key), desc: t(`${s.key}Desc`) }
      case 'waitingFinance':
      case 'waitingManager':
        return { title: t(s.key), desc: x.pick(by?.name) || null }
      case 'payback':
        return { title: t('payback', { sex }), desc: t('paybackDesc', { sex }) }
      case 'approved':
      case 'declined':
        return { title: t(s.key, { sex: x.adminSex(by), name: x.pick(by?.name) }), desc: t('decidedDesc', { when: x.whenDot(s.at), role: x.adminRole(by) }) }
      case 'notified':
        return { title: t('notified', { sex }), desc: t('notifiedDesc') }
      case 'toldRequester':
        return { title: t('toldRequester', { name: x.pick(by?.name) }), desc: t(refund.ticketId ? 'toldRequesterTicketDesc' : 'toldRequesterDesc', { sex: x.adminSex(by), patient }) }
      case 'providerCancelled':
        return { title: t('providerCancelled', { reason: x.pick(refund.reason) }), desc: t('providerCancelledDesc', { when: x.whenDot(s.at) }) }
      case 'autoApproved':
        return { title: t('autoApproved'), desc: t('autoApprovedDesc', { when: x.whenDot(s.at) }) }
      default:
        return { title: s.key, desc: null }
    }
  }
  const steps = trail.map((s) => ({ key: s.key, state: s.state, ...copy(s) }))
  return <ActivityTimelineCard data-testid="refund-activity" title={t('title')} steps={steps} className="h-auto" />
}

