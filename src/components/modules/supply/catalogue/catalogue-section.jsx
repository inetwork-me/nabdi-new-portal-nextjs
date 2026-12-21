'use client'

// Unified catalogue section `/supply/catalogue` (B 1027:3049 / EN 1036:12460; no duplicates 1034:6750 / EN 1036:20373;
// WAVE6_MAP §2.7, §8.4, §14.1). Rendered in the Supply shell. Actions: Outline «صدّر» + Primary «أضف منتج للكتالوج»
// (`box`, role supply.catalogue → AddItemDialog; Figma doesn't wire it).
// Stats (3, equal height): catalogue items (aggregate 3,412 + added − merged) · duplicates to merge (computed) · items to
// review (computed). Duplicates: Warning Alert «لقينا 3 منتجات شكلها نفس المنتج…» + Outline sm «ادمجها» (new), and the
// three duplicate rows open the Merge dialog (1032:6369). With no duplicates the alert becomes the Figma Empty «ما فيه
// منتجات مكررة» + Primary «افتح الكتالوج» (lead decision: the side nav, stats and table stay; Figma's frame shows the
// Empty alone, a reported difference).
// Search + filters (not drawn; DS Filter Bar, compact below 1024 with 44 px targets): search by name / id / barcode,
// status («في الكتالوج» = what Figma lists · المكررة · الموحّدة · بانتظار المراجعة), category. No results → Empty.
// Table (reading order): Product (name + «‏CT-1180 · الأساسي») · Supplier · Category · Status · Price («من 28 ر.س»).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { AGGREGATES } from '@/data/seed'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { primaryRightmost } from '@/lib/reading-order'
import { duplicateGroups } from '@/lib/domain/supply'
import { CATEGORIES, STATUS_FILTERS, catalogueRows, catalogueStats, groupOf, priceOf, supplierCountOf } from '@/lib/domain/supply-catalogue'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { RowMenuTrigger } from '@/components/portal/row-menu-trigger'
import { useRouter } from '@/i18n/navigation'
import { SupplyStatusBadge, useSupplyAccess, useSupplyExport, useSupplyText } from '../shared'
import { SupplyActions } from '../shared/top'
import { supplierLinks } from '../shared/row-menus'
import { SupplyLoading, SupplyStatsRow } from '../shared/parts'
import { AddItemDialog, MergeItemsDialog } from './dialogs'

const INITIAL = { query: '', status: 'listed', category: 'all' }
/** «في 18 فئة» / "In 18 categories" (platform figure, aggregates). */
const TOTAL_CAPTION = (AGGREGATES.supply?.catalogue ?? []).find((s) => s.key === 'products')?.caption ?? null

export function CatalogueSection() {
  const t = useTranslations('supply.catalogue')
  const ts = useTranslations('supply')
  const x = useSupplyText()
  const access = useSupplyAccess()
  const exportFile = useSupplyExport()
  const hydrated = useHydrated()
  const state = useStore()
  const [filters, setFilters] = React.useState(INITIAL)
  const [merge, setMerge] = React.useState(null) // barcode
  const [adding, setAdding] = React.useState(false)
  const tableRef = React.useRef(null)

  const rows = React.useMemo(() => catalogueRows(state, filters, x.pick), [state, filters, x.pick])
  const groups = React.useMemo(() => duplicateGroups(state), [state])
  const stats = catalogueStats(state)
  const supplierName = (id) => x.short((state.data.suppliers ?? []).find((s) => s.id === id))

  const supplierCell = (c) => {
    const n = supplierCountOf(c)
    if (n > 1) return x.count('suppliers', n)
    return c.supplierIds?.[0] ? supplierName(c.supplierIds[0]) : '—'
  }
  const noteOf = (c) => {
    if (c.status === 'pendingReview') return t('table.added', { day: x.day(c.addedOn) })
    if (c.status === 'unified' && supplierCountOf(c) > 1) return x.count('suppliers', supplierCountOf(c))
    if (c.addedBy && !c.offers?.length) return t('table.noOffers')
    return x.pick(c.note)
  }
  const priceText = (c) => {
    const p = priceOf(c)
    if (p.price == null) return '—'
    return p.from ? t('table.priceFrom', { amount: x.money(p.price) }) : x.money(p.price)
  }
  const statusText = (c) => x.status('catalogue', c.status)
  const doExport = () =>
    exportFile('catalogue', [
      [t('table.product'), 'ID', t('table.supplier'), t('table.category'), t('table.status'), t('table.price')],
      ...rows.map((c) => [x.pick(c.name), c.id, supplierCell(c), x.category(c.category), statusText(c), priceText(c)]),
    ])
  const actions = {
    export: { label: ts('actions.export'), icon: 'export', onClick: doExport, disabledReason: access.reason('supply.export') ?? undefined },
    primary: { label: ts('actions.addItem'), icon: 'box', compactIcon: 'box', onClick: () => setAdding(true), disabledReason: access.reason('supply.catalogue') ?? undefined },
  }

  const openCatalogue = () => {
    setFilters(INITIAL)
    const el = tableRef.current
    el?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
    el?.querySelector('a, [tabindex="0"], input')?.focus?.({ preventScroll: true })
  }

  if (!hydrated)
    return (
      <>
        <SupplyActions actions={actions} />
        <SupplyLoading stats={3} />
      </>
    )

  const changed = (filters.query ? 1 : 0) + (filters.status !== INITIAL.status ? 1 : 0) + (filters.category !== INITIAL.category ? 1 : 0)
  const set = (k) => (v) => setFilters((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))

  return (
    <div data-slot="supply-catalogue" data-duplicates={stats.duplicates} className="flex flex-col gap-6">
      <SupplyActions actions={actions} />
      <SupplyStatsRow
        label={t('title')}
        stats={[
          { key: 'total', label: t('stats.total'), icon: 'document-text', value: x.num(stats.total), caption: x.pick(TOTAL_CAPTION) },
          { key: 'duplicates', label: t('stats.duplicates'), icon: 'warning-2', value: x.num(stats.duplicates), caption: t('stats.duplicatesCaption') },
          { key: 'pending', label: t('stats.pending'), icon: 'timer-1', value: x.num(stats.pendingReview), caption: t('stats.pendingCaption') },
        ]}
      />
      {groups.length > 0 ? (
        <Alert
          variant="warning"
          icon="danger"
          data-testid="catalogue-duplicates-alert"
          action={
            <Button variant="outline" size="sm" onClick={() => setMerge(groups[0].barcode)} data-tour="catalogue-merge" className="max-lg:h-11">
              {t('alertAction')}
            </Button>
          }
        >
          <AlertDescription>{t('alert', { n: stats.duplicates })}</AlertDescription>
        </Alert>
      ) : (
        <NoDuplicates onOpen={openCatalogue} />
      )}
      <div ref={tableRef} className="flex scroll-mt-24 flex-col gap-4">
        <FilterBar
          breakpoint="lg"
          search={{ value: filters.query, onChange: set('query'), placeholder: t('filters.search') }}
          controls={[
            <ResponsiveSelect key="status" aria-label={t('filters.status')} title={t('filters.status')} value={filters.status} onValueChange={set('status')} options={STATUS_FILTERS.map((k) => ({ value: k, label: t(`filters.${k}`) }))} className="w-full" />,
            <ResponsiveSelect
              key="category"
              aria-label={t('filters.category')}
              title={t('filters.category')}
              value={filters.category}
              onValueChange={set('category')}
              options={[{ value: 'all', label: t('filters.allCategories') }, ...CATEGORIES.map((k) => ({ value: k, label: x.category(k) }))]}
              className="w-full"
            />,
          ]}
          slotClassNames={['w-45', 'w-40']}
          onReset={() => setFilters(INITIAL)}
          resetDisabled={changed === 0}
          activeCount={changed}
          results={t('filters.results', { n: rows.length })}
        />
        {rows.length === 0 ? (
          <Card data-slot="supply-no-results" className="items-center justify-center py-12 shadow-none">
            <Empty
              icon="search-status"
              title={t('noResults.title')}
              description={t('noResults.body')}
              action={
                <Button variant="outline" onClick={() => setFilters(INITIAL)} className="max-lg:h-11">
                  {t('noResults.clear')}
                </Button>
              }
            />
          </Card>
        ) : (
          <div data-testid="catalogue-table">
            <DataTable
              caption={t('table.caption')}
              columns={[
                { key: 'product', header: t('table.product'), mobile: 'title', cell: (c) => <TwoLine value={x.pick(c.name)} caption={t('table.meta', { id: c.id, note: noteOf(c) })} /> },
                { key: 'supplier', header: t('table.supplier'), mobile: 'meta', cell: supplierCell },
                { key: 'category', header: t('table.category'), hideBelow: 'lg', cell: (c) => x.category(c.category) },
                { key: 'status', header: t('table.status'), mobile: 'status', cell: (c) => <SupplyStatusBadge kind="catalogue" status={c.status} /> },
                { key: 'price', header: t('table.price'), align: 'end', mobile: 'amount', cell: (c) => <span className="whitespace-nowrap tabular-nums">{priceText(c)}</span> },
              ]}
              rows={rows}
              onRowClick={(c) => {
                const g = c.status === 'duplicate' ? groupOf(state, c.id) : null
                if (g) setMerge(g.barcode)
              }}
              rowLabel={(c) => `${x.pick(c.name)} · ${c.id}`}
              actionsHeader={ts('actions.options', { name: '' }).trim()}
              rowActions={(c) =>
                c.status === 'duplicate' && !c.mergedInto ? (
                  <DuplicateMenu item={c} suppliers={supplierLinks(c.supplierIds, supplierName)} onMerge={() => setMerge(groupOf(state, c.id)?.barcode ?? null)} />
                ) : (
                  <ItemMenu item={c} suppliers={supplierLinks(c.supplierIds, supplierName)} />
                )
              }
            />
          </div>
        )}
      </div>
      <MergeItemsDialog barcode={merge} open={merge != null} onOpenChange={(o) => !o && setMerge(null)} />
      <AddItemDialog open={adding} onOpenChange={setAdding} />
    </div>
  )
}

function NoDuplicates({ onOpen }) {
  const t = useTranslations('supply.catalogue.empty')
  const locale = useLocale()
  return (
    <Card data-slot="supply-catalogue-empty" data-testid="catalogue-no-duplicates" className="items-center justify-center py-12 shadow-none">
      <Empty
        icon="document-text"
        title={t('title')}
        description={t('body')}
        action={primaryRightmost(
          [
            <Button key="open" onClick={onOpen} className="max-lg:h-11">
              {t('action')}
            </Button>,
          ],
          locale,
        )}
        className="max-w-[420px]"
      />
    </Card>
  )
}

function DuplicateMenu({ item, suppliers = [], onMerge }) {
  const t = useTranslations('supply.catalogue.table')
  const ts = useTranslations('supply.actions')
  const x = useSupplyText()
  const router = useRouter()
  const label = ts('options', { name: x.pick(item.name) })
  const links = suppliers.map((s, i) => ({ ...s, separatorBefore: i === 0, onSelect: () => router.push(s.href) }))
  return <ResponsiveMenu title={label} trigger={<RowMenuTrigger label={label} />} items={[{ key: 'merge', label: t('merge'), icon: 'layer', onSelect: onMerge }, ...links]} />
}

/** ⋯ on a unified / pending item (review S9): open each supplier selling it. */
function ItemMenu({ item, suppliers }) {
  const ts = useTranslations('supply.actions')
  const x = useSupplyText()
  const router = useRouter()
  if (!suppliers.length) return null
  const label = ts('options', { name: x.pick(item.name) })
  return <ResponsiveMenu title={label} trigger={<RowMenuTrigger label={label} />} items={suppliers.map((s) => ({ ...s, onSelect: () => router.push(s.href) }))} />
}
