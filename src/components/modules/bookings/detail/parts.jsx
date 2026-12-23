'use client'

// Shared parts of the booking and order pages (WAVE4_MAP §3, §4): the page frame (crumbs «الرئيسية › الحجوزات والطلبات ›
// <id>», Loading, Not found), the record view from the store, the Activity card «السجل» (steps from the seed detail,
// titles from messages, desc «3 رجب · 9:12 م · RF-0908»), the Payment card «الدفع» (refund ids link to their refund page)
// and the Linked ticket card «التذكرة المرتبطة» (subject, «سارة العنزي · باقي 3 ساعات», Outline sm «افتح»).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link, usePathname } from '@/i18n/navigation'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { listHref, minutesLeft, recordView, refundHref, ticketHref, ticketOwnerId } from '@/lib/domain/bookings'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { IconTile } from '@/components/portal/icon-tile'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { FLOW_CARD, FlowCardHead, InfoCard } from '@/components/portal/compositions/flow'
import { ActivityTimelineCard, useSlaText } from '@/components/portal/compositions/ops'
import { matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { Ltr, useBookingText } from '../shared'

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

/**
 * The page frame. kind: 'booking' | 'order' (route pattern). accept(rec): the record belongs on this route.
 * children(view): the page body once the record is known.
 */
export function DetailFrame({ kind, accept, slot, back, children }) {
  const tc = useTranslations('common')
  const tl = useTranslations('bookings.list')
  const pathname = usePathname()
  const hydrated = useHydrated()
  const [id] = matchDetail(kind, pathname) ?? []
  const settled = useSettled(id === PLACEHOLDER, pathname)
  const bookings = useStore((s) => s.data.bookings)
  const users = useStore((s) => s.data.users)
  const providers = useStore((s) => s.data.providers)
  const refunds = useStore((s) => s.data.refunds)
  const tickets = useStore((s) => s.data.tickets)
  const settlements = useStore((s) => s.data.settlements)
  const view = React.useMemo(() => {
    if (!id) return null
    const v = recordView({ data: { bookings, users, providers, refunds, tickets, settlements } }, id)
    return v && accept(v.rec) ? v : null
  }, [id, bookings, users, providers, refunds, tickets, settlements, accept])

  const crumbs = [{ label: tc('home'), href: '/' }, { label: tl('title'), href: view ? listHref(view.rec) : back }, { label: id }]
  let body
  if (!hydrated || !settled) body = <LoadingCard />
  else if (!view) body = <RecordNotFound id={id} back={back} />
  else body = children(view)
  return (
    <div data-slot={slot} data-record={view?.rec.id} data-status={view?.rec.status} className="flex flex-col gap-6">
      <PageCrumbs items={crumbs} />
      {body}
    </div>
  )
}

/** Main 736 + Side 360 at ≥ 1024 (columns stack, not equal height: WAVE4_MAP §12.17); one column below. */
export function DetailColumns({ main, side }) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div data-slot="detail-main" className="flex min-w-0 flex-col gap-6">
        {main}
      </div>
      <div data-slot="detail-side" className="flex min-w-0 flex-col gap-6">
        {side}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ activity */

/** «‏RF-0908» etc. inside a desc line. */
function Join({ parts }) {
  const list = parts.filter((p) => p != null && p !== '')
  return list.map((p, i) => (
    <React.Fragment key={i}>
      {i > 0 && ' · '}
      {p}
    </React.Fragment>
  ))
}

export function ActivityCard({ view }) {
  const t = useTranslations('bookings.detail.activity')
  const x = useBookingText()
  const { rec, user, detail } = view
  const sex = x.sex(user)
  const carrier = detail.shipping?.carrier ?? 'OTO'
  const steps = detail.activity.map((s) => {
    const title = t(s.kind, { sex, channel: detail.channel, with: x.payWith(detail.payment?.method), carrier, n: s.n ?? 0 })
    const desc = s.channels?.length ? x.channels(s.channels) : <Join parts={[s.at ? x.at(s.at) : null, s.note ? x.pick(s.note) : null, s.ref ? <Ltr key="ref">{s.ref}</Ltr> : null]} />
    return { key: s.key, title, desc, state: s.state }
  })
  return <ActivityTimelineCard data-slot="record-activity" data-record={rec.id} title={t('title')} steps={steps} />
}

/* ------------------------------------------------------------------ payment */

/**
 * Payment card (BK-48172 «الدفع»; the order page shows the same card without the commission row).
 * V1.5 home visits (additive, defaults keep the booking / order cards as they were): payment = { method, rate,
 * commission } when the record has no detail.payment; refundRows = false hides the refund rows (the visit links its
 * refund in its own card); chargedTo = false hides «على المزود»; extraRows are appended (the visit's «التسوية» row).
 */
export function PaymentCard({ view, commission = true, payment, refundRows: showRefunds = true, chargedTo = true, extraRows = [] }) {
  const t = useTranslations('bookings.detail.payment')
  const x = useBookingText()
  const { rec, detail, refunds, settlement } = view
  const pay = detail.payment ?? payment ?? null
  const pct = pay ? `${Math.round(pay.rate * 100)}%` : null
  const refundRows = refunds.map((r) => {
    const state = r.status === 'declined' ? t('refundDeclined') : ['auto', 'approved'].includes(r.status) ? null : t('refundWaiting')
    return {
      key: `refund-${r.id}`,
      label: t('refunded'),
      value: (
        <span data-refund={r.id}>
          {x.money(r.amount)} ·{' '}
          <Link href={refundHref(r)} aria-label={t('openRefund', { id: r.id })} className="text-primary underline-offset-4 hover:underline focus-visible:underline">
            <Ltr>{r.id}</Ltr>
          </Link>
          {state ? ` · ${state}` : ''}
        </span>
      ),
    }
  })
  if (!refunds.length && rec.refunded) refundRows.push({ key: 'refunded', label: t('refunded'), value: x.money(rec.amount) })
  const rows = [
    { key: 'amount', label: t('amount'), amount: rec.amount ?? 0 },
    { key: 'method', label: t('method'), value: x.payMethod(pay?.method) },
    commission && pay && {
      key: 'commission',
      label: t('commission'),
      value: (
        <>
          {x.money(pay.commission)} · <Ltr>{pct}</Ltr>
        </>
      ),
    },
    ...(showRefunds ? refundRows : []),
    chargedTo && settlement && { key: 'chargedTo', label: t('chargedTo'), value: t('chargedToValue', { day: x.hijri(settlement.transferOn, { year: false }) }) },
    ...extraRows,
  ].filter(Boolean)
  return <InfoCard data-slot="payment-card" title={t('title')} rows={rows} className="h-auto" />
}

/* ------------------------------------------------------------------ linked ticket */

/** Linked ticket (OR-11846 side card): icon tile + subject + «<owner> · باقي 3 ساعات» + Outline sm «افتح». */
export function LinkedTicketCard({ ticket }) {
  const t = useTranslations('bookings.detail.ticket')
  const x = useBookingText()
  const sla = useSlaText()
  const owner = useStore((s) => (s.data.admins ?? []).find((a) => a.id === ticketOwnerId(ticket)) ?? null)
  if (!ticket) return null
  const open = ticket.status === 'open' || ticket.status === 'escalated'
  const state = open ? sla(minutesLeft(ticket.dueAt)) : null
  return (
    <Card data-slot="linked-ticket" data-ticket={ticket.id} className={FLOW_CARD}>
      <FlowCardHead title={t('title')} />
      <div className="flex items-center gap-3">
        <IconTile icon="message-question" />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="type-label text-foreground">{x.pick(ticket.subject)}</span>
          <span className="type-body-sm text-muted-foreground">{[x.pick(owner?.name), state].filter(Boolean).join(' · ')}</span>
        </div>
        {ticket.status === 'resolved' && <Badge variant="success">{x.ticketStatus('resolved') || t('resolved')}</Badge>}
        <Button variant="outline" size="sm" asChild className="max-lg:h-11">
          <Link href={ticketHref(ticket)} aria-label={t('openLabel', { id: ticket.id })}>
            {t('open')}
          </Link>
        </Button>
      </div>
    </Card>
  )
}

/** Team word of a ticket's owner («الدعم» / "support") for the alerts. */
export function useTicketTeam(ticket) {
  const t = useTranslations('bookings.detail.alert.team')
  const owner = useStore((s) => (ticket ? ((s.data.admins ?? []).find((a) => a.id === ticketOwnerId(ticket)) ?? null) : null))
  return owner?.role && t.has(owner.role) ? t(owner.role) : t('support')
}
