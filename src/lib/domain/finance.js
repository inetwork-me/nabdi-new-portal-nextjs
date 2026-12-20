// Finance read model (brief §6c, WAVE5_MAP §12.3–12.4). Shared by the three Wave 5 builders; actions live in their own
// files (settlement-run.js, finance-rules.js). All amounts in halalas.
//
// A line stores payments only that matter here; its deductions and net are recomputed live from the money rules and the
// refunds charged to that provider in that settlement:
//   refunds where settlementId = st.id · chargedTo provider · same providerId · status auto/approved/waiting · no
//   settlementRelease (a Wave 4 decline gives the amount back: RF-0912 declined → Taiba 183,751.25).
// Once the run is posted to Wafeq its totals freeze in st.run.snapshot (later refunds go to the next open week).
import { providerStatement } from './settlement'
import { vat } from '@/lib/money'

const CHARGED = new Set(['auto', 'approved', 'waitingFinance', 'waitingManager'])

export const settlementById = (state, id) => (state.data.settlements ?? []).find((s) => s.id === id) ?? null
export const openSettlementOf = (state) => (state.data.settlements ?? []).find((s) => s.status === 'open') ?? null
/** Newest first (ST-1448-28, -27, …). */
export const settlementsByWeek = (state) => [...(state.data.settlements ?? [])].sort((a, b) => String(b.weekStart).localeCompare(String(a.weekStart)))

/** Refunds that come off this provider in this settlement. */
export function lineRefunds(state, stId, providerId) {
  return (state.data.refunds ?? []).filter(
    (r) => r.settlementId === stId && r.chargedTo === 'provider' && r.providerId === providerId && CHARGED.has(r.status) && !r.settlementRelease,
  )
}

/** Settlement charges on a provider in a week (off-Nabdi commission + VAT; data.settlementCharges, Rules builder). */
export const lineCharges = (state, stId, providerId) =>
  (state.data.settlementCharges ?? []).filter((c) => c.settlementId === stId && c.providerId === providerId && (c.status === 'pending' || c.status === 'applied'))

/**
 * One line, live: { ...line, refunds, charges, parts, deductions, net }. Charges count as commission (amount) and
 * commission VAT (vat); the statement shows them as their own rows.
 */
export function lineOf(state, st, line) {
  const refunds = lineRefunds(state, st.id, line.providerId)
  const charges = lineCharges(state, st.id, line.providerId)
  const base = providerStatement({ gross: line.payments, rate: line.rate, refunds: refunds.reduce((s, r) => s + r.amount, 0) })
  const cAmount = charges.reduce((s, c) => s + c.amount, 0)
  const cVat = charges.reduce((s, c) => s + c.vat, 0)
  const parts = { ...base, commission: base.commission + cAmount, commissionVat: base.commissionVat + cVat, net: base.net - cAmount - cVat }
  return { ...line, refunds, refundIds: refunds.map((r) => r.id), charges, parts, deductions: parts.gross - parts.net, net: parts.net }
}

export const linesOf = (state, st) => (st?.lines ?? []).map((l) => lineOf(state, st, l))

/** A line is paid in this run unless held (IBAN not confirmed) or negative (carried to next week). */
export const isPaid = (l) => l.status !== 'onHold' && l.net >= 0

/**
 * Week totals from the lines (VAT per line, so they equal the statements). Frozen after Wafeq posting.
 * → { payments, commission, commissionVat, fees, feesVat, refunds, refundsCount, net, held, carried, transfer, providers, paidProviders }
 */
export function weekTotals(state, st) {
  if (!st) return null
  if (st.run?.snapshot) return st.run.snapshot
  if (!st.lines?.length && st.status === 'transferred') {
    // A past week: stored parts (history rows).
    const commissionVat = vat(st.commission ?? 0)
    const feesVat = vat(st.fees ?? 0)
    return { payments: st.payments, commission: st.commission, commissionVat, fees: st.fees, feesVat, refunds: st.refunds, refundsCount: null, net: st.net, held: 0, carried: 0, transfer: st.net, providers: st.providers, paidProviders: st.providers }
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
    net: sum((l) => l.net),
    held,
    carried,
    transfer: paid.reduce((s, l) => s + l.net, 0),
    providers: lines.length,
    paidProviders: paid.length,
  }
}

/** The Wafeq journal entry (6 lines, B 1019:2721): one debit, five credits; balanced. */
export function journal(totals) {
  if (!totals) return []
  return [
    { key: 'gatewayClearing', debit: totals.payments, credit: 0 },
    { key: 'providerPayables', debit: 0, credit: totals.net },
    { key: 'commissionRevenue', debit: 0, credit: totals.commission },
    { key: 'outputVat', debit: 0, credit: totals.commissionVat },
    { key: 'paymentFees', debit: 0, credit: totals.fees + totals.feesVat },
    { key: 'patientRefunds', debit: 0, credit: totals.refunds },
  ]
}

/** One provider's statement in a settlement (live line + its refunds), or null. */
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
