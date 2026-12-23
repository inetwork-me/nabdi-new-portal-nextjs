// Dashboard (Wave 10, A 57:10239: AR 58:10873 / 768 58:11552 / Auditor 58:12149 / Loading 58:12695; WAVE10_MAP §1, §6).
// Pure helpers over the store document: every number an admin acts on is computed here from the module helpers (the
// same ones the sidebar badges and the module pages use), so the Dashboard moves with the demo. Platform totals
// (bookings today, order value, satisfaction, the 12-day trend) are seeded aggregates, shown as seeded (brief §6a).
// Per role (lead decision 5): a needs-attention row shows when the role opens its module and its count > 0; stat cards
// only for areas the role can view; the recent changes rows only for roles that open the audit log.
// The 1.5 s Loading (lead decision 8) runs once right after sign-in: `justSignedIn` reads the sign-in event the auth
// flow logs (or a `session.justSignedIn` flag, if the auth flow sets one) and `markDashboardShown` consumes it.
import { AGGREGATES } from '@/data/seed'
import { DEMO_NOW } from '@/lib/clock'
import { DEMO_TODAY } from '@/lib/dates'
import { daysBetween } from '@/lib/format'
import { write } from '@/lib/store/store'
import { byNewest } from './audit-log'
import { inProviderReview, navCounts, ticketsCloseToSlaList } from './counts'
import { exceptionsOf } from './finance-tabs'
import { runStatus, settlementHref, weeklySettlement, weekTotals } from './finance'
import { handoverSummary } from './noof'
import { lateVisits } from './home-visits'
import { docSummary, requestPhase } from './provider-requests'
import { providerStats } from './providers'
import { ADMIN_ROLE_CELLS, accessLevel, can, canOpen, canOpenSettingsSection } from './roles'
import { citySummary, integrationBadge, keyDaysLeft, keyExpiringSoon, orderedIntegrations } from './settings-platform'
import { minutesLeft } from './tickets'

const HOUR = 3600 * 1000
const MIN = 60 * 1000

/* ------------------------------------------------------------------ stat cards */

/** Which module(s) a stat card belongs to: the card shows when the role opens any of them. */
export const KPI_MODULES = {
  bookingsToday: ['bookings'],
  orderValueRajab: ['bookings', 'finance'],
  activeProviders: ['providers'],
  satisfaction: ['bookings', 'users'],
}
export const KPI_KEYS = Object.keys(KPI_MODULES)

/**
 * The 4 stat cards in reading order: { key, value, caption?, cities? }. Bookings today / order value / satisfaction are
 * platform totals (aggregates); active providers = providerStats (activating PR-0143 → 187), in citySummary().live cities.
 */
export function dashboardKpis(state, aggregates = AGGREGATES) {
  const seeded = Object.fromEntries((aggregates.dashboard?.kpis ?? []).map((k) => [k.key, k]))
  return KPI_KEYS.map((key) => {
    if (key === 'activeProviders') return { key, value: providerStats(state).active, cities: citySummary(state).live }
    const k = seeded[key] ?? {}
    return { key, value: k.value ?? 0, caption: k.caption ?? null }
  })
}

export const visibleKpis = (kpis, role, matrix) => kpis.filter((k) => (KPI_MODULES[k.key] ?? []).some((m) => canOpen(role, m, matrix)))

/* ------------------------------------------------------------------ needs attention */

/** Row 1 · providers waiting for approval (= the Providers badge). */
export function providersRow(state, today = DEMO_TODAY) {
  const rows = (state.data.providers ?? []).filter(inProviderReview)
  const oldest = rows.map((p) => p.requestedOn).filter(Boolean).sort()[0] ?? null
  return {
    key: 'providers',
    module: 'providers',
    icon: 'hospital',
    tone: 'primary',
    href: '/providers?tab=new',
    count: navCounts(state).providers,
    missing: rows.filter((p) => docSummary(p).toSend.length > 0).length,
    ready: rows.filter((p) => requestPhase(p) === 'ready').length,
    oldestDays: oldest ? Math.max(0, daysBetween(oldest, today)) : null,
  }
}

/** Row 2 · «شكاوى مفتوحة» = the Bookings badge (tickets due within 6 h, lead decision 2). */
export function ticketsRow(state, now = DEMO_NOW) {
  const list = ticketsCloseToSlaList(state, now)
  const mins = list.map((x) => minutesLeft(x.dueAt, now))
  return {
    key: 'bookings',
    module: 'bookings',
    icon: 'message-text',
    tone: 'warning',
    href: '/bookings?tab=tickets',
    count: list.length,
    escalated: list.filter((x) => x.status === 'escalated').length,
    nearestMin: mins.length ? Math.min(...mins) : null,
  }
}

/**
 * V1.5 row · «زيارة منزلية متأخرة» (A 58:10873, after complaints): shown only while a home visit is late; counts them.
 * The first (most late) visit gives the line «‏HC-3316 · مختبرات دقة الطبية…» and «متأخرة 20 دقيقة · يوصل 4:50 م».
 * «تابعها» → Home visits filtered to late.
 */
export function homeVisitsLateRow(state, now = DEMO_NOW) {
  const late = lateVisits(state.data.bookings ?? [], now).sort((a, b) => (b.lateMinutes ?? 0) - (a.lateMinutes ?? 0))
  const first = late[0] ?? null
  return {
    key: 'homeVisits',
    module: 'bookings',
    icon: 'truck-fast',
    tone: 'warning',
    href: '/bookings?tab=home-visits&filter=late',
    count: late.length,
    id: first?.id ?? null,
    providerName: first?.providerName ?? null,
    hasTicket: Boolean(first?.ticketId),
    lateMinutes: first?.lateMinutes ?? 0,
    etaAt: first?.tracking?.etaAt ?? null,
  }
}

/** Row 3 · Noof chats handed over (= the Noof badge). */
export function noofRow(state, now = DEMO_NOW) {
  const h = handoverSummary(state, now)
  return {
    key: 'noof',
    module: 'noof',
    icon: 'magic-star',
    tone: 'primary',
    href: '/noof?tab=handed-over',
    count: h.count,
    waiting: h.waiting,
    withStaff: h.withStaff,
    oldestMin: h.oldestWaitMin,
  }
}

/**
 * Row 4 · the weekly settlement (ST-1448-28 at load). «جهّز التسوية» (settlement.prepare) opens its run; other roles
 * get «شوف التسوية» → Finance › Weekly (lead decision 3). Hidden once transferred and the next week has no lines.
 */
export function settlementRow(state, role, matrix) {
  const st = weeklySettlement(state)
  if (!st || runStatus(st) === 'transferred' || !(st.lines?.length > 0)) return { key: 'finance', module: 'finance', count: 0 }
  const totals = weekTotals(state, st)
  const prepare = can(role, 'settlement.prepare', matrix)
  return {
    key: 'finance',
    module: 'finance',
    icon: 'wallet-money',
    tone: 'warning',
    count: 1,
    id: st.id,
    status: runStatus(st),
    weekEnd: st.weekEnd,
    transferOn: st.transferOn,
    providers: totals.paidProviders,
    transfer: totals.transfer,
    exceptions: exceptionsOf(state, st).length,
    prepare,
    href: prepare ? settlementHref(st.id) : '/finance?tab=weekly',
  }
}

/** The rows a role sees, in Figma's order: providers · tickets · late home visits (V1.5) · Noof · settlement (module open AND count > 0). */
export function needsAttention(state, role = 'super', matrix = ADMIN_ROLE_CELLS, now = DEMO_NOW) {
  const today = String(now).slice(0, 10)
  return [providersRow(state, today), ticketsRow(state, now), homeVisitsLateRow(state, now), noofRow(state, now), settlementRow(state, role, matrix)].filter(
    // the late-visit row also needs «تتبّع الزيارات المنزلية» (it hides with that area, brief §8)
    (r) => r.count > 0 && canOpen(role, r.module, matrix) && (r.key !== 'homeVisits' || accessLevel(role, 'homeVisitTracking', matrix) !== 'none'),
  )
}

/* ------------------------------------------------------------------ integrations */

/**
 * The 6 integration rows (store names = Settings › Integrations, lead decision 4): { key, name, badge, warning,
 * daysLeft, keyExpiresOn, lastEventAt, balance, href }. A warning row links to the renew dialog (integration.key),
 * else to Settings › Integrations for roles that open it, else nothing.
 */
export function integrationRows(state, role = 'super', matrix = ADMIN_ROLE_CELLS, today = DEMO_TODAY) {
  const renew = can(role, 'integration.key', matrix)
  const open = canOpenSettingsSection(role, 'integrations', matrix)
  return orderedIntegrations(state).map((i) => {
    const warning = keyExpiringSoon(i, today)
    return {
      key: i.key,
      name: i.name,
      badge: integrationBadge(i, today),
      warning,
      daysLeft: keyDaysLeft(i, today),
      keyExpiresOn: i.keyExpiresOn ?? null,
      lastEventAt: i.lastEventAt ?? null,
      balance: i.balanceMessages ?? null,
      href: warning ? (renew ? `/settings/integrations?renew=${i.key}` : open ? '/settings/integrations' : null) : null,
    }
  })
}

/* ------------------------------------------------------------------ recent sensitive changes */

/** Audit kinds the card lists (team / status / export / template / create / charge stay in the log only). */
export const SENSITIVE_KINDS = new Set(['fee', 'commission', 'limit', 'rule', 'key', 'settings'])

export const canSeeAudit = (role, matrix) => canOpenSettingsSection(role, 'audit', matrix)

/**
 * What the first-visit Alert promises (WAVE10_REVIEW m7): only the cards this role sees, in page order —
 * numbers (stat cards) · attention (needs-attention rows) · integrations · trend · changes (recent-changes rows).
 */
export function firstVisitParts(state, role = 'super', matrix = ADMIN_ROLE_CELLS) {
  return [
    visibleKpis(dashboardKpis(state), role, matrix).length > 0 && 'numbers',
    needsAttention(state, role, matrix).length > 0 && 'attention',
    'integrations',
    'trend',
    canSeeAudit(role, matrix) && 'changes',
  ].filter(Boolean)
}

/** The newest n sensitive audit entries (the Wave 2/3/8 flows put theirs on top when run). */
export function recentChanges(state, n = 3) {
  return (state.data.audit ?? []).filter((e) => SENSITIVE_KINDS.has(e.kind)).sort(byNewest).slice(0, n)
}

/** Riyadh calendar day of an ISO date-time. */
export const riyadhDay = (iso) => new Date(new Date(iso).getTime() + 3 * HOUR).toISOString().slice(0, 10)

/** 'today' | 'yesterday' | null (older), on the demo clock. */
export function dayWord(iso, now = DEMO_NOW) {
  if (!iso) return null
  const d = riyadhDay(iso)
  const n = riyadhDay(now)
  if (d === n) return 'today'
  if (d === riyadhDay(new Date(new Date(now).getTime() - 24 * HOUR).toISOString())) return 'yesterday'
  return null
}

/** { h (1–12), mm, pm } of an ISO date-time in Riyadh («9:41 ص», "9:41 am"). */
export function clockParts(iso) {
  const d = new Date(new Date(iso).getTime() + 3 * HOUR)
  const h = d.getUTCHours()
  return { h: h % 12 || 12, mm: String(d.getUTCMinutes()).padStart(2, '0'), pm: h >= 12 }
}

/** Minutes since an event (integration metas «قبل دقيقتين»); negative clamps to 0. */
export const minutesAgo = (iso, now = DEMO_NOW) => Math.max(0, Math.round((new Date(now).getTime() - new Date(iso).getTime()) / MIN))

/* ------------------------------------------------------------------ trend */

/** The 12 days (aggregate): [{ key, date, value, current }]. */
export function trendDays(aggregates = AGGREGATES) {
  const t = aggregates.dashboard?.trend
  return (t?.days ?? []).map((d) => ({ key: d.date, date: d.date, value: d.value, current: Boolean(d.soFar) }))
}

/** Foot sentence facts over the full days (today's unfinished bar left out): { low, peak } days. */
export function trendFoot(days) {
  const full = days.filter((d) => !d.current)
  if (!full.length) return null
  const low = full.reduce((a, d) => (d.value < a.value ? d : a))
  const peak = full.reduce((a, d) => (d.value > a.value ? d : a))
  return { low, peak }
}

/* ------------------------------------------------------------------ loading after sign-in */

/** True right after sign-in / verify until the Dashboard has shown its 1.5 s Loading. */
export function justSignedIn(state) {
  if (state.session?.justSignedIn === true) return true
  const last = state.log?.[0]
  return last?.type === 'signIn' && !last.dashboardShown
}

/** The Loading ran: consume the flag (marks the sign-in event; no new log entry). */
export function markDashboardShown() {
  write((s) => {
    if (s.session?.justSignedIn) s.session.justSignedIn = false
    if (s.log?.[0]?.type === 'signIn') s.log[0].dashboardShown = true
  })
}
