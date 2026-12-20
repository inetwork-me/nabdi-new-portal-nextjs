'use client'

// Send log `?tab=log` (AR C 1007:2051 · EN 1015:12186; 768 1010:3113 / 1015:16065; no results 1010:3659 / 1015:16604;
// WAVE7_MAP §4.4, §8.2–8.3, §15, §17.12–17.13).
// Actions (AR reading order): Primary «حملة جديدة» send-2 · Outline «صدّر» (.xlsx of the filtered rows: id, message,
// channel, status, time, masked contact — no names, no text; audit). Filter Bar: count «5 رسائل من 284,310» (shown «من»
// the aggregate + demo sends) · search (masked mobile digits / message / id) · channel · status · «مسح الفلاتر».
// Table ≥ 1024 (reading order): المستلم (name + LTR contact) · الرسالة · الوقت · الوضع · القناة · ⋯. Below 1024: cards
// (name, «‏MS-7731902 · تذكير قبل الموعد», Badge, tile sms; channel + time lines). Every row → its message page.
// Order (logRows): originals newest first, a fallback right after its original (MS-7731902 → MS-7731888).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { DEMO_TODAY, toHijri } from '@/lib/dates'
import { xlsxDocument, XLSX_TYPE } from '@/lib/xlsx'
import { downloadBlob } from '@/lib/pdf'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { MESSAGE_STATUSES, NOTIFY_CHANNELS, logCount, logExportFileName, logExportRows, logMessagesExport, logRows } from '@/lib/domain/notifications'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { notify } from '@/components/nabdi/notify'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { RowMenuTrigger } from '@/components/portal/row-menu-trigger'
import { IconTile } from '@/components/portal/icon-tile'
import { Icon } from '@/components/icons'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Ltr, MessageStatusBadge, NotifyError, NotifyLoading, NotifyStateCard, useNotifyAccess, useNotifyText } from '../shared'
import { NotificationsTabsRow, useNewCampaignAction } from '../shell/tabs-row'

const ALL = 'all'
const NO_FILTERS = { q: '', channel: ALL, status: ALL }
const selMessages = (s) => s.data.messages

export const messageHref = (m) => `/notifications/messages/${encodeURIComponent(m.id)}`

const CARD_LINK =
  "type-label text-foreground no-underline outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"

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

export function LogTab({ forced } = {}) {
  const t = useTranslations('notifications.tabs.log')
  const tn = useTranslations('notifications')
  const router = useRouter()
  const hydrated = useHydrated()
  const access = useNotifyAccess()
  const x = useNotifyText()
  const messages = useStore(selMessages)
  const [filters, setFilters] = React.useState(NO_FILTERS)
  const state = React.useMemo(() => ({ data: { messages } }), [messages])
  const rows = React.useMemo(() => logRows(state, filters), [state, filters])
  const count = logCount(state, filters)
  const campaign = useNewCampaignAction()

  const set = (k) => (v) => setFilters((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const changed = (filters.q ? 1 : 0) + (filters.channel !== ALL ? 1 : 0) + (filters.status !== ALL ? 1 : 0)

  const doExport = () => {
    const file = logExportFileName(toHijri(DEMO_TODAY))
    const data = logExportRows(rows)
    const entry = logMessagesExport({ file, rows: data.length })
    if (!entry) return notify.error(tn('export.error'))
    const keys = ['id', 'message', 'channel', 'status', 'time', 'contact']
    const table = [keys.map((k) => t(`export.${k}`)), ...data.map((r) => [r.id, x.pick(r.message), x.channel(r.channel), x.messageStatus(r.status), x.when(r.at), r.contact])]
    const bytes = xlsxDocument(table, { sheet: t('export.sheet'), rtl: x.locale === 'ar' })
    downloadBlob(file, new Blob([bytes], { type: XLSX_TYPE }))
    notify.success(tn('export.toast'), { description: file })
  }
  const actions = {
    export: { label: tn('actions.export'), icon: 'export', onClick: doExport, disabledReason: access.reason('messages.export') ?? undefined },
    primary: campaign,
  }

  const channels = [{ value: ALL, label: t('allChannels') }, ...['whatsapp', 'sms', 'email', 'app'].filter((c) => NOTIFY_CHANNELS.includes(c)).map((c) => ({ value: c, label: x.channel(c) }))]
  const statuses = [{ value: ALL, label: t('allStatuses') }, ...MESSAGE_STATUSES.map((k) => ({ value: k, label: x.messageStatus(k) }))]
  const countText = t('count', { shown: count.shown, num: x.num(count.shown), total: x.num(count.total) })

  let body
  if (forced === 'loading' || !hydrated) body = <NotifyLoading stats={false} />
  else if (forced === 'error') body = <NotifyError onRetry={() => router.replace('/notifications?tab=log')} />
  else
    body = (
      <>
        <FilterBar
          breakpoint="lg"
          search={{ value: filters.q, onChange: set('q'), placeholder: t('search'), shortcut: 'hint' }}
          controls={[
            <FilterSelect key="channel" label={t('channelLabel')} value={filters.channel} onValueChange={set('channel')} options={channels} />,
            <FilterSelect key="status" label={t('statusLabel')} value={filters.status} onValueChange={set('status')} options={statuses} />,
          ]}
          slotClassNames={['w-40', 'w-40']}
          onReset={() => setFilters(NO_FILTERS)}
          resetDisabled={!changed}
          activeCount={changed}
          results={<span data-testid="log-count">{countText}</span>}
        />
        {rows.length === 0 ? (
          <NotifyStateCard slot="log-no-results" icon="sms" title={t('noResults.title')} body={t('noResults.body')} action={{ label: t('noResults.action'), icon: 'refresh', onClick: () => setFilters(NO_FILTERS) }} />
        ) : (
          <>
            <LogTable rows={rows} />
            <LogCards rows={rows} />
          </>
        )}
      </>
    )

  return (
    <div data-slot="notify-log" className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
      <NotificationsTabsRow tab="log" actions={actions} />
      {body}
    </div>
  )
}

/** «خالد المطيري» + «‏+966 55 ••• 4417» (LTR), «تجربة» on test sends. */
function Recipient({ m }) {
  const t = useTranslations('notifications.tabs.log')
  const x = useNotifyText()
  return (
    <TwoLine
      value={
        <>
          {x.pick(m.recipient)}
          {m.test && <span className="text-muted-foreground"> · {t('test')}</span>}
        </>
      }
      caption={m.contact ? <Ltr>{m.contact}</Ltr> : x.channel(m.channel)}
    />
  )
}

function LogTable({ rows }) {
  const t = useTranslations('notifications.tabs.log')
  const tn = useTranslations('notifications.actions')
  const router = useRouter()
  const x = useNotifyText()
  const columns = [
    { key: 'recipient', header: t('cols.recipient'), cell: (m) => <Recipient m={m} /> },
    { key: 'message', header: t('cols.message'), width: 220, cell: (m) => x.pick(m.message) },
    { key: 'time', header: t('cols.time'), width: 170, cell: (m) => <span className="whitespace-nowrap">{x.when(m.at)}</span> },
    { key: 'status', header: t('cols.status'), width: 130, cell: (m) => <MessageStatusBadge status={m.status} /> },
    { key: 'channel', header: t('cols.channel'), width: 130, cell: (m) => x.channel(m.channel) },
  ]
  const menu = (m) => {
    const label = tn('options', { name: m.id })
    return <ResponsiveMenu title={label} trigger={<RowMenuTrigger label={label} />} items={[{ key: 'view', label: t('menu.view'), icon: 'eye', onSelect: () => router.push(messageHref(m)) }]} />
  }
  return (
    <DataTable
      className="max-lg:hidden"
      columns={columns}
      rows={rows}
      rowHref={messageHref}
      rowLabel={(m) => `${x.pick(m.recipient)} · ${x.pick(m.message)} · ${m.id}`}
      rowActions={menu}
      actionsHeader={t('cols.actions')}
      caption={t('caption')}
    />
  )
}

function CardLine({ icon, children }) {
  return (
    <li className="flex items-center gap-2">
      <Icon name={icon} size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
      <span className="min-w-0">{children}</span>
    </li>
  )
}

/** 768 cards (C 1010:3113): name, «‏MS-7731902 · تذكير قبل الموعد», Badge, tile sms; channel + time lines. */
function LogCards({ rows }) {
  const t = useTranslations('notifications.tabs.log')
  const x = useNotifyText()
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:hidden" aria-label={t('caption')}>
      {rows.map((m) => (
        <li key={m.id} data-row={m.id}>
          <Card className="relative h-full gap-4 p-4 shadow-none hover:bg-muted/50 md:p-5">
            <div className="flex items-start gap-3">
              <IconTile icon="sms" />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                <Link href={messageHref(m)} className={CARD_LINK}>
                  {x.pick(m.recipient)}
                </Link>
                <span className="type-caption text-muted-foreground">
                  <Ltr>{m.id}</Ltr>
                  {` · ${x.pick(m.message)}`}
                </span>
              </div>
              <MessageStatusBadge status={m.status} />
            </div>
            <Separator />
            <ul className="flex flex-col gap-3 type-body-sm text-foreground">
              <CardLine icon="message-text">{x.channel(m.channel)}</CardLine>
              <CardLine icon="timer-1">{x.when(m.at)}</CardLine>
            </ul>
          </Card>
        </li>
      ))}
    </ul>
  )
}
