'use client'

// Users list `/users?tab=all|active|blocked` (A 2:4: All 30:4376 / 768 30:6594 · Active 30:5261 · Blocked 30:5963 ·
// No results 38:12024; EN 42:12362 · 42:13623 · 42:14633 · 42:15509 · 42:28285; WAVE3_MAP §1, §6.1).
// Page top: tabs + Outline «صدّر» + Primary «راسل مجموعة» (role user.message) → Filter Bar (search · city · status ·
// clear, result count) → 4 stat cards (same on every tab; none on No results) → table ≥ 1024 / 2-column cards below →
// «اعرض 20 مستخدم زيادة» on All / Active; Blocked has the Info Alert under the table and no Show more.
// States: Loading (before the store is in the browser, or `?state=loading`), Error + Try again (`?state=error`, dev),
// No results (filters). Rows open /users/<id>. Row ⋯ = View profile · Message · Block / Lift block (role-only items
// stay visible, disabled with the reason).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { Link, useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { DEMO_TODAY, toHijri } from '@/lib/dates'
import { xlsxDocument, XLSX_TYPE } from '@/lib/xlsx'
import { downloadBlob } from '@/lib/pdf'
import { useHydrated, useStore, shallowEqual } from '@/lib/store/use-store'
import { GROUP_CITIES, PAGE_SIZE, SHOW_MORE, USER_STATUSES, USER_TABS, filterUsers, isBlocked, logExport, tabRows, tabTotal, userHref, userStats } from '@/lib/domain/users'
import { Icon } from '@/components/icons'
import { notify } from '@/components/nabdi/notify'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { StatCard } from '@/components/nabdi/stat-card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { IconTile } from '@/components/portal/icon-tile'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { TabsRow } from '@/components/portal/page-top'
import { ProviderRowMenu } from '@/components/modules/providers/shared'
import {
  BlockUserDialog,
  MessageGroupDialog,
  MessageUserDialog,
  UnblockUserDialog,
  UserMeta,
  UserStatusBadge,
  countArgs,
  num,
  useUserAccess,
  useUserText,
} from '../shared'

const ALL = 'all'
const NO_FILTERS = { q: '', city: ALL, status: ALL }
const usersOf = (s) => s.data.users ?? []

/* ------------------------------------------------------------------ page */

export function UsersListPage() {
  const tc = useTranslations('common')
  const t = useTranslations('users.list')
  return (
    <div data-slot="users-list" className="flex flex-col gap-6">
      <PageCrumbs items={[{ label: tc('home'), href: '/' }, { label: t('title') }]} />
      <React.Suspense fallback={<ListBody tab="all" forced="loading" />}>
        <FromQuery />
      </React.Suspense>
    </div>
  )
}

function FromQuery() {
  const sp = useSearchParams()
  const q = sp.get('tab')
  const tab = USER_TABS.includes(q) ? q : 'all'
  return <ListBody key={tab} tab={tab} forced={sp.get('state')} />
}

/* ------------------------------------------------------------------ body */

function ListBody({ tab, forced }) {
  const t = useTranslations('users.list')
  const tu = useTranslations('users')
  const tPages = useTranslations('pages')
  const router = useRouter()
  const x = useUserText()
  const access = useUserAccess()
  const hydrated = useHydrated()
  const all = useStore(usersOf)
  const stats = useStore(userStats, shallowEqual)
  const [filters, setFilters] = React.useState(NO_FILTERS)
  const [shown, setShown] = React.useState(PAGE_SIZE[tab])
  const [dialog, setDialog] = React.useState(null) // { kind: group | message | block | unblock, user }

  const loading = forced === 'loading' || !hydrated
  const error = forced === 'error'
  const state = React.useMemo(() => ({ data: { users: all } }), [all])
  const rows = React.useMemo(() => tabRows(state, tab), [state, tab])
  const filtered = React.useMemo(() => filterUsers(rows, filters), [rows, filters])
  const hasFilters = filters.q !== '' || filters.city !== ALL || filters.status !== ALL
  const visible = filtered.slice(0, shown)
  const remaining = filtered.length - visible.length
  const total = tabTotal(state, tab, filtered.length, hasFilters)
  const noResults = !loading && !error && rows.length > 0 && !filtered.length

  const close = () => setDialog(null)
  const doExport = () => {
    const h = toHijri(DEMO_TODAY)
    const file = `users-${h.year}-${String(h.month).padStart(2, '0')}-${String(h.day).padStart(2, '0')}.xlsx`
    const c = (k) => tu(`export.cols.${k}`)
    const bytes = xlsxDocument(
      [
        [c('id'), c('name'), c('city'), c('status'), c('bookings'), c('points'), c('lastActive')],
        ...filtered.map((u) => [u.id, x.name(u), x.city(u), x.status(u.status), u.bookings ?? 0, u.points ?? 0, x.when(u.lastActive)]),
      ],
      { sheet: tPages('users.title'), rtl: x.locale === 'ar' },
    )
    downloadBlob(file, new Blob([bytes], { type: XLSX_TYPE }))
    logExport({ file, tab, rows: filtered.length })
    notify.success(tu('export.toast'), { description: file })
  }

  const actions = {
    export: { label: tu('actions.export'), icon: 'export', onClick: doExport },
    primary: { label: tu('actions.messageGroup'), icon: 'sms', onClick: () => setDialog({ kind: 'group' }), disabledReason: access.reason('message') ?? undefined },
  }
  const tabs = USER_TABS.map((v) => ({ value: v, label: t(`tabs.${v}`), href: `/users?tab=${v}` }))
  const results = loading ? t('loading') : error ? '—' : noResults ? t('count.none') : t(hasFilters ? 'count.filtered' : `count.${tab}`, countArgs(total))

  return (
    <>
      <TabsRow tabs={tabs} value={tab} label={t('tabsLabel')} actions={actions} />
      <Filters filters={filters} onChange={setFilters} results={results} />
      {loading ? <StatsSkeleton /> : !error && !noResults && <Stats stats={stats} />}
      {error ? (
        <ErrorCard onRetry={() => router.replace(`/users?tab=${tab}`)} />
      ) : loading ? (
        <TableSkeleton label={t('loading')} />
      ) : !rows.length ? (
        <BlockedEmpty />
      ) : noResults ? (
        <NoResults onClear={() => setFilters(NO_FILTERS)} />
      ) : (
        <>
          <UsersTable tab={tab} rows={visible} onDialog={setDialog} />
          <UserCards tab={tab} rows={visible} />
          {remaining > 0 && (
            <div className="flex justify-center">
              <Button variant="outline" onClick={() => setShown((n) => n + SHOW_MORE)} className="max-lg:h-11">
                <Icon name="arrow-down-2" size={16} />
                {t('showMore', { n: Math.min(SHOW_MORE, remaining) })}
              </Button>
            </div>
          )}
          {tab === 'blocked' && (
            <Alert variant="info" data-slot="users-blocked-info">
              <AlertDescription>{t('blockedInfo')}</AlertDescription>
            </Alert>
          )}
        </>
      )}

      <MessageGroupDialog open={dialog?.kind === 'group'} onOpenChange={(o) => !o && close()} />
      <MessageUserDialog user={dialog?.user} open={dialog?.kind === 'message'} onOpenChange={(o) => !o && close()} />
      <BlockUserDialog user={dialog?.user} open={dialog?.kind === 'block'} onOpenChange={(o) => !o && close()} />
      <UnblockUserDialog user={dialog?.user} open={dialog?.kind === 'unblock'} onOpenChange={(o) => !o && close()} />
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
  const t = useTranslations('users.list')
  const x = useUserText()
  const set = (k) => (v) => onChange((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const cities = [{ value: ALL, label: t('allCities') }, ...GROUP_CITIES.filter((k) => k !== 'other').map((k) => ({ value: k, label: x.cityKey(k) }))]
  const statuses = [{ value: ALL, label: t('allStatuses') }, ...USER_STATUSES.map((k) => ({ value: k, label: x.status(k) }))]
  const changed = (filters.q ? 1 : 0) + (filters.city !== ALL ? 1 : 0) + (filters.status !== ALL ? 1 : 0)
  return (
    <FilterBar
      breakpoint="lg"
      search={{ value: filters.q, onChange: set('q'), placeholder: t('search'), shortcut: 'hint', tour: 'users-search' }}
      controls={[
        <FilterSelect key="city" label={t('cityLabel')} value={filters.city} onValueChange={set('city')} options={cities} />,
        <FilterSelect key="status" label={t('statusLabel')} value={filters.status} onValueChange={set('status')} options={statuses} />,
      ]}
      slotClassNames={['w-45', 'w-40']}
      onReset={() => onChange(NO_FILTERS)}
      activeCount={changed}
      results={
        <span data-testid="users-count" className="max-lg:hidden">
          {results}
        </span>
      }
    />
  )
}

function Stats({ stats }) {
  const t = useTranslations('users.list.stats')
  const x = useUserText()
  return (
    <section aria-label={t('label')} className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 lg:grid-cols-4">
      <StatCard label={t('all')} icon="profile-2-user" value={num(stats.all)} caption={x.pick(stats.allCaption)} data-stat="all" />
      <StatCard label={t('activeMonth')} icon="tick-circle" trend="up" value={num(stats.activeMonth)} caption={x.pick(stats.activeMonthCaption)} data-stat="activeMonth" />
      <StatCard label={t('newWeek')} icon="user-add" value={num(stats.newWeek)} caption={x.pick(stats.newWeekCaption)} data-stat="newWeek" />
      <StatCard
        label={t('blocked')}
        icon="lock"
        value={num(stats.blocked)}
        caption={stats.blocked ? t('blockedCaption', { date: x.hijri(stats.lastBlockedOn, { year: false }) }) : t('blockedNone')}
        data-stat="blocked"
      />
    </section>
  )
}

/* ------------------------------------------------------------------ table (≥ 1024) */

function useRowMenu(onDialog) {
  const tu = useTranslations('users')
  const access = useUserAccess()
  const x = useUserText()
  return function rowMenu(u) {
    const label = tu('actions.options', { name: x.name(u) })
    const blocked = isBlocked(u)
    const items = [
      { key: 'view', label: tu('actions.viewProfile'), icon: 'eye', href: userHref(u) },
      { key: 'message', label: tu('actions.message'), icon: 'sms', onSelect: () => onDialog({ kind: 'message', user: u }), disabledReason: access.reason('message') },
      blocked
        ? { key: 'unblock', label: tu('actions.unblock'), icon: 'unlock', separatorBefore: true, onSelect: () => onDialog({ kind: 'unblock', user: u }), disabledReason: access.reason('block'), tour: 'menu-unblock' }
        : { key: 'block', label: tu('actions.block'), icon: 'lock', variant: 'destructive', separatorBefore: true, onSelect: () => onDialog({ kind: 'block', user: u }), disabledReason: access.reason('block'), tour: 'menu-block' },
    ]
    return <ProviderRowMenu label={label} items={items} />
  }
}

function UserCell({ user }) {
  const x = useUserText()
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar size="sm" initials={x.pick(user.initials)} />
      <TwoLine value={x.name(user)} caption={<UserMeta user={user} />} />
    </div>
  )
}

function bookingsText(t, x, u) {
  const b = x.bookings(u.bookings ?? 0)
  return u.cancelled ? t('bookingsCancelled', { bookings: b, cancelled: u.cancelled }) : b
}

function UsersTable({ tab, rows, onDialog }) {
  const t = useTranslations('users.list')
  const x = useUserText()
  const menu = useRowMenu(onDialog)
  const third =
    tab === 'blocked'
      ? { key: 'blockedOn', header: t('cols.blockedOn'), width: 190, cell: (u) => x.hijri(u.blockedOn) }
      : { key: 'lastActive', header: t('cols.lastActive'), width: 190, cell: (u) => x.when(u.lastActive) }
  const columns = [
    { key: 'user', header: t('cols.user'), mobile: 'title', cell: (u) => <UserCell user={u} /> },
    { key: 'bookings', header: t('cols.bookings'), width: 190, cell: (u) => bookingsText(t, x, u) },
    third,
    { key: 'status', header: t('cols.status'), width: 120, mobile: 'status', cell: (u) => <UserStatusBadge status={u.status} /> },
    { key: 'points', header: t('cols.points'), width: 130, align: 'end', cell: (u) => <span className="whitespace-nowrap tabular-nums">{x.points(u.points ?? 0)}</span> },
  ]
  return (
    <DataTable
      className="max-lg:hidden"
      columns={columns}
      rows={rows}
      rowHref={userHref}
      rowLabel={(u) => x.name(u)}
      actionsHeader={t('cols.actions')}
      rowActions={menu}
      caption={t(`tabs.${tab}`)}
      rowTour="user-row"
    />
  )
}

/* ------------------------------------------------------------------ cards (< 1024, A 30:6594) */

function Line({ icon, children }) {
  return (
    <li className="flex items-center gap-2">
      <Icon name={icon} size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
      <span className="min-w-0">{children}</span>
    </li>
  )
}

function UserCards({ tab, rows }) {
  const t = useTranslations('users.list')
  const x = useUserText()
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:hidden" aria-label={t(`tabs.${tab}`)}>
      {rows.map((u, i) => (
        <li key={u.id} data-row={u.id} data-tour={i === 0 ? 'user-row' : undefined}>
          <Card className="relative h-full gap-4 p-4 shadow-none hover:bg-muted/50 md:p-5">
            <div className="flex items-start gap-3">
              <IconTile icon="user" />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                <Link
                  href={userHref(u)}
                  className="type-label text-foreground no-underline outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
                >
                  {x.name(u)}
                </Link>
                <UserMeta user={u} className="type-caption text-muted-foreground" />
                <UserStatusBadge status={u.status} />
              </div>
            </div>
            <Separator />
            <ul className="flex flex-col gap-3 type-body-sm text-foreground">
              <Line icon="calendar-2">{bookingsText(t, x, u)}</Line>
              <Line icon="clock">{tab === 'blocked' ? `${t('cols.blockedOn')} ${x.hijri(u.blockedOn)}` : t('card.lastActive', { when: x.when(u.lastActive) })}</Line>
              <Line icon="star-1">{x.points(u.points ?? 0)}</Line>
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
    <Card role="status" data-slot="users-loading" className="gap-0 p-0 shadow-none md:p-0">
      <span className="sr-only">{label}</span>
      {[0, 1, 2, 3, 4, 5].map((r) => (
        <div key={r} className={cn('flex items-center gap-6 px-5 py-4', r > 0 && 'border-t border-border')}>
          <Skeleton className="size-8 rounded-full" />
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
  const t = useTranslations('users.list.error')
  return (
    <Card data-slot="users-error" className="items-center justify-center py-12 shadow-none">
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
  const t = useTranslations('users.list.noResults')
  return (
    <Card data-slot="users-no-results" className="items-center justify-center py-12 shadow-none">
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

/** Only the Blocked tab can be empty (after every block is lifted). */
function BlockedEmpty() {
  const t = useTranslations('users.list.empty.blocked')
  return (
    <Card data-slot="users-empty" className="items-center justify-center py-12 shadow-none">
      <Empty icon="shield-tick" title={t('title')} description={t('body')} />
    </Card>
  )
}
