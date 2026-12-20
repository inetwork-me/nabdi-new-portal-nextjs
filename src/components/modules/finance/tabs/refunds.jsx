'use client'

// Refunds `/finance?tab=refunds` (B AR 1017:1840 / EN 1024:8488; WAVE5_MAP §4, §17.3). Filter Bar: search «دوّر برقم
// الاسترداد أو المريض» · Select «هالشهر» · Select «كل المستويات» · Clear · count «38 استرداد في رجب» → 4 stats from the
// store (waiting: with finance / with the finance manager; refunded this week = the weekly run's refunds; charged to
// providers; automatic share from the platform totals) → table ≥ 1024 / cards below (5 rows / 4 cards, then Show more),
// refunds waiting for a decision first; rows → the Wave 4 refund page /bookings/refunds/<id> → Info Alert «سلّم
// الموافقات…» under the table.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { hijriMonthName, toHijri, DEMO_TODAY } from '@/lib/dates'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { refundHref } from '@/lib/domain/bookings'
import { REFUND_LEVEL_FILTERS, REFUND_PERIODS, exportRows, filterRefunds, refundRows, refundStats, refundsTotal } from '@/lib/domain/finance-tabs'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { IconTile } from '@/components/portal/icon-tile'
import { ProviderRowMenu } from '@/components/modules/providers/shared'
import { Ltr, RefundStatusBadge, num, useFinanceText } from '../shared'
import { CARD_LINK, CardLine, ErrorCard, FilterSelect, FinanceTabsRow, ShowMore, StatsRow, StatsSkeleton, StateCard, TableSkeleton, useExportHeader } from './parts'

const ALL = 'all'
const NO_FILTERS = { q: '', period: 'month', level: ALL }
const ROWS = 5
const CARDS = 4
const STEP = 20

const sel = {
  refunds: (s) => s.data.refunds ?? [],
  settlements: (s) => s.data.settlements ?? [],
  users: (s) => s.data.users ?? [],
}

export function RefundsTab({ forced }) {
  const t = useTranslations('finance.tabs')
  const tf = useTranslations('finance')
  const router = useRouter()
  const x = useFinanceText()
  const hydrated = useHydrated()
  const refunds = useStore(sel.refunds)
  const settlements = useStore(sel.settlements)
  const users = useStore(sel.users)
  const state = React.useMemo(() => ({ data: { refunds, settlements, users } }), [refunds, settlements, users])
  const header = useExportHeader()
  const [filters, setFilters] = React.useState(NO_FILTERS)
  const [shown, setShown] = React.useState(ROWS)
  const [shownCards, setShownCards] = React.useState(CARDS)

  const loading = forced === 'loading' || !hydrated
  const error = forced === 'error'
  const rows = React.useMemo(() => refundRows(state), [state])
  const filtered = React.useMemo(() => filterRefunds(state, rows, filters), [state, rows, filters])
  const stats = React.useMemo(() => refundStats(state), [state])
  const userById = React.useMemo(() => new Map(users.map((u) => [u.id, u])), [users])
  const hasFilters = filters.q !== '' || filters.period !== NO_FILTERS.period || filters.level !== ALL
  const noResults = !loading && !error && rows.length > 0 && !filtered.length

  const exportTable = () => {
    const keys = ['id', 'reason', 'level', 'chargedTo', 'status', 'amount']
    // No patient details (brief §7 rule 10): no name, user id or contact in the file.
    return [
      header(keys),
      ...exportRows(state, 'refunds', filtered).map((r, i) => [r.id, x.pick(r.reason), tf(`refundLevel.${r.level}`), r.chargedTo === 'nabdi' ? tf('nabdi') : x.pick(r.chargedTo), x.refundStatus(filtered[i]), r.amount]),
    ]
  }

  const render = (s) => {
    const c = s.caption
    const v = { ...(c.values ?? {}) }
    if (c.key === 'refundsCount') v.num = num(v.n)
    const value = s.unit === 'count' ? num(s.value) : s.unit === 'percent' ? <Ltr>{`${Math.round(s.value * 100)}%`}</Ltr> : x.money(s.value)
    return { value, caption: t(`stats.captions.${c.key}`, v) }
  }

  const month = hijriMonthName(toHijri(DEMO_TODAY).month, x.locale).replace(/ʻ/g, '')
  const results = loading
    ? t('loading')
    : error
      ? '—'
      : noResults
        ? t('refunds.none')
        : hasFilters
          ? t('refunds.countFiltered', { n: filtered.length, num: num(filtered.length) })
          : t('refunds.count', { num: num(refundsTotal(state)), month })

  const visible = filtered.slice(0, shown)
  const cards = filtered.slice(0, shownCards)
  const more = filtered.length - visible.length
  const moreCards = filtered.length - cards.length
  const showMore = () => {
    setShown((n) => n + STEP)
    setShownCards((n) => n + STEP)
  }

  return (
    <>
      <FinanceTabsRow tab="refunds" exportTable={exportTable} />
      <Filters filters={filters} onChange={setFilters} results={results} />
      {loading ? <StatsSkeleton /> : !error && !noResults && <StatsRow group="refunds" stats={stats} render={render} />}
      {error ? (
        <ErrorCard onRetry={() => router.replace('/finance?tab=refunds')} />
      ) : loading ? (
        <TableSkeleton label={t('loading')} />
      ) : !rows.length ? (
        <StateCard slot="finance-empty" icon="money" title={t('refunds.empty.title')} body={t('refunds.empty.body')} />
      ) : noResults ? (
        <StateCard
          slot="finance-no-results"
          icon="search-normal-1"
          title={t('refunds.noResults.title')}
          body={t('refunds.noResults.body')}
          action={{ label: t('refunds.noResults.action'), icon: 'refresh', onClick: () => setFilters(NO_FILTERS) }}
        />
      ) : (
        <>
          <RefundsTable rows={visible} users={userById} />
          <RefundCards rows={cards} users={userById} />
          {more > 0 && <ShowMore className="max-lg:hidden" label={t('refunds.showMore', { num: num(Math.min(STEP, more)) })} onClick={showMore} />}
          {moreCards > 0 && <ShowMore className="lg:hidden" label={t('refunds.showMore', { num: num(Math.min(STEP, moreCards)) })} onClick={showMore} />}
          <Alert variant="info" data-slot="refunds-ladder">
            <AlertDescription>{t('refunds.ladder')}</AlertDescription>
          </Alert>
        </>
      )}
    </>
  )
}

function Filters({ filters, onChange, results }) {
  const t = useTranslations('finance.tabs.refunds')
  const tf = useTranslations('finance.refundLevel')
  const set = (k) => (v) => onChange((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const periods = REFUND_PERIODS.map((k) => ({ value: k, label: t(`periods.${k}`) }))
  const levels = [{ value: ALL, label: t('allLevels') }, ...REFUND_LEVEL_FILTERS.map((k) => ({ value: k, label: tf(k) }))]
  const changed = (filters.q ? 1 : 0) + (filters.period !== NO_FILTERS.period ? 1 : 0) + (filters.level !== ALL ? 1 : 0)
  return (
    <FilterBar
      breakpoint="lg"
      search={{ value: filters.q, onChange: set('q'), placeholder: t('search'), shortcut: 'hint' }}
      controls={[
        <FilterSelect key="period" label={t('periodLabel')} value={filters.period} onValueChange={set('period')} options={periods} />,
        <FilterSelect key="level" label={t('levelLabel')} value={filters.level} onValueChange={set('level')} options={levels} />,
      ]}
      slotClassNames={['w-40', 'w-45']}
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

/** «‏RF-0912 · نورة العتيبي» — the id first (LTR), then the patient's name. */
function RefundMeta({ refund, users, className }) {
  const x = useFinanceText()
  const name = x.pick(users.get(refund.userId)?.name)
  return (
    <span className={className}>
      <Ltr>{refund.id}</Ltr>
      {name ? ` · ${name}` : ''}
    </span>
  )
}

function RefundsTable({ rows, users }) {
  const t = useTranslations('finance.tabs.refunds')
  const tf = useTranslations('finance.actions')
  const x = useFinanceText()
  const columns = [
    { key: 'refund', header: t('cols.refund'), mobile: 'title', cell: (r) => <TwoLine value={x.pick(r.reason)} caption={<RefundMeta refund={r} users={users} />} /> },
    { key: 'level', header: t('cols.level'), width: 140, cell: (r) => x.refundLevel(r) },
    { key: 'chargedTo', header: t('cols.chargedTo'), width: 190, mobile: 'meta', cell: (r) => x.chargedTo(r) },
    { key: 'status', header: t('cols.status'), width: 180, mobile: 'status', cell: (r) => <RefundStatusBadge refund={r} /> },
    { key: 'amount', header: t('cols.amount'), width: 120, align: 'end', mobile: 'amount', cell: (r) => <span className="whitespace-nowrap type-label-sm tabular-nums">{x.money(r.amount)}</span> },
  ]
  const menu = (r) => <ProviderRowMenu label={tf('options', { id: r.id })} items={[{ key: 'view', label: tf('viewRefund'), icon: 'eye', href: refundHref(r) }]} />
  return (
    <DataTable
      className="max-lg:hidden"
      columns={columns}
      rows={rows}
      rowHref={refundHref}
      rowLabel={(r) => `${x.pick(r.reason)} ${r.id}`}
      actionsHeader={t('cols.actions')}
      rowActions={menu}
      caption={t('cols.refund')}
    />
  )
}

function RefundCards({ rows, users }) {
  const t = useTranslations('finance.tabs.refunds')
  const x = useFinanceText()
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:hidden" aria-label={t('cols.refund')}>
      {rows.map((r) => (
        <li key={r.id} data-row={r.id}>
          <Card className="relative h-full gap-4 p-4 shadow-none hover:bg-muted/50 md:p-5">
            <div className="flex items-start gap-3">
              <IconTile icon="money" />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                <Link href={refundHref(r)} className={CARD_LINK}>
                  {x.pick(r.reason) || r.id}
                </Link>
                <RefundMeta refund={r} users={users} className="type-caption text-muted-foreground" />
                <RefundStatusBadge refund={r} />
              </div>
            </div>
            <Separator />
            <ul className="flex flex-col gap-3 type-body-sm text-foreground">
              <CardLine icon="layer">
                {t('cols.level')} · {x.refundLevel(r)}
              </CardLine>
              <CardLine icon="hospital">
                {t('cols.chargedTo')} · {x.chargedTo(r)}
              </CardLine>
              <CardLine icon="wallet-money">
                {t('cols.amount')} · {x.money(r.amount)}
              </CardLine>
            </ul>
            <span aria-hidden="true" className="flex-1" />
          </Card>
        </li>
      ))}
    </ul>
  )
}
