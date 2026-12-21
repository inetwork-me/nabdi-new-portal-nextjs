'use client'

// Shipments `/shipping` = `?tab=shipments` (AR C 1017:55 · EN 1023:2913; WAVE8_MAP §2.1, §15, §17.5, §17.13).
// Actions: Outline «صدّر» only (hidden below 1024). Stats (reading order): شحنات اليوم 486 [aggregate] · وصلت في وقتها
// ‪96.2%‬ [aggregate] · متأخرة 3 (computed, «أقدمها من أمس») · متوسط التوصيل 5.4 ساعات [aggregate]. Filter Bar: count
// «8 شحنات من 486» (computed rows «من» the aggregate) · search (order / SH / waybill / name) · zone · status · «مسح
// الفلاتر». Table ≥ 1024 (reading order): الشحنة · شركة الشحن · المنطقة · الوضع · الموعد · ⋯; below 1024 cards (tile
// truck-fast, name, «‏SH · order», Badge; zone + due lines). Every row → its shipment page.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { SHIPMENT_STATUSES, filterShipments, isLate, shipmentHref, shipmentStats, shipmentsTotal, tabRows } from '@/lib/domain/shipping'
import { DataTable } from '@/components/nabdi/data-table'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { StatCard } from '@/components/nabdi/stat-card'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { RowMenuTrigger } from '@/components/portal/row-menu-trigger'
import { IconTile } from '@/components/portal/icon-tile'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CARD_LINK, CardLine, Ltr, ShipError, ShipLoading, ShipStateCard, ShipmentBadge, useShipAccess, useShipText, useShipmentActions } from '../shared'
import { ShippingTabsRow } from '../shell/tabs-row'
import { ShipmentCell, useRouteName, useZoneLine } from './cells'
import { useShippingExport } from './export'

const ALL = 'all'
const NO_FILTERS = { q: '', zone: ALL, status: ALL }

export function FilterSelect({ value, onValueChange, options, label }) {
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

function ShipmentStats({ state }) {
  const t = useTranslations('shipping.list.stats')
  const x = useShipText()
  const stats = shipmentStats(state)
  const value = (s) => (s.unit === 'percent' ? (x.locale === 'ar' ? `‪${Number((s.value * 100).toFixed(1))}%‬` : `${Number((s.value * 100).toFixed(1))}%`) : s.unit === 'hours' ? t('hours', { value: s.value }) : x.num(s.value))
  const caption = (s) => (s.caption?.key ? t(s.caption.key) : x.pick(s.caption))
  return (
    <section aria-label={t('label')} data-slot="shipping-stats" className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 lg:grid-cols-4 lg:gap-6">
      {stats.map((s) => (
        <StatCard key={s.key} data-stat={s.key} label={t(s.key)} icon={s.icon} value={value(s)} caption={caption(s)} className="h-full" />
      ))}
    </section>
  )
}

export function ShipmentsTab({ forced } = {}) {
  const t = useTranslations('shipping.list')
  const ts = useTranslations('shipping.actions')
  const router = useRouter()
  const hydrated = useHydrated()
  const access = useShipAccess()
  const x = useShipText()
  const shipments = useStore((s) => s.data.shipments)
  const users = useStore((s) => s.data.users)
  const zones = useStore((s) => s.data.zones)
  const state = React.useMemo(() => ({ data: { shipments, users, zones } }), [shipments, users, zones])
  const [filters, setFilters] = React.useState(NO_FILTERS)
  const rows = React.useMemo(() => filterShipments(state, tabRows(state, 'shipments'), filters), [state, filters])
  const doExport = useShippingExport()

  const set = (k) => (v) => setFilters((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const changed = (filters.q ? 1 : 0) + (filters.zone !== ALL ? 1 : 0) + (filters.status !== ALL ? 1 : 0)
  const actions = { export: { label: ts('export'), icon: 'export', onClick: () => doExport('shipments', rows), disabledReason: access.reason('shipping.export') ?? undefined } }

  const zoneOptions = [{ value: ALL, label: t('filters.allZones') }, ...(zones ?? []).map((z) => ({ value: z.id, label: x.pick(z.name) }))]
  const statusOptions = [{ value: ALL, label: t('filters.allStatuses') }, ...SHIPMENT_STATUSES.map((k) => ({ value: k, label: x.status(k) }))]
  const total = shipmentsTotal()
  const countText = t('filters.count', { shown: rows.length, num: x.num(rows.length), total: x.num(total) })

  let body
  if (forced === 'loading' || !hydrated) body = <ShipLoading stats />
  else if (forced === 'error') body = <ShipError onRetry={() => router.replace('/shipping?tab=shipments')} />
  else
    body = (
      <>
        <ShipmentStats state={state} />
        <FilterBar
          breakpoint="lg"
          search={{ value: filters.q, onChange: set('q'), placeholder: t('filters.search'), shortcut: 'hint' }}
          controls={[
            <FilterSelect key="zone" label={t('filters.zoneLabel')} value={filters.zone} onValueChange={set('zone')} options={zoneOptions} />,
            <FilterSelect key="status" label={t('filters.statusLabel')} value={filters.status} onValueChange={set('status')} options={statusOptions} />,
          ]}
          slotClassNames={['w-45', 'w-40']}
          onReset={() => setFilters(NO_FILTERS)}
          resetDisabled={!changed}
          activeCount={changed}
          results={<span data-testid="shipping-count">{countText}</span>}
        />
        {rows.length === 0 ? (
          <ShipStateCard slot="shipping-no-results" icon="truck-fast" title={t('filters.noResults.title')} body={t('filters.noResults.body')} action={{ label: t('filters.noResults.action'), icon: 'refresh', onClick: () => setFilters(NO_FILTERS) }} />
        ) : (
          <>
            <ShipmentsTable rows={rows} />
            <ShipmentCards rows={rows} />
          </>
        )}
      </>
    )

  return (
    <div data-slot="shipping-shipments" className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
      <ShippingTabsRow tab="shipments" actions={actions} />
      {body}
    </div>
  )
}

/** The ⋯ menu of a shipment row: «شوف الشحنة» (+ «بلّغ المريض» on a late one). */
export function ShipmentMenu({ s, withNotify = isLate(s), tour }) {
  const t = useTranslations('shipping.list')
  const ts = useTranslations('shipping.actions')
  const router = useRouter()
  const access = useShipAccess()
  const acts = useShipmentActions(s)
  const label = ts('options', { name: s.id })
  const reason = access.reason('shipping.notify')
  const items = [
    withNotify && { key: 'notify', label: reason ? <MenuReason label={t('menu.notify')} reason={reason} /> : t('menu.notify'), icon: 'sms', disabled: Boolean(reason), onSelect: acts.notify },
    { key: 'view', label: t('menu.view'), icon: 'eye', onSelect: () => router.push(shipmentHref(s)) },
  ].filter(Boolean)
  return (
    <>
      <ResponsiveMenu title={label} trigger={<RowMenuTrigger label={label} data-testid={`menu-${s.id}`} data-tour={tour} />} items={items} />
      {acts.dialogs}
    </>
  )
}

/** A disabled menu row with its reason as a muted caption (role-only, never hidden). */
export function MenuReason({ label, reason }) {
  return (
    <span className="flex flex-col">
      <span>{label}</span>
      <span className="type-caption text-muted-foreground">{reason}</span>
    </span>
  )
}

function ShipmentsTable({ rows }) {
  const t = useTranslations('shipping.list')
  const x = useShipText()
  const name = useRouteName()
  const zoneLine = useZoneLine()
  const columns = [
    { key: 'shipment', header: t('cols.shipment'), cell: (s) => <ShipmentCell s={s} /> },
    { key: 'carrier', header: t('cols.carrier'), width: 130, cell: (s) => x.carrier(s.carrier) },
    { key: 'zone', header: t('cols.zone'), width: 190, cell: (s) => zoneLine(s) },
    { key: 'status', header: t('cols.status'), width: 130, cell: (s) => <ShipmentBadge shipment={s} /> },
    { key: 'due', header: t('cols.due'), width: 150, cell: (s) => <span className="whitespace-nowrap">{x.when(s.dueAt)}</span> },
  ]
  return (
    <DataTable
      className="max-lg:hidden"
      columns={columns}
      rows={rows}
      rowHref={shipmentHref}
      rowLabel={(s) => `${name(s)} · ${s.id}`}
      rowActions={(s) => <ShipmentMenu s={s} />}
      actionsHeader={t('cols.actions')}
      caption={t('caption.shipments')}
    />
  )
}

function ShipmentCards({ rows }) {
  const t = useTranslations('shipping.list')
  const x = useShipText()
  const name = useRouteName()
  const zoneLine = useZoneLine()
  return (
    <ul className="flex flex-col gap-4 lg:hidden" aria-label={t('caption.shipments')}>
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
                  {' · '}
                  <Ltr>{s.orderRef}</Ltr>
                </span>
              </div>
              <ShipmentBadge shipment={s} />
            </div>
            <Separator />
            <ul className="flex flex-col gap-3 type-body-sm text-foreground">
              <CardLine icon="location">{`${zoneLine(s)} · ${x.carrier(s.carrier)}`}</CardLine>
              <CardLine icon="timer-1">{x.when(s.dueAt)}</CardLine>
            </ul>
          </Card>
        </li>
      ))}
    </ul>
  )
}
