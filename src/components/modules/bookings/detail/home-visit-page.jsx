'use client'

// V1.5 home-visit detail `/bookings/HC-xxxx` (B HC-3318 1077:13112 / 768 1077:13514 · EN 1086:17369 / 768; HC-3316
// late 1077:13312 · HC-3312 scheduled 1077:13412 · HC-3307 completed 1077:13462 · GPS lost 1089:17952 · auditor;
// CODE_CHAT V1.5 §5b–§5c, §6b, §6e, §6g). BookingDetailPage routes `kind === 'homeVisit'` here.
// Page top (no tabs): AR right → left Primary «افتح تذكرة» · Outline «راسل المريض» · Outline «أرسل رابط التتبع» (live
// visits only); EN Message patient · Send tracking link · Open ticket; below 1024 the round primary + ⋯.
// Main: header card (truck-fast · «تمريض منزلي · منيرة السبيعي» · «‏HC-3318 · مستشفى طيبة · الرعاية المنزلية» · badge)
// → [auditor Info Alert] → [late Warning Alert + Outline sm «راسل المزوّد»] → «التتبع المباشر» (from «طلع» to «وصل»,
// never to the auditor) or «ملخص الزيارة» (completed) → «خط سير الزيارة» → «الدفع».
// Side: «المريض» (no phone row: the address and phone stay with the provider) → «الممارس والمركبة» → linked ticket /
// «الاسترداد المرتبط» → «السجل» (tracking.log). One column below 1024 in the same order (Figma 768).
// `?demo=gpsLost` (HC-3318): the last fix moves to 4:24 PM → «الموقع منقطع».
import * as React from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { DEMO_NOW } from '@/lib/clock'
import { refundHref } from '@/lib/domain/bookings'
import { LIVE_HIDDEN_ROLES, canSeeLiveLocation, isGpsLost, liveRecord, showsPosition } from '@/lib/domain/home-visits'
import { useAccess } from '@/lib/domain/session'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { IconTile } from '@/components/portal/icon-tile'
import { ActionsRow } from '@/components/portal/page-top'
import { FLOW_CARD, FlowAction, FlowCardHead, InfoCard, RecordHeaderCard } from '@/components/portal/compositions/flow'
import { ActivityTimelineCard } from '@/components/portal/compositions/ops'
import { NewTicketDialog } from '@/components/modules/bookings/tickets'
import {
  LiveLocationCard,
  MessageProviderDialog,
  PractitionerCard,
  SendLinkDialog,
  VisitSummaryCard,
  VisitTimeline,
  offersTrackingLink,
  refundState,
  settlementState,
  useVisitText,
} from '@/components/modules/bookings/home-visits'
import { MessagePatientDialog, RecordMeta, useBookingAccess, useBookingText } from '../shared'
import { DetailColumns, LinkedTicketCard, PaymentCard } from './parts'

const HEADER_TONE = { onTheWay: 'primary', late: 'warning', atPatient: 'success', scheduled: 'secondary', completed: 'success' }

/** The body of a home visit's page (view from DetailFrame). Reads `?demo=` inside a Suspense boundary (static export). */
export function HomeVisitBody({ view }) {
  return (
    <React.Suspense fallback={<HomeVisitView view={view} demo={null} />}>
      <WithDemo view={view} />
    </React.Suspense>
  )
}

function WithDemo({ view }) {
  const demo = useSearchParams().get('demo')
  return <HomeVisitView view={view} demo={demo} />
}

function HomeVisitView({ view, demo }) {
  const t = useTranslations('bookings.detail')
  const th = useTranslations('bookings.detail.homeVisit')
  const tb = useTranslations('bookings')
  const x = useBookingText()
  const access = useBookingAccess()
  const { role, matrix } = useAccess()
  const [dialog, setDialog] = React.useState(null) // message | ticket | link | provider
  const { user, ticket, refunds } = view
  const rec = React.useMemo(() => liveRecord(view.rec, DEMO_NOW, demo), [view.rec, demo])
  const v = useVisitText(rec)
  const sex = x.sex(user)
  const live = canSeeLiveLocation(role, matrix)
  const gpsLost = isGpsLost(rec, DEMO_NOW)
  const status = rec.status
  const late = status === 'late'
  const providerReason = access.reason('homeVisit.messageProvider')
  const openProvider = () => setDialog('provider')
  const refundHold = settlementState(status, refunds) === 'hold'

  const actions = {
    secondary: { label: tb('actions.messagePatient', { sex }), icon: 'sms', onClick: () => setDialog('message'), disabledReason: access.reason('message') ?? undefined },
    after: offersTrackingLink(status)
      ? { label: th('actions.sendLink'), icon: 'send-2', onClick: () => setDialog('link'), disabledReason: access.reason('homeVisit.sendLink') ?? undefined, tour: 'visit-send-link' }
      : undefined,
    primary: { label: tb('actions.openTicket'), icon: 'message-question', compactIcon: 'message-question', onClick: () => setDialog('ticket'), disabledReason: access.reason('ticket') ?? undefined },
  }

  const badge = late ? { label: th('badge.late', { n: rec.lateMinutes ?? 0 }), variant: 'warning' } : { label: x.status(rec, user, { long: true }), variant: HEADER_TONE[status] ?? x.tone(rec) }
  const tr = rec.tracking ?? {}
  const openTicket = ticket && (ticket.status === 'open' || ticket.status === 'escalated') ? ticket : null
  const showLive = live && (showsPosition(rec, DEMO_NOW) || status === 'scheduled')
  const close = (o) => !o && setDialog(null)

  return (
    <>
      <ActionsRow actions={actions} />
      <DetailColumns
        main={
          <>
            <RecordHeaderCard
              icon="truck-fast"
              title={t('titleOf', { title: x.pick(rec.service), name: x.name(user) })}
              meta={<RecordMeta id={rec.id} note={x.pick(rec.providerName)} />}
              badge={badge}
              data-slot="record-header"
            />
            {LIVE_HIDDEN_ROLES.includes(role) && (
              <Alert variant="info" data-slot="visit-auditor">
                <AlertDescription>{th('auditor')}</AlertDescription>
              </Alert>
            )}
            {late && (
              <Alert
                variant="warning"
                data-slot="visit-late"
                action={
                  <FlowAction
                    className="max-lg:h-11"
                    action={{ label: th('actions.messageProvider'), icon: 'message-text', variant: 'outline', size: 'sm', onClick: openProvider, disabledReason: providerReason ?? undefined }}
                  />
                }
              >
                <AlertTitle>
                  {!live
                    ? th('late.auditor', { n: rec.lateMinutes ?? 0 })
                    : tr.etaAt && tr.distanceKm != null
                      ? th('late.line', { n: rec.lateMinutes ?? 0, km: v.km(tr.distanceKm), time: x.time(tr.etaAt) })
                      : th('late.lineNoEta', { n: rec.lateMinutes ?? 0 })}
                </AlertTitle>
                {openTicket && <AlertDescription>{th('late.ticket', { sex, id: openTicket.id, role: v.role })}</AlertDescription>}
              </Alert>
            )}
            {showLive && <LiveLocationCard rec={rec} gpsLost={gpsLost} onMessageProvider={openProvider} messageReason={providerReason} />}
            {status === 'completed' && <VisitSummaryCard rec={rec} />}
            <VisitTimeline rec={rec} live={live} gpsLost={gpsLost} refundHold={refundHold} />
            <VisitPayment view={view} rec={rec} />
          </>
        }
        side={
          <>
            <VisitPatientCard rec={rec} user={user} />
            <PractitionerCard rec={rec} onMessageProvider={openProvider} messageReason={providerReason} />
            {ticket && <LinkedTicketCard ticket={ticket} />}
            {/* only the visit's own refund (HC-3307 → RF-0912); HC-3316's older Finance refund RF-0881 isn't drawn */}
            {rec.refundId && refunds.find((r) => r.id === rec.refundId) && <LinkedRefundCard refund={refunds.find((r) => r.id === rec.refundId)} rec={rec} />}
            <VisitActivityCard rec={rec} user={user} />
          </>
        }
      />
      <MessagePatientDialog record={rec} user={user} open={dialog === 'message'} onOpenChange={close} />
      <NewTicketDialog open={dialog === 'ticket'} onOpenChange={close} prefill={{ userId: rec.userId, bookingId: rec.id }} />
      <SendLinkDialog rec={rec} user={user} open={dialog === 'link'} onOpenChange={close} />
      <MessageProviderDialog rec={rec} open={dialog === 'provider'} onOpenChange={close} />
    </>
  )
}

/* ------------------------------------------------------------------ patient */

/** «المريض» (Figma: no phone row; the full address and phone stay with the provider). */
function VisitPatientCard({ rec, user }) {
  const t = useTranslations('bookings.detail.homeVisit.patient')
  const x = useBookingText()
  if (!user) return null
  const sex = x.sex(user)
  const district = x.pick(rec.tracking?.district)
  const rows = [
    {
      key: 'name',
      label: t('name'),
      value: (
        <Link href={`/users/${user.id}`} className="text-primary underline-offset-4 hover:underline focus-visible:underline">
          {x.name(user)}
        </Link>
      ),
    },
    { key: 'userNo', label: t('userNo'), value: user.id, ltr: true },
    rec.forFamily && t.has(`family.${rec.forFamily}`) && { key: 'visitFor', label: t('visitFor'), value: t(`family.${rec.forFamily}`, { sex }) },
    district && { key: 'district', label: t('district'), value: district },
  ].filter(Boolean)
  return (
    <InfoCard
      data-slot="visit-patient"
      title={t('title')}
      rows={rows}
      className="h-auto"
      action={
        <Button variant="outline" size="sm" asChild className="max-lg:h-11">
          <Link href={`/users/${user.id}`} aria-label={t('openLabel', { name: x.name(user) })}>
            {t('open')}
          </Link>
        </Button>
      }
    >
      <p className="type-caption text-muted-foreground">{t('privacy')}</p>
    </InfoCard>
  )
}

/* ------------------------------------------------------------------ payment */

/** «الدفع»: amount · method (from the paid log entry) · commission (the provider's rate) · «التسوية». */
function VisitPayment({ view, rec }) {
  const t = useTranslations('bookings.detail.homeVisit.payment')
  const paid = (rec.tracking?.log ?? []).find((l) => l.type === 'paid')
  const rate = view.provider?.commission ?? 0.1
  const payment = { method: paid?.method ?? 'mada', rate, commission: Math.round((rec.amount ?? 0) * rate) }
  const state = settlementState(rec.status, view.refunds)
  const value = state === 'hold' ? t('hold', { id: view.refunds.find((r) => refundState(r) === 'waiting')?.id ?? '' }) : t(state)
  return <PaymentCard view={view} payment={payment} refundRows={false} chargedTo={false} extraRows={[{ key: 'settlement', label: t('settlement'), value }]} />
}

/* ------------------------------------------------------------------ linked refund */

/** «الاسترداد المرتبط» (HC-3307): «استرداد جزئي RF-0912» · «1,800 ر.س من 4,500 · بانتظار المالية» + Outline sm «افتح». */
function LinkedRefundCard({ refund, rec }) {
  const t = useTranslations('bookings.detail.homeVisit.refund')
  const x = useBookingText()
  const partial = (refund.amount ?? 0) < (rec.amount ?? 0)
  const total = x.money(rec.amount).replace(/[^\d,.]/g, '').trim()
  return (
    <Card data-slot="linked-refund" data-refund={refund.id} className={FLOW_CARD}>
      <FlowCardHead title={t('title')} />
      <div className="flex items-center gap-3">
        <IconTile icon="receipt-2" />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="type-label text-foreground">{t(partial ? 'partial' : 'full', { id: refund.id })}</span>
          <span className="type-body-sm text-muted-foreground">{t('meta', { amount: x.money(refund.amount), total, state: t(`state.${refundState(refund)}`) })}</span>
        </div>
        <Button variant="outline" size="sm" asChild className="max-lg:h-11">
          <Link href={refundHref(refund)} aria-label={t('openLabel', { id: refund.id })}>
            {t('open')}
          </Link>
        </Button>
      </div>
    </Card>
  )
}

/* ------------------------------------------------------------------ activity */

/** «السجل» from tracking.log (titles gendered by the patient; «الممرضة طلعت للمريضة» by both). */
function VisitActivityCard({ rec, user }) {
  const t = useTranslations('bookings.detail.homeVisit.activity')
  const tr = useTranslations('bookings.detail.homeVisit.messageProvider.reasons')
  const v = useVisitText(rec)
  const { x } = v
  const sex = x.sex(user)
  const roleTitle = x.locale === 'ar' ? v.role : v.role.charAt(0).toUpperCase() + v.role.slice(1)
  const join = (...parts) => parts.filter(Boolean).join(' · ')
  const steps = (rec.tracking?.log ?? []).map((l, i) => {
    const at = x.at(l.at)
    let title = ''
    let desc = at
    switch (l.type) {
      case 'requested':
        title = t('requested', { sex })
        break
      case 'paid':
        title = t('paid', { sex, with: x.payWith(l.method) })
        break
      case 'assigned':
        title = t('assigned', { name: v.pName })
        desc = join(at, t(l.auto ? 'auto' : 'coordinator'))
        break
      case 'left':
        title = t('left', { role: roleTitle, psex: v.psex, sex })
        break
      case 'linkSent':
        title = l.again ? t('linkSentAgain') : t('linkSent', { sex })
        desc = join(at, x.channels(l.channels))
        break
      case 'ticketOpened':
        title = t('ticketOpened', { sex, id: l.ticketId })
        desc = join(at, t('asks', { sex, role: v.role }))
        break
      case 'done':
        title = t('done')
        break
      case 'refundRaised':
        title = t('refundRaised', { id: l.refundId })
        desc = join(at, l.ticketId && t('afterTicket', { id: l.ticketId }))
        break
      case 'providerMessaged':
        title = t('providerMessaged')
        desc = join(at, (l.reasons ?? []).map((k) => tr(k)).join(x.locale === 'ar' ? '، ' : ', '))
        break
      default:
        title = l.type
    }
    return { key: `${l.type}-${i}`, title, desc, state: 'done' }
  })
  return <ActivityTimelineCard data-slot="record-activity" data-record={rec.id} title={t('title')} steps={steps} />
}
