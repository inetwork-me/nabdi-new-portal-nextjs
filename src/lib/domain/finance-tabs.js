// Finance page tabs `/finance?tab=weekly|history|refunds|rules` (Wave 5, WAVE5_MAP §2–4, §9.2, §10.6, §17): which
// settlement the Weekly tab shows, its stats / exceptions / lines, the History and Refunds rows + filters + stats, the
// export rows (no patient details: brief §7 rule 10) and the two actions: Message provider (10.6, never portal-only)
// and the tab export (audit entry, brief §6f). Money comes from the read model (finance.js); nothing is recomputed here.
// Pure helpers take the store document; actions have a draft form (apply…, unit-tested) and a store form (write()).
import { write, logEvent } from '@/lib/store/store'
import { DEMO_NOW } from '@/lib/clock'
import { DEMO_TODAY, toHijri } from '@/lib/dates'
import { AGGREGATES, SEED } from '@/data/seed'
import { addAudit } from './audit'
import { currentUser } from './session'
import { can } from './roles'
import { REFUND_LEVELS, statusKey } from './refund-flow'
import { linesOf, settlementsByWeek, weekTotals } from './finance'

export const FINANCE_TABS = ['weekly', 'history', 'refunds', 'rules']
export const financeTab = (q) => (FINANCE_TABS.includes(q) ? q : 'weekly')

const riyadhDay = (iso) => (iso ? new Date(Date.parse(iso) + 3 * 3600000).toISOString().slice(0, 10) : null)
const norm = (s) => String(s ?? '').toLowerCase().replace(/[‎‏‪-‮⁦-⁩]/g, '').trim()
const names = (v) => (v == null ? [] : typeof v === 'string' ? [v] : [v.ar, v.en])
const matches = (q, ...vals) => vals.flatMap(names).some((v) => norm(v).includes(q))

/* ------------------------------------------------------------------ run status */

/** Run steps in order; 'transferred' = all 5 done. */
export const RUN_STEPS = ['exceptions', 'wafeq', 'bankFile', 'statements', 'approve', 'transferred']
/** The 0-based current step of a settlement (5 = all done). */
export function runStepIndex(st) {
  if (!st) return 0
  if (st.status === 'transferred') return 5
  const i = RUN_STEPS.indexOf(st.run?.step ?? 'exceptions')
  return i < 0 ? 0 : i
}

/**
 * Header / badge status of a settlement: 'open' (not started) · 'running' · 'waiting' (step 5) · 'notPosted' (Wafeq
 * failed) · 'transferred'.
 */
export function runStatus(st) {
  if (!st) return null
  if (st.status === 'transferred' || st.run?.step === 'transferred') return 'transferred'
  if (st.run?.failedAt && (st.run?.step ?? 'wafeq') === 'wafeq') return 'notPosted'
  if (st.run?.step === 'approve') return 'waiting'
  if (st.status === 'open' && !st.run?.startedAt) return 'open'
  return 'running'
}
export const RUN_STATUS_TONE = { open: 'secondary', running: 'info', waiting: 'warning', notPosted: 'destructive', transferred: 'success' }

/** Line status → Badge variant (B 1017:55: Ready Success · On hold / Disputed Warning · Carried over muted outline). */
export const LINE_TONE = { ready: 'success', onHold: 'warning', disputed: 'warning', carriedOver: 'secondary' }
/** A line's status as shown: a negative net is always carried over. */
export const lineStatus = (l) => (l?.net < 0 ? 'carriedOver' : (l?.status ?? 'ready'))

/* ------------------------------------------------------------------ weekly */

/**
 * The settlement the Weekly tab shows: the oldest week with lines that isn't transferred yet (ST-1448-28 while it is
 * open or running), else the newest week with lines (ST-1448-28 after the transfer; a new empty ST-1448-29 is skipped).
 */
export function weeklySettlement(state) {
  const withLines = settlementsByWeek(state).filter((s) => s.lines?.length)
  const pending = withLines.filter((s) => s.status !== 'transferred')
  return pending.at(-1) ?? withLines[0] ?? null
}

/** The live lines of the weekly settlement, in seed order (the six drawn first). */
export const weeklyLines = (state, st = weeklySettlement(state)) => (st ? linesOf(state, st) : [])

/** Rows shown before «اعرض N مزود زيادة»: 6 table rows ≥ 1024, 4 cards below (B 1017:55 / 1017:3139). */
export const WEEKLY_ROWS = 6
export const WEEKLY_CARDS = 4

/** The line's meta tail: status note, else its refunds («استرداد RF-0912» / count), else nothing. */
export function lineNote(l) {
  const s = lineStatus(l)
  if (s === 'onHold') return { key: 'newIban' }
  if (s === 'disputed') return { key: 'disputed' }
  if (s === 'carriedOver') return { key: 'returns' }
  if (l.refundIds?.length === 1) return { key: 'refund', id: l.refundIds[0] }
  if (l.refundIds?.length > 1) return { key: 'refunds', n: l.refundIds.length }
  return null
}

/**
 * Weekly stats (B 1017:55 §2.2), all live from weekTotals():
 * [{ key, icon, value (halalas), compact?, caption: { key, values } }].
 */
export function weeklyStats(state, st = weeklySettlement(state)) {
  const t = weekTotals(state, st)
  if (!t) return []
  return [
    { key: 'payments', icon: 'wallet-money', value: t.payments, caption: { key: 'providersSince', values: { n: t.providers, day: st.weekStart } } },
    { key: 'commission', icon: 'percentage-square', value: t.commission + t.commissionVat, caption: { key: 'vatIncluded', values: { vat: t.commissionVat } } },
    { key: 'fees', icon: 'card', value: t.fees + t.feesVat, caption: { key: 'paidByProvider' } },
    { key: 'net', icon: 'empty-wallet', value: t.net, compact: true, caption: { key: 'exactly', values: { amount: t.net } } },
  ]
}

/**
 * Exceptions «استثناءات لازم تنحل قبل الأحد» (§2.4) from st.exceptions, with live amounts: the held net (Tawazun), the
 * disputed deduction (Diqqa, + its ticket's state), the carried negative balance (Dar Al-Dawa).
 * → [{ kind, providerId, name, amount, ticketId, ticketOpen, bookingId }]
 */
export function exceptionsOf(state, st = weeklySettlement(state)) {
  if (!st?.exceptions?.length) return []
  const lines = new Map(weeklyLines(state, st).map((l) => [l.providerId, l]))
  const tickets = state.data.tickets ?? []
  return st.exceptions.map((e) => {
    const l = lines.get(e.providerId)
    const amount = e.kind === 'ibanUnconfirmed' || e.kind === 'carriedOver' ? (l?.net ?? e.amount) : e.amount
    const ticket = e.ticketId ? tickets.find((t) => t.id === e.ticketId) : null
    return {
      kind: e.kind,
      providerId: e.providerId,
      name: l?.providerName ?? null,
      amount,
      bookingId: e.bookingId ?? null,
      ticketId: e.ticketId ?? null,
      ticketOpen: ticket ? ['open', 'escalated'].includes(ticket.status) : true,
      blocking: Boolean(e.blocking),
    }
  })
}

/* ------------------------------------------------------------------ history */

/** Settlements that left the open state (transferred, or running since «جهّز التسوية»), newest first. */
export const historyRows = (state) => settlementsByWeek(state).filter((s) => s.status !== 'open' || s.run?.startedAt)
export const HISTORY_STATUSES = ['transferred', 'running', 'waiting']
export const HISTORY_YEARS = ['1448', '1447']

/** filters: { q (id or provider name), year ('1448'), status ('all' | transferred | running | waiting) }. */
export function filterHistory(state, rows, { q = '', year = '1448', status = 'all' } = {}) {
  const needle = norm(q)
  return rows.filter((s) => {
    if (year && year !== 'all' && String(toHijri(s.weekStart).year) !== String(year)) return false
    if (status !== 'all') {
      const k = runStatus(s)
      const bucket = k === 'waiting' ? 'waiting' : k === 'transferred' ? 'transferred' : 'running'
      if (bucket !== status) return false
    }
    if (!needle) return true
    return norm(s.id).includes(needle) || (s.lines ?? []).some((l) => matches(needle, l.providerName, l.providerId))
  })
}

const SEEDED_ST = new Set((SEED.data.settlements ?? []).filter((s) => s.status === 'transferred').map((s) => s.id))

/**
 * History stats (§3): last transfer (amount + day) from the store; transferred in 1448 / Wafeq posted = the platform
 * totals (aggregates, 27 weeks) plus weeks this browser ran (ST-1448-28 after its transfer / posting).
 */
export function historyStats(state) {
  const agg = Object.fromEntries((AGGREGATES.finance?.history ?? []).map((a) => [a.key, a]))
  const all = settlementsByWeek(state)
  const moved = all.filter((s) => s.status === 'transferred' && !SEEDED_ST.has(s.id))
  const posted = all.filter((s) => !SEEDED_ST.has(s.id) && (s.run?.snapshot || s.status === 'transferred'))
  const last = all.find((s) => s.status === 'transferred') ?? null
  const lastAmount = last ? (weekTotals(state, last)?.transfer ?? 0) : 0
  const baseYear = agg.transferredThisYear?.value ?? 0
  const baseCount = Number(String(agg.transferredThisYear?.caption?.en ?? '').match(/\d+/)?.[0] ?? 27)
  const wafeq = agg.wafeqPosted ?? { value: 27, of: 27 }
  return [
    { key: 'lastTransfer', icon: 'arrow-swap-horizontal', value: lastAmount, compact: true, caption: { key: 'exactlyOn', values: { amount: lastAmount, day: last?.transferOn ?? null } } },
    { key: 'transferredThisYear', icon: 'wallet-money', value: baseYear + moved.reduce((x, s) => x + (weekTotals(state, s)?.transfer ?? 0), 0), compact: true, caption: { key: 'settlements', values: { n: baseCount + moved.length } } },
    { key: 'transferTime', icon: 'clock', value: agg.transferTime?.value ?? 1, unit: 'workingDays', caption: { key: 'fromBank' } },
    { key: 'wafeq', icon: 'tick-circle', value: wafeq.value + posted.length, of: wafeq.of + posted.length, unit: 'countOf', caption: { key: 'allPosted' } },
  ]
}

/** Count line total with no filters: settlements in 1448 (platform total, includes the open week). */
export const historyTotal = () => AGGREGATES.finance?.counts?.settlementsThisYear ?? 28

/* ------------------------------------------------------------------ refunds */

const PENDING_RANK = { waitingFinance: 0, waitingManager: 1 }
const lastMove = (r) => r.decidedAt ?? r.requestedAt ?? ''

/** Every refund, the ones waiting for a decision first (newest first), then the rest by their last move. */
export function refundRows(state) {
  return [...(state.data.refunds ?? [])].sort((a, b) => {
    const pa = a.status in PENDING_RANK
    const pb = b.status in PENDING_RANK
    if (pa !== pb) return pa ? -1 : 1
    if (pa && pb) return String(b.requestedAt).localeCompare(String(a.requestedAt))
    return String(lastMove(b)).localeCompare(String(lastMove(a)))
  })
}

/** Ladder level key of a refund: auto · support · finance · financeManager. */
export const refundLevelKey = (r) => REFUND_LEVELS[Math.max(0, Math.min(3, r?.level ?? 0))]
export { statusKey as refundStatusKey }

export const REFUND_PERIODS = ['month', 'week', 'all']
export const REFUND_LEVEL_FILTERS = REFUND_LEVELS

/** The demo week (Sun 4 – Sat 10 Rajab) and month (Rajab 1448). */
function inPeriod(state, iso, period) {
  if (period === 'all' || !iso) return true
  const day = riyadhDay(iso)
  if (period === 'week') {
    const st = weeklySettlement(state)
    return st ? day >= st.weekStart && day <= st.weekEnd : true
  }
  const a = toHijri(day)
  const b = toHijri(DEMO_TODAY)
  return a.year === b.year && a.month === b.month
}

/** filters: { q (refund id or patient name), period ('month' | 'week' | 'all'), level ('all' | level key) }. */
export function filterRefunds(state, rows, { q = '', period = 'month', level = 'all' } = {}) {
  const needle = norm(q)
  const users = new Map((state.data.users ?? []).map((u) => [u.id, u]))
  return rows.filter((r) => {
    if (!inPeriod(state, r.requestedAt, period)) return false
    if (level !== 'all' && refundLevelKey(r) !== level) return false
    if (!needle) return true
    return norm(r.id).includes(needle) || matches(needle, users.get(r.userId)?.name)
  })
}

const SEEDED_RF = new Set((SEED.data.refunds ?? []).map((r) => r.id))
/** Count line with the default filters: refunds this month (platform total 38 + refunds made in this browser). */
export const refundsTotal = (state) => (AGGREGATES.finance?.counts?.refundsThisMonth ?? 0) + (state.data.refunds ?? []).filter((r) => !SEEDED_RF.has(r.id)).length

const CHARGED = new Set(['auto', 'approved', 'waitingFinance', 'waitingManager'])

/**
 * Refunds stats (§4): waiting (store: with finance / with the finance manager) · refunded this week (= the weekly run's
 * refunds, weekTotals) · charged to providers (provider-charged refunds in the weekly settlement, lead decision 3) ·
 * automatic share (aggregates).
 */
export function refundStats(state) {
  const rf = state.data.refunds ?? []
  const finance = rf.filter((r) => r.status === 'waitingFinance').length
  const manager = rf.filter((r) => r.status === 'waitingManager').length
  const st = weeklySettlement(state)
  const t = weekTotals(state, st)
  const charged = st ? rf.filter((r) => r.settlementId === st.id && r.chargedTo === 'provider' && CHARGED.has(r.status) && !r.settlementRelease) : []
  const auto = (AGGREGATES.finance?.refunds ?? []).find((a) => a.key === 'automatic')
  return [
    { key: 'waiting', icon: 'timer-1', value: finance + manager, unit: 'count', caption: { key: 'waitingSplit', values: { finance, manager } } },
    { key: 'refundedThisWeek', icon: 'money', value: t?.refunds ?? 0, caption: { key: 'refundsCount', values: { n: t?.refundsCount ?? charged.length } } },
    { key: 'chargedToProviders', icon: 'hospital', value: charged.reduce((x, r) => x + r.amount, 0), caption: { key: 'deducted' } },
    { key: 'automatic', icon: 'refresh', value: auto?.value ?? 0, unit: 'percent', caption: { key: 'automaticCaption' } },
  ]
}

/* ------------------------------------------------------------------ export (no patient details) */

/** «finance-1448-07-08.xlsx» on Weekly (toast 11.11, drawn); finance-history- · finance-refunds- · finance-rules-. */
export function exportFileName(tab, hijri) {
  const p = (n) => String(n).padStart(2, '0')
  const prefix = tab === 'weekly' ? 'finance' : `finance-${tab}`
  return `${prefix}-${hijri.year}-${p(hijri.month)}-${p(hijri.day)}.xlsx`
}

const riyals = (h) => Number(((h ?? 0) / 100).toFixed(2))

/**
 * Raw export rows per tab (labels are added by the page). No patient names, user ids or contacts in any of them.
 * weekly: lines · history: settlements · refunds: refund id / reason / level / charged to / status / amount ·
 * rules: [{ rule, value }].
 */
export function exportRows(state, tab, rows) {
  if (tab === 'weekly') {
    return rows.map((l) => ({ providerId: l.providerId, provider: l.providerName, rate: l.rate, payments: riyals(l.parts.gross), deductions: riyals(l.deductions), net: riyals(l.net), status: lineStatus(l) }))
  }
  if (tab === 'history') {
    return rows.map((s) => {
      const t = weekTotals(state, s)
      return { id: s.id, weekStart: s.weekStart, weekEnd: s.weekEnd, providers: t?.providers ?? s.providers, payments: riyals(t?.payments), transferOn: s.transferOn, status: runStatus(s), net: riyals(t?.net) }
    })
  }
  if (tab === 'refunds') {
    return rows.map((r) => ({ id: r.id, reason: r.reason, level: refundLevelKey(r), chargedTo: r.chargedTo === 'provider' ? r.providerName : 'nabdi', status: statusKey(r), amount: riyals(r.amount) }))
  }
  const rules = state.data.rules ?? {}
  const p = rules.points ?? {}
  const c = rules.commissions ?? {}
  return [
    { rule: 'earnRate', value: p.earnRate },
    { rule: 'pointValue', value: riyals(p.pointValueHalalas) },
    { rule: 'validityMonths', value: p.validityMonths },
    { rule: 'liabilityPoints', value: p.liabilityPoints },
    { rule: 'centre', value: c.centre },
    { rule: 'pharmacy', value: c.pharmacy },
    { rule: 'firstBooking', value: c.firstBooking },
    { rule: 'addOn', value: c.addOn },
    { rule: 'referralMonths', value: c.referralMonths },
  ]
}

const EXPORT_AREA = { weekly: 'settlements', history: 'settlements', refunds: 'refunds', rules: 'commissions' }
const EXPORT_WHAT = {
  weekly: { ar: 'التسوية الأسبوعية', en: 'weekly settlement' },
  history: { ar: 'سجل التسويات', en: 'settlement history' },
  refunds: { ar: 'المبالغ المستردة', en: 'refunds' },
  rules: { ar: 'النقاط والعمولات', en: 'points & commissions' },
}

/** A tab export (role report.export): log + audit entry with the file name and the row count. → the entry or null. */
export function applyFinanceExport(draft, { file, tab, rows }) {
  const who = currentUser(draft)
  if (!who || !can(who.role, 'report.export')) return null
  const what = EXPORT_WHAT[tab] ?? EXPORT_WHAT.weekly
  const n = Number(rows ?? 0)
  const count = { ar: `${n.toLocaleString('en-US')} صف`, en: `${n.toLocaleString('en-US')} ${n === 1 ? 'row' : 'rows'}` }
  logEvent(draft, { type: 'financeExport', file, tab, rows: n })
  return addAudit(draft, {
    area: EXPORT_AREA[tab] ?? 'settlements',
    section: 'finance',
    kind: 'export',
    action: 'finance.export',
    change: { ar: `صدّر ملف ${what.ar}`, en: `Exported the ${what.en} file` },
    target: { type: 'file', id: file, name: { ar: file, en: file } },
    before: null,
    after: { ar: `${file} · ${count.ar}`, en: `${file} · ${count.en}` },
    appliesTo: null,
    file,
    rows: n,
    tab,
    href: `/finance?tab=${tab}`,
  })
}

/* ------------------------------------------------------------------ Message provider (10.6) */

/** Provider channels, reading order (B 1022:6815): portal ✓ · email ✓ · SMS ☐. */
export const PROVIDER_CHANNELS = ['portal', 'email', 'sms']
export const DEFAULT_PROVIDER_CHANNELS = ['portal', 'email']

/** Validation → null | 'body' | 'channels' (never portal-only: email or SMS must be ticked, brief §6g). */
export function providerMessageError({ body, channels = [] } = {}) {
  if (!String(body ?? '').trim()) return 'body'
  if (!channels.some((c) => c === 'email' || c === 'sms')) return 'channels'
  return null
}

/**
 * Message a provider about a settlement exception (role settlement.message; mocked send = log entry + a note on the
 * exception). → { channels, at } or null.
 */
export function applySettlementMessage(draft, { settlementId, providerId, body, channels = [] }) {
  const who = currentUser(draft)
  if (!who || !can(who.role, 'settlement.message')) return null
  const sendTo = channels.filter((c) => PROVIDER_CHANNELS.includes(c))
  if (providerMessageError({ body, channels: sendTo })) return null
  const st = (draft.data.settlements ?? []).find((s) => s.id === settlementId)
  if (!st || !(st.lines ?? []).some((l) => l.providerId === providerId)) return null
  const ex = (st.exceptions ?? []).find((e) => e.providerId === providerId)
  if (ex) ex.messagedAt = DEMO_NOW
  logEvent(draft, { type: 'settlementProviderMessage', settlementId, providerId, body: String(body).trim(), channels: sendTo, by: who.id })
  return { channels: sendTo, at: DEMO_NOW }
}

/* ------------------------------------------------------------------ store form */

const run = (fn) => (args) => {
  let out = null
  write((d) => {
    out = fn(d, args)
  })
  return out
}
export const messageSettlementProvider = run(applySettlementMessage)
export const logFinanceExport = run(applyFinanceExport)
