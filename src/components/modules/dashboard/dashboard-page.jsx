'use client'

// Dashboard `/` (A 2:2 section 57:10239: AR 1440 58:10873 · 768 58:11552 · Auditor 58:12149 · Loading 58:12695; EN
// 59:11460 · 59:12461 · 59:13218 · 59:14140; WAVE10_MAP §1, lead decisions §6). Crumb «لوحة التحكم» only. The one
// compact greeting row (brief §5b): «مساء الخير، ريم» + the date line (Hijri · Gregorian) at the start; Outline
// «التقارير» (report.open → Reports) and Primary «ادعُ مزود» (provider.invite → the Providers invite dialog) at the end,
// role-only actions disabled with the role tooltip; below 1024 they fold to round Outline ⋯ (holding «التقارير») +
// round `user-add`. Then the first-visit tours Alert, 4 stat cards, Needs attention + Integrations, Trend + Recent
// sensitive changes (768: one column in that order). Loading: 1.5 s right after sign-in; a cold load until hydration.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { greetingKey, today } from '@/lib/clock'
import { formatGregorian, formatHijri, weekdayName } from '@/lib/dates'
import { useAccess, useCurrentRole, useCurrentUser, useRoleMatrix } from '@/lib/domain/session'
import {
  canSeeAudit,
  dashboardKpis,
  integrationRows,
  justSignedIn,
  markDashboardShown,
  needsAttention,
  recentChanges,
  trendDays,
  visibleKpis,
} from '@/lib/domain/dashboard'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { GreetingRow, PageActions } from '@/components/portal/page-top'
import { AttentionCard, ChangesCard, IntegrationsCard, StatsRow, TrendCard } from './cards'
import { DashboardSkeleton, FirstVisitAlert } from './states'

/** «الخميس 8 رجب 1448 · 17 ديسمبر 2026» / "Thursday 8 Rajab 1448 · 17 December 2026". */
export function dateLine(iso, locale) {
  return `${weekdayName(iso, locale, 'long')} ${formatHijri(iso, locale)} · ${formatGregorian(iso, locale, { month: 'long' })}`
}

export const LOADING_MS = 1500

function usePageActions() {
  const t = useTranslations('dashboard.page.actions')
  const access = useAccess()
  const one = (label, action, href, extra = {}) => {
    const ok = access.can(action)
    return { label: t(label), href: ok ? href : undefined, disabledReason: ok ? undefined : access.deny(action), ...extra }
  }
  return {
    secondary: one('reports', 'report.open', '/reports', { icon: 'graph' }),
    primary: one('invite', 'provider.invite', '/providers?invite=1', { icon: 'user-add', compactIcon: 'user-add' }),
  }
}

/** 1.5 s Loading right after sign-in (the flag is consumed once shown); else ready as soon as the store hydrated. */
function useLoading() {
  const hydrated = useHydrated()
  const fresh = useStore(justSignedIn)
  React.useEffect(() => {
    if (!hydrated || !fresh) return undefined
    const id = window.setTimeout(markDashboardShown, LOADING_MS)
    return () => window.clearTimeout(id)
  }, [hydrated, fresh])
  return !hydrated || fresh
}

function DashboardBody() {
  const state = useStore()
  const role = useCurrentRole()
  const matrix = useRoleMatrix()
  const kpis = React.useMemo(() => visibleKpis(dashboardKpis(state), role, matrix), [state, role, matrix])
  const rows = React.useMemo(() => needsAttention(state, role, matrix), [state, role, matrix])
  const integrations = React.useMemo(() => integrationRows(state, role, matrix), [state, role, matrix])
  const allowed = canSeeAudit(role, matrix)
  const changes = React.useMemo(() => (allowed ? recentChanges(state, 3) : []), [state, allowed])
  const days = React.useMemo(() => trendDays(), [])
  return (
    <>
      <FirstVisitAlert />
      <StatsRow kpis={kpis} />
      <div className="grid gap-6 max-xl:gap-4 xl:grid-cols-[minmax(0,736fr)_minmax(0,360fr)]">
        <AttentionCard rows={rows} />
        <IntegrationsCard rows={integrations} />
        <TrendCard days={days} />
        <ChangesCard entries={changes} allowed={allowed} />
      </div>
    </>
  )
}

export function DashboardPage() {
  const t = useTranslations('dashboard.page')
  const locale = useLocale()
  const user = useCurrentUser()
  const actions = usePageActions()
  const loading = useLoading()
  const first = pick(user?.name, locale).split(' ')[0]
  return (
    <div data-slot="module-page" data-module="dashboard" data-state={loading ? 'loading' : 'ready'} className="flex flex-col gap-6">
      <PageCrumbs items={[{ label: t('title') }]} />
      {loading ? (
        <>
          {/* Loading frame: the actions row alone (no greeting yet). */}
          <div className="flex min-h-16 items-center justify-end">
            <PageActions actions={actions} tour={null} />
          </div>
          <DashboardSkeleton />
        </>
      ) : (
        <>
          <GreetingRow title={t(`greeting.${greetingKey()}`, { name: first })} caption={dateLine(today(), locale)} actions={actions} />
          <DashboardBody />
        </>
      )}
    </div>
  )
}
