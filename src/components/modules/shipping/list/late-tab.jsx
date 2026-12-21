'use client'

// Late `?tab=late` (AR C 1017:1172 · EN 1023:4371; 768 1018:2283 / 1023:7427; empty 1018:2815 / 1023:8115;
// WAVE8_MAP §2.2, §8.1–8.2, §15, §17.5). Actions: Outline «صدّر» (hidden below 1024). Alert Warning «3 شحنات تأخرت عن
// موعدها…» (count computed; no alert at 768). Table ≥ 1024 (reading order): الشحنة · السبب من OTO · متأخرة من · الوضع
// · المريض · ⋯ (Notify / View). Late badge from the demo clock (today Warning «متأخرة», earlier Destructive «متأخرة
// يوم»); ≥ 48 h late adds «افتح تذكرة» under it. Below 1024 cards (tile truck-fast; reason + notified lines). No late
// shipment (or ?state=empty) → Empty «ما فيه شحنات متأخرة» + Primary «شوف الشحنات» and the sidebar count hidden.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { needsTicket, shipmentHref, tabRows } from '@/lib/domain/shipping'
import { DataTable } from '@/components/nabdi/data-table'
import { HideNavCounts } from '@/components/portal/app-shell/page-crumbs'
import { IconTile } from '@/components/portal/icon-tile'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { CARD_LINK, CardLine, Ltr, ShipError, ShipLoading, ShipStateCard, ShipmentBadge, useShipAccess, useShipText } from '../shared'
import { ShippingTabsRow } from '../shell/tabs-row'
import { ShipmentCell, useRouteName } from './cells'
import { useShippingExport } from './export'
import { ShipmentMenu } from './shipments-tab'

export function LateTab({ forced } = {}) {
  const t = useTranslations('shipping.list')
  const ts = useTranslations('shipping.actions')
  const router = useRouter()
  const hydrated = useHydrated()
  const access = useShipAccess()
  const shipments = useStore((s) => s.data.shipments)
  const rows = React.useMemo(() => (forced === 'empty' ? [] : tabRows({ data: { shipments } }, 'late')), [shipments, forced])
  const doExport = useShippingExport()
  const actions = { export: { label: ts('export'), icon: 'export', onClick: () => doExport('late', rows), disabledReason: access.reason('shipping.export') ?? undefined } }

  let body
  if (forced === 'loading' || !hydrated) body = <ShipLoading />
  else if (forced === 'error') body = <ShipError onRetry={() => router.replace('/shipping?tab=late')} />
  else if (rows.length === 0)
    body = (
      <>
        <HideNavCounts only={['shipping']} />
        <ShipStateCard
          slot="shipping-late-empty"
          icon="truck-fast"
          title={t('late.empty.title')}
          body={t('late.empty.body')}
          action={{ label: t('late.empty.action'), href: '/shipping?tab=shipments', variant: 'default' }}
        />
      </>
    )
  else
    body = (
      <>
        <Alert variant="warning" className="max-lg:hidden" data-slot="shipping-late-alert">
          <AlertDescription>{t('late.alert', { count: rows.length })}</AlertDescription>
        </Alert>
        <LateTable rows={rows} />
        <LateCards rows={rows} />
      </>
    )

  return (
    <div data-slot="shipping-late" className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
      <ShippingTabsRow tab="late" actions={actions} />
      {body}
    </div>
  )
}

function LateStatus({ s }) {
  const t = useTranslations('shipping.list')
  return (
    <div className="flex flex-col items-start gap-1">
      <ShipmentBadge shipment={s} />
      {needsTicket(s) && <span className="type-caption text-warning-soft-foreground">{t('ticketHint')}</span>}
    </div>
  )
}

function LateTable({ rows }) {
  const t = useTranslations('shipping.list')
  const x = useShipText()
  const name = useRouteName()
  const columns = [
    { key: 'shipment', header: t('cols.shipment'), cell: (s) => <ShipmentCell s={s} meta="late" /> },
    { key: 'reason', header: t('cols.reason'), width: 210, cell: (s) => x.pick(s.late?.reason) },
    { key: 'since', header: t('cols.lateSince'), width: 150, cell: (s) => <span className="whitespace-nowrap">{x.when(s.late?.since ?? s.dueAt)}</span> },
    { key: 'status', header: t('cols.status'), width: 130, cell: (s) => <LateStatus s={s} /> },
    { key: 'patient', header: t('cols.patient'), width: 110, cell: (s) => (s.late?.patientNotified ? t('notified') : t('notNotified')) },
  ]
  return (
    <DataTable
      className="max-lg:hidden"
      columns={columns}
      rows={rows}
      rowHref={shipmentHref}
      rowLabel={(s) => `${name(s)} · ${s.id}`}
      rowActions={(s) => <ShipmentMenu s={s} withNotify tour={s === rows[0] ? 'late-notify' : undefined} />}
      actionsHeader={t('cols.actions')}
      caption={t('caption.late')}
    />
  )
}

/** 768 cards (C 1018:2283): tile truck-fast, name, «‏SH-90377 · أرامكس · جدة», Badge; reason + notified lines. */
function LateCards({ rows }) {
  const t = useTranslations('shipping.list')
  const x = useShipText()
  const name = useRouteName()
  return (
    <ul className="flex flex-col gap-4 lg:hidden" aria-label={t('caption.late')}>
      {rows.map((s) => (
        <li key={s.id} data-row={s.id}>
          <Card className="relative h-full gap-4 p-4 shadow-none hover:bg-muted/50 md:p-5">
            <div className="flex items-start gap-3">
              <IconTile icon="truck-fast" />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                <Link href={shipmentHref(s)} className={CARD_LINK}>
                  {name(s)}
                </Link>
                <span className="type-caption text-muted-foreground">
                  <Ltr>{s.id}</Ltr>
                  {` · ${x.carrier(s.carrier)} · ${x.city(s.city)}`}
                </span>
              </div>
              <ShipmentBadge shipment={s} />
            </div>
            <Separator />
            <ul className="flex flex-col gap-3 type-body-sm text-foreground">
              <CardLine icon="danger">{x.pick(s.late?.reason)}</CardLine>
              <CardLine icon="sms">{s.late?.patientNotified ? t('notifiedLine') : t('notNotifiedLine')}</CardLine>
            </ul>
          </Card>
        </li>
      ))}
    </ul>
  )
}
