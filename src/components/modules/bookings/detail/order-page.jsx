'use client'

// Pharmacy order detail `/bookings/orders/[id]` (B OR-11846 1004:3678 · EN 1014:13410; no 768 frame; WAVE4_MAP §4).
// Every pharmacy order opens this layout with its own data.
// Page top (no tabs): Outline «راسل المريض» (sms, role booking.message → dialog 9.9) + Primary «اطلب استرداد» (money,
// role refund.request → the Refunds builder's RequestRefundDialog, which caps the amount at what is left to refund).
// Main: header (box · «طلب صيدلية · نورة العتيبي» · «‏OR-11846 · صيدليات الريحان الطبية · فرع الياسمين» · Warning
// «وصل ناقص») → Warning Alert «نورة بلّغت إن الكريم المرطب ما وصل. فيه تذكرة مفتوحة عند الدعم.» → «الأصناف · 4» (the
// missing item «… · ما وصل», total «المجموع · التوصيل مجاني») → «الشحن» (OTO, waybill, left, delivered «… · استلمته
// نورة») → «الدفع» (amount, method, refunds already made: RF-0915 62 SAR as seeded, linked). Side: patient card with
// the address → «التذكرة المرتبطة» → «السجل».
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { itemsSummary } from '@/lib/domain/bookings'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { ActionsRow } from '@/components/portal/page-top'
import { InfoCard, RecordHeaderCard } from '@/components/portal/compositions/flow'
import { RequestRefundDialog, useRefundRequestAccess } from '@/components/modules/bookings/refunds'
import { MessagePatientDialog, PersonCard, RecordMeta, useBookingAccess, useBookingText } from '../shared'
import { ActivityCard, DetailColumns, DetailFrame, LinkedTicketCard, PaymentCard, useTicketTeam } from './parts'

const accept = (rec) => rec.kind === 'pharmacy'

export function OrderDetailPage() {
  return (
    <DetailFrame kind="order" accept={accept} slot="order-detail" back="/bookings?tab=pharmacy">
      {(view) => <OrderBody view={view} />}
    </DetailFrame>
  )
}

function OrderAlert({ view }) {
  const t = useTranslations('bookings.detail.alert')
  const x = useBookingText()
  const { rec, user, ticket } = view
  const team = useTicketTeam(ticket)
  const { missing } = itemsSummary(rec)
  const ticketOpen = ticket && (ticket.status === 'open' || ticket.status === 'escalated')
  let first = null
  let variant = 'warning'
  if (rec.status === 'incomplete' && missing.length) {
    const name = x.first(user)
    first = missing.length === 1 ? t('incompleteOne', { name, sex: x.sex(user), item: x.pick(missing[0].short ?? missing[0].name) }) : t('incompleteMany', { name, sex: x.sex(user), n: missing.length })
  } else if (rec.status === 'late') {
    first = t('lateOrder')
    variant = 'destructive'
  }
  if (!first) return null
  return (
    <Alert variant={variant} data-slot="order-alert">
      <AlertDescription>{ticketOpen ? `${first} ${t('openTicket', { team })}` : first}</AlertDescription>
    </Alert>
  )
}

function ItemsCard({ rec }) {
  const t = useTranslations('bookings.detail.items')
  const x = useBookingText()
  const { items } = rec.detail ?? { items: [] }
  const { total, delivery } = itemsSummary(rec)
  const rows = [
    ...(items ?? []).map((i) => ({ key: i.key, label: i.missing ? t('missing', { name: x.pick(i.name) }) : x.pick(i.name), amount: i.price })),
    { key: 'total', label: delivery ? t('total', { fee: x.money(delivery) }) : t('totalFree'), amount: total || rec.amount, strong: true },
  ]
  return <InfoCard data-slot="order-items" title={t('title', { n: (items ?? []).length || rec.items || 0 })} rows={rows} className="h-auto" />
}

function ShippingCard({ view }) {
  const t = useTranslations('bookings.detail.shipping')
  const x = useBookingText()
  const { user, detail } = view
  const s = detail.shipping
  if (!s) return null
  const rows = [
    { key: 'carrier', label: t('carrier'), value: s.carrier },
    { key: 'waybill', label: t('waybill'), value: s.waybill, ltr: true },
    { key: 'left', label: t('left'), value: s.leftAt ? x.at(s.leftAt) : t('notLeft') },
    { key: 'delivered', label: t('delivered'), value: s.deliveredAt ? t('receivedBy', { when: x.at(s.deliveredAt), sex: x.sex(user), name: x.first(user) }) : t('notYet') },
  ]
  return <InfoCard data-slot="order-shipping" title={t('title')} rows={rows} className="h-auto" />
}

function OrderBody({ view }) {
  const t = useTranslations('bookings.detail')
  const tb = useTranslations('bookings')
  const x = useBookingText()
  const access = useBookingAccess()
  const refundAccess = useRefundRequestAccess()
  const [dialog, setDialog] = React.useState(null) // message | refund
  const { rec, user, detail, ticket } = view
  const sex = x.sex(user)

  const actions = {
    secondary: { label: tb('actions.messagePatient', { sex }), icon: 'sms', onClick: () => setDialog('message'), disabledReason: access.reason('message') ?? undefined },
    primary: { label: tb('actions.requestRefund'), icon: 'money', compactIcon: 'money', onClick: () => setDialog('refund'), disabledReason: refundAccess.reason ?? undefined },
  }
  const meta = [x.pick(rec.providerName), x.pick(detail.branch)].filter(Boolean).join(' · ')
  const close = (o) => !o && setDialog(null)

  return (
    <>
      <ActionsRow actions={actions} />
      <DetailColumns
        main={
          <>
            <RecordHeaderCard
              icon="box"
              title={t('titleOf', { title: x.pick(detail.title), name: x.name(user) })}
              meta={<RecordMeta id={rec.id} note={meta} />}
              badge={{ label: x.status(rec, user, { long: true }), variant: x.tone(rec) }}
            />
            <OrderAlert view={view} />
            <ItemsCard rec={rec} />
            <ShippingCard view={view} />
            <PaymentCard view={view} commission={false} />
          </>
        }
        side={
          <>
            <PersonCard user={user} place="address" className="h-auto" />
            {ticket && <LinkedTicketCard ticket={ticket} />}
            <ActivityCard view={view} />
          </>
        }
      />
      <MessagePatientDialog record={rec} user={user} open={dialog === 'message'} onOpenChange={close} />
      <RequestRefundDialog open={dialog === 'refund'} onOpenChange={close} bookingId={rec.id} ticketId={ticket?.id ?? null} />
    </>
  )
}
