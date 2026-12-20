'use client'

// Supply › Facilities section body (B 1025:923 / EN 1036:7936; WAVE6_MAP §2.2). Rendered by the Supply shell
// (builder A); it places its own page action through <SupplyActions>: Outline «صدّر» (1025:923, review M1). Body: 3 stat cards (platform figures: منشآت مسجّلة 264 «218 نشطة» ·
// مشتريات هالشهر 1.86 مليون ر.س «من 1 رجب» · أكبر منشأة الريحان «186 طلب هالشهر»), then ≥ 1024 the table
// (المنشأة · النوع · طلبات هالشهر · الوضع · المشتريات · ⋯) and < 1024 one column of cards (not drawn at 768: the
// Suppliers 768 card pattern). Rows → /supply/facilities/<id>. Status computed: buying blocked › open dispute ›
// no orders › active. AR branch words as Figma («14 فرع», «3 فروع», «فرعين», «فرع واحد»).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { AGGREGATES } from '@/data/seed'
import { recordHref } from '@/lib/domain/record-href'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { facilityStatus } from '@/lib/domain/supply-suppliers'
import { Icon } from '@/components/icons'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { StatCard } from '@/components/nabdi/stat-card'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Separator } from '@/components/ui/separator'
import { IconTile } from '@/components/portal/icon-tile'
import { ProviderRowMenu } from '@/components/modules/providers/shared/row-menu'
import { LoadingCard } from '@/components/modules/placeholder/placeholder-parts'
import { FacilityStatusBadge, IdMeta, useSupplyText } from '../suppliers/text'
import { useSupplyAccess } from '../shared/access'
import { useSupplyExport } from '../shared/export'
import { SupplyActions } from '../shared/top'

const agg = (key) => (AGGREGATES.supply?.facilities ?? []).find((s) => s.key === key) ?? null
const facilityHref = (f) => recordHref('facilities', f)
const rowsOf = (s) => (s.data.facilities ?? []).map((f) => ({ ...f, statusKey: facilityStatus(s, f) }))

/** «‏FC-0112 · 14 فرع · الرياض». */
export function useFacilityMeta() {
  const t = useTranslations('supply.facilities')
  const x = useSupplyText()
  return (f) => [t('branches', { n: f.branches ?? 0 }), f.city ? x.city(f.city) : x.pick(f.cityText)].filter(Boolean).join(' · ')
}

const riyals = (h) => Number(((h ?? 0) / 100).toFixed(2))

export function FacilitiesSection({ className }) {
  const t = useTranslations('supply.facilities.list')
  const tf = useTranslations('supply.facilities')
  const ts = useTranslations('supply')
  const x = useSupplyText()
  const access = useSupplyAccess()
  const doExport = useSupplyExport()
  const hydrated = useHydrated()
  const rows = useStore(rowsOf)
  // Export columns: id · name · type · branches · orders · status · purchases.
  const table = () => [
    ['id', 'facility', 'type', 'branches', 'orders', 'status', 'purchases'].map((k) => t(`export.${k}`)),
    ...rows.map((f) => [f.id, x.name(f), f.type ? tf(`types.${f.type}`) : '', f.branches ?? 0, f.ordersThisMonth ?? 0, x.facilityStatus(f.statusKey), riyals(f.spendThisMonth)]),
  ]
  const actions = { export: { label: ts('actions.export'), icon: 'export', onClick: () => doExport('facilities', table()), disabledReason: access.reason('supply.export') ?? undefined } }
  if (!hydrated) return <LoadingCard />
  return (
    <div data-slot="supply-facilities" className={className ?? 'flex min-w-0 flex-1 flex-col gap-6'}>
      <SupplyActions actions={actions} />
      <Stats />
      {rows.length ? (
        <>
          <FacilitiesTable rows={rows} />
          <FacilityCards rows={rows} />
        </>
      ) : (
        <Card className="items-center justify-center py-12 shadow-none">
          <Empty icon="hospital" title={t('empty.title')} description={t('empty.body')} />
        </Card>
      )}
    </div>
  )
}

function Stats() {
  const t = useTranslations('supply.facilities.list.stats')
  const x = useSupplyText()
  const registered = agg('registered')
  const purchases = agg('purchasesThisMonth')
  const top = agg('topFacility')
  return (
    <section aria-label={t('label')} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard label={t('registered')} icon="hospital" value={(registered?.value ?? 0).toLocaleString('en-US')} caption={x.pick(registered?.caption)} data-stat="registered" />
      <StatCard label={t('purchases')} icon="wallet-money" value={x.compact(purchases?.value ?? 0)} caption={x.pick(purchases?.caption)} data-stat="purchases" />
      <StatCard label={t('top')} icon="ticket-discount" value={x.pick(top?.value)} caption={x.pick(top?.caption)} data-stat="top" />
    </section>
  )
}

function FacilitiesTable({ rows }) {
  const t = useTranslations('supply.facilities')
  const x = useSupplyText()
  const meta = useFacilityMeta()
  const columns = [
    { key: 'name', header: t('list.cols.facility'), mobile: 'title', cell: (f) => <TwoLine value={x.name(f)} caption={<IdMeta id={f.id} rest={meta(f)} />} /> },
    { key: 'type', header: t('list.cols.type'), width: 140, cell: (f) => (f.type ? t(`types.${f.type}`) : '—') },
    { key: 'orders', header: t('list.cols.orders'), width: 130, cell: (f) => <bdi className="tabular-nums">{f.ordersThisMonth ?? 0}</bdi> },
    { key: 'status', header: t('list.cols.status'), width: 170, mobile: 'status', cell: (f) => <FacilityStatusBadge status={f.statusKey} /> },
    { key: 'purchases', header: t('list.cols.purchases'), width: 150, align: 'end', cell: (f) => <span className="type-price whitespace-nowrap">{x.money(f.spendThisMonth ?? 0)}</span> },
  ]
  const menu = (f) => (
    <ProviderRowMenu label={t('list.menu.options', { name: x.name(f) })} items={[{ key: 'open', label: t('list.menu.profile'), icon: 'eye', href: facilityHref(f) }]} />
  )
  return (
    <div data-slot="supply-facilities-table" className="max-lg:hidden">
      <DataTable columns={columns} rows={rows} rowHref={facilityHref} rowLabel={(f) => x.name(f)} actionsHeader={t('list.cols.actions')} rowActions={menu} caption={t('list.label')} />
    </div>
  )
}

function FacilityCards({ rows }) {
  const t = useTranslations('supply.facilities')
  const x = useSupplyText()
  const meta = useFacilityMeta()
  return (
    <ul data-slot="supply-facilities-cards" className="grid gap-4 lg:hidden" aria-label={t('list.label')}>
      {rows.map((f) => (
        <li key={f.id} data-row={f.id}>
          <Card className="relative h-full gap-4 p-4 shadow-none hover:bg-muted/50 md:p-5">
            <div className="flex items-start gap-3">
              <IconTile icon="hospital" />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                <Link
                  href={facilityHref(f)}
                  className="type-label text-foreground no-underline outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
                >
                  {x.name(f)}
                </Link>
                <IdMeta id={f.id} rest={meta(f)} className="type-caption text-muted-foreground" />
              </div>
              <FacilityStatusBadge status={f.statusKey} />
            </div>
            <Separator />
            <ul className="flex flex-col gap-3 type-body-sm text-foreground">
              <li className="flex items-center gap-2">
                <Icon name="receipt-2" size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
                <span className="min-w-0">{t('list.card.orders', { count: f.ordersThisMonth ?? 0 })}</span>
              </li>
              <li className="flex items-center gap-2">
                <Icon name="wallet-money" size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
                <span className="min-w-0">{t('list.card.purchases', { amount: x.money(f.spendThisMonth ?? 0) })}</span>
              </li>
            </ul>
          </Card>
        </li>
      ))}
    </ul>
  )
}
