// Finance read model (brief §6c, WAVE5_MAP §12.3–12.4). Shared by the three Wave 5 builders; actions live in their own
// files (settlement-run.js, finance-rules.js). All amounts in halalas.
//
// A line stores payments only that matter here; its deductions and net are recomputed live from the money rules and the
// refunds charged to that provider in that settlement:
//   refunds where settlementId = st.id · chargedTo provider · same providerId · status auto/approved/waiting · no
//   settlementRelease (a Wave 4 decline gives the amount back: RF-0912 declined → Taiba 183,751.25).
// Settlement charges (data.settlementCharges) on the provider in that week also count:
//   offNabdiCommission (amount + vat) → commission + commission VAT;
//   refundRelease (negative total: a refund given back after its own week froze) → a credit, parts.adjustments, that
//   adds back to net (never commission).
// Once the run is posted to Wafeq the week is frozen: its totals AND its lines (parts, net, status, refund / charge ids)
// are stored in st.run.snapshot and read from there; later refund changes go to the next open week (refund-flow.js).
import { providerStatement } from './settlement'
import { vat } from '@/lib/money'

/** Refund statuses that come off a provider's settlement (pending ones count: RF-0912 is deducted while it waits). */
export const CHARGED = new Set(['auto', 'approved', 'waitingFinance', 'waitingManager'])
/** Run steps in order; 'transferred' = all 5 done. */
export const RUN_STEPS = ['exceptions', 'wafeq', 'bankFile', 'statements', 'approve', 'transferred']
/** Settlement charge kinds (data.settlementCharges). */
export const CHARGE_KINDS = { offNabdi: 'offNabdiCommission', refundRelease: 'refundRelease' }

export const settlementById = (state, id) => (state.data.settlements ?? []).find((s) => s.id === id) ?? null
export const openSettlementOf = (state) => (state.data.settlements ?? []).find((s) => s.status === 'open') ?? null
/** Newest first (ST-1448-28, -27, …). */
export const settlementsByWeek = (state) => [...(state.data.settlements ?? [])].sort((a, b) => String(b.weekStart).localeCompare(String(a.weekStart)))
/** A week whose money can't move any more: posted to Wafeq (run.snapshot) or transferred. */
export const isFrozen = (st) => Boolean(st?.run?.snapshot) || st?.status === 'transferred'

/**
 * The settlement the Weekly tab (and the Rules stats) show: the oldest week that isn't transferred yet (ST-1448-28 while
 * it is open or running; the open ST-1448-29 once 28 is transferred, empty or not), else the newest week.
 */
export function weeklySettlement(state) {
  const weeks = settlementsByWeek(state)
  return weeks.filter((s) => s.status !== 'transferred').at(-1) ?? weeks[0] ?? null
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

/** Refunds that come off this provider in this settlement. */
export function lineRefunds(state, stId, providerId) {
  return (state.data.refunds ?? []).filter(
    (r) => r.settlementId === stId && r.chargedTo === 'provider' && r.providerId === providerId && CHARGED.has(r.status) && !r.settlementRelease,
  )
}

/** Settlement charges / credits on a provider in a week (pending or applied; data.settlementCharges). */
export const lineCharges = (state, stId, providerId) =>
  (state.data.settlementCharges ?? []).filter((c) => c.settlementId === stId && c.providerId === providerId && (c.status === 'pending' || c.status === 'applied'))

const isCredit = (c) => c.kind === CHARGE_KINDS.refundRelease
const byIds = (list, ids) => (ids ?? []).map((id) => (list ?? []).find((x) => x.id === id)).filter(Boolean)

/** The frozen copy of a line (run.snapshot.lines), or null while the week is live. */
const frozenLine = (st, providerId) => st?.run?.snapshot?.lines?.find((l) => l.providerId === providerId) ?? null

/**
 * One line: { ...line, refunds, refundIds, charges (commission-type), credits (refund releases), chargeIds, parts,
 * deductions, net }. parts = { gross, commission, commissionVat, fees, feesVat, refunds, adjustments, net }; charges count
 * as commission (amount) and commission VAT (vat); credits are parts.adjustments (positive) and add back to net. The
 * statement shows charges and credits as their own rows. A frozen week reads the line as it was posted.
 */
export function lineOf(state, st, line) {
  const f = frozenLine(st, line.providerId)
  if (f) {
    const refunds = byIds(state.data.refunds, f.refundIds)
    const all = byIds(state.data.settlementCharges, f.chargeIds)
    const parts = { adjustments: 0, ...f.parts }
    return { ...line, payments: f.payments, status: f.status, refunds, refundIds: [...(f.refundIds ?? [])], charges: all.filter((c) => !isCredit(c)), credits: all.filter(isCredit), chargeIds: [...(f.chargeIds ?? [])], parts, deductions: parts.gross - f.net, net: f.net, frozen: true }
  }
  const refunds = lineRefunds(state, st.id, line.providerId)
  const all = lineCharges(state, st.id, line.providerId)
  const charges = all.filter((c) => !isCredit(c))
  const credits = all.filter(isCredit)
  const base = providerStatement({ gross: line.payments, rate: line.rate, refunds: refunds.reduce((s, r) => s + r.amount, 0) })
  const cAmount = charges.reduce((s, c) => s + c.amount, 0)
  const cVat = charges.reduce((s, c) => s + c.vat, 0)
  const adjustments = -credits.reduce((s, c) => s + (c.total ?? c.amount), 0)
  const parts = { ...base, commission: base.commission + cAmount, commissionVat: base.commissionVat + cVat, adjustments, net: base.net - cAmount - cVat + adjustments }
  return { ...line, refunds, refundIds: refunds.map((r) => r.id), charges, credits, chargeIds: all.map((c) => c.id), parts, deductions: parts.gross - parts.net, net: parts.net }
}

export const linesOf = (state, st) => (st?.lines ?? []).map((l) => lineOf(state, st, l))

/** The per-line copy a Wafeq posting freezes (run.snapshot.lines). */
export const freezeLines = (state, st) =>
  linesOf(state, st).map((l) => ({ providerId: l.providerId, payments: l.payments, parts: { ...l.parts }, net: l.net, status: l.status, refundIds: [...l.refundIds], chargeIds: [...l.chargeIds] }))

/** A line is paid in this run unless held (IBAN not confirmed), negative (carried to next week) or zero (nothing to send). */
export const isPaid = (l) => l.status !== 'onHold' && l.net > 0

/**
 * Week totals from the lines (VAT per line, so they equal the statements). Frozen after Wafeq posting.
 * → { payments, commission, commissionVat, fees, feesVat, refunds, refundsCount, adjustments, net, held, carried,
 *     transfer, providers, paidProviders } (a frozen week's snapshot also carries its `lines`).
 */
export function weekTotals(state, st) {
  if (!st) return null
  if (st.run?.snapshot) return { adjustments: 0, ...st.run.snapshot }
  if (!st.lines?.length && st.status === 'transferred') {
    // A past week: stored parts (history rows).
    const commissionVat = vat(st.commission ?? 0)
    const feesVat = vat(st.fees ?? 0)
    return { payments: st.payments, commission: st.commission, commissionVat, fees: st.fees, feesVat, refunds: st.refunds, refundsCount: null, adjustments: 0, net: st.net, held: 0, carried: 0, transfer: st.net, providers: st.providers, paidProviders: st.providers }
  }
  const lines = linesOf(state, st)
  const sum = (f) => lines.reduce((s, l) => s + f(l), 0)
  const paid = lines.filter(isPaid)
  const held = sum((l) => (l.status === 'onHold' ? l.net : 0))
  const carried = -sum((l) => (l.net < 0 ? l.net : 0))
  return {
    payments: sum((l) => l.parts.gross),
    commission: sum((l) => l.parts.commission),
    commissionVat: sum((l) => l.parts.commissionVat),
    fees: sum((l) => l.parts.fees),
    feesVat: sum((l) => l.parts.feesVat),
    refunds: sum((l) => l.parts.refunds),
    refundsCount: sum((l) => l.refunds.length),
    adjustments: sum((l) => l.parts.adjustments ?? 0),
    net: sum((l) => l.net),
    held,
    carried,
    transfer: paid.reduce((s, l) => s + l.net, 0),
    providers: lines.length,
    paidProviders: paid.length,
  }
}

/**
 * The Wafeq journal entry (6 lines, B 1019:2721): one debit, five credits; balanced. A week with refunds given back
 * (credits from a frozen week) adds a 7th debit line «refundsReleased».
 */
export function journal(totals) {
  if (!totals) return []
  const rows = [
    { key: 'gatewayClearing', debit: totals.payments, credit: 0 },
    { key: 'providerPayables', debit: 0, credit: totals.net },
    { key: 'commissionRevenue', debit: 0, credit: totals.commission },
    { key: 'outputVat', debit: 0, credit: totals.commissionVat },
    { key: 'paymentFees', debit: 0, credit: totals.fees + totals.feesVat },
    { key: 'patientRefunds', debit: 0, credit: totals.refunds },
  ]
  if (totals.adjustments) rows.splice(1, 0, { key: 'refundsReleased', debit: totals.adjustments, credit: 0 })
  return rows
}

/** One provider's statement in a settlement (its line + refunds; frozen once posted), or null. */
export function statementOf(state, stId, providerId) {
  const st = settlementById(state, stId)
  const line = st?.lines?.find((l) => l.providerId === providerId)
  return line ? { settlement: st, line: lineOf(state, st, line) } : null
}

export const settlementHref = (stId) => `/finance/settlements/${encodeURIComponent(stId)}`
export const statementHref = (stId, providerId) => `${settlementHref(stId)}/statements/${encodeURIComponent(providerId)}`

/** Off-Nabdi reports (Noof follow-ups paid outside Nabdi), newest first. */
export const offNabdiReports = (state) =>
  (state.data.followUps ?? []).filter((f) => f.result === 'paidOutside' && f.offNabdi).sort((a, b) => String(b.sentAt).localeCompare(String(a.sentAt)))
