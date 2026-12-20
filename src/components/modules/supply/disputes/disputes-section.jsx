'use client'

// Disputes & returns section `/supply/disputes` (B 1027:1954 / EN 1036:10726; empty 1034:6430 / EN 1036:19783;
// WAVE6_MAP §2.5, §8.3, §14.1). Rendered in the Supply shell (side nav + actions row). Actions: Outline «صدّر».
// Stats (3, equal height): open disputes (computed, «باقي على مهلتها يومين» from disputeDaysLeft) · returns this month
// (aggregate) · average resolution (aggregate). Table (reading order): Case (facility + «‏DR-0142 · قفازات تالفة») ·
// Supplier · Type · Status · Amount · ⋯; rows open `/supply/disputes/<id>` (DR- and RT- share the route).
// Empty (lead decision): with no open dispute the side nav and the stats stay and only the list shows the Figma Empty
// («ما فيه نزاعات مفتوحة» + Primary «افتح الطلبات»); the returns and closed cases stay one tap away («اعرض البلاغات
// الثانية · 3», new). Figma's empty frame drops the side nav and stats (a reported difference).
// Deadline lapse: on load, any open dispute past its deadline closes as a refund to the facility (never under the demo
// clock; supply-disputes.js applyLapsedDisputes).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { AGGREGATES } from '@/data/seed'
import { getState } from '@/lib/store/store'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { primaryRightmost } from '@/lib/reading-order'
import { disputeRows, hasLapsed, openDisputeStat, settleLapsedDisputes, supplierOf } from '@/lib/domain/supply-disputes'
import { Link, useRouter } from '@/i18n/navigation'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { RowMenuTrigger } from '@/components/portal/row-menu-trigger'
import { SupplyStatusBadge, useSupplyAccess, useSupplyExport, useSupplyText } from '../shared'
import { SupplyActions } from '../shared/top'
import { SupplyLoading, SupplyStatsRow } from '../shared/parts'

const agg = (key) => (AGGREGATES.supply?.disputes ?? []).find((s) => s.key === key) ?? null
const href = (d) => `/supply/disputes/${encodeURIComponent(d.id)}`

/** Close lapsed disputes once the browser document is in use (a no-op on the fixed demo clock). */
export function useSettleLapsed() {
  const hydrated = useHydrated()
  React.useEffect(() => {
    if (hydrated && hasLapsed(getState())) settleLapsedDisputes({})
  }, [hydrated])
}

export function DisputesSection() {
  const t = useTranslations('supply.disputes')
  const ts = useTranslations('supply')
  const td = useTranslations('data')
  const x = useSupplyText()
  const access = useSupplyAccess()
  const exportFile = useSupplyExport()
  const hydrated = useHydrated()
  const state = useStore()
  useSettleLapsed()
  const rows = React.useMemo(() => disputeRows(state), [state])
  const stat = openDisputeStat(state)
  const [showOthers, setShowOthers] = React.useState(false)

  const typeOf = (d) => td(`disputeKind.${d.kind}`)
  const statusText = (d) => (d.status === 'closed' && d.resolution ? ts('status.disputes.closedWith', { resolution: td(`disputeResolution.${d.resolution}`) }) : x.status('disputes', d.status))
  const doExport = () =>
    exportFile('disputes', [
      [t('table.case'), t('details.facility'), t('table.supplier'), t('table.type'), t('table.status'), t('table.amount')],
      ...rows.map((d) => [d.id, x.pick(d.facilityName), x.short(supplierOf(state, d)), typeOf(d), statusText(d), Number(((d.amount ?? 0) / 100).toFixed(2))]),
    ])
  const actions = { export: { label: ts('actions.export'), icon: 'export', onClick: doExport, disabledReason: access.reason('supply.export') ?? undefined } }

  if (!hydrated)
    return (
      <>
        <SupplyActions actions={actions} />
        <SupplyLoading stats={3} />
      </>
    )

  const returns = agg('returnsThisMonth')
  const avg = agg('avgResolution')
  const stats = [
    { key: 'open', label: t('stats.open'), icon: 'danger', value: x.num(stat.count), caption: stat.daysLeft == null ? t('stats.openNone') : t('stats.openCaption', { n: stat.daysLeft }) },
    { key: 'returns', label: t('stats.returns'), icon: 'refresh', value: x.num(returns?.value ?? 0), caption: x.pick(returns?.caption) },
    { key: 'avg', label: t('stats.avg'), icon: 'timer-1', value: x.count('days', avg?.value ?? 0), caption: x.pick(avg?.caption) },
  ]
  const empty = stat.count === 0

  return (
    <div data-slot="supply-disputes" data-empty={empty || undefined} className="flex flex-col gap-6">
      <SupplyActions actions={actions} />
      <SupplyStatsRow stats={stats} label={t('title')} />
      {empty && <DisputesEmpty others={rows.length} showOthers={showOthers} onShowOthers={() => setShowOthers(true)} />}
      {(!empty || showOthers) && rows.length > 0 && <DisputesTable rows={rows} state={state} statusText={statusText} typeOf={typeOf} />}
    </div>
  )
}

/** Figma 1034:6430's Empty (icon tick-circle, Primary «افتح الطلبات») + the new «اعرض البلاغات الثانية · N». */
function DisputesEmpty({ others, showOthers, onShowOthers }) {
  const t = useTranslations('supply.disputes.empty')
  const locale = useLocale()
  const buttons = [
    others > 0 && !showOthers && (
      <Button key="others" variant="outline" onClick={onShowOthers} className="max-lg:h-11" data-testid="disputes-show-others">
        {t('others', { n: others })}
      </Button>
    ),
    <Button key="orders" asChild className="max-lg:h-11">
      <Link href="/supply/orders">{t('action')}</Link>
    </Button>,
  ].filter(Boolean)
  return (
    <Card data-slot="supply-disputes-empty" data-testid="disputes-empty" className="items-center justify-center py-12 shadow-none">
      <Empty icon="tick-circle" title={t('title')} description={t('body')} action={primaryRightmost(buttons, locale)} className="max-w-[420px]" />
    </Card>
  )
}

function DisputesTable({ rows, state, statusText, typeOf }) {
  const t = useTranslations('supply.disputes')
  const ts = useTranslations('supply.actions')
  const x = useSupplyText()
  const columns = [
    {
      key: 'case',
      header: t('table.case'),
      mobile: 'title',
      cell: (d) => <TwoLine value={x.pick(d.facilityName)} caption={t('table.meta', { id: d.id, issue: x.pick(d.issue) })} />,
    },
    { key: 'supplier', header: t('table.supplier'), mobile: 'meta', cell: (d) => x.short(supplierOf(state, d)) },
    { key: 'type', header: t('table.type'), hideBelow: 'lg', cell: (d) => typeOf(d) },
    { key: 'status', header: t('table.status'), mobile: 'status', cell: (d) => <SupplyStatusBadge kind="disputes" status={d.status} resolution={d.resolution} /> },
    { key: 'amount', header: t('table.amount'), align: 'end', mobile: 'amount', cell: (d) => <span className="whitespace-nowrap tabular-nums">{x.money(d.amount)}</span> },
  ]
  return (
    <div data-testid="disputes-table">
    <DataTable
      caption={t('table.caption')}
      columns={columns}
      rows={rows}
      rowHref={href}
      rowLabel={(d) => `${d.id} · ${x.pick(d.facilityName)} · ${statusText(d)}`}
      actionsHeader={ts('options', { name: '' }).trim()}
      rowActions={(d) => <RowMenu d={d} />}
    />
    </div>
  )
}

function RowMenu({ d }) {
  const ts = useTranslations('supply.actions')
  const label = ts('options', { name: d.id })
  const items = [
    { key: 'open', label: ts('open'), icon: 'eye', href: href(d) },
    d.orderId && { key: 'order', label: ts('openOrder'), icon: 'receipt-2', href: `/supply/orders/${encodeURIComponent(d.orderId)}` },
    d.facilityId && { key: 'facility', label: ts('openFacility'), icon: 'hospital', href: `/supply/facilities/${encodeURIComponent(d.facilityId)}` },
    d.supplierId && { key: 'supplier', label: ts('openSupplier'), icon: 'box', href: `/supply/suppliers/${encodeURIComponent(d.supplierId)}` },
  ].filter(Boolean)
  return <MenuWithLinks label={label} items={items} />
}

/** ResponsiveMenu whose rows navigate (next-intl router). */
export function MenuWithLinks({ label, items }) {
  const router = useRouter()
  return <ResponsiveMenu title={label} trigger={<RowMenuTrigger label={label} />} items={items.map((it) => ({ key: it.key, label: it.label, icon: it.icon, onSelect: () => router.push(it.href) }))} />
}
