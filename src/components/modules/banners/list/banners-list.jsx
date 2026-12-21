'use client'

// Banners & offers `/banners?tab=all|active|scheduled|ended` (file C 1002:2; WAVE7_MAP §2, §8.1, §9.1, §15, §17).
//   All 1003:55 / EN 1014:2959: tabs + Outline «صدّر» + Primary «بانر جديد» → Filter Bar (search · cities ·
//   placements · clear, «7 بانرات») → 4 stat cards → table (Banner · Placement · Schedule · Status · CTR · ⋯).
//   Active 1003:3324 / EN 1014:4483: Outline «إلغاء» + Primary «احفظ الترتيب» (disabled until something moved; Cancel
//   discards and goes to All, §17.10) → Info alert → the drag list (ReorderList composition). No stats / filter.
//   Scheduled 1003:3809 · Ended 1003:4311: Primary «بانر جديد» only → stats → table. No filter bar.
//   768 (1005:3676): one column of cards (title, «BN-0214 · التطبيق · الرئيسية», status, `gallery` tile; dates, CTR).
//   Stats + filter stay at 768 (§17.13); every row shows.
// Rows open /banners/<id>/edit; ⋯ = the menu per status (shared/flows). Export (All) = .xlsx + audit (§17.4).
// States: Loading (before the store is in the browser, or `?state=loading`), Error (`?state=error`), Empty per tab,
// No results (filters).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { Link, useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { DEMO_TODAY, toHijri } from '@/lib/dates'
import { xlsxDocument, XLSX_TYPE } from '@/lib/xlsx'
import { downloadBlob } from '@/lib/pdf'
import { AGGREGATES } from '@/data/seed'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { BANNER_TABS, bannerCounts, bannerExportFileName, bannerTabs, exportBanners, homeBanners, homeRank, reorderBanners } from '@/lib/domain/banners'
import { Icon } from '@/components/icons'
import { notify } from '@/components/nabdi/notify'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { StatCard } from '@/components/nabdi/stat-card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { IconTile } from '@/components/portal/icon-tile'
import { PageCrumbs, compactTrail } from '@/components/portal/app-shell/page-crumbs'
import { TabsRow } from '@/components/portal/page-top'
import { ReorderList } from '@/components/portal/compositions/growth'
import { BannerStatusBadge, Ltr, useBannerAccess, useBannerFlows, useBannerText } from '../shared'

const ALL = 'all'
const NO_FILTERS = { q: '', city: ALL, place: ALL }
const CITIES = ['riyadh', 'jeddah', 'makkah', 'madinah', 'dammam', 'khobar', 'abha', 'taif', 'hail']
const PLACES = ['app', 'store', 'website']
const bannersOf = (s) => s.data.banners ?? []
const STAT = Object.fromEntries((AGGREGATES.banners?.stats ?? []).map((s) => [s.key, s]))

/* ------------------------------------------------------------------ page */

export function BannersListPage() {
  return (
    <div data-slot="banners-list" className="flex flex-col gap-6">
      <React.Suspense fallback={<ListBody tab="all" forced="loading" />}>
        <FromQuery />
      </React.Suspense>
    </div>
  )
}

function FromQuery() {
  const sp = useSearchParams()
  const q = sp.get('tab')
  const tab = BANNER_TABS.includes(q) ? q : 'all'
  const tc = useTranslations('common')
  const tp = useTranslations('pages.banners')
  // 768: «module › <tab>» without «الرئيسية» (file C frames, WAVE10 §3.3d); 1440: «الرئيسية › <module>».
  const crumbs = compactTrail([{ label: tc('home'), href: '/' }, { label: tp('title') }], { tab: tp(`tabs.${tab}`), href: '/banners' })
  const body = <ListBody key={tab} tab={tab} forced={sp.get('state')} />
  return (
    <>
      <PageCrumbs items={crumbs} />
      {body}
    </>
  )
}

/* ------------------------------------------------------------------ body */

function filterRows(rows, f, x) {
  const q = f.q.trim().toLowerCase()
  return rows.filter((b) => {
    if (f.city !== ALL && b.city !== f.city) return false
    if (f.place !== ALL && !b.placements?.[f.place]) return false
    if (!q) return true
    const hay = [b.id, b.title?.ar, b.title?.en, x.pick(b.ownerName)].filter(Boolean).join(' ').toLowerCase()
    return hay.includes(q)
  })
}

function ListBody({ tab, forced }) {
  const t = useTranslations('banners.list')
  const tb = useTranslations('banners')
  const tp = useTranslations('pages.banners')
  const tr = useTranslations('portal.growth.reorder')
  const router = useRouter()
  const x = useBannerText()
  const access = useBannerAccess()
  const flows = useBannerFlows()
  const hydrated = useHydrated()
  const all = useStore(bannersOf)
  const state = React.useMemo(() => ({ data: { banners: all } }), [all])
  const [filters, setFilters] = React.useState(NO_FILTERS)

  const loading = forced === 'loading' || !hydrated
  const error = forced === 'error'
  const rows = React.useMemo(() => bannerTabs(state, tab), [state, tab])
  const filtered = React.useMemo(() => (tab === 'all' ? filterRows(rows, filters, x) : rows), [rows, filters, tab, x])
  const counts = React.useMemo(() => bannerCounts(state), [state])

  // Active tab: the order being edited (ids). Reset when the live set changes (another tab, a pause).
  const live = React.useMemo(() => homeBanners(state), [state])
  const liveKey = live.map((b) => b.id).join()
  const [order, setOrder] = React.useState({ key: liveKey, ids: live.map((b) => b.id) })
  if (order.key !== liveKey) setOrder({ key: liveKey, ids: live.map((b) => b.id) })
  const dirty = order.ids.join() !== liveKey

  const doExport = () => {
    const file = bannerExportFileName(toHijri(DEMO_TODAY))
    const c = (k) => t(`export.cols.${k}`)
    const table = [
      [c('id'), c('title'), c('kind'), c('owner'), c('placement'), c('city'), c('start'), c('end'), c('status'), c('ctr')],
      ...filtered.map((b) => [b.id, x.title(b), x.kind(b), x.pick(b.ownerName), x.placement(b), x.city(b.city) || t('filters.allCities'), b.start ? x.day(b.start) : '', b.end ? x.day(b.end) : '', x.status(b.status), x.ctr(b) ?? '']),
    ]
    const entry = exportBanners({ file, rows: filtered.length, tab })
    if (!entry) return notify.error(tb('toasts.error'))
    downloadBlob(file, new Blob([xlsxDocument(table, { sheet: t('export.sheet'), rtl: x.locale === 'ar' })], { type: XLSX_TYPE }))
    notify.success(tb('toasts.exported.title'), { description: file })
  }
  const saveOrder = () => {
    if (!reorderBanners({ ids: order.ids })) return notify.error(tb('toasts.error'))
    notify.success(tb('toasts.order.title'), { description: tb('toasts.order.body') })
    router.push('/banners')
  }

  const create = { label: tb('actions.new'), icon: 'add', href: access.allowed('banner.edit') ? '/banners/new' : undefined, disabledReason: access.reason('banner.edit') }
  const actions =
    tab === 'active'
      ? {
          secondary: { label: tb('actions.cancel'), onClick: () => router.push('/banners') },
          primary: { label: tb('actions.saveOrder'), icon: 'tick-circle', onClick: saveOrder, disabled: !dirty, disabledReason: access.reason('banner.reorder') },
        }
      : tab === 'all'
        ? { export: { label: tb('actions.export'), icon: 'export', onClick: doExport }, primary: create }
        : { primary: create }
  const tabs = BANNER_TABS.map((v) => ({ value: v, label: tp(`tabs.${v}`), href: `/banners?tab=${v}` }))
  const hasFilters = filters.q !== '' || filters.city !== ALL || filters.place !== ALL

  let body
  if (error) body = <ErrorCard onRetry={() => router.replace(`/banners?tab=${tab}`)} />
  else if (loading) body = <TableSkeleton label={t('loading')} />
  else if (tab === 'active') {
    const byId = Object.fromEntries(live.map((b) => [b.id, b]))
    const items = order.ids
      .map((id) => byId[id])
      .filter(Boolean)
      .map((b) => ({ id: b.id, title: x.title(b), meta: x.meta(b), ctr: x.ctr(b), offer: x.pick(b.offerBadge) || null }))
    body = items.length ? (
      <>
        <Alert variant="info">
          <AlertDescription>{tr('info')}</AlertDescription>
        </Alert>
        {/* The auditor sees the order; a disabled fieldset turns every handle off. */}
        <fieldset disabled={!access.allowed('banner.reorder')} data-slot="banners-reorder" data-tour="banner-reorder" className="m-0 min-w-0 border-0 p-0">
          <ReorderList items={items} onChange={(next) => setOrder((o) => ({ ...o, ids: next.map((i) => i.id) }))} />
        </fieldset>
      </>
    ) : (
      <TabEmpty tab={tab} create={create} />
    )
  } else if (!rows.length) body = <TabEmpty tab={tab} create={create} />
  else if (!filtered.length) body = <NoResults onClear={() => setFilters(NO_FILTERS)} />
  else
    body = (
      <>
        <BannersTable tab={tab} rows={filtered} state={state} menu={flows.menu} />
        <BannerCards tab={tab} rows={filtered} state={state} menu={flows.menu} />
      </>
    )

  return (
    <>
      <TabsRow tabs={tabs} value={tab} label={t('tabsLabel')} actions={actions} />
      {tab === 'all' && (
        <Filters filters={filters} onChange={setFilters} results={loading ? t('loading') : tb('count', { count: hasFilters ? filtered.length : rows.length })} />
      )}
      {tab !== 'active' && !error && (loading ? <StatsSkeleton /> : <Stats counts={counts} />)}
      {body}
      {flows.element}
    </>
  )
}

/* ------------------------------------------------------------------ filters + stats */

function FilterSelect({ value, onValueChange, options, label }) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger aria-label={label} className="w-full">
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

function Filters({ filters, onChange, results }) {
  const t = useTranslations('banners.list.filters')
  const tb = useTranslations('banners')
  const td = useTranslations('data')
  const set = (k) => (v) => onChange((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const cities = [{ value: ALL, label: t('allCities') }, ...CITIES.map((k) => ({ value: k, label: td(`city.${k}`) }))]
  const places = [{ value: ALL, label: t('allPlacements') }, ...PLACES.map((k) => ({ value: k, label: tb(`places.${k}`) }))]
  const changed = (filters.q ? 1 : 0) + (filters.city !== ALL ? 1 : 0) + (filters.place !== ALL ? 1 : 0)
  return (
    <FilterBar
      breakpoint="lg"
      search={{ value: filters.q, onChange: set('q'), placeholder: t('search'), shortcut: 'hint' }}
      controls={[
        <FilterSelect key="city" label={t('cityLabel')} value={filters.city} onValueChange={set('city')} options={cities} />,
        <FilterSelect key="place" label={t('placementLabel')} value={filters.place} onValueChange={set('place')} options={places} />,
      ]}
      slotClassNames={['w-40', 'w-40']}
      onReset={() => onChange(NO_FILTERS)}
      activeCount={changed}
      results={<span data-testid="banners-count">{results}</span>}
    />
  )
}

function Stats({ counts }) {
  const t = useTranslations('banners.list.stats')
  const x = useBannerText()
  const views = STAT.viewsThisWeek?.value ?? 0
  const ctr = STAT.avgCtr?.value ?? 0
  return (
    <section aria-label={t('label')} className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 lg:grid-cols-4">
      <StatCard label={t('active')} icon="gallery" value={counts.active} caption={t('activeCaption', { n: counts.scheduled })} data-stat="active" />
      <StatCard label={t('views')} icon="eye" trend="up" value={t('viewsValue', { n: (views / 1e6).toFixed(1) })} caption={x.pick(STAT.viewsThisWeek?.caption)} data-stat="views" />
      <StatCard label={t('clicks')} icon="link" value={(STAT.clicksThisWeek?.value ?? 0).toLocaleString('en-US')} caption={x.pick(STAT.clicksThisWeek?.caption)} data-stat="clicks" />
      <StatCard label={t('ctr')} icon="chart" value={`${(ctr * 100).toFixed(1)}%`} caption={x.pick(STAT.avgCtr?.caption)} data-stat="ctr" />
    </section>
  )
}

/* ------------------------------------------------------------------ table (≥ 1024) */

const editHref = (b) => `/banners/${encodeURIComponent(b.id)}/edit`

function CtrCell({ b }) {
  const x = useBannerText()
  const v = x.ctr(b)
  return <span className="type-label tabular-nums text-foreground">{v ? <Ltr>{v}</Ltr> : '—'}</span>
}

function BannersTable({ tab, rows, state, menu }) {
  const t = useTranslations('banners.list')
  const tp = useTranslations('pages.banners')
  const x = useBannerText()
  const columns = [
    {
      key: 'banner',
      header: t('cols.banner'),
      mobile: 'title',
      cell: (b) => <TwoLine value={x.title(b)} caption={<bdi>{x.meta(b)}</bdi>} />,
    },
    { key: 'placement', header: t('cols.placement'), width: 200, cell: (b) => x.placement(b) },
    { key: 'schedule', header: t('cols.schedule'), width: 170, cell: (b) => x.schedule(b, tab) },
    { key: 'status', header: t('cols.status'), width: 130, mobile: 'status', cell: (b) => <BannerStatusBadge status={b.status} rank={homeRank(state, b.id)} /> },
    { key: 'ctr', header: t('cols.ctr'), width: 120, cell: (b) => <CtrCell b={b} /> },
  ]
  return (
    <div data-slot="banners-table" className="max-lg:hidden">
      <DataTable columns={columns} rows={rows} rowHref={editHref} rowLabel={(b) => x.title(b)} actionsHeader={t('cols.actions')} rowActions={menu} caption={tp(`tabs.${tab}`)} />
    </div>
  )
}

/* ------------------------------------------------------------------ cards (< 1024, C 1005:3676) */

function Line({ icon, children }) {
  return (
    <li className="flex items-center gap-2">
      <Icon name={icon} size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
      <span className="min-w-0">{children}</span>
    </li>
  )
}

function BannerCards({ tab, rows, state, menu }) {
  const t = useTranslations('banners.list')
  const tp = useTranslations('pages.banners')
  const x = useBannerText()
  return (
    <ul data-slot="banners-cards" className="flex flex-col gap-4 lg:hidden" aria-label={tp(`tabs.${tab}`)}>
      {rows.map((b) => (
        <li key={b.id} data-row={b.id}>
          <Card className="relative h-full gap-4 p-4 shadow-none hover:bg-muted/50 md:p-5">
            <div className="flex items-start gap-3">
              <IconTile icon="gallery" />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                <Link
                  href={editHref(b)}
                  className="type-label text-foreground no-underline outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
                >
                  {x.title(b)}
                </Link>
                <span className="type-caption text-muted-foreground">
                  <bdi>{x.placeMeta(b)}</bdi>
                </span>
              </div>
              <div className="relative z-10 flex shrink-0 items-center gap-2">
                <BannerStatusBadge status={b.status} rank={homeRank(state, b.id)} />
                {menu(b)}
              </div>
            </div>
            <Separator />
            <ul className="flex flex-col gap-3 type-body-sm text-foreground">
              <Line icon="calendar-2">{x.schedule(b, tab)}</Line>
              <Line icon="chart">{x.ctr(b) ? t('ctr', { value: `⁦${x.ctr(b)}⁩` }) : `${t('cols.ctr')} —`}</Line>
            </ul>
          </Card>
        </li>
      ))}
    </ul>
  )
}

/* ------------------------------------------------------------------ states */

function StatsSkeleton() {
  return (
    <div aria-hidden="true" className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 lg:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <Card key={i} className="h-full min-h-[166px] gap-3 shadow-none">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-16" />
          <Skeleton className="h-3 w-32" />
        </Card>
      ))}
    </div>
  )
}

function TableSkeleton({ label }) {
  return (
    <Card role="status" data-slot="banners-loading" className="gap-0 p-0 shadow-none md:p-0">
      <span className="sr-only">{label}</span>
      {[0, 1, 2, 3, 4].map((r) => (
        <div key={r} className={cn('flex items-center gap-6 px-5 py-4', r > 0 && 'border-t border-border')}>
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3 w-48 max-w-full" />
            <Skeleton className="h-3 w-32 max-w-full" />
          </div>
          {[0, 1, 2, 3].map((c) => (
            <Skeleton key={c} className={cn('h-3 w-20', c > 1 && 'max-lg:hidden')} />
          ))}
        </div>
      ))}
    </Card>
  )
}

function StateCard({ slot, icon, title, body, action, tab }) {
  return (
    <Card data-slot={slot} data-tab={tab} className="items-center justify-center py-12 shadow-none">
      <Empty icon={icon} title={title} description={body} action={action} />
    </Card>
  )
}

function ErrorCard({ onRetry }) {
  const t = useTranslations('banners.list.error')
  return (
    <StateCard
      slot="banners-error"
      icon="danger"
      title={t('title')}
      body={t('body')}
      action={
        <Button variant="outline" onClick={onRetry} className="max-lg:h-11">
          <Icon name="refresh" size={16} />
          {t('action')}
        </Button>
      }
    />
  )
}

function NoResults({ onClear }) {
  const t = useTranslations('banners.list.noResults')
  return (
    <StateCard
      slot="banners-no-results"
      icon="search-normal-1"
      title={t('title')}
      body={t('body')}
      action={
        <Button variant="outline" onClick={onClear} className="max-lg:h-11">
          <Icon name="refresh" size={16} />
          {t('action')}
        </Button>
      }
    />
  )
}

/** Empty per tab (not drawn): All / Active offer «بانر جديد» (role-gated by the page top already). */
function TabEmpty({ tab, create }) {
  const t = useTranslations('banners.list.empty')
  const action =
    (tab === 'all' || tab === 'active') && create.href ? (
      <Button variant="outline" asChild className="max-lg:h-11">
        <Link href={create.href}>
          <Icon name="add" size={16} />
          {create.label}
        </Link>
      </Button>
    ) : null
  return <StateCard slot="banners-empty" tab={tab} icon="gallery" title={t(`${tab}.title`)} body={t(`${tab}.body`)} action={action} />
}
