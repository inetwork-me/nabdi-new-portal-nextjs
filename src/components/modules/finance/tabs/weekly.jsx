'use client'

// Weekly settlement `/finance?tab=weekly` (B AR 1017:55 / EN 1024:6033; 768 1017:3139 / 1024:10334; WAVE5_MAP §2).
// Page top: Tabs + Outline «صدّر» + Primary «جهّز التسوية» (arrow-swap-horizontal) → the run page of the week
// (`/finance/settlements/<id>`, the Run page starts the run); the auditor reads «شوف التسوية» (eye) to the same page;
// other roles see it disabled with the deny tooltip. Then 4 stat cards (live weekTotals(); 768 keeps Net then Completed
// payments) → steps card «خطوات التسوية · ST-1448-28» + the week note → exceptions card «استثناءات لازم تنحل قبل الأحد»
// («راسل المزود» → Message provider 10.6, «افتح التذكرة» → /bookings/tickets/NB-T-2310) → the provider lines: table ≥ 1024
// (6 rows, «اعرض 20 مزود زيادة») / 2-column cards below (4 cards, «اعرض 22 مزود زيادة»); rows → the statement page.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Link } from '@/i18n/navigation'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { settlementHref, statementHref } from '@/lib/domain/finance'
import { WEEKLY_CARDS, WEEKLY_ROWS, exceptionsOf, exportRows, lineNote, runStepIndex, weeklyLines, weeklySettlement, weeklyStats } from '@/lib/domain/finance-tabs'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { IconTile } from '@/components/portal/icon-tile'
import { RunItemsCard, SettlementStepsCard } from '@/components/portal/compositions/flow'
import { ProviderRowMenu } from '@/components/modules/providers/shared'
import { LineStatusBadge, Ltr, MessageProviderDialog, num, useFinanceAccess, useFinanceText } from '../shared'
import { CARD_LINK, CardLine, ErrorCard, FinanceTabsRow, ShowMore, StatsRow, StatsSkeleton, StateCard, TableSkeleton, useExportHeader } from './parts'

const sel = {
  settlements: (s) => s.data.settlements ?? [],
  refunds: (s) => s.data.refunds ?? [],
  tickets: (s) => s.data.tickets ?? [],
}

function useWeeklyState() {
  const settlements = useStore(sel.settlements)
  const refunds = useStore(sel.refunds)
  const tickets = useStore(sel.tickets)
  return React.useMemo(() => ({ data: { settlements, refunds, tickets } }), [settlements, refunds, tickets])
}

export function WeeklyTab({ forced }) {
  const t = useTranslations('finance.tabs')
  const tf = useTranslations('finance')
  const router = useRouter()
  const x = useFinanceText()
  const access = useFinanceAccess()
  const hydrated = useHydrated()
  const state = useWeeklyState()
  const header = useExportHeader()
  const [rowsShown, setRowsShown] = React.useState(WEEKLY_ROWS)
  const [cardsShown, setCardsShown] = React.useState(WEEKLY_CARDS)
  const [message, setMessage] = React.useState(null) // exception

  const loading = forced === 'loading' || !hydrated
  const error = forced === 'error'
  const st = React.useMemo(() => weeklySettlement(state), [state])
  const lines = React.useMemo(() => weeklyLines(state, st), [state, st])
  const stats = React.useMemo(() => weeklyStats(state, st), [state, st])
  const exceptions = React.useMemo(() => exceptionsOf(state, st), [state, st])

  const href = st ? settlementHref(st.id) : undefined
  const primary = access.isAuditor
    ? { label: tf('actions.viewSettlement'), icon: 'eye', compactIcon: 'eye', href }
    : { label: tf('actions.run'), icon: 'arrow-swap-horizontal', compactIcon: 'arrow-swap-horizontal', href: href && !st?.run?.startedAt ? `${href}?start=1` : href, disabledReason: access.reason('settlement.prepare') ?? undefined }

  const exportTable = () => {
    const keys = ['providerId', 'provider', 'rate', 'payments', 'deductions', 'net', 'status']
    return [header(keys), ...exportRows(state, 'weekly', lines).map((r) => [r.providerId, x.pick(r.provider), x.pct(r.rate), r.payments, r.deductions, r.net, tf(`lineStatus.${r.status}`)])]
  }

  const render = (s) => {
    const c = s.caption
    const v = { ...(c.values ?? {}) }
    if (c.key === 'providersSince') Object.assign(v, { num: num(v.n), day: x.day(v.day) })
    if (c.key === 'vatIncluded') v.vat = x.money(v.vat)
    if (c.key === 'exactly') v.amount = x.money(v.amount)
    return { value: s.compact ? x.compact(s.value) : x.money(s.value), caption: t(`stats.captions.${c.key}`, v) }
  }

  const visible = lines.slice(0, rowsShown)
  const cards = lines.slice(0, cardsShown)
  const moreRows = lines.length - visible.length
  const moreCards = lines.length - cards.length

  return (
    <>
      <FinanceTabsRow tab="weekly" exportTable={exportTable} primary={primary} />
      {loading ? (
        <>
          <StatsSkeleton />
          <TableSkeleton label={t('loading')} />
        </>
      ) : error ? (
        <ErrorCard onRetry={() => router.replace('/finance?tab=weekly')} />
      ) : !st || !lines.length ? (
        <StateCard slot="finance-empty" icon="wallet-money" title={t('weekly.empty.title')} body={t('weekly.empty.body')} />
      ) : (
        <>
          <StatsRow group="weekly" stats={stats} render={render} slotFor={(s) => (s.key === 'net' ? 'max-lg:order-first' : s.key === 'payments' ? '' : 'max-lg:hidden')} />
          <SettlementStepsCard data-slot="weekly-steps" title={t('weekly.stepsTitle', { id: st.id })} step={runStepIndex(st)}>
            <p className="type-body-sm text-muted-foreground max-lg:hidden">
              {t('weekly.stepsNote', { range: x.range(st.weekStart, st.weekEnd), closes: x.weekdayTime(st.closesAt), transfer: x.weekdayTwin(st.transferOn) })}
            </p>
          </SettlementStepsCard>
          {exceptions.length > 0 && <Exceptions st={st} exceptions={exceptions} onMessage={setMessage} />}
          <LinesTable st={st} rows={visible} />
          <LineCards st={st} rows={cards} />
          {moreRows > 0 && <ShowMore className="max-lg:hidden" label={t('weekly.showMore', { num: num(moreRows) })} onClick={() => setRowsShown(Infinity)} />}
          {moreCards > 0 && <ShowMore className="lg:hidden" label={t('weekly.showMore', { num: num(moreCards) })} onClick={() => setCardsShown(Infinity)} />}
        </>
      )}
      <MessageProviderDialog
        settlementId={st?.id}
        providerId={message?.providerId}
        name={message?.name}
        kind={message?.kind}
        amount={message?.amount}
        open={Boolean(message)}
        onOpenChange={(o) => !o && setMessage(null)}
      />
    </>
  )
}

/* ------------------------------------------------------------------ exceptions */

const EXCEPTION_ICON = { ibanUnconfirmed: 'warning-2', disputedDeduction: 'danger', carriedOver: 'info-circle' }

function Exceptions({ exceptions, onMessage }) {
  const t = useTranslations('finance.tabs.weekly.exceptions')
  const tf = useTranslations('finance.actions')
  const x = useFinanceText()
  const access = useFinanceAccess()
  const items = exceptions.map((e) => {
    const name = t.has(`names.${e.providerId}`) ? t(`names.${e.providerId}`) : x.pick(e.name)
    const amount = x.money(e.amount)
    const meta =
      e.kind === 'disputedDeduction'
        ? t.rich('disputedDeduction.meta', { booking: e.bookingId ?? '', ticket: e.ticketOpen ? 'open' : 'closed', ltr: (c) => <Ltr>{c}</Ltr> })
        : t(`${e.kind}.meta`, { amount })
    const action =
      e.kind === 'ibanUnconfirmed'
        ? { label: tf('messageProvider'), icon: 'message-text', onClick: () => onMessage(e), disabledReason: access.reason('settlement.message') ?? undefined, tour: 'finance-message-provider' }
        : e.kind === 'disputedDeduction' && e.ticketId
          ? { label: tf('openTicket'), icon: 'message-question', href: `/bookings/tickets/${encodeURIComponent(e.ticketId)}` }
          : null
    return { key: `${e.kind}-${e.providerId}`, icon: EXCEPTION_ICON[e.kind] ?? 'info-circle', title: t(`${e.kind}.title`, { name, amount }), meta, action }
  })
  return <RunItemsCard data-slot="weekly-exceptions" title={t('title')} items={items} />
}

/* ------------------------------------------------------------------ lines */

function LineMeta({ line }) {
  const t = useTranslations('finance.tabs.weekly.note')
  const x = useFinanceText()
  const n = lineNote(line)
  const note = !n ? null : n.key === 'refund' ? t.rich('refund', { id: n.id, ltr: (c) => <Ltr>{c}</Ltr> }) : n.key === 'refunds' ? t('refunds', { num: num(n.n) }) : t(n.key)
  return (
    <span>
      {x.rate(line.rate)}
      {note && <> · {note}</>}
    </span>
  )
}

function LinesTable({ st, rows }) {
  const t = useTranslations('finance.tabs.weekly')
  const tf = useTranslations('finance.actions')
  const x = useFinanceText()
  const money = (h) => <span className="whitespace-nowrap tabular-nums">{x.money(h)}</span>
  const columns = [
    { key: 'provider', header: t('cols.provider'), mobile: 'title', cell: (l) => <TwoLine value={x.providerName(l)} caption={<LineMeta line={l} />} /> },
    { key: 'payments', header: t('cols.payments'), width: 170, cell: (l) => money(l.parts.gross) },
    { key: 'deductions', header: t('cols.deductions'), width: 170, cell: (l) => money(l.deductions) },
    { key: 'status', header: t('cols.status'), width: 140, mobile: 'status', cell: (l) => <LineStatusBadge line={l} /> },
    { key: 'net', header: t('cols.net'), width: 160, align: 'end', mobile: 'amount', cell: (l) => <span className="whitespace-nowrap type-label-sm tabular-nums">{x.money(l.net)}</span> },
  ]
  const menu = (l) => (
    <ProviderRowMenu label={tf('options', { id: x.providerName(l) })} items={[{ key: 'statement', label: tf('viewStatement'), icon: 'document-text', href: statementHref(st.id, l.providerId) }]} />
  )
  return (
    <DataTable
      className="max-lg:hidden"
      columns={columns}
      rows={rows}
      getRowKey={(l) => l.providerId}
      rowHref={(l) => statementHref(st.id, l.providerId)}
      rowLabel={(l) => `${x.providerName(l)} ${l.providerId}`}
      actionsHeader={t('cols.actions')}
      rowActions={menu}
      caption={t('caption', { id: st.id })}
    />
  )
}

function LineCards({ st, rows }) {
  const t = useTranslations('finance.tabs.weekly')
  const x = useFinanceText()
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:hidden" aria-label={t('caption', { id: st.id })}>
      {rows.map((l) => (
        <li key={l.providerId} data-row={l.providerId}>
          <Card className="relative h-full gap-4 p-4 shadow-none hover:bg-muted/50 md:p-5">
            <div className="flex items-start gap-3">
              <IconTile icon="hospital" />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                <Link href={statementHref(st.id, l.providerId)} className={CARD_LINK}>
                  {x.providerName(l)}
                </Link>
                <span className="type-caption text-muted-foreground">
                  <LineMeta line={l} />
                </span>
                <LineStatusBadge line={l} />
              </div>
            </div>
            <Separator />
            <ul className="flex flex-col gap-3 type-body-sm text-foreground">
              <CardLine icon="wallet-money">
                {t('cols.payments')} · {x.money(l.parts.gross)}
              </CardLine>
              <CardLine icon="money">
                {t('cols.deductions')} · {x.money(l.deductions)}
              </CardLine>
              <CardLine icon="empty-wallet">
                {t('cols.net')} · {x.money(l.net)}
              </CardLine>
            </ul>
            <span aria-hidden="true" className="flex-1" />
          </Card>
        </li>
      ))}
    </ul>
  )
}
