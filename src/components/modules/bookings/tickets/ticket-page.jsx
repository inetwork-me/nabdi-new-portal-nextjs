'use client'

// Ticket detail `/bookings/tickets/[id]` (B NB-T-2304 AR 1007:3656 / 768 1007:4396 · EN 1014:14128 / 768 1014:14962;
// NB-T-2309 escalated 1007:4890 / EN 1014:15629; WAVE4_MAP §5, §6). Every ticket renders this layout from its own data.
// Crumbs «الرئيسية › الحجوزات والطلبات › NB-T-2304». No tabs: the actions row holds (reading order) Primary «حلّ التذكرة»
// `tick-circle` · Outline «صعّد» `arrow-up` · Outline «غيّر المسؤول» `profile-2-user`; below 1024 a round primary + ⋯.
// Layout ≥ 1024: Main (header, escalation alert, response time, thread) + Side 360 (linked order, ticket trail);
// below: one column in that order. Columns stack (not equal heights, WAVE4_MAP §12.17).
// Role key ticket.handle (super, support, operations): the actions and the composer stay visible, disabled with the role
// tooltip for every other role. A resolved ticket keeps the actions disabled with their reason and hides the composer.
// Ids come from the pathname (an unknown id → Not found; the `_` fallback waits a beat for <RestorePath>).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { usePathname } from '@/i18n/navigation'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { useAccess } from '@/lib/domain/session'
import { addTicketNote, blockedReason, replyToTicket, ticketById } from '@/lib/domain/tickets'
import { notify } from '@/components/nabdi/notify'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { ActionsRow } from '@/components/portal/page-top'
import { matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { EscalateDialog, ReassignDialog, ResolveDialog } from './dialogs'
import { LinkedRecordCard, ResponseTimeCard, SourceRecordCard, NoofTranscriptCard, TicketEscalationAlert, TicketHeaderCard, TicketTrailCard, ThreadCard, useOpener } from './parts'
import { useTicketText } from './text'
import { RequestRefundDialog, useRefundRequestAccess } from '@/components/modules/bookings/refunds'

const LIST = '/bookings?tab=tickets'
const ACTIONS = ['reassign', 'escalate', 'resolve']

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

export function TicketDetailPage() {
  const tc = useTranslations('common')
  const tp = useTranslations('pages.bookings')
  const pathname = usePathname()
  const hydrated = useHydrated()
  const [id] = matchDetail('ticket', pathname) ?? []
  const ticket = useStore((s) => (id ? ticketById(s, id) : null))
  const settled = useSettled(id === PLACEHOLDER, pathname)
  const crumbs = [{ label: tc('home'), href: '/' }, { label: tp('title'), href: LIST }, { label: ticket?.id ?? id }]

  let body
  if (!hydrated || !settled) body = <LoadingCard />
  else if (!ticket) body = <RecordNotFound id={id} back={LIST} />
  else body = <Ticket ticket={ticket} />

  return (
    <div data-slot="ticket-detail" data-ticket={ticket?.id} data-status={ticket?.status} className="flex flex-col gap-6">
      <PageCrumbs items={crumbs} />
      {body}
    </div>
  )
}

function Ticket({ ticket }) {
  const t = useTranslations('bookings.tickets')
  const x = useTicketText()
  const refundAccess = useRefundRequestAccess()
  const { can, deny } = useAccess()
  const opener = useOpener(ticket)
  const [dialog, setDialog] = React.useState(null) // resolve | escalate | reassign | refund
  const close = (o) => !o && setDialog(null)
  const handle = can('ticket.handle')
  // 'resolved' | 'alreadyEscalated' | 'noTargets' | '' per action, as one string so the selection stays stable.
  const blocked = useStore((s) => ACTIONS.map((a) => blockedReason(s, ticketById(s, ticket.id), a) ?? '').join('|')).split('|')
  const reason = (action) => {
    if (!handle) return deny('ticket.handle')
    const r = blocked[ACTIONS.indexOf(action)]
    return r ? t(`deny.${r}`) : undefined
  }
  const actions = {
    export: { label: t('actions.reassign'), icon: 'profile-2-user', onClick: () => setDialog('reassign'), disabledReason: reason('reassign') },
    secondary: { label: t('actions.escalate'), icon: 'arrow-up', onClick: () => setDialog('escalate'), disabledReason: reason('escalate') },
    primary: { label: t('actions.resolve'), icon: 'tick-circle', onClick: () => setDialog('resolve'), disabledReason: reason('resolve') },
  }
  const firstName = opener.kind === 'user' ? x.pick(opener.name).split(' ')[0] : x.pick(opener.name)
  const composer = {
    disabledReason: handle ? undefined : deny('ticket.handle'),
    onSend: ({ text, channels }) => {
      const res = replyToTicket({ ticketId: ticket.id, text, channels })
      if (!res) return
      notify.success(t('reply.toast', { to: x.to(firstName) }), { description: x.channels(res.channels) })
    },
    onNote: ({ text }) => {
      const res = addTicketNote({ ticketId: ticket.id, text })
      if (!res) return
      notify.success(t('reply.noteToast'), { description: t('reply.noteToastBody') })
    },
  }
  const refund = { onClick: () => setDialog('refund'), disabledReason: refundAccess.reason ?? undefined }
  return (
    <>
      <ActionsRow actions={actions} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <TicketHeaderCard ticket={ticket} />
          <TicketEscalationAlert ticket={ticket} />
          <ResponseTimeCard ticket={ticket} />
          <ThreadCard ticket={ticket} composer={composer} />
          <NoofTranscriptCard ticket={ticket} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <SourceRecordCard ticket={ticket} />
          <LinkedRecordCard ticket={ticket} refund={refund} />
          <TicketTrailCard ticket={ticket} />
        </div>
      </div>
      <ResolveDialog ticket={ticket} open={dialog === 'resolve'} onOpenChange={close} />
      <EscalateDialog ticket={ticket} open={dialog === 'escalate'} onOpenChange={close} />
      <ReassignDialog ticket={ticket} open={dialog === 'reassign'} onOpenChange={close} />
      {ticket.bookingId && <RequestRefundDialog bookingId={ticket.bookingId} ticketId={ticket.id} open={dialog === 'refund'} onOpenChange={close} />}
    </>
  )
}
