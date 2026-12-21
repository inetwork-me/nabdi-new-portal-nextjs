'use client'

// Finance › Points & commissions (`/finance?tab=rules`; AR B 1017:2544 · EN 1024:9487; 768 1017:3836 / 1024:11195).
// Reading order: 4 Stat cards (points liability · points redeemed this month · commission this week · off-Nabdi
// reports) → rules row, equal height (Loyalty points · Commissions, each with Outline sm «عدّل») → reports row, equal
// height (Off-Nabdi reports 676 · Change log 420). 768: one column in the same order, stats 2 per row.
// Lead decisions (WAVE5_MAP §17): «نقطة = 0.05 ر.س»; liability in points with its SAR value; commission this week
// live from weekTotals(); off-Nabdi rows from offNabdiReports(); a confirmed rule change is scheduled, shown on top of
// the change log as a step not done yet, and under its card row («من 18 رجب: ‪6%‬»).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { useHydrated, useStore } from '@/lib/store/use-store'
import {
  changeLine,
  changeLog,
  chargeOf,
  halalasText,
  isDecided,
  newReports,
  pointsLiability,
  providerNames,
  reportDecision,
  rulesAt,
  upcomingValue,
  weekCommission,
} from '@/lib/domain/finance-rules'
import { offNabdiReports } from '@/lib/domain/finance'
import { StatCard } from '@/components/nabdi/stat-card'
import { IconTile } from '@/components/portal/icon-tile'
import { FLOW_CARD, FlowAction, FlowCardHead, InfoRows, SeparatedList } from '@/components/portal/compositions/flow'
import { ActivityTimelineCard } from '@/components/portal/compositions/ops'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { ErrorCard, StatsSkeleton, TableSkeleton } from '../tabs/parts'
import { RuleChangeFlow } from './edit-dialogs'
import { ReviewReportDialog, useReportPerson } from './review-dialog'
import { Ltr, useRulesAccess, useRulesText } from './text'
import { auditLogHref } from '@/lib/domain/audit-log'

const LRE = '‪'
const PDF = '‬'

/**
 * forced: 'loading' | 'error' (?state=, from the Tabs page); Loading also until the browser document is in use.
 * report: ?report=<FU-id> (Wave 8, Noof › Follow-ups): that off-Nabdi report's row is highlighted and scrolled to, and
 * its review dialog opens when it is still undecided and the role may decide (else the row stays highlighted only).
 */
export function RulesTab({ forced, report: reportParam = null } = {}) {
  const tr = useTranslations('finance.rules')
  const router = useRouter()
  const hydrated = useHydrated()
  const access = useRulesAccess()
  const [editing, setEditing] = React.useState(null) // 'points' | 'commissions' | null
  const [picked, setPicked] = React.useState(null) // follow-up id opened from a row
  const [linkClosed, setLinkClosed] = React.useState(false) // the ?report= dialog was closed once
  const state = useStore()
  const linked = hydrated && reportParam ? (offNabdiReports(state).find((f) => f.id === reportParam) ?? null) : null
  const linkedId = linked?.id ?? null
  // The linked report's dialog opens by itself while undecided and the role may decide, until it is closed once.
  const reviewing = picked ?? (linked && !linkClosed && !isDecided(linked) && !access.decide ? linkedId : null)
  const setReviewing = (id) => {
    if (!id && reviewing === linkedId) setLinkClosed(true)
    setPicked(id)
  }
  const report = reviewing ? (offNabdiReports(state).find((f) => f.id === reviewing) ?? null) : null
  React.useEffect(() => {
    if (!linkedId) return
    document.querySelector(`[data-slot="report-row"][data-report="${linkedId}"]`)?.scrollIntoView?.({ block: 'center' })
  }, [linkedId])
  if (forced === 'loading' || !hydrated)
    return (
      <div data-slot="finance-rules" data-state="loading" className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
        <StatsSkeleton />
        <TableSkeleton label={tr('loading')} />
      </div>
    )
  if (forced === 'error')
    return (
      <div data-slot="finance-rules" data-state="error" className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
        <ErrorCard onRetry={() => router.replace('/finance?tab=rules')} />
      </div>
    )
  return (
    <div data-slot="finance-rules" className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
      <RulesStats state={state} />
      <div className="grid min-w-0 items-stretch gap-6 max-lg:gap-4 lg:grid-cols-2">
        <PointsCard state={state} onEdit={() => setEditing('points')} />
        <CommissionsCard state={state} onEdit={() => setEditing('commissions')} />
      </div>
      <div className="grid min-w-0 items-stretch gap-6 max-lg:gap-4 lg:grid-cols-[minmax(0,1fr)_420px]">
        <ReportsCard state={state} onReview={setReviewing} highlight={linkedId} />
        <ChangeLogCard state={state} />
      </div>
      <RuleChangeFlow group="points" open={editing === 'points'} onOpenChange={(o) => !o && setEditing(null)} />
      <RuleChangeFlow group="commissions" open={editing === 'commissions'} onOpenChange={(o) => !o && setEditing(null)} />
      <ReviewReportDialog report={report} open={Boolean(report)} onOpenChange={(o) => !o && setReviewing(null)} />
    </div>
  )
}

/* ------------------------------------------------------------------ stats */

function RulesStats({ state }) {
  const t = useTranslations('finance.rules.stats')
  const x = useRulesText()
  const liability = pointsLiability(state)
  const points = rulesAt(state).points
  return (
    <div data-slot="rules-stats" className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
      <StatCard
        label={t('liability')}
        icon="gift"
        value={t('liabilityValue', { points: x.num(liability.points) })}
        caption={t('liabilityCaption', { sar: x.money(liability.halalas), holders: x.num(liability.holders) })}
        data-stat="liability"
      />
      <StatCard label={t('redeemed')} icon="ticket-discount" value={x.num(points.redeemedThisMonth)} caption={t('redeemedCaption')} data-stat="redeemed" />
      <StatCard label={t('commission')} icon="percentage-square" value={x.money(weekCommission(state))} caption={t('commissionCaption')} data-stat="commission" />
      <StatCard label={t('reports')} icon="message-text" value={x.num(newReports(state).length)} caption={t('reportsCaption')} data-stat="reports" />
    </div>
  )
}

/* ------------------------------------------------------------------ rule cards */

/** A card value with the scheduled change under it («من 18 رجب: ‪6%‬»). format: rule value → string. */
function RuleValue({ state, rule, value, format }) {
  const t = useTranslations('finance.rules')
  const x = useRulesText()
  const next = upcomingValue(state, rule)
  if (!next) return value
  return (
    <span className="flex flex-col items-end">
      <span>{value}</span>
      <span className="type-caption text-muted-foreground" data-slot="rule-upcoming">
        {t('upcoming', { date: x.hijri(next.appliesFrom, { year: false }), value: format(next.after) })}
      </span>
    </span>
  )
}

function EditButton({ group, onClick }) {
  const t = useTranslations('finance.rules')
  const access = useRulesAccess()
  return (
    <FlowAction
      action={{ label: t('edit'), icon: 'edit-2', variant: 'outline', size: 'sm', onClick, disabledReason: access.edit ?? undefined, tour: `rules-edit-${group}` }}
    />
  )
}

/** Percent string, LTR-embedded inside Arabic text («‪2%‬»). */
const usePct = () => {
  const x = useRulesText()
  return (r) => (x.locale === 'ar' ? `${LRE}${x.pct(r)}${PDF}` : x.pct(r))
}

function PointsCard({ state, onEdit }) {
  const t = useTranslations('finance.rules.points')
  const x = useRulesText()
  const pct = usePct()
  const p = rulesAt(state).points
  const liability = pointsLiability(state)
  const halalas = (n) => halalasText(n, x.locale)
  const rows = [
    { key: 'earn', label: t('earn'), value: <RuleValue state={state} rule="points.earnRate" value={t('earnValue', { rate: pct(p.earnRate) })} format={pct} /> },
    {
      key: 'pointValue',
      label: t('pointValue'),
      value: <RuleValue state={state} rule="points.pointValueHalalas" value={t('pointValueValue', { value: halalas(p.pointValueHalalas) })} format={halalas} />,
    },
    { key: 'validity', label: t('validity'), value: <RuleValue state={state} rule="points.validityMonths" value={t('validityValue', { months: x.months(p.validityMonths) })} format={x.months} /> },
    { key: 'liability', label: t('liability'), value: t('liabilityValue', { points: x.num(liability.points), sar: x.money(liability.halalas) }) },
    { key: 'expiring', label: t('expiring'), value: t('expiringValue', { points: x.num(p.expiringThisMonth) }) },
  ]
  return (
    <Card data-slot="rules-points" className={`${FLOW_CARD} h-full gap-2`}>
      <FlowCardHead title={t('title')} action={<EditButton group="points" onClick={onEdit} />} />
      <InfoRows rows={rows} />
    </Card>
  )
}

function CommissionsCard({ state, onEdit }) {
  const t = useTranslations('finance.rules.commissions')
  const x = useRulesText()
  const pct = usePct()
  const c = rulesAt(state).commissions
  const rate = (key) => ({
    key,
    label: t(key),
    value: <RuleValue state={state} rule={`commissions.${key}`} value={<Ltr>{x.pct(c[key])}</Ltr>} format={pct} />,
  })
  const rows = [
    rate('centre'),
    rate('pharmacy'),
    rate('firstBooking'),
    rate('addOn'),
    {
      key: 'referral',
      label: t('referral'),
      value: <RuleValue state={state} rule="commissions.referralMonths" value={t('referralValue', { months: x.months(c.referralMonths) })} format={x.months} />,
    },
    { key: 'charity', label: t('charity'), value: t('charityValue') },
  ]
  return (
    <Card data-slot="rules-commissions" className={`${FLOW_CARD} h-full gap-2`}>
      <FlowCardHead title={t('title')} action={<EditButton group="commissions" onClick={onEdit} />} />
      <InfoRows rows={rows} />
    </Card>
  )
}

/* ------------------------------------------------------------------ off-Nabdi reports */

const lowerFirst = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s)
/** «شهرين» / «3 شهور» / "2 months". */
function monthsFrom(n, locale) {
  if (locale !== 'ar') return n === 1 ? '1 month' : `${n} months`
  if (n === 1) return 'شهر'
  if (n === 2) return 'شهرين'
  return `${n} ${n >= 3 && n <= 10 ? 'شهور' : 'شهر'}`
}

const DECISION_TONE = { charge: 'success', contactPatient: 'info', dismiss: 'secondary' }

function ReportRow({ report, onReview, highlighted = false, tour }) {
  const t = useTranslations('finance.rules.reports')
  const x = useRulesText()
  const access = useRulesAccess()
  const { user, sex } = useReportPerson(report)
  const names = providerNames(report.providerName)
  const name = x.pick(user?.name) || report.userId
  const date = x.hijri(report.sentAt, { year: false })
  const kind = report.offNabdi?.kind
  let title = name
  let meta = x.pick(report.reply)
  if (kind === 'sameProviderOutside') {
    title = t('title_sameProviderOutside', { name, sex, provider: x.pick(names?.short) })
    meta = t('meta_sameProviderOutside', { sex, date, service: x.pick(report.offNabdi.service) })
  } else if (kind === 'paidCash') {
    title = t('title_paidCash', { name, sex, to: x.to(x.pick(names?.short)) })
    meta = t('meta_paidCash', { sex, date, reply: x.locale === 'ar' ? x.pick(report.reply) : lowerFirst(x.pick(report.reply)) })
  } else if (kind === 'sameDoctor') {
    title = t('title_sameDoctor', { name, sex })
    meta = t('meta_sameDoctor', { months: monthsFrom(report.offNabdi.monthsFromFirstBooking ?? 0, x.locale), date })
  }
  const decision = reportDecision(report)
  const badge = decision ? t(`decided.${decision.decision}`, { amount: x.money(decision.total ?? chargeOf(report).total) }) : null
  return (
    <div
      data-slot="report-row"
      data-report={report.id}
      data-decision={decision?.decision}
      data-highlighted={highlighted || undefined}
      data-tour={tour}
      className={`flex min-h-19.5 items-center gap-3 py-3 max-md:flex-wrap ${highlighted ? '-mx-3 rounded-lg bg-accent px-3' : ''}`}
    >
      <IconTile icon="message-text" />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="type-label text-foreground">{title}</span>
        <span className="type-body-sm text-muted-foreground">{meta}</span>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2 max-md:ms-13">
        {badge && <Badge variant={DECISION_TONE[decision.decision]}>{badge}</Badge>}
        {!isDecided(report) && (
          <FlowAction
            action={{
              label: t('review'),
              variant: 'outline',
              size: 'sm',
              onClick: () => onReview(report.id),
              disabledReason: access.decide ?? undefined,
              tour: `report-review-${report.id}`,
            }}
          />
        )}
      </div>
    </div>
  )
}

function ReportsCard({ state, onReview, highlight = null }) {
  const t = useTranslations('finance.rules.reports')
  const reports = offNabdiReports(state)
  const firstOpen = reports.find((f) => !isDecided(f))?.id
  return (
    <Card data-slot="rules-reports" className={`${FLOW_CARD} h-full gap-2`}>
      <FlowCardHead title={t('title')} />
      {reports.length ? (
        <div className="flex flex-col">
          <SeparatedList>
            {reports.map((f) => (
              <ReportRow key={f.id} report={f} onReview={onReview} highlighted={f.id === highlight} tour={f.id === firstOpen ? 'offnabdi-row' : undefined} />
            ))}
          </SeparatedList>
        </div>
      ) : (
        <p className="type-body-sm text-muted-foreground">{t('empty')}</p>
      )}
    </Card>
  )
}

/* ------------------------------------------------------------------ change log */

function ChangeLogCard({ state }) {
  const t = useTranslations('finance.rules.log')
  const x = useRulesText()
  const admins = state.data.admins ?? []
  const steps = changeLog(state).map((h) => {
    const who = admins.find((a) => a.id === h.by)
    return {
      key: h.id,
      state: h.scheduled ? 'current' : 'done',
      title: x.pick(changeLine(h)),
      desc: t(h.scheduled ? 'scheduled' : 'applies', { date: x.hijri(h.appliesFrom), name: x.pick(who?.name) || '—' }),
    }
  })
  return (
    <ActivityTimelineCard
      data-slot="rules-change-log"
      title={t('title')}
      steps={steps}
      footer={
        <div className="mt-auto flex flex-col gap-2">
          <FlowAction action={{ label: t('audit'), icon: 'shield-tick', variant: 'outline', href: auditLogHref(null, 'finance'), tour: 'rules-audit-log' }} className="w-full" />
          <p className="type-caption text-muted-foreground">{t('caption')}</p>
        </div>
      }
    />
  )
}
