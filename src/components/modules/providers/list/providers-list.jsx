'use client'

// Providers list `/providers?tab=new|waiting|active|suspended` (A 2:3: New 15:4376 / 768 17:6346 · Waiting 15:5728 /
// 26:11343 · Activated 15:6352 / 17:7065 · Suspended empty 23:10780 / 23:11370; EN 27:11613 · 27:12771 · 27:13639;
// WAVE1_MAP §4.1 + §6, WAVE2_MAP §3, §8). Page top: tabs + Outline «صدّر» + Primary «ادعُ مزود» (role provider.invite)
// → Filter Bar (search · city · type · clear, result count) → 4 stat cards (same on every tab) → table ≥ 1024 /
// 2-column cards below → «اعرض 20 مزود زيادة» on Activated.
// States: Loading (before the store is in the browser, or `?state=loading`), Error + Try again (`?state=error`, dev),
// Empty per tab (Suspended as drawn), No results (filters). `?invite=1` opens the Invite dialog (Dashboard CTA).
// Rows open: new / contract → /providers/requests/<id>; active / suspended → /providers/<id>. Row ⋯ = View + main actions.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { Link, useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { DEMO_TODAY, toHijri } from '@/lib/dates'
import { xlsxDocument, XLSX_TYPE } from '@/lib/xlsx'
import { downloadBlob } from '@/lib/pdf'
import { useHydrated, useStore, shallowEqual } from '@/lib/store/use-store'
import {
  PAGE_SIZE,
  PROVIDER_TABS,
  SHOW_MORE,
  filterProviders,
  logExport,
  mainRate,
  providerHref,
  providerStats,
  tabRows,
  tabTotal,
  typeIcon,
} from '@/lib/domain/providers'
import { AGGREGATES } from '@/data/seed'
import { Icon } from '@/components/icons'
import { notify } from '@/components/nabdi/notify'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { StatCard } from '@/components/nabdi/stat-card'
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
  InviteProviderDialog,
  Ltr,
  MessageProviderDialog,
  PROVIDER_CITIES,
  PROVIDER_TYPES,
  ProviderMeta,
  ProviderRowMenu,
  ProviderStatusBadge,
  ReactivateProviderDialog,
  SuspendProviderDialog,
  useProviderAccess,
  useProviderText,
} from '../shared'

const ALL = 'all'
const NO_FILTERS = { q: '', city: ALL, type: ALL }
const providersOf = (s) => s.data.providers ?? []

/* ------------------------------------------------------------------ page */

export function ProvidersListPage() {
  const tc = useTranslations('common')
  const t = useTranslations('providers.list')
  return (
    <div data-slot="providers-list" className="flex flex-col gap-6">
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
  const tab = PROVIDER_TABS.includes(q) ? q : 'new'
  return <ListBody key={tab} tab={tab} forced={sp.get('state')} inviteParam={sp.get('invite') === '1'} />
}

/* ------------------------------------------------------------------ body */

function ListBody({ tab, forced, inviteParam = false }) {
  const t = useTranslations('providers.list')
  const tp = useTranslations('providers')
  const tPages = useTranslations('pages')
  const router = useRouter()
  const x = useProviderText()
  const access = useProviderAccess()
  const hydrated = useHydrated()
  const all = useStore(providersOf)
  const stats = useStore(providerStats, shallowEqual)
  const [filters, setFilters] = React.useState(NO_FILTERS)
  const [shown, setShown] = React.useState(PAGE_SIZE)
  const [dialog, setDialog] = React.useState(null) // { kind: invite | message | suspend | reactivate, provider }

  // ?invite=1 (Dashboard «ادعُ مزود»): open the dialog once the role is known.
  const [inviteHandled, setInviteHandled] = React.useState(false)
  if (inviteParam && hydrated && !inviteHandled) {
    setInviteHandled(true)
    if (access.allowed('invite')) setDialog({ kind: 'invite' })
  }

  const loading = forced === 'loading' || !hydrated
  const error = forced === 'error'
  const state = React.useMemo(() => ({ data: { providers: all } }), [all])
  const rows = React.useMemo(() => tabRows(state, tab), [state, tab])
  const filtered = React.useMemo(() => filterProviders(rows, filters), [rows, filters])
  const hasFilters = filters.q !== '' || filters.city !== ALL || filters.type !== ALL
  const visible = tab === 'active' ? filtered.slice(0, shown) : filtered
  const remaining = filtered.length - visible.length
  const total = tabTotal({ data: { providers: all } }, tab, filtered.length, hasFilters)

  const close = () => setDialog(null)
  const doExport = () => {
    const h = toHijri(DEMO_TODAY)
    const file = `providers-${h.year}-${String(h.month).padStart(2, '0')}-${String(h.day).padStart(2, '0')}.xlsx`
    const c = (k) => tp(`export.cols.${k}`)
    const bytes = xlsxDocument(
      [
        [c('id'), c('name'), c('type'), c('city'), c('status'), c('commission')],
        ...filtered.map((p) => [p.id, x.name(p), x.type(p), x.city(p), x.status(p.status), x.pct(mainRate(p))]),
      ],
      { sheet: tPages('providers.title'), rtl: x.locale === 'ar' },
    )
    downloadBlob(file, new Blob([bytes], { type: XLSX_TYPE }))
    logExport({ file, tab, rows: filtered.length })
    notify.success(tp('export.toast'), { description: file })
  }

  const actions = {
    export: { label: tp('actions.export'), icon: 'export', onClick: doExport },
    primary: {
      label: tp('actions.invite'),
      icon: 'user-add',
      onClick: () => setDialog({ kind: 'invite' }),
      disabledReason: access.reason('invite') ?? undefined,
    },
  }
  const tabs = PROVIDER_TABS.map((v) => ({ value: v, label: t(`tabs.${v}`), href: `/providers?tab=${v}` }))
  const results = loading ? t('loading') : error ? '—' : t(`count.${tab}`, { n: total })

  return (
    <>
      <TabsRow tabs={tabs} value={tab} label={t('tabsLabel')} actions={actions} />
      <Filters filters={filters} onChange={setFilters} results={results} />
      {loading ? <StatsSkeleton /> : !error && <Stats stats={stats} />}
      {error ? (
        <ErrorCard onRetry={() => router.replace(`/providers?tab=${tab}`)} />
      ) : loading ? (
        <TableSkeleton label={t('loading')} />
      ) : !rows.length ? (
        <TabEmpty tab={tab} onInvite={() => setDialog({ kind: 'invite' })} inviteDeny={access.reason('invite') ?? undefined} />
      ) : !filtered.length ? (
        <NoResults onClear={() => setFilters(NO_FILTERS)} />
      ) : (
        <>
          <ProvidersTable tab={tab} rows={visible} onDialog={setDialog} />
          <ProviderCards tab={tab} rows={visible} />
          {tab === 'active' && remaining > 0 && (
            <div className="flex justify-center">
              <Button variant="outline" onClick={() => setShown((n) => n + SHOW_MORE)} className="max-lg:h-11">
                <Icon name="arrow-down-2" size={16} />
                {t('showMore', { n: Math.min(SHOW_MORE, remaining) })}
              </Button>
            </div>
          )}
        </>
      )}

      <InviteProviderDialog open={dialog?.kind === 'invite'} onOpenChange={(o) => !o && close()} />
      <MessageProviderDialog provider={dialog?.provider} open={dialog?.kind === 'message'} onOpenChange={(o) => !o && close()} />
      <SuspendProviderDialog provider={dialog?.provider} open={dialog?.kind === 'suspend'} onOpenChange={(o) => !o && close()} />
      <ReactivateProviderDialog provider={dialog?.provider} open={dialog?.kind === 'reactivate'} onOpenChange={(o) => !o && close()} />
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
  const t = useTranslations('providers.list')
  const td = useTranslations('data')
  const set = (k) => (v) => onChange((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const cities = [{ value: ALL, label: t('allCities') }, ...PROVIDER_CITIES.map((k) => ({ value: k, label: td(`city.${k}`) }))]
  const types = [{ value: ALL, label: t('allTypes') }, ...PROVIDER_TYPES.map((k) => ({ value: k, label: td(`providerType.${k}`) }))]
  const changed = (filters.q ? 1 : 0) + (filters.city !== ALL ? 1 : 0) + (filters.type !== ALL ? 1 : 0)
  return (
    <FilterBar
      breakpoint="lg"
      search={{ value: filters.q, onChange: set('q'), placeholder: t('search'), shortcut: 'hint' }}
      controls={[
        <FilterSelect key="city" label={t('cityLabel')} value={filters.city} onValueChange={set('city')} options={cities} />,
        <FilterSelect key="type" label={t('typeLabel')} value={filters.type} onValueChange={set('type')} options={types} />,
      ]}
      slotClassNames={['w-45', 'w-40']}
      onReset={() => onChange(NO_FILTERS)}
      activeCount={changed}
      results={<span data-testid="providers-count" className="max-lg:hidden">{results}</span>}
    />
  )
}

function Stats({ stats }) {
  const t = useTranslations('providers.list.stats')
  const x = useProviderText()
  const activeCaption = AGGREGATES.providers?.stats?.find((s) => s.key === 'activated')?.caption
  return (
    <section aria-label={t('label')} className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 lg:grid-cols-4">
      <StatCard label={t('new')} icon="document-text" value={stats.new} caption={t('newCaption', { n: stats.missing })} />
      <StatCard
        label={t('waiting')}
        icon="timer-1"
        value={stats.waiting}
        caption={stats.oldestContractOn ? t('waitingCaption', { date: x.hijri(stats.oldestContractOn, { year: false }) }) : t('waitingNone')}
      />
      <StatCard label={t('active')} icon="tick-circle" value={stats.active.toLocaleString('en-US')} caption={x.pick(activeCaption)} />
      <StatCard
        label={t('suspended')}
        icon="shield-tick"
        value={stats.suspended}
        caption={stats.suspended ? t('suspendedCaption', { date: x.hijri(stats.lastSuspendedOn, { year: false }) }) : t('suspendedNone')}
      />
    </section>
  )
}

/* ------------------------------------------------------------------ table (≥ 1024) */

function useRowMenu(onDialog) {
  const tp = useTranslations('providers')
  const t = useTranslations('providers.list')
  const access = useProviderAccess()
  const x = useProviderText()
  return function rowMenu(p) {
    const href = providerHref(p)
    const label = tp('actions.options', { name: x.name(p) })
    let items
    if (p.stage === 'active') {
      items = [
        { key: 'view', label: tp('actions.viewProfile'), icon: 'eye', href },
        { key: 'message', label: tp('actions.message'), icon: 'sms', onSelect: () => onDialog({ kind: 'message', provider: p }), disabledReason: access.reason('message') },
        { key: 'suspend', label: tp('actions.suspend'), icon: 'lock', variant: 'destructive', separatorBefore: true, onSelect: () => onDialog({ kind: 'suspend', provider: p }), disabledReason: access.reason('suspend'), tour: 'menu-suspend' },
      ]
    } else if (p.stage === 'suspended') {
      items = [
        { key: 'view', label: tp('actions.viewProfile'), icon: 'eye', href },
        { key: 'reactivate', label: tp('actions.reactivate'), icon: 'unlock', onSelect: () => onDialog({ kind: 'reactivate', provider: p }), disabledReason: access.reason('suspend'), tour: 'menu-reactivate' },
      ]
    } else {
      const main = t.has(`menu.${p.status}`) ? { key: 'main', label: t(`menu.${p.status}`), icon: 'task-square', href } : null
      items = [{ key: 'view', label: tp('actions.viewRequest'), icon: 'eye', href }, main]
    }
    return <ProviderRowMenu label={label} items={items} />
  }
}

function ProvidersTable({ tab, rows, onDialog }) {
  const t = useTranslations('providers.list')
  const x = useProviderText()
  const menu = useRowMenu(onDialog)
  const provider = {
    key: 'name',
    header: t('cols.provider'),
    mobile: 'title',
    cell: (p) => <TwoLine value={x.name(p)} caption={<ProviderMeta provider={p} />} />,
  }
  const status = { key: 'status', header: t('cols.status'), width: 130, mobile: 'status', cell: (p) => <ProviderStatusBadge status={p.status} /> }
  const rate = (key, header, value) => ({ key, header, width: 140, align: 'end', cell: (p) => <Ltr className="type-price">{x.pct(value(p))}</Ltr> })
  const COLUMNS = {
    new: [
      provider,
      { key: 'docs', header: t('cols.documents'), width: 200, cell: (p) => t('docsOf', { done: p.docs?.done ?? 0, total: p.docs?.total ?? 6 }) },
      { key: 'requested', header: t('cols.requested'), width: 170, cell: (p) => x.hijri(p.requestedOn) },
      status,
      rate('commission', t('cols.suggested'), (p) => p.commission),
    ],
    waiting: [
      provider,
      { key: 'contract', header: t('cols.contractNo'), width: 200, cell: (p) => <Ltr>{p.contract?.no ?? '—'}</Ltr> },
      { key: 'sent', header: t('cols.contractSent'), width: 170, cell: (p) => x.hijri(p.contract?.sentOn) },
      status,
      rate('commission', t('cols.commission'), (p) => p.commission),
    ],
    active: [
      provider,
      { key: 'branches', header: t('cols.branches'), width: 200, cell: (p) => t('branches', { n: p.branches ?? 0 }) },
      { key: 'since', header: t('cols.activeSince'), width: 170, cell: (p) => x.hijri(p.activeSince) },
      status,
      rate('commission', t('cols.commission'), mainRate),
    ],
    suspended: [
      provider,
      { key: 'reason', header: t('cols.reason'), width: 220, cell: (p) => x.pick(p.suspension?.reasonLabel) || '—' },
      { key: 'on', header: t('cols.suspendedOn'), width: 170, cell: (p) => x.hijri(p.suspension?.on) },
      status,
      rate('commission', t('cols.commission'), mainRate),
    ],
  }
  return (
    <DataTable
      className="max-lg:hidden"
      columns={COLUMNS[tab]}
      rows={rows}
      rowHref={providerHref}
      rowLabel={(p) => x.name(p)}
      actionsHeader={t('cols.actions')}
      rowActions={menu}
      caption={t(`tabs.${tab}`)}
      rowTour="provider-row"
    />
  )
}

/* ------------------------------------------------------------------ cards (< 1024, A 17:6346 / 17:7065 / 26:11343) */

function Line({ icon, children }) {
  return (
    <li className="flex items-center gap-2">
      <Icon name={icon} size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
      <span className="min-w-0">{children}</span>
    </li>
  )
}

function ProviderCards({ tab, rows }) {
  const t = useTranslations('providers.list')
  const x = useProviderText()
  const lines = (p) => {
    switch (tab) {
      case 'new':
        return [
          <Line key="d" icon="document-text">{t('card.documents', { done: p.docs?.done ?? 0, total: p.docs?.total ?? 6 })}</Line>,
          <Line key="r" icon="calendar-2">{t('card.requested', { date: x.hijri(p.requestedOn) })}</Line>,
          <Line key="c" icon="wallet-money">{t('card.suggested', { rate: x.pct(p.commission) })}</Line>,
        ]
      case 'waiting':
        return [
          <Line key="n" icon="document-text"><Ltr>{p.contract?.no ?? '—'}</Ltr></Line>,
          <Line key="s" icon="calendar-2">{t('card.sent', { date: x.hijri(p.contract?.sentOn) })}</Line>,
          <Line key="c" icon="wallet-money">{t('card.commission', { rate: x.pct(p.commission) })}</Line>,
        ]
      case 'suspended':
        return [
          <Line key="r" icon="danger">{x.pick(p.suspension?.reasonLabel) || '—'}</Line>,
          <Line key="o" icon="calendar-2">{t('card.suspendedOn', { date: x.hijri(p.suspension?.on) })}</Line>,
        ]
      default:
        return [
          <Line key="b" icon="location">{t('branches', { n: p.branches ?? 0 })}</Line>,
          <Line key="c" icon="wallet-money">{t('card.commission', { rate: x.pct(mainRate(p)) })}</Line>,
        ]
    }
  }
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:hidden" aria-label={t(`tabs.${tab}`)}>
      {rows.map((p, i) => (
        <li key={p.id} data-row={p.id} data-tour={i === 0 ? 'provider-row' : undefined}>
          <Card className="relative h-full gap-4 p-4 shadow-none hover:bg-muted/50 md:p-5">
            <div className="flex items-start gap-3">
              <IconTile icon={typeIcon(p)} />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                <Link
                  href={providerHref(p)}
                  className="type-label text-foreground no-underline outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
                >
                  {x.name(p)}
                </Link>
                <ProviderMeta provider={p} className="type-caption text-muted-foreground" />
                <ProviderStatusBadge status={p.status} />
              </div>
            </div>
            <Separator />
            <ul className="flex flex-col gap-3 type-body-sm text-foreground">{lines(p)}</ul>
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
    <Card role="status" data-slot="providers-loading" className="gap-0 p-0 shadow-none md:p-0">
      <span className="sr-only">{label}</span>
      {[0, 1, 2, 3, 4, 5].map((r) => (
        <div key={r} className={cn('flex items-center gap-6 px-5 py-4', r > 0 && 'border-t border-border')}>
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3 w-48 max-w-full" />
            <Skeleton className="h-3 w-32 max-w-full" />
          </div>
          {[0, 1, 2, 3, 4].map((c) => (
            <Skeleton key={c} className={cn('h-3 w-20', c > 1 && 'max-lg:hidden')} />
          ))}
        </div>
      ))}
    </Card>
  )
}

function ErrorCard({ onRetry }) {
  const t = useTranslations('providers.list.error')
  return (
    <Card data-slot="providers-error" className="items-center justify-center py-12 shadow-none">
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
  const t = useTranslations('providers.list.noResults')
  return (
    <Card data-slot="providers-no-results" className="items-center justify-center py-12 shadow-none">
      <Empty
        icon="search-status"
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

function TabEmpty({ tab, onInvite, inviteDeny }) {
  const t = useTranslations('providers.list.empty')
  const tp = useTranslations('providers.actions')
  let action = null
  if (tab === 'suspended')
    action = (
      <Button variant="outline" asChild className="max-lg:h-11">
        <Link href="/providers?tab=active">{t('suspended.action')}</Link>
      </Button>
    )
  else if (tab === 'new')
    // Role-only: shown disabled with the role tooltip, never hidden (brief §6b).
    action = <FlowAction action={{ label: tp('invite'), icon: 'user-add', variant: 'outline', onClick: onInvite, disabledReason: inviteDeny }} className="max-lg:h-11" />
  return (
    <Card data-slot="providers-empty" data-tab={tab} className="items-center justify-center py-12 shadow-none">
      <Empty icon={tab === 'suspended' ? 'shield-tick' : 'hospital'} title={t(`${tab}.title`)} description={t(`${tab}.body`)} action={action} />
    </Card>
  )
}
