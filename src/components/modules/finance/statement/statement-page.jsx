'use client'

// Provider statement `/finance/settlements/[id]/statements/[providerId]` (Taiba ST-1448-28 / PR-0009: AR 1020:4649 · 768
// 1020:5077 · EN 1024:16663 / 1024:17359; WAVE5_MAP §8). Every other line of a settlement opens the same layout from its
// own line (payments as one row when the line has no per-service split). Held lines read «موقوف», negative ones say the
// balance carries over to next week. An unknown (settlement, provider) pair → the record Not found state.
// Page top (no tabs): Primary «أرسل الكشف» (send-2, dialog 10.12) · Tab end «حمّل PDF» (toast 11.12), as drawn; the
// .xlsx export (not drawn) sits in a ⋯ menu at every width (Wave 5 S9). Below 1024 the round primary + ⋯ (PDF / Excel).
// No patient details in either file (refund ids only). Both exports write an audit entry (area settlements).
// A frozen week (posted to Wafeq) reads its line as posted; a refund given back after its week froze shows on the next
// open week as its own row «رجّعنا استرداد RF-0912» (a negative deduction).
// Layout 1440: Main (header · payments by service · deductions · net) + Side 360 (provider · statement timeline); one
// column below 1024 in that order.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { usePathname } from '@/i18n/navigation'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { useAccess } from '@/lib/domain/session'
import { settlementById, settlementHref, statementOf } from '@/lib/domain/finance'
import { canPrepare, eventOf, logSettlementExport, statementSends } from '@/lib/domain/settlement-run'
import { profileOf } from '@/lib/domain/providers'
import { documentPdf, downloadBlob } from '@/lib/pdf'
import { DEMO_TODAY } from '@/lib/dates'
import { notify } from '@/components/nabdi/notify'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { ActionsRow } from '@/components/portal/page-top'
import { InfoCard, RecordHeaderCard } from '@/components/portal/compositions/flow'
import { ActivityTimelineCard } from '@/components/portal/compositions/ops'
import { matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { useFinanceAccess } from '@/components/modules/finance/shared'
import { IdMeta, Ltr, RowLink, fileSlug, statementShortName, useRunText } from '../run/text'
import { downloadXlsx, riyals } from '../run/files'
import { useSettled } from '../run/run-page'
import { SendStatementDialog } from './dialogs'

export function StatementPage() {
  const tc = useTranslations('common')
  const tf = useTranslations('finance')
  const ts = useTranslations('finance.statement')
  const x = useRunText()
  const pathname = usePathname()
  const hydrated = useHydrated()
  const [id, providerId] = matchDetail('statement', pathname) ?? []
  const data = useStore((s) => (id && providerId ? statementOf(s, id, providerId) : null))
  const settlementExists = useStore((s) => Boolean(id && settlementById(s, id)))
  const provider = useStore((s) => (providerId ? ((s.data.providers ?? []).find((p) => p.id === providerId) ?? null) : null))
  const settled = useSettled(id === PLACEHOLDER || providerId === PLACEHOLDER, pathname)
  const short = statementShortName(provider?.name ?? data?.line?.providerName)
  const crumbs = [
    { label: tc('home'), href: '/' },
    { label: tf('title'), href: '/finance' },
    { label: id ?? '', href: id ? settlementHref(id) : '/finance', wide: true },
    { label: data ? ts('crumb', { name: x.pick(short) }) : (providerId ?? '') },
  ]

  let body
  if (!hydrated || !settled) body = <LoadingCard />
  else if (!data) body = <RecordNotFound id={`${id} · ${providerId}`} back={settlementExists ? settlementHref(id) : '/finance'} />
  else body = <StatementView st={data.settlement} line={data.line} provider={provider} short={short} />

  return (
    <div data-slot="statement-page" data-settlement={id} data-provider={providerId} data-state={hydrated && settled && !data ? 'not-found' : undefined} className="flex flex-col gap-6">
      <PageCrumbs items={crumbs} />
      {body}
    </div>
  )
}

/** Inline links inside a row label: a 44 px touch target below 1024 (brief §7 rule 9), plain text height above. */
const INLINE_LINK = 'max-lg:inline-flex max-lg:min-h-11 max-lg:items-center'

const BANK_LAST4 = (provider) => profileOf(provider ?? {})?.ibanLast4 ?? String(provider?.iban ?? '').replace(/\s/g, '').slice(-4)

function StatementView({ st, line, provider, short }) {
  const t = useTranslations('finance.statement')
  const tr = useTranslations('finance.run')
  const x = useRunText()
  const fa = useFinanceAccess()
  const { role } = useAccess()
  const [sending, setSending] = React.useState(false)
  const transferred = st.status === 'transferred'
  const paid = line.status !== 'onHold' && line.net > 0
  const p = line.parts
  const slug = fileSlug(short.en, line.providerId.toLowerCase())

  const sendReason = role === 'auditor' ? fa.reason('settlement.prepare') : !canPrepare(role) ? fa.reason('settlement.prepare') : transferred ? t('deny.transferred') : undefined
  const exportReason = fa.reason('report.export') ?? undefined

  /* ------------------------------------------ rows (screen + files) */
  const rate = (r) => x.pctLtr(r)
  const payments = line.byService?.length
    ? line.byService.map((s) => ({ key: s.key, label: t(`payments.${s.key}`, { count: x.num(s.count) }), amount: s.amount }))
    : [{ key: 'all', label: t('payments.all'), amount: p.gross }]
  const paymentRows = [...payments, { key: 'total', label: t('payments.total'), amount: p.gross, strong: true }]
  const refundRows = line.refunds.map((r) => ({
    key: r.id,
    label: t.rich('deductions.refund', { id: r.id, link: (c) => <RowLink href={`/bookings/refunds/${encodeURIComponent(r.id)}`} ltr className={INLINE_LINK}>{c}</RowLink> }),
    plain: t('deductions.refundPlain', { id: r.id }),
    amount: r.amount,
  }))
  // Off-Nabdi charges (data.settlementCharges) once finance.js folds them into the line (line.charges): they count as
  // commission + its VAT there; here they get their own rows and the rate rows keep the rate-only part.
  const charges = line.charges ?? []
  const chargeSum = charges.reduce((sum, c) => sum + (c.amount ?? 0), 0)
  const chargeVat = charges.reduce((sum, c) => sum + (c.vat ?? 0), 0)
  const chargeRows = charges.map((c) => ({ key: c.id, label: t('deductions.charge', { id: c.id }), amount: c.total ?? (c.amount ?? 0) + (c.vat ?? 0) }))
  // Refunds given back after their own week froze (refundRelease credits, parts.adjustments): a negative deduction each.
  const creditRows = (line.credits ?? []).map((c) => {
    const id = c.source?.id ?? c.id
    return {
      key: c.id,
      label: t.rich('deductions.released', { id, link: (v) => <RowLink href={`/bookings/refunds/${encodeURIComponent(id)}`} ltr className={INLINE_LINK}>{v}</RowLink> }),
      plain: t('deductions.releasedPlain', { id }),
      amount: c.total ?? c.amount,
    }
  })
  const deductionRows = [
    { key: 'commission', label: t('deductions.commission', { rate: rate(line.rate) }), amount: p.commission - chargeSum },
    { key: 'commissionVat', label: t('deductions.commissionVat', { rate: rate(0.15) }), amount: p.commissionVat - chargeVat },
    ...chargeRows,
    { key: 'fees', label: t('deductions.fees', { rate: rate(0.025) }), amount: p.fees },
    { key: 'feesVat', label: t('deductions.feesVat', { rate: rate(0.15) }), amount: p.feesVat },
    ...refundRows,
    ...creditRows,
    { key: 'total', label: t('deductions.total'), amount: line.deductions, strong: true },
  ]
  const last4 = BANK_LAST4(provider)
  const netRows = [
    { key: 'net', label: t('net.net'), amount: line.net, strong: true },
    line.status === 'onHold' && { key: 'onHold', label: t('net.onHold'), value: t('net.onHoldValue') },
    line.net < 0 && { key: 'carried', label: t('net.carried'), value: t('net.carriedValue') },
    { key: 'paidTo', label: t('net.paidTo'), value: last4 ? t('net.account', { bank: tr('bank'), last4 }) : '—' },
    transferred && paid
      ? { key: 'transferred', label: t('net.transferred'), value: t.rich('net.transferredValue', { day: x.weekday(st.transferOn), ref: st.bankRef ?? '', ltr: (c) => <Ltr>{c}</Ltr> }) }
      : { key: 'date', label: t('net.date'), value: x.weekdayTwin(st.transferOn) },
  ].filter(Boolean)

  const range = x.range(st.weekStart, st.weekEnd)
  const name = x.pick(line.providerName)
  const metaRest = line.paymentsCount ? t('header.meta', { range, count: x.num(line.paymentsCount) }) : t('header.metaNoCount', { range })
  const badge = transferred && paid ? { label: t('status.transferred'), variant: 'success' } : { label: x.lineStatus(line), variant: x.lineTone(line) }

  // File rows keep the halalas (PDF shows money text, Excel writes numbers). Refund rows use the plain label.
  const fileSections = () => [
    { heading: t('payments.title'), rows: paymentRows.map((r) => ({ label: r.label, amount: r.amount, strong: r.strong })) },
    { heading: t('deductions.title'), rows: deductionRows.map((r) => ({ label: r.plain ?? r.label, amount: r.amount, strong: r.strong })) },
    { heading: t('net.title'), rows: [{ label: t('net.net'), amount: line.net, strong: true }, { label: t('net.date'), value: x.weekdayTwin(st.transferOn) }] },
  ]
  const pdf = async () => {
    const file = `${st.id}-${slug}.pdf`
    if (!logSettlementExport({ settlementId: st.id, providerId: line.providerId, file, kind: 'statementPdf' })) return notify.error(t('toasts.error'))
    try {
      const sections = fileSections().map((sec) => ({ heading: sec.heading, rows: sec.rows.map((r) => ({ label: r.label, value: r.value ?? x.money(r.amount), strong: r.strong })) }))
      const blob = await documentPdf({ dir: x.locale === 'ar' ? 'rtl' : 'ltr', title: t('header.title', { name }), subtitle: `${st.id} · ${range}`, sections, footer: t('file.company') })
      downloadBlob(file, blob)
      notify.success(t('toasts.pdf'), { description: file })
    } catch {
      notify.error(t('toasts.error'))
    }
  }
  const excel = () => {
    const file = `${st.id}-${slug}.xlsx`
    const table = [[t('file.item'), t('file.amount')]]
    for (const sec of fileSections()) for (const r of sec.rows) table.push([`${sec.heading} · ${r.label}`, r.value ?? riyals(r.amount)])
    if (!logSettlementExport({ settlementId: st.id, providerId: line.providerId, file, kind: 'statement', rows: table.length - 1 })) return notify.error(t('toasts.error'))
    downloadXlsx(file, table, { sheet: st.id, rtl: x.locale === 'ar' })
    notify.success(t('toasts.excel'), { description: file })
  }

  const actions = {
    export: { label: t('actions.pdf'), icon: 'document-download', onClick: pdf, disabledReason: exportReason },
    menu: [{ key: 'excel', label: t('actions.excel'), icon: 'document-download', onClick: excel, disabledReason: exportReason }],
    primary: { label: t('actions.send'), icon: 'send-2', compactIcon: 'send-2', onClick: () => setSending(true), disabledReason: sendReason },
  }

  return (
    <>
      <ActionsRow actions={actions} />
      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <RecordHeaderCard data-testid="statement-header" icon="hospital" title={t('header.title', { name })} meta={<IdMeta id={st.id} rest={metaRest} />} badge={badge} />
          <InfoCard data-testid="statement-payments" title={t('payments.title')} rows={paymentRows} className="h-auto" />
          <InfoCard data-testid="statement-deductions" title={t('deductions.title')} rows={deductionRows} className="h-auto" />
          <InfoCard data-testid="statement-net" title={t('net.title')} rows={netRows} className="h-auto" />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <ProviderCard line={line} provider={provider} />
          <StatementTimeline st={st} line={line} />
        </div>
      </div>
      <SendStatementDialog st={st} line={line} provider={provider} short={short} open={sending} onOpenChange={setSending} />
    </>
  )
}

function ProviderCard({ line, provider }) {
  const t = useTranslations('finance.statement.provider')
  const x = useRunText()
  const last4 = BANK_LAST4(provider)
  const rows = [
    { key: 'name', label: t('name'), value: x.pick(line.providerName) },
    { key: 'cr', label: t('cr'), value: provider?.cr ?? '—', ltr: Boolean(provider?.cr) },
    { key: 'vat', label: t('vat'), value: provider?.vat ?? '—', ltr: Boolean(provider?.vat) },
    { key: 'commission', label: t('commission'), value: x.pct(line.rate), ltr: true },
    { key: 'iban', label: t('iban'), value: last4 ? t(line.status === 'onHold' ? 'unconfirmed' : 'verified', { last4 }) : '—' },
  ]
  return <InfoCard data-testid="statement-provider" title={t('title')} rows={rows} className="h-auto" />
}

/** «الكشف» timeline: prepared ✓ · updates until the week closes (current) · sent with the settlement; then frozen / sent. */
function StatementTimeline({ st, line }) {
  const t = useTranslations('finance.statement.timeline')
  const x = useRunText()
  const frozen = Boolean(st.run?.snapshot) || st.status === 'transferred'
  const wafeq = eventOf(st, 'wafeq')
  const sentWith = eventOf(st, 'statements')
  const alone = statementSends(st, line.providerId)[0]
  // Drafted on the demo day (Thu 8 Rajab) while the week runs; a past week's draft is its last day.
  const prepared = st.weekEnd > DEMO_TODAY ? DEMO_TODAY : st.weekEnd
  const rows = [{ key: 'prepared', title: t('prepared'), desc: t('preparedDesc', { day: x.weekday(prepared) }), state: 'done' }]
  if (!frozen) rows.push({ key: 'updating', title: t('updating'), desc: x.weekdayTime(st.closesAt), state: 'current' })
  else rows.push({ key: 'frozen', title: t('frozen'), desc: st.wafeqEntry ? <IdMeta id={st.wafeqEntry} rest={wafeq ? x.time(wafeq.at) : null} /> : null, state: 'done' })
  if (alone) rows.push({ key: 'sentAlone', title: t('sentAlone'), desc: t('sentDesc', { channels: x.channelsShort(alone.channels), when: x.weekdayTime(alone.at) }), state: 'done' })
  if (sentWith) rows.push({ key: 'sentWith', title: t('sentWith'), desc: t('sentDesc', { channels: x.channelsShort(sentWith.channels ?? []), when: x.time(sentWith.at) }), state: 'done' })
  else if (st.status !== 'transferred') rows.push({ key: 'sendLater', title: t('sendLater'), desc: t('sendLaterDesc'), state: frozen ? 'current' : 'future' })
  return <ActivityTimelineCard data-testid="statement-timeline" title={t('title')} steps={rows} className="h-auto" />
}
