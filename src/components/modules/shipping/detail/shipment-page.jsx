'use client'

// Shipment `/shipping/[id]` (SH-90377 late: AR C 1018:1839 · EN 1023:6717; WAVE8_MAP §3, §9.1–9.2, §10, §14.9, §14.19,
// §15, §17.5, §17.11). Crumbs «الرئيسية › الشحن والتوصيل (→ the owning tab: Late for a late one) › SH-90377».
// Actions (one size): AR right→left Primary «بلّغ المريض» sms · Outline «افتح تذكرة» message-text · Outline «اطبع
// البوليصة» document-text; EN mirrors AR (Print waybill · Open a ticket · Notify the patient, primary last). Below 1024 the
// round primary + ⋯. Not late: Open a ticket + Print (no Notify); delivered: Print only. Roles: notify / ticket / print =
// super + operations (others disabled with the reason).
// Main 736: Alert (late: earlier day Destructive «متأخرة يوم: OTO يقول … أرامكس بتحاول مرة ثانية اليوم قبل 8:00 م.»;
// today Warning) · «التتبع من OTO» timeline (done tick-circle · next clock · future empty) · «الطلب» rows. Side 360:
// «البوليصة» rows · «المريض» rows (stretched; «آخر رسالة» = the last message to the patient). One column below 1024.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link, usePathname } from '@/i18n/navigation'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { channelList, isLate, lateLabel, lateReason, shipmentById, trackingSteps } from '@/lib/domain/shipping'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { PageCrumbs, compactTrail } from '@/components/portal/app-shell/page-crumbs'
import { ActionsRow } from '@/components/portal/page-top'
import { InfoCard } from '@/components/portal/compositions/flow'
import { ActivityTimelineCard } from '@/components/portal/compositions/ops'
import { detailParent, matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { Ltr, useSettled, useShipAccess, useShipText, useShipmentActions } from '../shared'

const LINK = 'text-primary underline-offset-4 hover:underline focus-visible:underline'

export function ShipmentPage() {
  const tc = useTranslations('common')
  const tp = useTranslations('pages.shipping')
  const pathname = usePathname()
  const hydrated = useHydrated()
  const [id] = matchDetail('shipment', pathname) ?? []
  const shipment = useStore((s) => (id ? shipmentById(s, id) : null))
  const settled = useSettled(id === PLACEHOLDER, pathname)
  const parent = detailParent('shipment', shipment)
  const crumbs = [{ label: tc('home'), href: '/' }, { label: tp('title'), href: parent }, { label: shipment?.id ?? id ?? '' }]

  let body
  if (!hydrated || !settled) body = <LoadingCard />
  else if (!shipment) body = <RecordNotFound id={id} back={parent} />
  else body = <ShipmentView s={shipment} />

  return (
    <div data-slot="shipment-page" data-shipment={shipment?.id} data-status={shipment?.status} className="flex flex-col gap-6 max-lg:gap-4">
      <PageCrumbs items={compactTrail(crumbs)} />
      {body}
    </div>
  )
}

function ShipmentView({ s }) {
  const t = useTranslations('shipping.detail')
  const ta = useTranslations('shipping.actions')
  const tr = useTranslations('shipping')
  const x = useShipText()
  const access = useShipAccess()
  const acts = useShipmentActions(s)
  const user = useStore((st) => (st.data.users ?? []).find((u) => u.id === s.userId) ?? null)
  const late = isLate(s)
  const delivered = s.status === 'delivered'

  const print = { label: ta('printWaybill'), icon: 'document-text', onClick: acts.print, disabledReason: access.reason('shipping.handle') ?? undefined }
  const ticket = { label: ta('openTicket'), icon: 'message-text', onClick: acts.ticket, disabledReason: access.reason('shipping.ticket') ?? undefined }
  const notifyAction = { label: ta('notify'), icon: 'sms', compactIcon: 'sms', onClick: acts.notify, disabledReason: access.reason('shipping.notify') ?? undefined }
  // `export` slot = Print: AR reading order primary · secondary · export (Notify · Open ticket · Print), EN the mirror.
  const actions = delivered ? { export: print } : late ? { export: print, secondary: ticket, primary: notifyAction } : { export: print, secondary: ticket }

  const badge = lateLabel(s)
  const reason = lateReason(s)
  const alert = late
    ? t(s.nextAttempt ? 'alert' : 'alertNoRetry', { late: x.late(badge.days), reason: x.pick(reason), carrier: x.carrier(s.carrier), when: x.before(s.nextAttempt) })
    : null

  const steps = trackingSteps(s).map((st) => {
    let desc = '—'
    if (st.state === 'done') {
      const extra = st.carrier ? x.carrier(st.carrier) : st.note ? x.pick(st.note) : null
      desc = extra ? `${x.stamp(st.at)} · ${extra}` : x.stamp(st.at)
    } else if (st.state === 'current') {
      if (st.by) desc = x.beforeCaption(st.by)
      else if (s.status === 'preparing') desc = t('preparingNow')
      else if (st.key === 'delivered') desc = t('expected', { when: x.when(s.dueAt) })
    }
    return { key: st.key, title: t(`steps.${st.key}`), desc, state: st.state }
  })

  const items = [t('itemsValue', { items: s.items ?? 0 }), s.cooled ? t('cooled', { cooled: s.cooled }) : null].filter(Boolean).join(' · ')
  const order = [
    { key: 'order', label: t('orderNo'), value: s.orderRef, ltr: true },
    { key: 'pharmacy', label: t('pharmacy'), value: [x.pick(s.from), x.pick(s.branch)].filter(Boolean).join(' · ') },
    { key: 'items', label: t('items'), value: items },
    { key: 'fee', label: t('fee'), value: `${x.money(s.fee)} · ${x.speed(s.speed)}` },
  ]
  const kg = Number(((s.weightG ?? 0) / 1000).toFixed(2)).toString()
  const waybill = [
    { key: 'waybill', label: t('waybillNo'), value: s.waybill ?? '—', ltr: true },
    { key: 'carrier', label: t('carrier'), value: t('carrierVia', { carrier: x.carrier(s.carrier) }) },
    { key: 'chosenBy', label: t('chosenBy'), value: s.chosenBy ? tr(`carrierRule.${s.chosenBy}`) : '—' },
    { key: 'weight', label: t('weight'), value: t('weightValue', { kg }) },
  ]
  const last = s.lastMessage
  const patient = [
    {
      key: 'name',
      label: t('name'),
      value: user ? (
        <Link href={`/users/${encodeURIComponent(user.id)}`} className={LINK}>
          {x.pick(user.name)}
        </Link>
      ) : (
        '—'
      ),
    },
    { key: 'mobile', label: t('mobile'), value: user?.mobile ?? '—', ltr: true },
    { key: 'address', label: t('address'), value: x.pick(s.address) || '—' },
    { key: 'last', label: t('lastMessage'), value: last ? `${x.when(last.at)} · ${x.pick(channelList(last.channels))}` : '—' },
    ...(s.ticketIds?.length
      ? [
          {
            key: 'ticket',
            label: t('ticket'),
            value: (
              <span className="inline-flex flex-wrap justify-end gap-x-2">
                {s.ticketIds.map((tid) => (
                  <Link key={tid} href={`/bookings/tickets/${encodeURIComponent(tid)}`} className={LINK}>
                    <Ltr>{tid}</Ltr>
                  </Link>
                ))}
              </span>
            ),
          },
        ]
      : []),
  ]

  return (
    <>
      <ActionsRow actions={actions} />
      <div className="grid min-w-0 items-stretch gap-6 max-lg:gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
          {alert && (
            <Alert variant={badge.tone === 'warning' ? 'warning' : 'destructive'} icon="info-circle" data-slot="shipment-alert">
              <AlertDescription>{alert}</AlertDescription>
            </Alert>
          )}
          <ActivityTimelineCard title={t('tracking')} steps={steps} className="h-auto shadow-none" data-slot="shipment-tracking" />
          <InfoCard title={t('order')} rows={order} className="h-auto" data-slot="shipment-order" />
        </div>
        <div className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
          <InfoCard title={t('waybillCard')} rows={waybill} className="h-auto" data-slot="shipment-waybill" />
          <InfoCard title={t('patient')} rows={patient} className="h-auto flex-1" data-slot="shipment-patient" />
        </div>
      </div>
      {acts.dialogs}
    </>
  )
}
