'use client'

// Booking detail `/bookings/[id]` (B BK-48172 1004:2858 / 768 1004:3304 · EN 1014:12145 / 768 1014:12855;
// WAVE4_MAP §3). Every booking and home visit opens this layout with its own data (no dead ends).
// Page top (no tabs): Outline «راسل المريض» (sms, role booking.message) + Primary «افتح تذكرة» (message-question,
// role ticket.handle); below 1024 a round ⋯ (Message patient) + the round primary.
// Main: header card (calendar-2 · «كشف عظام · عبدالرحمن الزهراني» · «‏BK-48172 · مستشفى رواء التخصصي · فرع العليا» ·
// status badge) → Info Alert (provider cancelled → automatic refund, level 1; other states: late team, cancelled +
// refunded, refund waiting) → «تفاصيل الحجز» → «الدفع» (refund ids link to /bookings/refunds/<id>). Side: patient card
// (links to /users/<id>) → linked ticket (when the record has one) → «السجل». One column below 1024.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { ActionsRow } from '@/components/portal/page-top'
import { InfoCard, RecordHeaderCard } from '@/components/portal/compositions/flow'
import { MessagePatientDialog, PersonCard, RecordMeta, useBookingAccess, useBookingText } from '../shared'
import { NewTicketDialog } from '@/components/modules/bookings/tickets'
import { ActivityCard, DetailColumns, DetailFrame, LinkedTicketCard, PaymentCard } from './parts'
import { HomeVisitBody } from './home-visit-page'

const accept = (rec) => rec.kind !== 'pharmacy'

export function BookingDetailPage() {
  return (
    <DetailFrame kind="booking" accept={accept} slot="booking-detail" back="/bookings?tab=bookings">
      {(view) => (view.rec.kind === 'homeVisit' ? <HomeVisitBody view={view} /> : <BookingBody view={view} />)}
    </DetailFrame>
  )
}

function useBookingAlert(view) {
  const t = useTranslations('bookings.detail.alert')
  const { rec, refunds } = view
  if (rec.status === 'providerCancelled' && refunds.some((r) => r.level === 0)) return { variant: 'info', text: t('providerCancelled') }
  if (rec.status === 'late') return { variant: 'warning', text: t('teamLate', { n: rec.lateMinutes ?? 0 }) }
  if (rec.status === 'cancelled' && rec.refunded) return { variant: 'info', text: t('cancelledRefunded') }
  if (refunds.some((r) => r.status?.startsWith('waiting'))) return { variant: 'info', text: t('refundWaiting') }
  return null
}

function BookingBody({ view }) {
  const t = useTranslations('bookings.detail')
  const tb = useTranslations('bookings')
  const x = useBookingText()
  const access = useBookingAccess()
  const [dialog, setDialog] = React.useState(null) // message | ticket
  const { rec, user, detail, ticket } = view
  const alert = useBookingAlert(view)
  const sex = x.sex(user)
  const home = rec.kind === 'homeVisit'

  const actions = {
    secondary: { label: tb('actions.messagePatient', { sex }), icon: 'sms', onClick: () => setDialog('message'), disabledReason: access.reason('message') ?? undefined },
    primary: { label: tb('actions.openTicket'), icon: 'message-question', compactIcon: 'message-question', onClick: () => setDialog('ticket'), disabledReason: access.reason('ticket') ?? undefined },
  }
  const meta = [x.pick(rec.providerName), x.pick(detail.branch)].filter(Boolean).join(' · ')
  const rows = [
    { key: 'service', label: t('booking.service'), value: x.pick(detail.serviceDetail ?? rec.service) },
    detail.doctor && { key: 'doctor', label: t(home ? 'booking.team' : 'booking.doctor'), value: x.pick(detail.doctor) },
    { key: 'appointment', label: t('booking.appointment'), value: x.atFull(rec.at) },
    { key: 'gregorian', label: t('booking.gregorian'), value: x.gregorian(rec.at) },
    { key: 'channel', label: t('booking.channel'), value: x.bookedThrough(detail.channel) },
  ].filter(Boolean)
  const close = (o) => !o && setDialog(null)

  return (
    <>
      <ActionsRow actions={actions} />
      <DetailColumns
        main={
          <>
            <RecordHeaderCard
              icon={home ? 'truck-fast' : 'calendar-2'}
              title={t('titleOf', { title: x.pick(detail.title ?? rec.service), name: x.name(user) })}
              meta={<RecordMeta id={rec.id} note={meta} />}
              badge={{ label: x.status(rec, user, { long: true }), variant: x.tone(rec) }}
              data-slot="record-header"
            />
            {alert && (
              <Alert variant={alert.variant} data-slot="booking-alert">
                <AlertDescription>{alert.text}</AlertDescription>
              </Alert>
            )}
            <InfoCard data-slot="booking-details" title={t('booking.title')} rows={rows} className="h-auto" />
            <PaymentCard view={view} />
          </>
        }
        side={
          <>
            <PersonCard user={user} place="city" className="h-auto" />
            {ticket && <LinkedTicketCard ticket={ticket} />}
            <ActivityCard view={view} />
          </>
        }
      />
      <MessagePatientDialog record={rec} user={user} open={dialog === 'message'} onOpenChange={close} />
      <NewTicketDialog open={dialog === 'ticket'} onOpenChange={close} prefill={{ userId: rec.userId, bookingId: rec.id }} />
    </>
  )
}
