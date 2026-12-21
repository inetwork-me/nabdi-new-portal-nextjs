'use client'

// Charities list `/charities?tab=new|approved|rejected` (A 2:4: New requests 33:7854 · Approved 33:8588 / 768 33:9914 ·
// Rejected & suspended 33:9291 · New empty 38:12493; EN 42:20272 · 42:21098 / 42:22956 · 42:22099 · 42:28990;
// WAVE3_MAP §3, §6.2). Page top: tabs + Outline «صدّر» + Primary «ادعُ جمعية» (role charity.invite) → Filter Bar
// (search · city · status · clear, result count) → 4 stat cards (same on every tab; the New requests empty state draws
// none) → table ≥ 1024 / 2-column cards below → New: Info alert under the table · Approved: «اعرض … جمعية زيادة».
// States: Loading (before the store is in the browser, or `?state=loading`), Error + Try again (`?state=error`, dev),
// Empty per tab (New as drawn), No results (filters). `?invite=1` opens the Invite dialog.
// Rows open: new / rejected → /charities/requests/<id> (request page); approved / suspended → /charities/<id>.
// Row ⋯ (not drawn) = View + the row's main actions, role-only items disabled with the reason.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { Link, useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { DEMO_TODAY, toHijri } from '@/lib/dates'
import { xlsxDocument, XLSX_TYPE } from '@/lib/xlsx'
import { downloadBlob } from '@/lib/pdf'
import { formatAmount } from '@/lib/money'
import { useHydrated, useStore, shallowEqual } from '@/lib/store/use-store'
import { CHARITY_TABS, charityHref, charityStats, filterCharities, logExport, PAGE_SIZE, SHOW_MORE, tabRows, tabTotal } from '@/lib/domain/charities'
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
import { FlowAction } from '@/components/portal/compositions/flow'
import { IconTile } from '@/components/portal/icon-tile'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { TabsRow } from '@/components/portal/page-top'
import {
  CharityMeta,
  CharityRowMenu,
  CharityStatusBadge,
  InviteCharityDialog,
  MessageCharityDialog,
  ReactivateCharityDialog,
  SuspendCharityDialog,
  useCharityAccess,
  useCharityText,
} from '../shared'

const ALL = 'all'
const NO_FILTERS = { q: '', city: ALL, status: ALL }
const CITIES = ['riyadh', 'jeddah', 'makkah', 'madinah', 'dammam', 'khobar', 'abha', 'taif', 'hail']
/** Statuses each tab can hold (the «كل الأوضاع» options). */
const TAB_STATUSES = { new: ['readyToApprove'], approved: ['approved'], rejected: ['rejected', 'suspended'] }
const charitiesOf = (s) => s.data.charities ?? []

/* ------------------------------------------------------------------ page */

export function CharitiesListPage() {
  const tc = useTranslations('common')
  const t = useTranslations('charities.list')
  return (
    <div data-slot="charities-list" className="flex flex-col gap-6">
      <PageCrumbs items={[{ label: tc('home'), href: '/' }, { label: t('title') }]} />
      <React.Suspense fallback={<ListBody tab="new" forced="loading" />}>
        <FromQuery />
      </React.Suspense>
    </div>
  )
}

function FromQuery() {
  const sp = useSearchParams()
  const q = sp.get('tab')
  const tab = CHARITY_TABS.includes(q) ? q : 'new'
  return <ListBody key={tab} tab={tab} forced={sp.get('state')} inviteParam={sp.get('invite') === '1'} />
}

/* ------------------------------------------------------------------ body */

function ListBody({ tab, forced, inviteParam = false }) {
  const t = useTranslations('charities.list')
  const tc = useTranslations('charities')
  const router = useRouter()
  const x = useCharityText()
  const access = useCharityAccess()
  const hydrated = useHydrated()
  const all = useStore(charitiesOf)
  const stats = useStore(charityStats, shallowEqual)
  const [filters, setFilters] = React.useState(NO_FILTERS)
  const [shown, setShown] = React.useState(PAGE_SIZE)
  const [dialog, setDialog] = React.useState(null) // { kind: invite | message | suspend | reactivate, charity }

  // ?invite=1: open the dialog once the role is known.
  const [inviteHandled, setInviteHandled] = React.useState(false)
  if (inviteParam && hydrated && !inviteHandled) {
    setInviteHandled(true)
    if (access.allowed('invite')) setDialog({ kind: 'invite' })
  }

  const loading = forced === 'loading' || !hydrated
  const error = forced === 'error'
  const state = React.useMemo(() => ({ data: { charities: all } }), [all])
  const rows = React.useMemo(() => tabRows(state, tab), [state, tab])
  const filtered = React.useMemo(() => filterCharities(rows, filters), [rows, filters])
  const hasFilters = filters.q !== '' || filters.city !== ALL || filters.status !== ALL
  const visible = tab === 'approved' ? filtered.slice(0, shown) : filtered
  const remaining = filtered.length - visible.length
  const total = tabTotal(state, tab, filtered.length, hasFilters)
  const emptyNew = tab === 'new' && !rows.length

  const close = () => setDialog(null)
  const doExport = () => {
    const h = toHijri(DEMO_TODAY)
    const file = `charities-${h.year}-${String(h.month).padStart(2, '0')}-${String(h.day).padStart(2, '0')}.xlsx`
    const c = (k) => tc(`export.cols.${k}`)
    const date = (r) => x.hijri(r.stage === 'new' ? r.requestedOn : r.stage === 'approved' ? r.approvedOn : r.decidedOn)
    const bytes = xlsxDocument(
      [
        [c('id'), c('name'), c('city'), c('status'), c('cases'), c('held'), c('date')],
        ...filtered.map((r) => [r.id, x.name(r), x.city(r), x.status(r.status), r.activeCases ?? '', r.held != null ? formatAmount(r.held, { decimals: false }) : '', date(r)]),
      ],
      { sheet: tc('export.sheet'), rtl: x.locale === 'ar' },
    )
    downloadBlob(file, new Blob([bytes], { type: XLSX_TYPE }))
    logExport({ file, tab, rows: filtered.length })
    notify.success(tc('export.toast'), { description: file })
  }

  const actions = {
    export: { label: tc('actions.export'), icon: 'export', onClick: doExport },
    primary: { label: tc('actions.invite'), icon: 'user-add', onClick: () => setDialog({ kind: 'invite' }), disabledReason: access.reason('invite') ?? undefined },
  }
  const tabs = CHARITY_TABS.map((v) => ({ value: v, label: t(`tabs.${v}`), href: `/charities?tab=${v}` }))
  const results = loading ? t('loading') : error ? '—' : t(`count.${tab}`, { n: total })

  return (
    <>
      <TabsRow tabs={tabs} value={tab} label={t('tabsLabel')} actions={actions} />
      <Filters tab={tab} filters={filters} onChange={setFilters} results={results} />
      {loading ? <StatsSkeleton /> : !error && !emptyNew && <Stats stats={stats} />}
      {error ? (
        <ErrorCard onRetry={() => router.replace(`/charities?tab=${tab}`)} />
      ) : loading ? (
        <TableSkeleton label={t('loading')} />
      ) : !rows.length ? (
        <TabEmpty tab={tab} onInvite={() => setDialog({ kind: 'invite' })} inviteDeny={access.reason('invite') ?? undefined} />
      ) : !filtered.length ? (
        <NoResults onClear={() => setFilters(NO_FILTERS)} />
      ) : (
        <>
          <CharitiesTable tab={tab} rows={visible} onDialog={setDialog} />
          <CharityCards tab={tab} rows={visible} />
          {tab === 'new' && (
            <Alert variant="info">
              <AlertDescription>{t('newAlert')}</AlertDescription>
            </Alert>
          )}
          {tab === 'approved' && remaining > 0 && (
            <div className="flex justify-center">
              <Button variant="outline" onClick={() => setShown((n) => n + SHOW_MORE)} className="max-lg:h-11">
                <Icon name="arrow-down-2" size={16} />
                {t('showMore', { n: Math.min(SHOW_MORE, remaining) })}
              </Button>
            </div>
          )}
        </>
      )}

      <InviteCharityDialog open={dialog?.kind === 'invite'} onOpenChange={(o) => !o && close()} />
      <MessageCharityDialog charity={dialog?.charity} open={dialog?.kind === 'message'} onOpenChange={(o) => !o && close()} />
      <SuspendCharityDialog charity={dialog?.charity} open={dialog?.kind === 'suspend'} onOpenChange={(o) => !o && close()} />
      <ReactivateCharityDialog charity={dialog?.charity} open={dialog?.kind === 'reactivate'} onOpenChange={(o) => !o && close()} />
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

function Filters({ tab, filters, onChange, results }) {
  const t = useTranslations('charities.list')
  const td = useTranslations('data')
  const set = (k) => (v) => onChange((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const cities = [{ value: ALL, label: t('allCities') }, ...CITIES.map((k) => ({ value: k, label: td(`city.${k}`) }))]
  const statuses = [{ value: ALL, label: t('allStatuses') }, ...TAB_STATUSES[tab].map((k) => ({ value: k, label: td(`status.charities.${k}`) }))]
  const changed = (filters.q ? 1 : 0) + (filters.city !== ALL ? 1 : 0) + (filters.status !== ALL ? 1 : 0)
  return (
    <FilterBar
      breakpoint="lg"
      search={{ value: filters.q, onChange: set('q'), placeholder: t('search'), shortcut: 'hint' }}
      controls={[
        <FilterSelect key="city" label={t('cityLabel')} value={filters.city} onValueChange={set('city')} options={cities} />,
        <FilterSelect key="status" label={t('statusLabel')} value={filters.status} onValueChange={set('status')} options={statuses} />,
      ]}
      slotClassNames={['w-45', 'w-40']}
      onReset={() => onChange(NO_FILTERS)}
      activeCount={changed}
      results={<span data-testid="charities-count" className="max-lg:hidden">{results}</span>}
    />
  )
}

function Stats({ stats }) {
  const t = useTranslations('charities.list.stats')
  const x = useCharityText()
  const newCaption = !stats.new ? t('newNone') : stats.ready === stats.new ? t('newCaption') : t('newSome', { n: stats.ready })
  return (
    <section aria-label={t('label')} className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 lg:grid-cols-4">
      <StatCard label={t('new')} icon="document-text" value={stats.new} caption={newCaption} data-stat="new" />
      <StatCard label={t('approved')} icon="lovely" value={stats.approved.toLocaleString('en-US')} caption={x.pick(stats.approvedCaption)} data-stat="approved" />
      <StatCard label={t('activeCases')} icon="clipboard-text" value={stats.activeCases.toLocaleString('en-US')} caption={x.pick(stats.activeCasesCaption)} data-stat="activeCases" />
      <StatCard label={t('held')} icon="wallet-money" value={x.money(stats.held)} caption={x.pick(stats.heldCaption)} data-stat="held" />
    </section>
  )
}

/* ------------------------------------------------------------------ table (≥ 1024) */

function useRowMenu(onDialog) {
  const tc = useTranslations('charities')
  const access = useCharityAccess()
  const x = useCharityText()
  return function rowMenu(c) {
    const href = charityHref(c)
    const label = tc('actions.options', { name: x.name(c) })
    let items
    if (c.stage === 'approved') {
      items = [
        { key: 'view', label: tc('actions.viewProfile'), icon: 'eye', href },
        { key: 'message', label: tc('actions.message'), icon: 'sms', onSelect: () => onDialog({ kind: 'message', charity: c }), disabledReason: access.reason('message') },
        { key: 'suspend', label: tc('actions.suspend'), icon: 'lock', variant: 'destructive', separatorBefore: true, onSelect: () => onDialog({ kind: 'suspend', charity: c }), disabledReason: access.reason('suspend') },
      ]
    } else if (c.stage === 'suspended') {
      items = [
        { key: 'view', label: tc('actions.viewProfile'), icon: 'eye', href },
        { key: 'reactivate', label: tc('actions.reactivate'), icon: 'unlock', onSelect: () => onDialog({ kind: 'reactivate', charity: c }), disabledReason: access.reason('suspend') },
      ]
    } else {
      items = [{ key: 'view', label: tc('actions.viewRequest'), icon: 'eye', href }]
    }
    return <CharityRowMenu label={label} items={items} />
  }
}

function CharitiesTable({ tab, rows, onDialog }) {
  const t = useTranslations('charities.list')
  const x = useCharityText()
  const menu = useRowMenu(onDialog)
  const charity = { key: 'name', header: t('cols.charity'), mobile: 'title', cell: (c) => <TwoLine value={x.name(c)} caption={<CharityMeta charity={c} />} /> }
  const status = { key: 'status', header: t('cols.status'), width: 150, mobile: 'status', cell: (c) => <CharityStatusBadge status={c.status} /> }
  const COLUMNS = {
    new: [
      charity,
      { key: 'docs', header: t('cols.documents'), width: 200, cell: (c) => t('docsOf', { done: c.docs?.done ?? 0, total: c.docs?.total ?? 4 }) },
      { key: 'requested', header: t('cols.requested'), width: 180, cell: (c) => x.hijri(c.requestedOn) },
      status,
    ],
    approved: [
      charity,
      { key: 'cases', header: t('cols.activeCases'), width: 160, cell: (c) => x.cases(c.activeCases) },
      { key: 'since', header: t('cols.approvedSince'), width: 180, cell: (c) => x.hijri(c.approvedOn) },
      status,
      { key: 'held', header: t('cols.held'), width: 160, align: 'end', cell: (c) => <span className="type-price whitespace-nowrap">{x.money(c.held ?? 0)}</span> },
    ],
    rejected: [
      charity,
      { key: 'reason', header: t('cols.reason'), width: 240, cell: (c) => x.pick(c.reason) || '—' },
      { key: 'on', header: t('cols.date'), width: 180, cell: (c) => x.hijri(c.decidedOn) },
      status,
    ],
  }
  return (
    <DataTable
      className="max-lg:hidden"
      columns={COLUMNS[tab]}
      rows={rows}
      rowHref={charityHref}
      rowLabel={(c) => x.name(c)}
      actionsHeader={t('cols.actions')}
      rowActions={menu}
      caption={t(`tabs.${tab}`)}
      rowTour="charity-row"
    />
  )
}

/* ------------------------------------------------------------------ cards (< 1024, A 33:9914) */

function Line({ icon, children }) {
  return (
    <li className="flex items-center gap-2">
      <Icon name={icon} size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
      <span className="min-w-0">{children}</span>
    </li>
  )
}

function CharityCards({ tab, rows }) {
  const t = useTranslations('charities.list')
  const x = useCharityText()
  const lines = (c) => {
    if (tab === 'new')
      return [
        <Line key="d" icon="document-text">{t('card.documents', { done: c.docs?.done ?? 0, total: c.docs?.total ?? 4 })}</Line>,
        <Line key="r" icon="calendar-2">{t('card.requested', { date: x.hijri(c.requestedOn) })}</Line>,
      ]
    if (tab === 'rejected')
      return [
        <Line key="r" icon="danger">{x.pick(c.reason) || '—'}</Line>,
        <Line key="o" icon="calendar-2">{t(c.stage === 'suspended' ? 'card.suspendedOn' : 'card.rejectedOn', { date: x.hijri(c.decidedOn) })}</Line>,
      ]
    return [
      <Line key="c" icon="clipboard-text">{x.cases(c.activeCases)}</Line>,
      <Line key="h" icon="wallet-money">{t('card.held', { amount: x.money(c.held ?? 0) })}</Line>,
      <Line key="s" icon="calendar-2">{t('card.approvedSince', { date: x.hijri(c.approvedOn) })}</Line>,
    ]
  }
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:hidden" aria-label={t(`tabs.${tab}`)}>
      {rows.map((c, i) => (
        <li key={c.id} data-row={c.id} data-tour={i === 0 ? 'charity-row' : undefined}>
          <Card className="relative h-full gap-4 p-4 shadow-none hover:bg-muted/50 md:p-5">
            <div className="flex items-start gap-3">
              <IconTile icon="lovely" />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                <Link
                  href={charityHref(c)}
                  className="type-label text-foreground no-underline outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
                >
                  {x.name(c)}
                </Link>
                <CharityMeta charity={c} className="type-caption text-muted-foreground" />
                <CharityStatusBadge status={c.status} />
              </div>
            </div>
            <Separator />
            <ul className="flex flex-col gap-3 type-body-sm text-foreground">{lines(c)}</ul>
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
    <Card role="status" data-slot="charities-loading" className="gap-0 p-0 shadow-none md:p-0">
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

function ErrorCard({ onRetry }) {
  const t = useTranslations('charities.list.error')
  return (
    <Card data-slot="charities-error" className="items-center justify-center py-12 shadow-none">
      <Empty
        icon="danger"
        title={t('title')}
        description={t('body')}
        action={
          <Button variant="outline" onClick={onRetry} className="max-lg:h-11">
            <Icon name="refresh" size={16} />
            {t('action')}
          </Button>
        }
      />
    </Card>
  )
}

function NoResults({ onClear }) {
  const t = useTranslations('charities.list.noResults')
  return (
    <Card data-slot="charities-no-results" className="items-center justify-center py-12 shadow-none">
      <Empty
        icon="search-normal-1"
        title={t('title')}
        description={t('body')}
        action={
          <Button variant="outline" onClick={onClear} className="max-lg:h-11">
            <Icon name="refresh" size={16} />
            {t('action')}
          </Button>
        }
      />
    </Card>
  )
}

/** New requests empty (A 38:12493, drawn); Approved / Rejected & suspended empty (new copy, same pattern). */
function TabEmpty({ tab, onInvite, inviteDeny }) {
  const t = useTranslations('charities.list.empty')
  const tc = useTranslations('charities.actions')
  const action =
    tab === 'new' ? (
      // Role-only: shown disabled with the role tooltip, never hidden (brief §6b).
      <FlowAction action={{ label: tc('invite'), icon: 'user-add', variant: 'outline', onClick: onInvite, disabledReason: inviteDeny }} className="max-lg:h-11" />
    ) : tab === 'rejected' ? (
      <Button variant="outline" asChild className="max-lg:h-11">
        <Link href="/charities?tab=approved">{t('rejected.action')}</Link>
      </Button>
    ) : null
  const icon = tab === 'new' ? 'tick-circle' : tab === 'rejected' ? 'shield-tick' : 'lovely'
  return (
    <Card data-slot="charities-empty" data-tab={tab} className="items-center justify-center py-12 shadow-none">
      <Empty icon={icon} title={t(`${tab}.title`)} description={t(`${tab}.body`)} action={action} />
    </Card>
  )
}
