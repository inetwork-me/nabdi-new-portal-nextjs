'use client'

// Settlement `/finance/settlements/[id]` (B page 1002:3; WAVE5_MAP §6, §7, §9.1, §17 #8 #9).
//   A week with a run (ST-1448-28, and ST-1448-29 once posting opens it) shows the run at its step:
//     1 exceptions (not drawn as a run frame: the Weekly exceptions + «جهّز التسوية») · 2 Wafeq 1019:2721 (failed 1020:5448
//     with ?fail=wafeq) · 3–4 bank file & statements 1019:3166 · 5 approve 1019:3623 (finance view 1019:4059) ·
//     transferred 1019:4519 · 768 1019:5341.
//   A past week (ST-1448-27 1019:4958; 26 / 25 / 24 from their stored parts) shows the transferred detail.
// Page top (no tabs): Primary per step · Tab end «حمّل ملف البنك» (after the export) / «حمّل التقرير» (transferred). Below
// 1024 the round primary + ⋯ (page-top). Role views (brief §6c, §17 #9): finance and super prepare (steps 1–4 and «أرسل
// للاعتماد»); only the finance manager approves («يعتمدها المدير المالي» tooltip for the rest); the auditor reads only.
// Layout 1440: Main (header · alert · steps · state card) + Side 360 (week summary · activity); one column below 1024.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { usePathname } from '@/i18n/navigation'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { useAccess } from '@/lib/domain/session'
import { journal, linesOf, settlementById, weekTotals, isPaid } from '@/lib/domain/finance'
import { approverOf, denyOf, eventOf, hasRun, isFailed, logSettlementExport, sendForApproval, startRun, stepIndex, stepOf } from '@/lib/domain/settlement-run'
import { notify } from '@/components/nabdi/notify'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { ActionsRow } from '@/components/portal/page-top'
import { InfoCard, RecordHeaderCard, RunItemsCard, SettlementStepsCard } from '@/components/portal/compositions/flow'
import { ActivityTimelineCard } from '@/components/portal/compositions/ops'
import { matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { MessageProviderDialog, useFinanceAccess } from '@/components/modules/finance/shared'
import { ApproveTransferDialog, ExportBankFileDialog, PostWafeqDialog, PostingDialog, SendStatementsDialog } from './dialogs'
import { downloadBankFile, downloadXlsx, riyals } from './files'
import { IdMeta, Ltr, useQueryFlag, useRunText } from './text'

/** Waits one short beat on a `_` URL so <RestorePath> can put the real id back before we say Not found. */
export function useSettled(waiting, pathname) {
  const [waited, setWaited] = React.useState(null)
  React.useEffect(() => {
    if (!waiting) return
    const id = setTimeout(() => setWaited(pathname), 300)
    return () => clearTimeout(id)
  }, [waiting, pathname])
  return !waiting || waited === pathname
}

export function SettlementPage() {
  const tc = useTranslations('common')
  const tf = useTranslations('finance')
  const pathname = usePathname()
  const hydrated = useHydrated()
  const [id] = matchDetail('settlement', pathname) ?? []
  const st = useStore((s) => (id ? settlementById(s, id) : null))
  const settled = useSettled(id === PLACEHOLDER, pathname)
  const crumbs = [{ label: tc('home'), href: '/' }, { label: tf('title'), href: '/finance' }, { label: st?.id ?? id ?? '' }]

  let body
  if (!hydrated || !settled) body = <LoadingCard />
  else if (!st) body = <RecordNotFound id={id} back="/finance?tab=history" />
  else if (hasRun(st)) body = <RunView st={st} />
  else body = <PastView st={st} />

  return (
    <div data-slot="settlement-page" data-settlement={st?.id} data-step={st ? stepOf(st) : undefined} data-failed={st && isFailed(st) ? 'true' : undefined} className="flex flex-col gap-6">
      <PageCrumbs items={crumbs} />
      {body}
    </div>
  )
}

/* ------------------------------------------------------------------ shared parts */

function Header({ st }) {
  const t = useTranslations('finance.run.header')
  const x = useRunText()
  const providers = st.lines?.length || st.providers || 0
  return (
    <RecordHeaderCard
      data-testid="settlement-header"
      icon="arrow-swap-horizontal"
      title={t('title', { range: x.range(st.weekStart, st.weekEnd) })}
      meta={<IdMeta id={st.id} rest={t('meta', { range: x.gregorianRange(st.weekStart, st.weekEnd), providers: x.providers(providers) })} />}
      badge={{ label: x.runStatus(st), variant: x.runTone(st) }}
    />
  )
}

function SummaryCard({ totals }) {
  const t = useTranslations('finance.run.summary')
  const rows = [
    { key: 'payments', label: t('payments'), amount: totals.payments },
    { key: 'commission', label: t('commission'), amount: totals.commission + totals.commissionVat },
    { key: 'fees', label: t('fees'), amount: totals.fees + totals.feesVat },
    { key: 'refunds', label: t('refunds'), amount: totals.refunds },
    { key: 'net', label: t('net'), amount: totals.net, strong: true },
  ]
  return <InfoCard data-testid="settlement-summary" title={t('title')} rows={rows} className="h-auto" />
}

/** The «حمّل التقرير» file (11.11): one row per provider line, or the week's parts for a past week. */
function useReportExport(st, totals) {
  const t = useTranslations('finance.run')
  const tt = useTranslations('finance.run.toasts')
  const x = useRunText()
  const lines = useStore((s) => linesOf(s, st))
  return () => {
    const file = `${st.id}-report.xlsx`
    const c = (k) => t(`report.${k}`)
    const rows = lines.length
      ? [[c('providerId'), c('provider'), c('payments'), c('deductions'), c('net'), c('status')], ...lines.map((l) => [l.providerId, x.pick(l.providerName), riyals(l.payments), riyals(l.deductions), riyals(l.net), x.lineStatus(l)])]
      : [
          [c('item'), c('amount')],
          [t('summary.payments'), riyals(totals.payments)],
          [t('summary.commission'), riyals(totals.commission + totals.commissionVat)],
          [t('summary.fees'), riyals(totals.fees + totals.feesVat)],
          [t('summary.refunds'), riyals(totals.refunds)],
          [t('summary.net'), riyals(totals.net)],
        ]
    const audit = logSettlementExport({ settlementId: st.id, file, kind: 'report', rows: rows.length - 1 })
    if (!audit) return notify.error(tt('error'))
    downloadXlsx(file, rows, { sheet: t('report.sheet'), rtl: x.locale === 'ar' })
    notify.success(tt('report'), { description: file })
  }
}

/* ------------------------------------------------------------------ the run */

function RunView({ st }) {
  const t = useTranslations('finance.run')
  const tt = useTranslations('finance.run.toasts')
  const x = useRunText()
  const fa = useFinanceAccess()
  const { role } = useAccess()
  const fail = useQueryFlag('fail', 'wafeq')
  const totals = useStore((s) => weekTotals(s, st))
  const lines = useStore((s) => linesOf(s, st))
  const manager = useStore(approverOf)
  const [dialog, setDialog] = React.useState(null) // post | posting | bankFile | statements | approve | message
  const [entryDate, setEntryDate] = React.useState(null)
  const close = React.useCallback((o) => !o && setDialog(null), [])
  const report = useReportExport(st, totals)

  const step = stepOf(st)
  const failed = isFailed(st)

  // «جهّز التسوية» on the Weekly tab can land here with ?start=1: the run starts once (step 1 → Wafeq, as the prototype
  // goes straight to the Wafeq frame). A plain visit (or a role that can't prepare) only reads.
  const autoStart = useQueryFlag('start', '1')
  const startedOnce = React.useRef(false)
  React.useEffect(() => {
    if (!autoStart || startedOnce.current || step !== 'exceptions' || denyOf(role, st, 'startRun')) return
    startedOnce.current = true
    startRun({ settlementId: st.id })
  }, [autoStart, step, role, st])
  const sent = Boolean(st.run?.sentForApprovalAt)
  const held = lines.filter((l) => l.status === 'onHold')
  const paid = lines.filter(isPaid)
  const to = x.to(manager?.name)
  const reason = (action) => {
    const key = denyOf(role, st, action)
    if (!key) return undefined
    if (key === 'role') return fa.reason('settlement.prepare') ?? t('deny.role')
    return t(`deny.${key}`, { to })
  }

  const approveAction = { label: t('actions.approve'), icon: 'tick-circle', onClick: () => setDialog('approve'), disabledReason: reason('approveTransfer') }
  const sendAction = {
    label: t('actions.sendForApproval'),
    icon: 'send-2',
    disabledReason: reason('sendForApproval'),
    onClick: () => {
      const res = sendForApproval({ settlementId: st.id })
      if (!res) return notify.error(tt('error'))
      notify.success(tt('sentForApproval', { to, sex: x.sex(manager) }), { description: tt('sentForApprovalBody', { sex: x.sex(manager) }) })
    },
  }
  let primary = null
  if (step === 'exceptions') primary = { label: t('actions.start'), icon: 'arrow-swap-horizontal', disabledReason: reason('startRun'), onClick: () => (startRun({ settlementId: st.id }) ? undefined : notify.error(tt('error'))) }
  else if (step === 'wafeq') primary = failed ? { label: t('actions.retry'), icon: 'refresh', disabledReason: reason('postWafeq'), onClick: () => setDialog('posting') } : { label: t('actions.post'), icon: 'arrow-swap-horizontal', disabledReason: reason('postWafeq'), onClick: () => setDialog('post') }
  else if (step === 'bankFile' || step === 'statements') primary = role === 'financeManager' ? approveAction : sendAction
  else if (step === 'approve') primary = role === 'financeManager' || sent || role === 'auditor' ? approveAction : sendAction
  if (primary) primary.compactIcon = primary.icon

  let exp = null
  if (step === 'transferred') exp = { label: t('actions.downloadReport'), icon: 'document-download', onClick: report, disabledReason: fa.reason('report.export') ?? undefined }
  else if (st.bankFile)
    exp = {
      label: t('actions.downloadBankFile'),
      icon: 'document-download',
      disabledReason: reason('downloadBankFile'),
      onClick: () => {
        const name = `${st.bankFile}.xml`
        if (!logSettlementExport({ settlementId: st.id, file: name, kind: 'bankFile', rows: paid.length })) return notify.error(tt('error'))
        downloadBankFile(st, paid, name)
        notify.success(tt('bankFile'), { description: `${x.rlm}${name} · ${tt('bankFileBody', { count: paid.length })}` })
      },
    }

  const financeAlert = step === 'approve' && role !== 'financeManager' && role !== 'auditor'
  return (
    <>
      <ActionsRow actions={{ export: exp ?? undefined, primary: primary ?? undefined }} />
      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Header st={st} />
          {failed && (
            <Alert variant="destructive" data-testid="run-failed-alert">
              <AlertDescription>{t('alert.failed')}</AlertDescription>
            </Alert>
          )}
          {financeAlert && (
            <Alert variant="info" data-testid="run-role-alert">
              <AlertDescription>{t(sent ? 'alert.financeView' : 'alert.financeBefore', { to })}</AlertDescription>
            </Alert>
          )}
          {step === 'transferred' && (
            <Alert variant="success" data-testid="run-done-alert">
              <AlertDescription>
                {t.rich('alert.transferred', {
                  amount: x.money(totals.transfer),
                  count: totals.paidProviders,
                  when: x.weekdayTime(st.transferredAt ?? st.run?.transferredAt),
                  ref: st.bankRef,
                  ltr: (c) => <Ltr>{c}</Ltr>,
                })}
              </AlertDescription>
            </Alert>
          )}
          <SettlementStepsCard data-testid="settlement-steps" step={stepIndex(st)} title={t('stepsTitle', { id: st.id })} />
          {step === 'exceptions' && <ExceptionsCard st={st} lines={lines} onMessage={(m) => setDialog({ kind: 'message', ...m })} />}
          {step === 'wafeq' && <WafeqCard st={st} totals={totals} />}
          {(step === 'bankFile' || step === 'statements') && <ItemsCard st={st} totals={totals} lines={lines} held={held} reason={reason} open={setDialog} />}
          {(step === 'approve' || step === 'transferred') && <TransferCard st={st} totals={totals} lines={lines} />}
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <SummaryCard totals={totals} />
          <RunActivity st={st} lines={lines} manager={manager} />
        </div>
      </div>
      <PostWafeqDialog
        settlement={st}
        totals={totals}
        open={dialog === 'post'}
        onOpenChange={close}
        onConfirm={(date) => {
          setEntryDate(date)
          setDialog('posting')
        }}
      />
      <PostingDialog settlement={st} open={dialog === 'posting'} onOpenChange={close} fail={fail} entryDate={entryDate ?? undefined} />
      <ExportBankFileDialog settlement={st} totals={totals} heldLines={held} paid={paid} open={dialog === 'bankFile'} onOpenChange={close} />
      <SendStatementsDialog settlement={st} open={dialog === 'statements'} onOpenChange={close} />
      <ApproveTransferDialog settlement={st} totals={totals} heldLines={held} open={dialog === 'approve'} onOpenChange={close} />
      <MessageProviderDialog
        settlementId={st.id}
        providerId={dialog?.kind === 'message' ? dialog.providerId : null}
        name={dialog?.name}
        kind={dialog?.exception}
        amount={dialog?.amount}
        open={dialog?.kind === 'message'}
        onOpenChange={close}
      />
    </>
  )
}

/* ------------------------------------------------------------------ state cards */

const EXCEPTION_ICON = { ibanUnconfirmed: 'warning-2', disputedDeduction: 'danger', carriedOver: 'info-circle' }

/** Step 1 (the Weekly exceptions, B 1017:55 §2.4): Tawazun IBAN · Diqqa dispute (ticket) · Dar Al-Dawa negative. */
function ExceptionsCard({ st, lines, onMessage }) {
  const t = useTranslations('finance.run.exceptions')
  const tf = useTranslations('finance')
  const x = useRunText()
  const fa = useFinanceAccess()
  const byId = new Map(lines.map((l) => [l.providerId, l]))
  const items = (st.exceptions ?? []).map((e, i) => {
    const line = byId.get(e.providerId)
    const name = x.pick(line?.providerName) || e.providerId
    const amount = e.kind === 'disputedDeduction' ? e.amount : (line?.net ?? e.amount)
    const shown = x.locale === 'ar' ? x.money(Math.abs(amount)) : x.money(amount)
    const action =
      e.kind === 'ibanUnconfirmed'
        ? { label: tf('actions.messageProvider'), icon: 'message-text', disabledReason: fa.reason('settlement.message') ?? undefined, onClick: () => onMessage({ providerId: e.providerId, name: line?.providerName, exception: e.kind, amount }) }
        : e.kind === 'disputedDeduction' && e.ticketId
          ? { label: tf('actions.openTicket'), icon: 'message-question', href: `/bookings/tickets/${encodeURIComponent(e.ticketId)}` }
          : null
    return {
      key: `${e.kind}-${i}`,
      icon: EXCEPTION_ICON[e.kind] ?? 'info-circle',
      title: t(`${e.kind}.title`, { name, amount: shown }),
      meta: t.rich(`${e.kind}.meta`, { amount: x.money(amount), booking: e.bookingId ?? '', ltr: (c) => <Ltr>{c}</Ltr> }),
      action,
    }
  })
  return (
    <RunItemsCard data-testid="run-exceptions" title={t('title')} items={items}>
      {!items.length && <p className="type-body-sm text-muted-foreground">{t('none')}</p>}
    </RunItemsCard>
  )
}

function WafeqCard({ st, totals }) {
  const t = useTranslations('finance.run.wafeq')
  const x = useRunText()
  const lines = journal(totals)
  const rows = lines.map((l) => ({ key: l.key, label: t(`lines.${l.key}`), amount: l.debit || l.credit }))
  const debit = lines.reduce((s, l) => s + l.debit, 0)
  return (
    <InfoCard data-testid="run-wafeq" title={t('title', { n: lines.length })} rows={rows} className="h-auto">
      <Alert variant="success">
        <AlertDescription>{t('balanced', { amount: x.money(debit), company: x.pick(st.wafeqCompany) })}</AlertDescription>
      </Alert>
    </InfoCard>
  )
}

function ItemsCard({ st, totals, lines, held, reason, open }) {
  const t = useTranslations('finance.run')
  const x = useRunText()
  const ev = (k) => eventOf(st, k)
  const heldText = held.map((l) => t('items.bankFileHeld', { name: x.shortName(l.providerId, l.providerName) }))
  const statementsDone = Boolean(st.run?.statementsSentAt)
  const items = [
    {
      key: 'wafeq',
      icon: 'tick-circle',
      title: t('items.wafeqTitle'),
      meta: <IdMeta id={st.wafeqEntry} rest={t('items.wafeqMeta', { n: journal(totals).length, time: x.time(ev('wafeq')?.at) })} />,
      done: true,
    },
    {
      key: 'bankFile',
      icon: 'document-download',
      title: t('items.bankFileTitle'),
      meta: st.bankFile ? <IdMeta id={`${st.bankFile}.xml`} rest={t('items.bankFileDoneMeta', { count: totals.paidProviders, time: x.time(ev('bankFile')?.at) })} /> : [t('items.bankFileMeta', { count: totals.paidProviders, amount: x.money(totals.transfer) }), ...heldText].join(' · '),
      done: Boolean(st.bankFile),
      action: { label: t('actions.exportBankFile'), icon: 'document-download', onClick: () => open('bankFile'), disabledReason: reason('exportBankFile'), tour: 'run-bank-file' },
    },
    {
      key: 'statements',
      icon: 'send-2',
      title: t('items.statementsTitle'),
      meta: statementsDone
        ? t('items.statementsDoneMeta', { count: lines.length, channels: x.channelsLong(st.run.statementsChannels ?? []), time: x.time(st.run.statementsSentAt) })
        : t('items.statementsMeta', { count: lines.length, channels: x.channelsLong(['portal', 'email']) }),
      done: statementsDone,
      action: { label: t('actions.sendStatements'), icon: 'send-2', onClick: () => open('statements'), disabledReason: reason('sendStatements'), tour: 'run-statements' },
    },
  ]
  return <RunItemsCard data-testid="run-items" title={t('items.title')} items={items} />
}

function TransferCard({ st, totals, lines }) {
  const t = useTranslations('finance.run')
  const x = useRunText()
  const last4 = st.bankAccount?.last4 ?? '0091'
  const rows = [
    { key: 'amount', label: t('transfer.amount'), amount: totals.transfer, strong: true },
    { key: 'count', label: t('transfer.count'), value: x.providers(totals.paidProviders) },
    { key: 'from', label: t('transfer.from'), value: t('transfer.account', { bank: t('bank'), last4 }) },
    { key: 'bankFile', label: t('transfer.bankFile'), value: st.bankFile ?? t('transfer.notExported'), ltr: Boolean(st.bankFile) },
    ...lines.filter((l) => l.status === 'onHold').map((l) => ({ key: `held-${l.providerId}`, label: t('transfer.onHold'), value: t('transfer.onHoldValue', { name: x.shortName(l.providerId, l.providerName), amount: x.money(l.net) }) })),
    ...lines.filter((l) => l.net < 0).map((l) => ({ key: `carried-${l.providerId}`, label: t('transfer.carried'), value: t('transfer.carriedValue', { name: x.pick(l.providerName), amount: x.money(l.net) }) })),
  ]
  return <InfoCard data-testid="run-transfer" title={t('transfer.title')} rows={rows} className="h-auto" />
}

/* ------------------------------------------------------------------ activity */

/** The run's «السجل» (5 rows at most; older rows drop off, as the frames scroll). */
function RunActivity({ st, lines, manager }) {
  const t = useTranslations('finance.run.activity')
  const x = useRunText()
  const admins = useStore((s) => s.data.admins)
  const admin = (id) => (admins ?? []).find((a) => a.id === id) ?? null
  const step = stepOf(st)
  const i = stepIndex(st)
  const ev = (k) => eventOf(st, k)
  const done = step === 'transferred'
  const rows = []
  if (step === 'exceptions') {
    rows.push({ key: 'closes', title: t('closesAt'), desc: t('closedDesc', { when: x.weekdayTime(st.closesAt) }), state: 'current' })
    rows.push({ key: 'exceptions', title: t('exceptionsNow'), desc: t('exceptionsNowDesc', { count: (st.exceptions ?? []).length }), state: 'future' })
  } else {
    const e = ev('exceptions')
    rows.push({ key: 'closed', title: t('closed'), desc: t('closedDesc', { when: x.weekdayTime(ev('closed')?.at ?? st.closesAt) }), state: 'done' })
    rows.push({
      key: 'exceptions',
      title: t('exceptions'),
      desc: t('exceptionsDesc', { held: e?.held ?? lines.filter((l) => l.status === 'onHold').length, carried: e?.carried ?? lines.filter((l) => l.net < 0).length, name: x.pick(admin(e?.by)?.name) }),
      state: 'done',
    })
  }
  if (i <= 1) rows.push({ key: 'wafeq', title: t('wafeqNow'), desc: x.weekday(st.transferOn), state: step === 'wafeq' ? 'current' : 'future' })
  else rows.push({ key: 'wafeq', title: t('wafeqDone'), desc: <IdMeta id={st.wafeqEntry} rest={x.time(ev('wafeq')?.at)} />, state: 'done' })

  if (!st.bankFile) rows.push({ key: 'bankAndStatements', title: t('bankAndStatements'), desc: t('finance'), state: step === 'bankFile' ? 'current' : 'future' })
  else {
    const b = ev('bankFile')
    rows.push({ key: 'bankFile', title: t('bankFileDone'), desc: <IdMeta id={st.bankFile} rest={done ? x.time(b?.at) : t('bankFileDoneDesc', { count: b?.count ?? 0, time: x.time(b?.at) })} />, state: 'done' })
    const s = ev('statements')
    if (!s) rows.push({ key: 'statements', title: t('statementsNow'), desc: t('finance'), state: 'current' })
    else
      rows.push({
        key: 'statements',
        title: t('statementsDone'),
        desc: done ? t('statementsDoneShort', { count: s.count, time: x.time(s.at) }) : t('statementsDoneDesc', { count: s.count, channels: x.channelsShort(s.channels ?? []), time: x.time(s.at) }),
        state: 'done',
      })
  }
  if (done) {
    const tr = ev('transferred')
    const by = admin(tr?.by ?? st.approvedBy)
    rows.push({ key: 'transferred', title: t('transferred', { sex: x.sex(by), name: x.pick(by?.name) }), desc: t('transferredDesc', { time: x.time(tr?.at ?? st.transferredAt) }), state: 'done' })
    rows.push({ key: 'reaching', title: t('reaching'), desc: t('reachingDesc'), state: 'current' })
  } else if (step === 'approve') {
    rows.push({ key: 'waiting', title: t('waiting'), desc: x.pick(manager?.name), state: 'current' })
    rows.push({ key: 'reaching', title: t('reaching'), desc: t('reachingDesc'), state: 'future' })
  } else rows.push({ key: 'approve', title: t('approve'), desc: t('manager'), state: 'future' })

  return <ActivityTimelineCard data-testid="settlement-activity" title={t('title')} steps={rows.slice(-5)} className="h-auto" />
}

/* ------------------------------------------------------------------ a past week (ST-1448-27 …) */

function PastView({ st }) {
  const t = useTranslations('finance.run')
  const x = useRunText()
  const fa = useFinanceAccess()
  const totals = useStore((s) => weekTotals(s, st))
  const report = useReportExport(st, totals)
  const exp = { label: t('actions.downloadReport'), icon: 'document-download', onClick: report, disabledReason: fa.reason('report.export') ?? undefined }
  const rows = [
    { key: 'transferred', label: t('transfer.transferred'), amount: totals.transfer, strong: true },
    { key: 'count', label: t('transfer.count'), value: x.providers(st.providers ?? 0) },
    { key: 'from', label: t('transfer.from'), value: t('transfer.account', { bank: t('bank'), last4: st.bankAccount?.last4 ?? '0091' }) },
    st.bankRef && { key: 'bankRef', label: t('transfer.bankRef'), value: st.bankRef, ltr: true },
    st.wafeqEntry && { key: 'wafeq', label: t('transfer.wafeqEntry'), value: st.wafeqEntry, ltr: true },
  ].filter(Boolean)
  return (
    <>
      <ActionsRow actions={{ export: exp }} />
      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Header st={st} />
          <InfoCard data-testid="run-transfer" title={t('transfer.title')} rows={rows} className="h-auto" />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <SummaryCard totals={totals} />
          <PastActivity st={st} />
        </div>
      </div>
    </>
  )
}

function PastActivity({ st }) {
  const t = useTranslations('finance.run.activity')
  const x = useRunText()
  const admins = useStore((s) => s.data.admins)
  const ev = (k) => eventOf(st, k)
  const by = (admins ?? []).find((a) => a.id === (ev('transferred')?.by ?? st.approvedBy)) ?? null
  const w = ev('wafeq')
  const b = ev('bankFile') ?? ev('statements')
  const tr = ev('transferred')
  const rows = [
    { key: 'wafeq', title: t('wafeqDone'), desc: st.wafeqEntry ? <IdMeta id={st.wafeqEntry} rest={w ? x.weekdayTime(w.at) : x.weekday(st.transferOn)} /> : x.weekday(st.transferOn), state: 'done' },
    { key: 'bankAndStatements', title: t('bankAndStatementsDone'), desc: b ? t('providersTime', { count: st.providers ?? 0, time: x.time(b.at) }) : t('providersOnly', { count: st.providers ?? 0 }), state: 'done' },
    { key: 'transferred', title: t('transferred', { sex: x.sex(by), name: x.pick(by?.name) }), desc: tr ? x.time(tr.at) : x.weekday(st.transferOn), state: 'done' },
    { key: 'reached', title: t('reached'), desc: x.weekday(st.reachedOn ?? st.transferOn), state: 'done' },
  ]
  return <ActivityTimelineCard data-testid="settlement-activity" title={t('title')} steps={rows} className="h-auto" />
}

