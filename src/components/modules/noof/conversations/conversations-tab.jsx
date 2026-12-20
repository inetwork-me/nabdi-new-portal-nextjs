'use client'

// Noof › Conversations `?tab=conversations` (AR C 1021:55 · EN 1025:8469; WAVE8_MAP §4.1, §12.4, §15, §17.13).
// Actions: Outline «صدّر» only (CSV of the filtered rows: id · channel · status · last message · messages — no names,
// mobiles or topics; audit). Stats (reading order): محادثات اليوم 3,412 · حلّتها نوف 87% · محوّلة 12 (computed = the
// sidebar badge) · متوسط رد نوف 4 ثواني. Filter Bar: «16 محادثة من 3,412» (computed rows «من» the aggregate) · search
// (name / NF id / last mobile digits) · channel · status · «مسح الفلاتر». Table ≥ 1024 (reading order): المستخدم
// (name + «‏NF-88213 · واتساب») · الموضوع · آخر رسالة · الوضع · الرسائل · ⋯; below 1024 cards. Every row → its page.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { DEMO_TODAY, toHijri } from '@/lib/dates'
import { xlsxDocument, XLSX_TYPE } from '@/lib/xlsx'
import { downloadBlob } from '@/lib/pdf'
import { useHydrated, useStore } from '@/lib/store/use-store'
import {
  CONVERSATION_STATUSES,
  NOOF_CHANNELS,
  conversationHref,
  conversationRows,
  conversationStats,
  conversationsExportFileName,
  conversationsExportRows,
  conversationsTotal,
  exportConversations,
  filterConversations,
  lastMessageAt,
} from '@/lib/domain/noof'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { notify } from '@/components/nabdi/notify'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { StatCard } from '@/components/nabdi/stat-card'
import { RowMenuTrigger } from '@/components/portal/row-menu-trigger'
import { IconTile } from '@/components/portal/icon-tile'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CARD_LINK, CardLine, ConversationStatusBadge, Ltr, NoofError, NoofLoading, NoofStateCard, useNoofAccess, useNoofText } from '../shared'
import { NoofTabsRow } from '../shell/tabs-row'

const ALL = 'all'
const NO_FILTERS = { q: '', channel: ALL, status: ALL }
const selConversations = (s) => s.data.conversations
const selUsers = (s) => s.data.users

/** { conversations, users } as a store-shaped document for the pure read models. */
export function useNoofState() {
  const conversations = useStore(selConversations)
  const users = useStore(selUsers)
  return React.useMemo(() => ({ data: { conversations, users } }), [conversations, users])
}

export function useUserOf(state) {
  return React.useMemo(() => {
    const byId = new Map((state.data.users ?? []).map((u) => [u.id, u]))
    return (c) => byId.get(c?.userId) ?? null
  }, [state])
}

function FilterSelect({ value, onValueChange, options, label }) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger aria-label={label} className="w-full max-lg:h-11">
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

/** The 4 stats (equal height; 2 per row below 1024, 1 below sm). */
function ConversationStats({ state }) {
  const t = useTranslations('noof.conversations.stats')
  const x = useNoofText()
  const stats = conversationStats(state)
  const value = (s) => (s.unit === 'percent' ? x.pct(s.value) : s.unit === 'seconds' ? t('seconds', { n: s.value }) : x.num(s.value))
  const caption = (s) => (s.caption?.key ? t(s.caption.key) : x.pick(s.caption))
  return (
    <section aria-label={t('label')} data-slot="noof-stats" className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 lg:grid-cols-4 lg:gap-6">
      {stats.map((s) => (
        <StatCard key={s.key} data-stat={s.key} label={t(s.key)} icon={s.icon} value={value(s)} caption={caption(s)} className="h-full" />
      ))}
    </section>
  )
}

export function ConversationsTab({ forced } = {}) {
  const t = useTranslations('noof.conversations.list')
  const tn = useTranslations('noof')
  const router = useRouter()
  const hydrated = useHydrated()
  const access = useNoofAccess()
  const x = useNoofText()
  const state = useNoofState()
  const [filters, setFilters] = React.useState(NO_FILTERS)
  const all = React.useMemo(() => conversationRows(state), [state])
  const rows = React.useMemo(() => filterConversations(state, all, filters), [state, all, filters])

  const set = (k) => (v) => setFilters((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const changed = (filters.q ? 1 : 0) + (filters.channel !== ALL ? 1 : 0) + (filters.status !== ALL ? 1 : 0)

  const doExport = () => {
    const file = conversationsExportFileName(toHijri(DEMO_TODAY))
    const data = conversationsExportRows(rows)
    const entry = exportConversations({ file, rows: data.length })
    if (!entry) return notify.error(tn('export.error'))
    const keys = ['id', 'channel', 'status', 'time', 'messages']
    const table = [keys.map((k) => t(`export.${k}`)), ...data.map((r) => [r.id, x.channel(r.channel), x.status(r.status), x.absolute(r.at), r.messages])]
    const bytes = xlsxDocument(table, { sheet: t('export.sheet'), rtl: x.locale === 'ar' })
    downloadBlob(file, new Blob([bytes], { type: XLSX_TYPE }))
    notify.success(tn('export.toast'), { description: file })
  }
  const actions = { export: { label: tn('actions.export'), icon: 'export', onClick: doExport, disabledReason: access.reason('conversations.export') } }

  const channels = [{ value: ALL, label: t('allChannels') }, ...NOOF_CHANNELS.map((c) => ({ value: c, label: x.channel(c) }))]
  const statuses = [{ value: ALL, label: t('allStatuses') }, ...CONVERSATION_STATUSES.map((k) => ({ value: k, label: x.status(k) }))]
  const countText = t('count', { shown: rows.length, num: x.num(rows.length), total: x.num(conversationsTotal()) })

  let body
  if (forced === 'loading' || !hydrated) body = <NoofLoading />
  else if (forced === 'error') body = <NoofError onRetry={() => router.replace('/noof?tab=conversations')} />
  else
    body = (
      <>
        <ConversationStats state={state} />
        <FilterBar
          breakpoint="lg"
          search={{ value: filters.q, onChange: set('q'), placeholder: t('search'), shortcut: 'hint' }}
          controls={[
            <FilterSelect key="channel" label={t('channelLabel')} value={filters.channel} onValueChange={set('channel')} options={channels} />,
            <FilterSelect key="status" label={t('statusLabel')} value={filters.status} onValueChange={set('status')} options={statuses} />,
          ]}
          slotClassNames={['w-[180px]', 'w-40']}
          onReset={() => setFilters(NO_FILTERS)}
          resetDisabled={!changed}
          activeCount={changed}
          results={<span data-testid="noof-count">{countText}</span>}
        />
        {rows.length === 0 ? (
          <NoofStateCard
            slot="noof-no-results"
            icon="message-text"
            title={t('noResults.title')}
            body={t('noResults.body')}
            action={{ label: t('noResults.action'), icon: 'refresh', variant: 'outline', onClick: () => setFilters(NO_FILTERS) }}
          />
        ) : (
          <>
            <ConversationTable rows={rows} state={state} />
            <ConversationCards rows={rows} state={state} />
          </>
        )}
      </>
    )

  return (
    <div data-slot="noof-conversations" className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
      <NoofTabsRow tab="conversations" actions={actions} />
      {body}
    </div>
  )
}

/** «‏NF-88213 · واتساب». */
export function IdChannel({ c }) {
  const x = useNoofText()
  return (
    <>
      <Ltr>{c.id}</Ltr>
      {` · ${x.channel(c.channel)}`}
    </>
  )
}

function ConversationTable({ rows, state }) {
  const t = useTranslations('noof.conversations.list')
  const tn = useTranslations('noof.actions')
  const router = useRouter()
  const x = useNoofText()
  const userOf = useUserOf(state)
  const columns = [
    { key: 'user', header: t('cols.user'), cell: (c) => <TwoLine value={x.pick(userOf(c)?.name) || c.userId} caption={<IdChannel c={c} />} /> },
    { key: 'topic', header: t('cols.topic'), width: 280, cell: (c) => x.pick(c.topic) },
    { key: 'last', header: t('cols.last'), width: 160, cell: (c) => <span className="whitespace-nowrap">{x.when(lastMessageAt(c))}</span> },
    { key: 'status', header: t('cols.status'), width: 150, cell: (c) => <ConversationStatusBadge status={c.status} /> },
    { key: 'messages', header: t('cols.messages'), width: 90, cell: (c) => x.num(c.messages) },
  ]
  const menu = (c) => {
    const label = tn('options', { name: c.id })
    return <ResponsiveMenu title={label} trigger={<RowMenuTrigger label={label} />} items={[{ key: 'open', label: t('menu.open'), icon: 'eye', onSelect: () => router.push(conversationHref(c)) }]} />
  }
  return (
    <DataTable
      className="max-lg:hidden"
      columns={columns}
      rows={rows}
      rowHref={conversationHref}
      rowLabel={(c) => `${x.pick(userOf(c)?.name)} · ${x.pick(c.topic)} · ${c.id}`}
      rowActions={menu}
      actionsHeader={t('cols.actions')}
      caption={t('caption')}
    />
  )
}

/** Below 1024: name, «‏NF-… · channel», Badge, tile message-text; topic + last message lines. */
function ConversationCards({ rows, state }) {
  const t = useTranslations('noof.conversations.list')
  const x = useNoofText()
  const userOf = useUserOf(state)
  return (
    <ul className="grid grid-cols-1 gap-4 lg:hidden" aria-label={t('caption')}>
      {rows.map((c) => (
        <li key={c.id} data-row={c.id}>
          <Card className="relative h-full gap-4 p-4 shadow-none hover:bg-muted/50 md:p-5">
            <div className="flex items-start gap-3">
              <IconTile icon="message-text" />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                <Link href={conversationHref(c)} className={CARD_LINK}>
                  {x.pick(userOf(c)?.name) || c.userId}
                </Link>
                <span className="type-caption text-muted-foreground">
                  <IdChannel c={c} />
                </span>
              </div>
              <ConversationStatusBadge status={c.status} />
            </div>
            <Separator />
            <ul className="flex flex-col gap-3 type-body-sm text-foreground">
              <CardLine icon="message-text">{x.pick(c.topic)}</CardLine>
              <CardLine icon="timer-1">{x.when(lastMessageAt(c))}</CardLine>
            </ul>
          </Card>
        </li>
      ))}
    </ul>
  )
}
