'use client'

// Reports `/reports?period=1448|1447|custom[&from=…&to=…]` (file B page 1002:5; WAVE9_MAP §5, §8.2, §9.11–9.12, §10,
// §12.8, §15 "Reports"; lead decision 7). Platform totals from aggregates.reports (reports.js), never patient data.
// Crumb «الرئيسية › التقارير»; tabs row: Segmented «1448 حتى الآن · 1447 · فترة مخصّصة» (1448 / 1447 navigate; «فترة
// مخصّصة» opens Choose period) + Primary «صدّر التقرير» `export` (report.export; others see it disabled with the role
// tooltip; 768 = round icon-only). Period line `calendar-2`. Stats 4 × 1 (2 × 2 below 1024). Body rows (reading order,
// 736 + 360, equal heights): value by month bars · type donut — orders by city · quality — ready-made reports (PDF /
// Excel → file, then audit + Info toast) · top providers; privacy Alert at the end. 768: one column in the drawn order.
// States: Loading first (Skeleton cards, then the period — the drawn flow start 1040:3118), custom before launch → Empty
// «ما فيه بيانات في هالفترة» + «غيّر الفترة», `?state=loading|error` forces those states (error = gap copy).
import * as React from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { AGGREGATES } from '@/data/seed'
import { cn } from '@/lib/utils'
import { Link, useRouter } from '@/i18n/navigation'
import { useStore } from '@/lib/store/use-store'
import { useAccess } from '@/lib/domain/session'
import { liveCityKeys } from '@/lib/domain/settings-platform'
import { REPORT_TABS, READY_REPORTS, cityShare, highestMonth, reportFor, reportPeriod } from '@/lib/domain/reports'
import { Icon } from '@/components/icons'
import { StatCard } from '@/components/nabdi/stat-card'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { TabsRow } from '@/components/portal/page-top'
import { ListRow, ListRows } from '@/components/portal/list-row'
import { FlowAction } from '@/components/portal/compositions/flow/role-gate'
import { InfoRows } from '@/components/portal/compositions/flow/info-rows'
import { GroupCard } from '@/components/portal/compositions/shared/form-group'
import { Donut, HorizontalBars, VerticalBars } from '@/components/portal/compositions/growth/charts'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { ChoosePeriodDialog, ExportDialog } from './dialogs'
import { useReportExport } from './export'
import { useReportText } from './text'

const ISO = /^\d{4}-\d{2}-\d{2}$/
const LOADING_MS = 450

export function ReportsPage() {
  const tc = useTranslations('common')
  const tp = useTranslations('pages.reports')
  return (
    <div data-slot="reports-page" className="flex flex-col gap-6 max-lg:gap-4">
      <PageCrumbs items={[{ label: tc('home'), href: '/' }, { label: tp('title') }]} />
      <React.Suspense fallback={<ReportsBody tab="1448" range={null} forced="loading" />}>
        <FromQuery />
      </React.Suspense>
    </div>
  )
}

function FromQuery() {
  const sp = useSearchParams()
  const q = sp.get('period')
  const tab = REPORT_TABS.includes(q) ? q : '1448'
  const from = sp.get('from')
  const to = sp.get('to')
  const range = tab === 'custom' && ISO.test(from ?? '') && ISO.test(to ?? '') && from <= to ? { from, to } : null
  const forced = ['loading', 'error'].includes(sp.get('state')) ? sp.get('state') : null
  return <ReportsBody tab={tab} range={range} forced={forced} />
}

/** First paint shows the Loading frame for a beat (drawn flow start), then the report. */
function useFirstLoad() {
  const [ready, setReady] = React.useState(false)
  React.useEffect(() => {
    const id = setTimeout(() => setReady(true), LOADING_MS)
    return () => clearTimeout(id)
  }, [])
  return ready
}

function ReportsBody({ tab, range, forced }) {
  const tp = useTranslations('pages.reports')
  const x = useReportText()
  const { t } = x
  const access = useAccess()
  const ready = useFirstLoad()
  const [chooseOpen, setChooseOpenState] = React.useState(false)
  // Closing Choose period returns focus to «فترة مخصّصة», and Radix Tabs activate a tab on focus: without this guard
  // that focus reopened the dialog at once, so Esc and Cancel looked dead (WAVE10_REVIEW m2).
  const closedAt = React.useRef(0)
  const setChooseOpen = React.useCallback((v) => {
    if (!v) closedAt.current = Date.now()
    setChooseOpenState(v)
  }, [])
  const openChoose = React.useCallback(() => {
    if (Date.now() - closedAt.current > 400) setChooseOpenState(true)
  }, [])
  const [exportOpen, setExportOpen] = React.useState(false)
  const [retried, setRetried] = React.useState(false)
  const period = React.useMemo(() => reportPeriod(tab, range ?? {}), [tab, range])
  const report = React.useMemo(() => reportFor(period), [period])
  const canExport = access.can('report.export')
  const actions = {
    primary: {
      label: tp('actions.export'),
      icon: 'export',
      onClick: () => setExportOpen(true),
      disabledReason: canExport ? undefined : access.deny('report.export'),
    },
  }
  const tabs = REPORT_TABS.map((v) => ({ value: v, label: tp(`tabs.${v}`) }))
  const state = forced === 'error' && !retried ? 'error' : forced === 'loading' || !ready ? 'loading' : report.empty ? 'empty' : 'ready'
  return (
    <>
      <TabsRowWithCustom tabs={tabs} value={tab} label={t('tabsLabel')} actions={actions} onCustom={openChoose} />
      {state === 'loading' ? (
        <ReportsLoading />
      ) : (
        <>
          <p data-slot="report-period" className="flex items-center gap-2 type-body-sm text-muted-foreground">
            <Icon name="calendar-2" size={16} aria-hidden="true" className="shrink-0" />
            <span>{x.periodLine(period)}</span>
          </p>
          {state === 'error' ? (
            <StateCard slot="reports-error" icon="danger" title={t('error.title')} body={t('error.body')} cta={t('error.cta')} onClick={() => setRetried(true)} variant="outline" />
          ) : state === 'empty' ? (
            <StateCard slot="reports-empty" icon="graph" title={t('empty.title')} body={t('empty.body')} cta={t('empty.cta')} onClick={() => setChooseOpen(true)} />
          ) : (
            <ReportView report={report} canExport={canExport} />
          )}
        </>
      )}
      <ChoosePeriodDialog open={chooseOpen} onOpenChange={setChooseOpen} initial={range ?? undefined} />
      <ExportDialog open={exportOpen} onOpenChange={setExportOpen} period={period} />
    </>
  )
}

/** The page-top TabsRow; «فترة مخصّصة» opens Choose period instead of navigating (as drawn), the years navigate. */
function TabsRowWithCustom({ tabs, value, label, actions, onCustom }) {
  const router = useRouter()
  const change = (v) => {
    if (v === 'custom') return onCustom()
    router.push(`/reports?period=${v}`)
  }
  // Pressing «فترة مخصّصة» while it is already the active tab opens Choose period again (Radix calls onValueChange only on
  // a change), so a closed dialog is never a dead end (tours step back here on Esc: WAVE10_REVIEW B1 / m2).
  const again = (e) => {
    if (value === 'custom' && e.target instanceof Element && e.target.closest('[data-tour="tab-custom"]')) onCustom()
  }
  return (
    <div className="contents" onClick={again}>
      <TabsRow tabs={tabs} value={value} label={label} actions={actions} onValueChange={change} />
    </div>
  )
}

/* ------------------------------------------------------------------ states */

function ReportsLoading() {
  const t = useTranslations('reports')
  return (
    <div data-slot="reports-loading" aria-busy="true" aria-label={t('loading')} className="flex flex-col gap-6 max-lg:gap-4">
      <div aria-hidden="true" className="grid grid-cols-2 gap-6 max-lg:gap-4 max-sm:grid-cols-1 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Card key={i} className="h-full min-h-[166px] gap-3 shadow-none">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-28" />
            <Skeleton className="h-3 w-32" />
          </Card>
        ))}
      </div>
      <Card aria-hidden="true" className="min-h-84 shadow-none" />
    </div>
  )
}

function StateCard({ slot, icon, title, body, cta, onClick, variant }) {
  return (
    <Card data-slot={slot} className="min-h-84 items-center justify-center py-12 shadow-none">
      <Empty
        icon={icon}
        title={title}
        description={body}
        action={
          <Button variant={variant} onClick={onClick} className="max-md:h-11">
            {cta}
          </Button>
        }
      />
    </Card>
  )
}

/* ------------------------------------------------------------------ the report */

const TYPE_KEYS = ['clinicBookings', 'pharmacyOrders', 'homeVisits', 'imagingAndLab']

function ReportView({ report, canExport }) {
  const x = useReportText()
  const { t } = x
  const live = useStore((s) => liveCityKeys(s).length)
  const st = report.stats
  const cities =
    report.sourceYear === '1448' ? live : (AGGREGATES.reports?.[report.sourceYear]?.stats?.find((s) => s.key === 'activeProviders')?.cities ?? 0)
  const stats = [
    {
      key: 'bookingsAndOrders',
      icon: 'receipt-2',
      value: x.num(st.bookingsAndOrders),
      caption: t('stats.pharmacyCaption', { count: x.num(st.pharmacyOrders) }),
    },
    {
      key: 'orderValue',
      icon: 'wallet-money',
      // As drawn per language: AR «38,640,200 ر.س»; EN 1440 puts the currency in the label ("Order value (SAR)") and
      // shows a bare number. Money never wraps (valueClassName below).
      label: t('stats.orderValueCard'),
      value: x.locale === 'en' ? x.num(Math.round(st.orderValue / 100)) : x.money(st.orderValue),
      caption: t('stats.orderValueCaption'),
    },
    {
      key: 'revenue',
      icon: 'money',
      value: x.money(st.revenue),
      caption: t('stats.revenueCaption'),
    },
    {
      key: 'activeProviders',
      icon: 'hospital',
      value: x.num(st.activeProviders),
      caption: t('stats.citiesCaption', { count: x.num(cities) }),
    },
  ]
  const custom = report.period.key === 'custom'
  const byYear = custom ? t('quality.byYear', { year: String(report.sourceYear) }) : null
  return (
    <div data-slot="report-view" data-period={report.period.key} className="flex flex-col gap-6 max-lg:gap-4">
      <ul className="grid grid-cols-2 gap-6 max-lg:gap-4 max-sm:grid-cols-1 lg:grid-cols-4" data-slot="report-stats">
        {stats.map((s) => (
          <li key={s.key} className="min-w-0">
            <StatCard data-stat={s.key} label={s.label ?? t(`stats.${s.key}`)} icon={s.icon} value={s.value} caption={s.caption} valueClassName="whitespace-nowrap @max-[15rem]:text-xl" className="@container" />
          </li>
        ))}
      </ul>
      {/* Reading order per row (B 1040:1046 / EN 1042:2136): the wide 736 card first (right in AR, left in EN), then
          the 360 one — month · type, city · quality, ready-made · top providers. Below 1024 the same DOM order is the 768
          frame's one column. */}
      <div className="grid gap-6 max-lg:gap-4 lg:grid-cols-[minmax(0,736fr)_minmax(0,360fr)]">
        <MonthCard report={report} />
        <TypeCard report={report} />
        <CityCard report={report} />
        <QualityCard report={report} note={byYear} />
        <ReadyCard period={report.period} canExport={canExport} />
        <TopCard report={report} note={byYear} />
      </div>
      <Alert variant="info" data-slot="reports-privacy">
        <AlertDescription>{t('privacy')}</AlertDescription>
      </Alert>
    </div>
  )
}

function TypeCard({ report, className }) {
  const x = useReportText()
  const { t } = x
  const data = TYPE_KEYS.map((k) => ({
    key: k,
    label: t(`type.${k}`),
    value: report.ordersByType.find((r) => r.key === k)?.value ?? 0,
  }))
  const total = data.reduce((n, d) => n + d.value, 0)
  const clinic = total ? data[0].value / total : 0
  return (
    <Donut
      title={t('type.title')}
      data={data}
      total={x.num(total)}
      totalLabel={t('type.unit')}
      legendValue={(d) => x.num(d.value)}
      tableHeaders={[t('type.colType'), t('type.colValue')]}
      footer={clinic > 0.5 ? t('type.footHalf') : t('type.footShare', { pct: x.pct(clinic) })}
      className={className}
    />
  )
}

function MonthCard({ report, className }) {
  const x = useReportText()
  const { t } = x
  const years = new Set(report.valueByMonth.map((m) => m.year).filter(Boolean))
  const data = report.valueByMonth.map((m) => {
    const short = x.monthShort(m.month)
    const label = years.size > 1 ? `${short} ${String(m.year).slice(2)}` : short
    return {
      key: `${m.year ?? report.sourceYear}-${m.month}`,
      label,
      srLabel: `${x.monthLong(m.month)} ${m.year ?? report.sourceYear}`,
      value: m.value / 1e8,
      current: Boolean(m.soFar || m.partial),
    }
  })
  const best = highestMonth(report.valueByMonth.filter((m) => !m.partial)) ?? highestMonth(report.valueByMonth)
  const bestArgs = best ? { best: x.monthLong(best.month), value: x.millions(best.value) } : null
  const soFar = report.valueByMonth.find((m) => m.soFar)
  const footer = !bestArgs
    ? null
    : soFar
      ? t('month.footSoFar', {
          month: x.monthLong(soFar.month),
          days: String(soFar.days),
          ...bestArgs,
        })
      : report.valueByMonth.some((m) => m.partial)
        ? t('month.footPartial', bestArgs)
        : t('month.footBest', bestArgs)
  return (
    <VerticalBars
      title={t('month.title')}
      description={t('month.unit')}
      data={data}
      barSize={data.length > 8 ? 20 : 32}
      valueFormatter={(v) =>
        v.toLocaleString('en-US', {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        })
      }
      tableHeaders={[t('month.colMonth'), t('month.colValue')]}
      footer={footer}
      className={className}
    />
  )
}

function QualityCard({ report, note, className }) {
  const x = useReportText()
  const { t } = x
  const v = (k) => report.quality.find((q) => q.key === k)?.value ?? 0
  const rows = [
    {
      key: 'avgRating',
      value: t('quality.ratingOf', { value: String(v('avgRating')) }),
    },
    { key: 'reviews', value: x.num(v('reviews')) },
    { key: 'complaintsSolved48h', value: x.pct(v('complaintsSolved48h')) },
    {
      key: 'refunded',
      value: t('quality.ofOrders', { value: x.pct(v('refunded'), 1) }),
    },
    { key: 'noofSolved', value: x.pct(v('noofSolved')) },
    { key: 'shipmentsOnTime', value: x.pct(v('shipmentsOnTime')) },
  ].map((r) => ({ ...r, label: t(`quality.${r.key}`) }))
  return (
    <GroupCard title={t('quality.title')} description={note} data-card="quality" className={cn('h-full', className)}>
      <InfoRows rows={rows} />
    </GroupCard>
  )
}

function CityCard({ report, className }) {
  const x = useReportText()
  const { t } = x
  const data = report.byCity.map((c) => ({
    key: c.city,
    label: t(`city.${c.city}`),
    value: c.value,
  }))
  return (
    <HorizontalBars
      title={t('city.title')}
      description={t('city.sub')}
      data={data}
      valueFormatter={x.num}
      tableHeaders={[t('city.colCity'), t('city.colValue')]}
      footer={t('city.foot', { pct: x.pct(cityShare(report.byCity)) })}
      className={className}
    />
  )
}

function TopCard({ report, note, className }) {
  const x = useReportText()
  const { t } = x
  return (
    <GroupCard title={t('top.title')} description={note ? `${t('top.sub')} · ${note}` : t('top.sub')} data-card="top" className={cn('h-full gap-2 md:gap-2', className)}>
      <ListRows>
        {report.topProviders.map((p) => (
          <ListRow
            key={p.providerId}
            data-provider={p.providerId}
            icon="hospital"
            title={
              <Link href={`/providers/${p.providerId}`} className="rounded-sm outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50">
                {x.pick(p.name)}
              </Link>
            }
            meta={t('top.line', {
              volume: t(`top.${p.unit === 'orders' ? 'orders' : 'bookings'}`, {
                count: x.num(p.volume),
              }),
              value: x.money(p.value),
            })}
          />
        ))}
      </ListRows>
      <Button variant="outline" asChild className="mt-auto w-full max-md:h-11">
        <Link href="/providers?tab=active">
          <Icon name="hospital" size={16} />
          {t('top.all')}
        </Link>
      </Button>
    </GroupCard>
  )
}

function ReadyCard({ period, canExport, className }) {
  const { deny } = useAccess()
  const x = useReportText()
  const { t } = x
  const run = useReportExport()
  const [busy, setBusy] = React.useState(null)
  const download = async (reportKey, format) => {
    setBusy(`${reportKey}-${format}`)
    await run({ reportKey, period, format, origin: 'card' })
    setBusy(null)
  }
  const reason = canExport ? undefined : deny('report.export')
  return (
    <GroupCard title={t('ready.title')} description={t('ready.sub')} data-card="ready" className={cn('h-full gap-2 md:gap-2', className)}>
      <ListRows>
        {READY_REPORTS.map((r) => {
          const title = x.pick(r.title)
          const btn = (format, label) => (
            <FlowAction
              key={format}
              action={{
                label,
                icon: 'document-download',
                variant: 'outline',
                size: 'sm',
                onClick: () => download(r.key, format),
                loading: busy === `${r.key}-${format}`,
                disabledReason: reason,
                tour: `ready-${r.key}-${format}`,
              }}
            />
          )
          return (
            <ListRow
              key={r.key}
              data-report={r.key}
              icon={r.icon}
              title={title}
              meta={x.pick(r.sub)}
              trailing={
                <span className="flex gap-2" role="group" aria-label={title}>
                  {btn('pdf', 'PDF')}
                  {btn('excel', 'Excel')}
                </span>
              }
              className="max-sm:flex-wrap"
            />
          )
        })}
      </ListRows>
    </GroupCard>
  )
}
