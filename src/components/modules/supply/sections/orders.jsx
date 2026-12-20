'use client'

// Orders `/supply/orders` (B AR 1025:2072 · EN 1036:9805; WAVE6_MAP §2.4, §15 Orders).
// Actions: Outline «صدّر» (.xlsx of the filtered orders, audit entry; no patient details). Stats (3): orders this week
// (412 · 486,300 from the week) · waiting for the supplier (17 from the store, «أقدمها من أمس») · shipped (platform 38,
// «مع OTO»). Filters (not drawn; DS Filter Bar as in Wave 4): search (order id · facility · supplier) + status + supplier.
// Table: the 5 drawn rows first (Figma's order), then the rest newest first, behind «اعرض N طلب زيادة» (21 orders).
// Rows → `/supply/orders/<id>` (SO-20470's dispute is linked from its order page); row ⋯: open order / supplier /
// facility · message the supplier (role supply.message).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useHydrated } from '@/lib/store/use-store'
import {
  ORDERS_PAGE,
  ORDER_STATUSES,
  filterOrders,
  orderRows,
  orderStats,
  orderSuppliers,
  supplyExportRows,
} from '@/lib/domain/supply-sections'
import { DataTable } from '@/components/nabdi/data-table'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  MessageDialog,
  SupplyActions,
  SupplyLoading,
  SupplyRowMenu,
  SupplyShowMore,
  SupplyStateCard,
  SupplyStatsRow,
  useSupplyAccess,
  useSupplyExport,
  useSupplyText,
} from '../shared'
import { lookupsOf, useOrderColumns } from './order-cells'
import { useSupplyState } from './use-supply-state'

const ALL = 'all'
const NO_FILTERS = { q: '', status: ALL, supplier: ALL }

function FilterSelect({ value, onValueChange, options, label }) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger aria-label={label} className="w-full max-lg:h-11">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function OrdersSection() {
  const t = useTranslations('supply.sections.orders')
  const ts = useTranslations('supply')
  const x = useSupplyText()
  const access = useSupplyAccess()
  const doExport = useSupplyExport()
  const hydrated = useHydrated()
  const state = useSupplyState()
  const lookups = React.useMemo(() => lookupsOf(state), [state])
  const [filters, setFilters] = React.useState(NO_FILTERS)
  const [shown, setShown] = React.useState(ORDERS_PAGE)
  const [message, setMessage] = React.useState(null) // order
  const all = React.useMemo(() => orderRows(state), [state])
  const rows = React.useMemo(() => filterOrders(state, all, filters), [state, all, filters])
  const stats = React.useMemo(() => orderStats(state), [state])
  const suppliers = React.useMemo(() => orderSuppliers(state), [state])
  const columns = useOrderColumns(lookups)
  const visible = rows.slice(0, shown)
  const more = rows.length - visible.length

  const change = (fn) => {
    setFilters(fn)
    setShown(ORDERS_PAGE)
  }
  const set = (k) => (v) => change((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const changed = (filters.q ? 1 : 0) + (filters.status !== ALL ? 1 : 0) + (filters.supplier !== ALL ? 1 : 0)

  const exportTable = () => {
    const keys = ['id', 'facility', 'supplier', 'at', 'items', 'status', 'itemsValue', 'vat', 'total', 'commission', 'supplierNet']
    return [
      keys.map((k) => t(`export.${k}`)),
      ...supplyExportRows(state, 'orders', rows).map((r) => [r.id, x.pick(r.facility), x.pick(r.supplier), x.dayTime(r.at), r.items, x.status('supplyOrders', r.status), r.itemsValue, r.vat, r.total, r.commission, r.supplierNet]),
    ]
  }
  const actions = { export: { label: ts('actions.export'), icon: 'export', onClick: () => doExport('orders', exportTable()), disabledReason: access.reason('supply.export') ?? undefined } }

  const caption = (s) => {
    const c = s.caption
    if (c.key === 'money') return x.money(c.values.amount)
    if (c.key === 'oldest') {
      const d = c.values.days
      if (d == null) return t('captions.noneWaiting')
      return d <= 0 ? t('captions.oldestToday') : d === 1 ? t('captions.oldestYesterday') : t('captions.oldestDays', { days: x.count('days', d) })
    }
    return x.pick(c.values.text)
  }

  const menu = (o) => {
    const s = lookups.suppliers.get(o.supplierId)
    return (
      <SupplyRowMenu
        label={ts('actions.options', { name: o.id })}
        items={[
          { key: 'order', label: ts('actions.openOrder'), icon: 'receipt-2', href: `/supply/orders/${o.id}` },
          { key: 'supplier', label: ts('actions.openSupplier'), icon: 'box', href: `/supply/suppliers/${o.supplierId}` },
          { key: 'facility', label: ts('actions.openFacility'), icon: 'hospital', href: `/supply/facilities/${o.facilityId}` },
          s && { key: 'message', label: ts('actions.messageSupplier'), icon: 'sms', separatorBefore: true, onSelect: () => setMessage(o), disabledReason: access.reason('supply.message') },
        ]}
      />
    )
  }

  const statuses = [{ value: ALL, label: t('filters.allStatuses') }, ...ORDER_STATUSES.map((k) => ({ value: k, label: x.status('supplyOrders', k) }))]
  const supplierOptions = [{ value: ALL, label: t('filters.allSuppliers') }, ...suppliers.map((s) => ({ value: s.id, label: x.short(s) }))]

  return (
    <>
      <SupplyActions actions={actions} />
      {!hydrated ? (
        <SupplyLoading />
      ) : (
        <>
          <SupplyStatsRow label={t('statsLabel')} stats={stats.map((s) => ({ key: s.key, label: t(`stats.${s.key}`), icon: s.icon, value: x.num(s.value), caption: caption(s) }))} />
          <FilterBar
            breakpoint="lg"
            search={{ value: filters.q, onChange: set('q'), placeholder: t('filters.search'), shortcut: 'hint' }}
            controls={[
              <FilterSelect key="status" label={t('filters.status')} value={filters.status} onValueChange={set('status')} options={statuses} />,
              <FilterSelect key="supplier" label={t('filters.supplier')} value={filters.supplier} onValueChange={set('supplier')} options={supplierOptions} />,
            ]}
            slotClassNames={['w-45', 'w-45']}
            onReset={() => change(NO_FILTERS)}
            resetDisabled={!changed}
            activeCount={changed}
            results={<span data-testid="supply-orders-count">{t('count', { shown: x.num(visible.length), total: x.num(rows.length), n: rows.length })}</span>}
          />
          {rows.length === 0 ? (
            <SupplyStateCard slot="supply-orders-no-results" icon="search-status" title={t('noResults.title')} body={t('noResults.body')} action={{ label: t('noResults.action'), icon: 'refresh', onClick: () => change(NO_FILTERS) }} />
          ) : (
            <>
              <DataTable
                columns={columns}
                rows={visible}
                rowHref={(o) => `/supply/orders/${o.id}`}
                rowLabel={(o) => `${o.id} · ${x.name(lookups.facilities.get(o.facilityId))}`}
                rowActions={menu}
                actionsHeader={t('cols.actions')}
                caption={t('caption')}
              />
              {more > 0 && <SupplyShowMore label={t('showMore', { n: more, num: x.num(more) })} onClick={() => setShown(Infinity)} />}
            </>
          )}
        </>
      )}
      <MessageDialog
        target="supplier"
        record={message ? lookups.suppliers.get(message.supplierId) : null}
        about={message?.id ?? null}
        open={Boolean(message)}
        onOpenChange={(o) => !o && setMessage(null)}
      />
    </>
  )
}
