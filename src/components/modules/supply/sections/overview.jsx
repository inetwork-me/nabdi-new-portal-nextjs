'use client'

// Overview `/supply` = `/supply/overview` (B AR 1025:55 · EN 1036:6701; WAVE6_MAP §2.1, §17 #13).
// Actions: Outline «صدّر» only (the latest orders + the week's numbers). Stats (4): supply sales (platform 1.86M, Up 14%),
// orders this week (412 from the week · «38 منها في الشحن»), buying facilities (218), approved suppliers (46 + approvals
// − suspensions · «وطلبين جديدة» computed). Then «يحتاج انتباهك» (computed: join requests ready for a check, open
// disputes with days left, duplicate groups) beside «هالأسبوع» (supplyWeekTotals: sales 486,300 · commission 4% 19,452 ·
// average order 1,180.34 · delivery 2 days · open disputes) at equal height, then «آخر الطلبات» (rows → the order page).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useHydrated } from '@/lib/store/use-store'
import { formatMoney } from '@/lib/money'
import { latestOrders, needsAttention, overviewStats, supplyExportRows, thisWeek } from '@/lib/domain/supply-sections'
import { Link } from '@/i18n/navigation'
import { DataTable } from '@/components/nabdi/data-table'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { IconTile } from '@/components/portal/icon-tile'
import { FlowCardHead, InfoRows, SeparatedList } from '@/components/portal/compositions/flow'
import { Ltr, OrderRowMenu, SupplyActions, SupplyLoading, SupplyStatsRow, useSupplyAccess, useSupplyExport, useSupplyText } from '../shared'
import { lookupsOf, useOrderColumns } from './order-cells'
import { useSupplyState } from './use-supply-state'

export function OverviewSection() {
  const t = useTranslations('supply.sections.overview')
  const ts = useTranslations('supply')
  const tc = useTranslations('supply.sections.orders')
  const x = useSupplyText()
  const access = useSupplyAccess()
  const doExport = useSupplyExport()
  const hydrated = useHydrated()
  const state = useSupplyState()
  const lookups = React.useMemo(() => lookupsOf(state), [state])
  const stats = React.useMemo(() => overviewStats(state), [state])
  const week = React.useMemo(() => thisWeek(state), [state])
  const attention = React.useMemo(() => needsAttention(state), [state])
  const latest = React.useMemo(() => latestOrders(state), [state])
  const columns = useOrderColumns(lookups, ['order', 'supplier', 'status', 'amount'], { firstHeader: t('latest.title') })

  const exportTable = () => {
    const keys = ['id', 'facility', 'supplier', 'at', 'items', 'status', 'itemsValue', 'vat', 'total', 'commission', 'supplierNet']
    return [
      keys.map((k) => tc(`export.${k}`)),
      ...supplyExportRows(state, 'overview', latest).map((r) => [r.id, x.pick(r.facility), x.pick(r.supplier), x.dayTime(r.at), r.items, x.status('supplyOrders', r.status), r.itemsValue, r.vat, r.total, r.commission, r.supplierNet]),
    ]
  }
  const actions = { export: { label: ts('actions.export'), icon: 'export', onClick: () => doExport('overview', exportTable()), disabledReason: access.reason('supply.export') ?? undefined } }

  const statValue = (s) => (s.unit === 'compact' ? formatMoney(s.value, x.locale, { compact: true, currency: false }) : x.num(s.value))
  const caption = (s) => {
    const c = s.caption
    if (c.key === 'aggregate') return x.pick(c.values.text)
    if (c.key === 'shipping') return t('captions.shipping', { n: c.values.n, num: x.num(c.values.n) })
    return t('captions.newRequests', { n: c.values.n, num: x.num(c.values.n) })
  }

  return (
    <>
      <SupplyActions actions={actions} />
      {!hydrated ? (
        <SupplyLoading stats={4} />
      ) : (
        <>
          <SupplyStatsRow label={t('statsLabel')} stats={stats.map((s) => ({ key: s.key, label: t(`stats.${s.key}`), icon: s.icon, value: statValue(s), caption: caption(s), trend: s.trend }))} />
          <div className="grid items-stretch gap-6 lg:grid-cols-2">
            <AttentionCard items={attention} />
            <Card data-slot="supply-this-week" className="h-full gap-2 shadow-none">
              <FlowCardHead title={t('week.title')} />
              <InfoRows
                rows={[
                  { key: 'sales', label: t('week.sales'), amount: week.sales },
                  { key: 'commission', label: <>{t('week.commission')} · <Ltr>{x.pct(week.rate)}</Ltr></>, amount: week.commission },
                  { key: 'average', label: t('week.average'), amount: week.average },
                  { key: 'delivery', label: t('week.delivery'), value: week.deliveryDays == null ? '—' : t('week.deliveryValue', { days: x.count('days', week.deliveryDays) }) },
                  { key: 'disputes', label: t('week.openDisputes'), value: x.num(week.openDisputes) },
                ]}
              />
            </Card>
          </div>
          <DataTable
            className="supply-latest-orders"
            columns={columns}
            rows={latest}
            rowHref={(o) => `/supply/orders/${o.id}`}
            rowLabel={(o) => `${o.id} · ${x.name(lookups.facilities.get(o.facilityId))}`}
            caption={t('latest.title')}
            actionsHeader={ts('actions.options', { name: '' }).trim()}
            rowActions={(o) => <OrderRowMenu order={o} />}
          />
        </>
      )}
    </>
  )
}

const ICON = { supplier: 'box', dispute: 'danger', duplicates: 'document-text' }

function AttentionCard({ items }) {
  const t = useTranslations('supply.sections.overview.attention')
  const x = useSupplyText()
  const row = (it) => {
    let title
    let meta
    if (it.kind === 'supplier') {
      title = t('supplier.title', { name: x.pick(it.name) })
      meta = (
        <>
          <Ltr>{it.id}</Ltr> · {t('supplier.meta', { done: it.done, total: it.total, num: x.num(it.done) })}
        </>
      )
    } else if (it.kind === 'dispute') {
      title = t.has(`dispute.drawn.${it.id}`) ? t(`dispute.drawn.${it.id}`) : t('dispute.title', { issue: x.pick(it.issue) })
      const left = it.daysLeft == null ? null : it.daysLeft > 0 ? t('dispute.left', { days: x.count('days', it.daysLeft) }) : t('dispute.lapsed')
      meta = (
        <>
          <Ltr>{it.id}</Ltr> · {x.pick(it.facilityName)}
          {left && <> · {left}</>}
        </>
      )
    } else {
      title = t('duplicates.title', { n: it.count, num: x.num(it.count) })
      const what = it.group && t.has(`duplicates.group.${it.group}`) ? t(`duplicates.group.${it.group}`) : x.pick(it.name)
      meta = t('duplicates.meta', { what, suppliers: x.count('suppliers', it.suppliers) })
    }
    return (
      <div key={`${it.kind}-${it.id}`} data-attention={it.kind} className="flex items-center gap-3 py-3">
        <IconTile icon={ICON[it.kind]} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="type-label-sm text-foreground">{title}</span>
          <span className="type-caption text-muted-foreground">{meta}</span>
        </div>
        <Button variant="outline" size="sm" asChild className="shrink-0 max-lg:h-11">
          <Link href={it.href}>{t(`${it.kind}.action`)}</Link>
        </Button>
      </div>
    )
  }
  return (
    <Card data-slot="supply-attention" className="h-full gap-2 shadow-none">
      <FlowCardHead title={t('title')} />
      {items.length ? (
        <div className="flex flex-col">
          <SeparatedList>{items.map(row)}</SeparatedList>
        </div>
      ) : (
        <p className="py-3 type-body-sm text-muted-foreground">{t('empty')}</p>
      )}
    </Card>
  )
}
