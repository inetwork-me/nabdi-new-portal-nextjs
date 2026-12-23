'use client'

// Bookings & orders lists `/bookings?tab=bookings|home-visits|pharmacy|tickets` (B 1002:2: Bookings 1003:54 / 768
// 1003:5404 · Home visits 1003:3285 · Pharmacy 1003:3964 · Tickets 1003:4640 / 768 1003:6213 · No results 1008:5938 ·
// Tickets all clear 1008:6568; EN 1014:6262 · 1014:10581 · 1014:7712 · 1014:8667 · 1014:9621 · 1014:11477 · 1014:18495 ·
// 1014:19207; WAVE4_MAP §1, §2, §8).
// Page top: 4 tabs (no counts) + Outline «صدّر» (.xlsx per tab) + Primary «افتح تذكرة» (role ticket.handle) → Filter Bar
// (search · city · status · clear · count line) → 4 stat cards (none on No results / All clear) → table ≥ 1024 /
// 2-column cards below (Bookings shows 4 cards and 5 rows, then «اعرض N حجز زيادة») → Tickets: Info Alert about SLA
// under the table (≥ 1024 only, as drawn). Tickets list = the open tickets, most urgent first.
// States: Loading (before the store is in the browser, or `?state=loading`), Error + Try again (`?state=error`),
// No results (filters), Tickets all clear (no open ticket). Rows: BK / HC → /bookings/<id> (HC-3307 → its refund
// RF-0912, as drawn), OR → /bookings/orders/<id>, NB-T → /bookings/tickets/<id>. Row ⋯ = View · Message patient ·
// Open ticket (role-only items stay visible, disabled with the reason).
// V1.5 Home visits (CODE_CHAT V1.5 §5a; B 1003:3285 / 1080:13712, EN 1086:15211 / 1086:16456): the live card
// «وين الزيارات الحين» between the stats and the table (home-visits/live-card.jsx); its chips narrow the table
// (`?filter=late|onTheWay|atPatient` preselects one, `?filter=live` makes «الكل» = live visits only; `?map=error` = map
// error state). Header «الموعد والوصول» with the arrival as the Date cell's 2nd line. One icon action per row, no ⋯:
// `gps` «تتبّع» (every visit but completed) / `eye` «اعرض التفاصيل» (completed) → /bookings/<id>; the row itself keeps
// HC-3307 → RF-0912. Cards: arrival line + Outline sm «تتبّع» / «افتح الزيارة» / «اعرض التفاصيل»; «اعرض 20 زيارة زيادة».
// The auditor sees no map, pins or ETA (canSeeLiveLocation).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { Link, useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { DEMO_TODAY, toHijri } from '@/lib/dates'
import { xlsxDocument, XLSX_TYPE } from '@/lib/xlsx'
import { downloadBlob } from '@/lib/pdf'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { GROUP_CITIES } from '@/lib/domain/users'
import {
  BOOKING_TABS,
  CARD_PAGE_SIZE,
  PAGE_SIZE,
  SHOW_MORE,
  TAB_STATUSES,
  bookingHref,
  exportFileName,
  filterRows,
  logBookingsExport,
  minutesLeft,
  recordPageHref,
  rowCity,
  tabRows,
  tabStats,
  tabTotal,
  ticketHref,
  ticketOwnerId,
} from '@/lib/domain/bookings'
import { ticketPersonLabel } from '@/lib/domain/tickets'
import { canSeeLiveLocation } from '@/lib/domain/home-visits'
import { accessLevel } from '@/lib/domain/roles'
import { useAccess } from '@/lib/domain/session'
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
import { SimpleTooltip } from '@/components/ui/tooltip'
import { IconTile } from '@/components/portal/icon-tile'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { TabsRow } from '@/components/portal/page-top'
import { SlaBadge, useSlaText } from '@/components/portal/compositions/ops'
import { FlowAction } from '@/components/portal/compositions/flow'
import { ProviderRowMenu } from '@/components/modules/providers/shared'
import { BookingStatusBadge, Ltr, MessagePatientDialog, RecordMeta, num, useBookingAccess, useBookingText } from '../shared'
import { NewTicketDialog } from '@/components/modules/bookings/tickets'
import { Arrival, LiveCard, cardActionKind, chipFromFilter, chipStatus, rowActionKind, rowsForChip } from '../home-visits'

const ALL = 'all'
const NO_FILTERS = { q: '', city: ALL, status: ALL }
const countArgs = (n) => ({ n: n >= 100 ? 11 : n, num: num(n) })

const selBookings = (s) => s.data.bookings ?? []
const selTickets = (s) => s.data.tickets ?? []
const selUsers = (s) => s.data.users ?? []
const selProviders = (s) => s.data.providers ?? []
const selAdmins = (s) => s.data.admins ?? []

/* ------------------------------------------------------------------ page */

export function BookingsListPage() {
  const tc = useTranslations('common')
  const t = useTranslations('bookings.list')
  return (
    <div data-slot="bookings-list" className="flex flex-col gap-6">
      <PageCrumbs items={[{ label: tc('home'), href: '/' }, { label: t('title') }]} />
      <React.Suspense fallback={<ListBody tab="bookings" forced="loading" />}>
        <FromQuery />
      </React.Suspense>
    </div>
  )
}

function FromQuery() {
  const sp = useSearchParams()
  const q = sp.get('tab')
  const tab = BOOKING_TABS.includes(q) ? q : 'bookings'
  const filter = tab === 'home-visits' ? sp.get('filter') : null
  return <ListBody key={`${tab}:${filter ?? ''}`} tab={tab} forced={sp.get('state')} filter={filter} map={sp.get('map')} />
}

/* ------------------------------------------------------------------ body */

function useListState() {
  const bookings = useStore(selBookings)
  const tickets = useStore(selTickets)
  const users = useStore(selUsers)
  const providers = useStore(selProviders)
  const admins = useStore(selAdmins)
  return React.useMemo(() => ({ data: { bookings, tickets, users, providers, admins } }), [bookings, tickets, users, providers, admins])
}

function ListBody({ tab, forced, filter = null, map = null }) {
  const t = useTranslations('bookings.list')
  const tb = useTranslations('bookings')
  const router = useRouter()
  const x = useBookingText()
  const sla = useSlaText()
  const access = useBookingAccess()
  const hydrated = useHydrated()
  const state = useListState()
  const [filters, setFilters] = React.useState(NO_FILTERS)
  const [shown, setShown] = React.useState(PAGE_SIZE[tab])
  const [shownCards, setShownCards] = React.useState(CARD_PAGE_SIZE[tab])
  const [dialog, setDialog] = React.useState(null) // { kind: ticket | message, record }
  const homeVisits = tab === 'home-visits'
  const [chip, setChip] = React.useState(() => chipFromFilter(filter))
  const [liveCity, setLiveCity] = React.useState(ALL) // the live card's city narrows the table too (review V1.5 #4)
  const { role, matrix } = useAccess()
  const canSeeLive = homeVisits && canSeeLiveLocation(role, matrix)
  const trackingOpen = accessLevel(role, 'homeVisitTracking', matrix) !== 'none' // «—» in the matrix → no live card at all

  const loading = forced === 'loading' || !hydrated
  const error = forced === 'error'
  const rows = React.useMemo(() => tabRows(state, tab), [state, tab])
  const filtered = React.useMemo(() => {
    const base = filterRows(state, rows, filters)
    if (!homeVisits) return base
    const byCity = liveCity === ALL ? base : base.filter((r) => rowCity(state, r) === liveCity)
    return rowsForChip(byCity, chipStatus(chip, filter))
  }, [state, rows, filters, homeVisits, chip, filter, liveCity])
  const stats = React.useMemo(() => tabStats(state, tab), [state, tab])
  const liveFiltered = homeVisits && (chip !== ALL || liveCity !== ALL || filter === 'live')
  const hasFilters = filters.q !== '' || filters.city !== ALL || filters.status !== ALL || liveFiltered
  const allClear = !loading && !error && tab === 'tickets' && rows.length === 0
  const noResults = !loading && !error && rows.length > 0 && !filtered.length
  const visible = filtered.slice(0, shown)
  const cards = filtered.slice(0, shownCards)

  const lookups = React.useMemo(() => {
    const byId = (list) => new Map(list.map((r) => [r.id, r]))
    return { users: byId(state.data.users), providers: byId(state.data.providers), admins: byId(state.data.admins) }
  }, [state])

  const clearAll = () => {
    setFilters(NO_FILTERS)
    setChip(ALL)
    setLiveCity(ALL)
  }
  const close = () => setDialog(null)
  const doExport = () => {
    const file = exportFileName(tab, toHijri(DEMO_TODAY))
    const c = (k) => t(`export.cols.${k}`)
    const amount = (h) => Number(((h ?? 0) / 100).toFixed(2))
    // No patient details in files (brief §7 rule 10): the user id stands in for the name; tickets carry no subject.
    const userNo = (r) => r.userId ?? '—'
    const table =
      tab === 'tickets'
        ? [
            [c('id'), c('userId'), c('class'), c('owner'), c('timeLeft'), c('dueAt'), c('status')],
            ...filtered.map((r) => [r.id, userNo(r), x.ticketClass(r.category), x.pick(ticketPersonLabel(lookups.admins.get(ticketOwnerId(r)))) || '—', sla(minutesLeft(r.dueAt)), x.atFull(r.dueAt), x.ticketStatus(r.status)]),
          ]
        : [
            [c('id'), c('userId'), c('service'), c('provider'), c('when'), c('status'), c('amount')],
            ...filtered.map((r) => [r.id, userNo(r), x.pick(r.service), x.pick(r.providerName), x.at(r.at), x.status(r, lookups.users.get(r.userId)), amount(r.amount)]),
          ]
    const bytes = xlsxDocument(table, { sheet: t(`tabs.${tab}`), rtl: x.locale === 'ar' })
    downloadBlob(file, new Blob([bytes], { type: XLSX_TYPE }))
    logBookingsExport({ file, tab, rows: filtered.length })
    notify.success(t(`export.toast.${tab}`), { description: file })
  }

  const openTicket = () => setDialog({ kind: 'ticket' })
  const actions = {
    export: { label: tb('actions.export'), icon: 'export', onClick: doExport },
    primary: { label: tb('actions.openTicket'), icon: 'message-question', compactIcon: 'message-question', onClick: openTicket, disabledReason: access.reason('ticket') ?? undefined },
  }
  const tabs = BOOKING_TABS.map((v) => ({ value: v, label: t(`tabs.${v}`), href: `/bookings?tab=${v}` }))
  const total = hasFilters ? filtered.length : tabTotal(state, tab)
  const results = loading
    ? t('loading')
    : error
      ? '—'
      : noResults
        ? t('count.none')
        : allClear
          ? t('count.noOpen')
          : hasFilters
            ? t(`count.filtered.${tab}`, countArgs(total))
            : t(`count.${tab}`, countArgs(total))

  const remaining = filtered.length - visible.length
  const remainingCards = filtered.length - cards.length
  const more = () => {
    setShown((n) => n + SHOW_MORE)
    setShownCards((n) => n + SHOW_MORE)
  }

  return (
    <>
      <TabsRow tabs={tabs} value={tab} label={t('tabsLabel')} actions={actions} />
      <Filters tab={tab} filters={filters} onChange={setFilters} results={results} />
      {loading ? <StatsSkeleton /> : !error && !noResults && !allClear && <Stats tab={tab} stats={stats} />}
      {homeVisits && trackingOpen && !error && rows.length > 0 && (
        <LiveCard
          rows={rows}
          visibleIds={visible.map((r) => r.id)}
          chip={chip}
          onChipChange={(k) => {
            setChip(k)
            setShown(PAGE_SIZE[tab])
            setShownCards(CARD_PAGE_SIZE[tab])
          }}
          city={liveCity}
          onCityChange={(c) => {
            setLiveCity(c)
            setShown(PAGE_SIZE[tab])
            setShownCards(CARD_PAGE_SIZE[tab])
          }}
          canSeeLive={canSeeLive}
          state={loading ? 'loading' : map === 'error' ? 'error' : 'ready'}
          onRetry={() => router.replace(`/bookings?tab=${tab}`)}
        />
      )}
      {error ? (
        <StateCard slot="bookings-error" icon="danger" title={t('error.title')} body={t('error.body')} action={{ label: t('error.action'), icon: 'refresh', onClick: () => router.replace(`/bookings?tab=${tab}`) }} />
      ) : loading ? (
        <TableSkeleton label={t('loading')} />
      ) : allClear ? (
        <StateCard
          slot="tickets-all-clear"
          icon="tick-circle"
          title={t('allClear.title')}
          body={t('allClear.body')}
          action={{ label: t('allClear.action'), icon: 'message-question', onClick: openTicket, disabledReason: access.reason('ticket') }}
        />
      ) : !rows.length ? (
        <StateCard slot="bookings-empty" icon="calendar-2" title={t('empty.title')} body={t('empty.body')} />
      ) : noResults ? (
        <StateCard
          slot="bookings-no-results"
          icon="search-normal-1"
          title={t(`noResults.${tab}.title`)}
          body={t(`noResults.${tab}.body`)}
          action={{ label: t('noResults.action'), icon: 'refresh', onClick: clearAll }}
        />
      ) : (
        <>
          {tab === 'tickets' ? (
            <>
              <TicketsTable rows={visible} lookups={lookups} />
              <TicketCards rows={cards} lookups={lookups} />
            </>
          ) : (
            <>
              <RecordsTable tab={tab} rows={visible} lookups={lookups} onDialog={setDialog} canSeeLive={canSeeLive} />
              <RecordCards tab={tab} rows={cards} lookups={lookups} canSeeLive={canSeeLive} />
            </>
          )}
          {remaining > 0 && <ShowMore tab={tab} n={Math.min(SHOW_MORE, remaining)} onClick={more} className="max-lg:hidden" />}
          {remainingCards > 0 && <ShowMore tab={tab} n={Math.min(SHOW_MORE, remainingCards)} onClick={more} className="lg:hidden" />}
          {tab === 'tickets' && (
            <Alert variant="info" data-slot="tickets-sla-info" className="max-lg:hidden">
              <AlertDescription>{t('slaInfo')}</AlertDescription>
            </Alert>
          )}
        </>
      )}

      <NewTicketDialog open={dialog?.kind === 'ticket'} onOpenChange={(o) => !o && close()} prefill={dialog?.record ? { userId: dialog.record.userId, bookingId: dialog.record.id } : undefined} />
      <MessagePatientDialog record={dialog?.record} open={dialog?.kind === 'message'} onOpenChange={(o) => !o && close()} />
    </>
  )
}

function ShowMore({ tab, n, onClick, className }) {
  const t = useTranslations('bookings.list')
  return (
    <div data-slot="bookings-show-more" className={cn('flex justify-center', className)}>
      <Button variant="outline" onClick={onClick} className="max-lg:h-11">
        <Icon name="arrow-down-2" size={16} />
        {/* Home visits: the drawn, fixed label «اعرض 20 زيارة زيادة» (B 1080:13712 / 1086:16456). */}
        {tab === 'home-visits' ? t('showMoreVisits', { num: num(SHOW_MORE) }) : t('showMore', { n })}
      </Button>
    </div>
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
  const t = useTranslations('bookings.list')
  const x = useBookingText()
  const set = (k) => (v) => onChange((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const cities = [{ value: ALL, label: t('allCities') }, ...GROUP_CITIES.filter((k) => k !== 'other').map((k) => ({ value: k, label: x.cityKey(k) }))]
  const statusLabel = (k) => (tab === 'tickets' ? x.ticketStatus(k) : x.status({ status: k, kind: tab === 'pharmacy' ? 'pharmacy' : tab === 'home-visits' ? 'homeVisit' : 'booking' }, null))
  const statuses = [{ value: ALL, label: t('allStatuses') }, ...TAB_STATUSES[tab].map((k) => ({ value: k, label: statusLabel(k) }))]
  const changed = (filters.q ? 1 : 0) + (filters.city !== ALL ? 1 : 0) + (filters.status !== ALL ? 1 : 0)
  return (
    <FilterBar
      breakpoint="lg"
      search={{ value: filters.q, onChange: set('q'), placeholder: t(`search.${tab}`), shortcut: 'hint', tour: 'bookings-search' }}
      controls={[
        <FilterSelect key="city" label={t('cityLabel')} value={filters.city} onValueChange={set('city')} options={cities} />,
        <FilterSelect key="status" label={t('statusLabel')} value={filters.status} onValueChange={set('status')} options={statuses} />,
      ]}
      slotClassNames={['w-45', 'w-45']}
      onReset={() => onChange(NO_FILTERS)}
      activeCount={changed}
      results={
        <span data-testid="bookings-count" className="max-lg:hidden">
          {results}
        </span>
      }
    />
  )
}

function statValue(s, t, x) {
  if (s.unit === 'money') return x.money(s.value)
  if (s.unit === 'percent') return <Ltr>{`${Math.round(s.value * 100)}%`}</Ltr>
  if (s.unit === 'minutes') return t('units.minutes', { num: num(s.value) })
  if (s.unit === 'hours') return t('units.hours', { num: String(s.value) })
  return num(s.value)
}

function Stats({ tab, stats }) {
  const t = useTranslations('bookings.list.stats')
  const x = useBookingText()
  const caption = (c) => {
    if (!c) return null
    if (c.key) {
      const v = { ...(c.values ?? {}) }
      if (v.day) v.day = x.hijri(v.day, { year: false })
      return t(`captions.${c.key}`, v)
    }
    return x.pick(c)
  }
  return (
    <section aria-label={t('label')} data-slot="bookings-stats" className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 lg:grid-cols-4">
      {stats.map((s) => (
        <StatCard key={s.key} label={t(`${tab}.${s.key}`)} icon={s.icon} trend={s.trend} value={statValue(s, t, x)} caption={caption(s.caption)} data-stat={s.key} className="h-full" />
      ))}
    </section>
  )
}

/* ------------------------------------------------------------------ bookings / home visits / pharmacy */

function useRecordMenu(onDialog, lookups) {
  const tb = useTranslations('bookings')
  const access = useBookingAccess()
  const x = useBookingText()
  return function rowMenu(r) {
    const refundRow = bookingHref(r) !== recordPageHref(r)
    const items = [
      { key: 'view', label: refundRow ? tb('actions.viewRefund') : tb('actions.view'), icon: 'eye', href: bookingHref(r) },
      refundRow && { key: 'record', label: tb('actions.view'), icon: 'document-text', href: recordPageHref(r) },
      { key: 'message', label: tb('actions.messagePatient', { sex: x.sex(lookups.users.get(r.userId)) }), icon: 'sms', onSelect: () => onDialog({ kind: 'message', record: r }), disabledReason: access.reason('message') },
      { key: 'ticket', label: tb('actions.openTicket'), icon: 'message-question', onSelect: () => onDialog({ kind: 'ticket', record: r }), disabledReason: access.reason('ticket') },
    ]
    return <ProviderRowMenu label={tb('actions.options', { id: r.id })} items={items} />
  }
}

function PatientCell({ record, user }) {
  const x = useBookingText()
  return <TwoLine value={x.name(user) || '—'} caption={<RecordMeta id={record.id} note={x.pick(record.service)} />} />
}

function RecordsTable({ tab, rows, lookups, onDialog, canSeeLive = true }) {
  const t = useTranslations('bookings.list')
  const x = useBookingText()
  const menu = useRecordMenu(onDialog, lookups)
  const pharmacy = tab === 'pharmacy'
  const hv = tab === 'home-visits'
  const firstId = rows[0]?.id
  // Home visits (B 1003:3841): provider 200 · «الموعد والوصول» 170 (two lines) · status 130; one icon action per row.
  const when = hv
    ? (r) => (
        <span className="flex flex-col whitespace-nowrap">
          <span>{x.at(r.at)}</span>
          <Arrival record={r} live={canSeeLive} />
        </span>
      )
    : (r) => <span className="whitespace-nowrap">{x.at(r.at)}</span>
  const columns = [
    { key: 'patient', header: t('cols.patient'), mobile: 'title', cell: (r) => <PatientCell record={r} user={lookups.users.get(r.userId)} /> },
    { key: 'provider', header: t(pharmacy ? 'cols.pharmacy' : 'cols.provider'), width: hv ? 200 : 260, mobile: 'meta', cell: (r) => x.pick(r.providerName) },
    { key: 'when', header: t(pharmacy ? 'cols.date' : hv ? 'cols.appointmentArrival' : 'cols.appointment'), width: 170, cell: when },
    { key: 'status', header: t('cols.status'), width: hv ? 130 : 150, mobile: 'status', cell: (r) => <BookingStatusBadge record={r} user={lookups.users.get(r.userId)} /> },
    { key: 'amount', header: t('cols.amount'), width: 120, align: 'end', mobile: 'amount', cell: (r) => <span className="whitespace-nowrap type-label-sm tabular-nums">{x.money(r.amount)}</span> },
  ]
  return (
    <DataTable
      className="max-lg:hidden"
      columns={columns}
      rows={rows}
      rowHref={bookingHref}
      rowTour="booking-row"
      rowLabel={(r) => `${x.name(lookups.users.get(r.userId))} ${r.id}`}
      actionsHeader={t('cols.actions')}
      rowActions={hv ? (r) => <HomeVisitAction record={r} tour={r.id === firstId} /> : menu}
      caption={t(`tabs.${tab}`)}
    />
  )
}

/**
 * Home visits row action (B 1003:3856 «Track» / 1003:3938 «View details»): one icon button, Tooltip + aria-label.
 * `gps` «تتبّع» on every visit but a completed one, `eye` «اعرض التفاصيل» on completed (HC-3307) — both open the visit
 * page, never the refund. 44 px below 1024. tour: the first row's anchor for tour 27.
 */
function HomeVisitAction({ record, tour = false }) {
  const t = useTranslations('bookings.list.homeVisits.actions')
  const kind = rowActionKind(record)
  const label = t(kind)
  return (
    <SimpleTooltip label={label}>
      <Button asChild variant="ghost" size="icon-sm">
        <Link
          href={recordPageHref(record)}
          aria-label={t(`${kind}Aria`, { id: record.id })}
          data-slot="home-visit-action"
          data-action={kind}
          data-tour={tour && kind === 'track' ? 'home-visit-track' : undefined}
        >
          <Icon name={kind === 'view' ? 'eye' : 'gps'} size={16} aria-hidden="true" />
        </Link>
      </Button>
    </SimpleTooltip>
  )
}

/** 768 / 390 card button (B 1080:13729): Outline sm, full width; «تتبّع» (gps) live · «افتح الزيارة» · «اعرض التفاصيل». */
function HomeVisitCardAction({ record, tour = false }) {
  const t = useTranslations('bookings.list.homeVisits.actions')
  const kind = cardActionKind(record)
  return (
    <Button asChild variant="outline" size="sm" className="relative z-10 w-full">
      <Link href={recordPageHref(record)} data-slot="home-visit-card-action" data-action={kind} data-tour={tour && kind === 'track' ? 'home-visit-track' : undefined} aria-label={t(`${kind}Aria`, { id: record.id })}>
        {kind === 'track' && <Icon name="gps" size={16} aria-hidden="true" />}
        {t(kind)}
      </Link>
    </Button>
  )
}

function Line({ icon, children }) {
  return (
    <li className="flex items-center gap-2">
      <Icon name={icon} size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
      <span className="min-w-0">{children}</span>
    </li>
  )
}

const CARD_LINK =
  "type-label text-foreground no-underline outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
const TILE = { bookings: 'calendar-2', 'home-visits': 'truck-fast', pharmacy: 'box' }

function RecordCards({ tab, rows, lookups, canSeeLive = true }) {
  const t = useTranslations('bookings.list')
  const x = useBookingText()
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:hidden" aria-label={t(`tabs.${tab}`)}>
      {rows.map((r, i) => {
        const user = lookups.users.get(r.userId)
        return (
          <li key={r.id} data-row={r.id} data-tour={i === 0 ? 'booking-row' : undefined}>
            <Card className="relative h-full gap-4 p-4 shadow-none hover:bg-muted/50 md:p-5">
              <div className="flex items-start gap-3">
                <IconTile icon={TILE[tab]} />
                <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                  <Link href={bookingHref(r)} className={CARD_LINK}>
                    {x.name(user) || r.id}
                  </Link>
                  <RecordMeta id={r.id} note={x.pick(r.service)} className="type-caption text-muted-foreground" />
                  <BookingStatusBadge record={r} user={user} long />
                </div>
              </div>
              <Separator />
              <ul className="flex flex-col gap-3 type-body-sm text-foreground">
                <Line icon={tab === 'pharmacy' ? 'shop' : 'hospital'}>{x.pick(r.providerName)}</Line>
                <Line icon="calendar-2">{x.at(r.at)}</Line>
                {tab === 'home-visits' && <Arrival record={r} live={canSeeLive} variant="line" />}
                <Line icon="wallet-money">{x.money(r.amount)}</Line>
              </ul>
              <span aria-hidden="true" className="flex-1" />
              {tab === 'home-visits' && <HomeVisitCardAction record={r} tour={i === 0} />}
            </Card>
          </li>
        )
      })}
    </ul>
  )
}

/* ------------------------------------------------------------------ tickets */

function useTicketParts(lookups) {
  const x = useBookingText()
  return {
    who: (r) => x.name(lookups.users.get(r.userId)) || x.pick(lookups.providers.get(r.providerId)?.name) || '—',
    owner: (r) => x.pick(ticketPersonLabel(lookups.admins.get(ticketOwnerId(r)))) || '—',
  }
}

/** «‏ريما الشهري · NB-T-2309»: the user's name first, the ticket id last (LTR). */
function TicketMeta({ name, id, className }) {
  return (
    <span className={className}>
      {name} · <Ltr>{id}</Ltr>
    </span>
  )
}

function TicketsTable({ rows, lookups }) {
  const t = useTranslations('bookings.list')
  const tb = useTranslations('bookings')
  const x = useBookingText()
  const p = useTicketParts(lookups)
  const columns = [
    { key: 'ticket', header: t('cols.ticket'), mobile: 'title', cell: (r) => <TwoLine value={x.pick(r.subject)} caption={<TicketMeta name={p.who(r)} id={r.id} />} /> },
    { key: 'owner', header: t('cols.owner'), width: 260, mobile: 'meta', cell: (r) => p.owner(r) },
    { key: 'class', header: t('cols.class'), width: 140, cell: (r) => x.ticketClass(r.category) },
    { key: 'timeLeft', header: t('cols.timeLeft'), width: 170, mobile: 'status', cell: (r) => <SlaBadge minutesLeft={minutesLeft(r.dueAt)} /> },
  ]
  const menu = (r) => <ProviderRowMenu label={tb('actions.options', { id: r.id })} items={[{ key: 'view', label: tb('actions.viewTicket'), icon: 'eye', href: ticketHref(r) }]} />
  return (
    <DataTable
      className="max-lg:hidden"
      columns={columns}
      rows={rows}
      rowHref={ticketHref}
      rowTour="ticket-row"
      rowLabel={(r) => `${x.pick(r.subject)} ${r.id}`}
      actionsHeader={t('cols.actions')}
      rowActions={menu}
      caption={t('tabs.tickets')}
    />
  )
}

function TicketCards({ rows, lookups }) {
  const t = useTranslations('bookings.list')
  const x = useBookingText()
  const p = useTicketParts(lookups)
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:hidden" aria-label={t('tabs.tickets')}>
      {rows.map((r, i) => (
        <li key={r.id} data-row={r.id} data-tour={i === 0 ? 'ticket-row' : undefined}>
          <Card className="relative h-full gap-4 p-4 shadow-none hover:bg-muted/50 md:p-5">
            <div className="flex items-start gap-3">
              <IconTile icon="message-question" />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                <Link href={ticketHref(r)} className={CARD_LINK}>
                  {x.pick(r.subject)}
                </Link>
                <TicketMeta name={p.who(r)} id={r.id} className="type-caption text-muted-foreground" />
                <SlaBadge minutesLeft={minutesLeft(r.dueAt)} />
              </div>
            </div>
            <Separator />
            <ul className="flex flex-col gap-3 type-body-sm text-foreground">
              <Line icon="profile-2-user">{p.owner(r)}</Line>
              <Line icon="category">{x.ticketClass(r.category)}</Line>
            </ul>
            <span aria-hidden="true" className="flex-1" />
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
    <Card role="status" data-slot="bookings-loading" className="gap-0 p-0 shadow-none md:p-0">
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

/** A DS Empty in a card (Error, No results, Tickets all clear). action: { label, icon, onClick, disabledReason }. */
function StateCard({ slot, icon, title, body, action }) {
  const button = action ? <FlowAction action={{ ...action, variant: 'outline', disabledReason: action.disabledReason ?? undefined }} /> : null
  return (
    <Card data-slot={slot} className="items-center justify-center py-12 shadow-none">
      <Empty icon={icon} title={title} description={body} action={button} />
    </Card>
  )
}
