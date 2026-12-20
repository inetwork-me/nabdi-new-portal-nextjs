'use client'

// Settlement history `/finance?tab=history` (B AR 1017:1058 / EN 1024:7444; No results 1020:5879 / 1024:18626;
// WAVE5_MAP §3, §9.2). Filter Bar: search «دوّر برقم التسوية أو المزود» · Select year «1448» · Select «كل الأوضاع» ·
// «مسح الفلاتر» · count «28 تسوية في 1448» → 4 stats (last transfer, transferred in 1448, transfer arrival, Wafeq
// entries; the store adds the weeks run in this browser) → table ≥ 1024 / cards below, newest first (the open week is
// left out until «جهّز التسوية» starts it); rows → /finance/settlements/<id>. No results: DS Empty «ما لقينا تسوية
// بهالبحث» + «امسح البحث», the stats stay (as drawn).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { settlementHref, weekTotals } from '@/lib/domain/finance'
import { HISTORY_STATUSES, HISTORY_YEARS, exportRows, filterHistory, historyRows, historyStats, historyTotal } from '@/lib/domain/finance-tabs'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { IconTile } from '@/components/portal/icon-tile'
import { ProviderRowMenu } from '@/components/modules/providers/shared'
import { Ltr, RunStatusBadge, num, useFinanceText } from '../shared'
import { CARD_LINK, CardLine, ErrorCard, FilterSelect, FinanceTabsRow, StatsRow, StatsSkeleton, StateCard, TableSkeleton, useExportHeader } from './parts'

const ALL = 'all'
const NO_FILTERS = { q: '', year: '1448', status: ALL }
const selSettlements = (s) => s.data.settlements ?? []
const selRefunds = (s) => s.data.refunds ?? []

export function HistoryTab({ forced }) {
  const t = useTranslations('finance.tabs')
  const tf = useTranslations('finance')
  const router = useRouter()
  const x = useFinanceText()
  const hydrated = useHydrated()
  const settlements = useStore(selSettlements)
  const refunds = useStore(selRefunds)
  const state = React.useMemo(() => ({ data: { settlements, refunds } }), [settlements, refunds])
  const header = useExportHeader()
  const [filters, setFilters] = React.useState(NO_FILTERS)

  const loading = forced === 'loading' || !hydrated
  const error = forced === 'error'
  const rows = React.useMemo(() => historyRows(state), [state])
  const filtered = React.useMemo(() => filterHistory(state, rows, filters), [state, rows, filters])
  const stats = React.useMemo(() => historyStats(state), [state])
  const hasFilters = filters.q !== '' || filters.year !== NO_FILTERS.year || filters.status !== ALL
  const noResults = !loading && !error && rows.length > 0 && !filtered.length

  const exportTable = () => {
    const keys = ['id', 'weekStart', 'weekEnd', 'providers', 'payments', 'transferOn', 'status', 'net']
    return [header(keys), ...exportRows(state, 'history', filtered).map((r) => [r.id, x.hijri(r.weekStart), x.hijri(r.weekEnd), r.providers, r.payments, x.hijri(r.transferOn), tf(`runStatus.${r.status}`), r.net])]
  }

  const render = (s) => {
    const c = s.caption
    const v = { ...(c.values ?? {}) }
    if (c.key === 'exactlyOn') Object.assign(v, { amount: x.money(v.amount), day: x.day(v.day) })
    if (c.key === 'settlements') v.num = num(v.n)
    let value = x.money(s.value)
    if (s.compact) value = x.compact(s.value)
    if (s.unit === 'workingDays') value = t('stats.units.workingDays', { n: s.value })
    if (s.unit === 'countOf') value = t('stats.units.countOf', { value: num(s.value), of: num(s.of) })
    return { value, caption: t(`stats.captions.${c.key}`, v) }
  }

  const results = loading
    ? t('loading')
    : error
      ? '—'
      : noResults
        ? t('history.none')
        : hasFilters
          ? t('history.countFiltered', { n: filtered.length, num: num(filtered.length) })
          : t('history.count', { num: num(historyTotal()), year: filters.year })

  return (
    <>
      <FinanceTabsRow tab="history" exportTable={exportTable} />
      <Filters filters={filters} onChange={setFilters} results={results} />
      {loading ? <StatsSkeleton /> : !error && <StatsRow group="history" stats={stats} render={render} />}
      {error ? (
        <ErrorCard onRetry={() => router.replace('/finance?tab=history')} />
      ) : loading ? (
        <TableSkeleton label={t('loading')} />
      ) : !rows.length ? (
        <StateCard slot="finance-empty" icon="arrow-swap-horizontal" title={t('history.empty.title')} body={t('history.empty.body')} />
      ) : noResults ? (
        <StateCard
          slot="finance-no-results"
          icon="search-normal-1"
          title={t('history.noResults.title')}
          body={t('history.noResults.body')}
          action={{ label: t('history.noResults.action'), icon: 'refresh', onClick: () => setFilters(NO_FILTERS) }}
        />
      ) : (
        <>
          <HistoryTable state={state} rows={filtered} />
          <HistoryCards state={state} rows={filtered} />
        </>
      )}
    </>
  )
}

function Filters({ filters, onChange, results }) {
  const t = useTranslations('finance.tabs.history')
  const tf = useTranslations('finance.runStatus')
  const set = (k) => (v) => onChange((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const years = HISTORY_YEARS.map((y) => ({ value: y, label: y }))
  const statuses = [{ value: ALL, label: t('allStatuses') }, ...HISTORY_STATUSES.map((k) => ({ value: k, label: tf(k) }))]
  const changed = (filters.q ? 1 : 0) + (filters.year !== NO_FILTERS.year ? 1 : 0) + (filters.status !== ALL ? 1 : 0)
  return (
    <FilterBar
      breakpoint="lg"
      search={{ value: filters.q, onChange: set('q'), placeholder: t('search'), shortcut: 'hint' }}
      controls={[
        <FilterSelect key="year" label={t('yearLabel')} value={filters.year} onValueChange={set('year')} options={years} />,
        <FilterSelect key="status" label={t('statusLabel')} value={filters.status} onValueChange={set('status')} options={statuses} />,
      ]}
      slotClassNames={['w-32', 'w-45']}
      onReset={() => onChange(NO_FILTERS)}
      activeCount={changed}
      results={
        <span data-testid="finance-count" className="max-lg:hidden">
          {results}
        </span>
      }
    />
  )
}

function useRowParts(state) {
  const t = useTranslations('finance.tabs.history')
  const x = useFinanceText()
  return {
    totals: (s) => weekTotals(state, s) ?? {},
    meta: (s) => t('meta', { range: x.range(s.weekStart, s.weekEnd), providers: x.providers(weekTotals(state, s)?.providers ?? s.providers) }),
  }
}

function HistoryTable({ state, rows }) {
  const t = useTranslations('finance.tabs.history')
  const tf = useTranslations('finance.actions')
  const x = useFinanceText()
  const p = useRowParts(state)
  const columns = [
    { key: 'settlement', header: t('cols.settlement'), mobile: 'title', cell: (s) => <TwoLine value={<Ltr>{s.id}</Ltr>} caption={p.meta(s)} /> },
    { key: 'payments', header: t('cols.payments'), width: 170, cell: (s) => <span className="whitespace-nowrap tabular-nums">{x.money(p.totals(s).payments)}</span> },
    { key: 'transfer', header: t('cols.transfer'), width: 170, mobile: 'meta', cell: (s) => <span className="whitespace-nowrap">{x.weekday(s.transferOn)}</span> },
    { key: 'status', header: t('cols.status'), width: 150, mobile: 'status', cell: (s) => <RunStatusBadge settlement={s} /> },
    { key: 'net', header: t('cols.net'), width: 170, align: 'end', mobile: 'amount', cell: (s) => <span className="whitespace-nowrap type-label-sm tabular-nums">{x.money(p.totals(s).net)}</span> },
  ]
  const menu = (s) => <ProviderRowMenu label={tf('options', { id: s.id })} items={[{ key: 'view', label: tf('viewSettlement'), icon: 'eye', href: settlementHref(s.id) }]} />
  return (
    <DataTable
      className="max-lg:hidden"
      columns={columns}
      rows={rows}
      rowHref={(s) => settlementHref(s.id)}
      rowLabel={(s) => s.id}
      actionsHeader={t('cols.actions')}
      rowActions={menu}
      caption={t('cols.settlement')}
    />
  )
}

function HistoryCards({ state, rows }) {
  const t = useTranslations('finance.tabs.history')
  const x = useFinanceText()
  const p = useRowParts(state)
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:hidden" aria-label={t('cols.settlement')}>
      {rows.map((s) => (
        <li key={s.id} data-row={s.id}>
          <Card className="relative h-full gap-4 p-4 shadow-none hover:bg-muted/50 md:p-5">
            <div className="flex items-start gap-3">
              <IconTile icon="arrow-swap-horizontal" />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                <Link href={settlementHref(s.id)} className={CARD_LINK}>
                  <Ltr>{s.id}</Ltr>
                </Link>
                <span className="type-caption text-muted-foreground">{p.meta(s)}</span>
                <RunStatusBadge settlement={s} />
              </div>
            </div>
            <Separator />
            <ul className="flex flex-col gap-3 type-body-sm text-foreground">
              <CardLine icon="wallet-money">
                {t('cols.payments')} · {x.money(p.totals(s).payments)}
              </CardLine>
              <CardLine icon="calendar-2">
                {t('cols.transfer')} · {x.weekday(s.transferOn)}
              </CardLine>
              <CardLine icon="empty-wallet">
                {t('cols.net')} · {x.money(p.totals(s).net)}
              </CardLine>
            </ul>
            <span aria-hidden="true" className="flex-1" />
          </Card>
        </li>
      ))}
    </ul>
  )
}
