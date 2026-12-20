// Supply disputes & returns (Wave 6; B 1027:1954 list · 1030:5279 DR-0142 · 1032:6463 resolve · 1034:6430 empty;
// WAVE6_MAP §2.5, §7, §9.9, §10.8, §12.3, §15 Disputes, §17 #2 #4).
//   Decide   replace / refund from the next settlement / reject (role supply.dispute) → dispute closed with
//            `decision { key, at, by, releaseOn?, chargeId? }`, `resolution` (the list badge «انقفل · …»), audit entry
//            (area supply, action supply.dispute), both sides told (log). The hold on SST-1448-28 is released
//            (`heldReleasedAt`), and once that time has come Nukhba's line reads «جاهزة» 94,387.20 (supply.js heldOn):
//              replace  released on receipt: `releaseOn` = today + the option's days (10 Rajab, before the Sun 11 Rajab
//                       transfer) and `heldReleasedAt` is that planned day, so until then the 2,400 stays held and the
//                       line stays «جزء معلّق» 91,987.20 (review S1);
//              refund   released now, and a pending supply charge (data.supplyCharges, kind disputeRefund) of the
//                       amount comes off the supplier's NEXT supply week (SST-1448-29, created like ensureNextWeek);
//              reject   released now, the supplier gets the full amount.
//   Lapse    deadline passed with no decision → the held amount goes back to the facility = a refund decided by the
//            system (decision key 'lapsed'). Never fires under the fixed clock; unit-tested with a later `today`.
//   Photos   «اطلب صور زيادة» (not wired in Figma): a message to the facility through the shared Supply MessageDialog
//            (messageSupply, role supply.message, about = the dispute); the case path shows each one.
// Every action has a draft form (apply…(draft, args)) and a store form (…(args) → write()). The auditor acts on nothing.
import { write, logEvent } from '@/lib/store/store'
import { DEMO_NOW } from '@/lib/clock'
import { DEMO_TODAY, addDays } from '@/lib/dates'
import { formatAmount } from '@/lib/money'
import { addAudit, nextId } from './audit'
import { currentUser } from './session'
import { can } from './roles'
import { isShe } from './providers'
import { disputeDaysLeft, disputeLapsed, openDisputes, supplyWeek, supplyWeekLines, supplyChargesOn } from './supply'

export { supplyChargesOn }

const tx = (ar, en) => ({ ar, en })
const sum = (a, f) => (a ?? []).reduce((s, x) => s + f(x), 0)

/* ------------------------------------------------------------------ lookups */

export const disputeById = (state, id) => (state.data.disputes ?? []).find((d) => d.id === id) ?? null
export const facilityOf = (state, d) => (d?.facilityId ? ((state.data.facilities ?? []).find((f) => f.id === d.facilityId) ?? null) : null)
export const supplierOf = (state, d) => (d?.supplierId ? ((state.data.suppliers ?? []).find((s) => s.id === d.supplierId) ?? null) : null)
export const orderOf = (state, d) => (d?.orderId ? ((state.data.supplyOrders ?? []).find((o) => o.id === d.orderId) ?? null) : null)
export const isReturn = (d) => d?.kind === 'return'
export const isOpenDispute = (d) => d?.kind === 'dispute' && d?.status === 'open'

/* ------------------------------------------------------------------ list */

/** Badge of a row → { key: data.status.disputes key, resolution: data.disputeResolution key | null, tone }. */
export function disputeBadge(d) {
  if (d?.status === 'open') return { key: 'open', resolution: null, tone: 'warning' }
  if (d?.status === 'collecting') return { key: 'collecting', resolution: null, tone: 'info' }
  return { key: 'closed', resolution: d?.resolution ?? null, tone: 'success' }
}

const RANK = (d) => (isOpenDispute(d) ? 0 : d.status !== 'closed' ? 1 : 2)

/** List rows: open disputes, then returns in progress, then closed cases (seed order inside each group, as drawn). */
export function disputeRows(state) {
  return (state.data.disputes ?? []).map((d, i) => ({ d, i })).sort((a, b) => RANK(a.d) - RANK(b.d) || a.i - b.i).map(({ d }) => d)
}

/** Stat «نزاعات مفتوحة»: count + days to the nearest deadline (null when none is open). */
export function openDisputeStat(state, today = DEMO_TODAY) {
  const open = openDisputes(state)
  const days = open.map((d) => disputeDaysLeft(d, today)).filter((n) => n != null)
  return { count: open.length, daysLeft: days.length ? Math.max(0, Math.min(...days)) : null }
}

/* ------------------------------------------------------------------ decisions */

export const DISPUTE_DECISIONS = ['replace', 'refund', 'reject']
/** decision key → data.disputeResolution key (the list badge «انقفل · استبدال / استرداد / رفض»). */
export const RESOLUTION_OF = { replace: 'replace', refund: 'refund', reject: 'rejected', lapsed: 'refund' }
const RESOLUTION_TEXT = {
  replace: tx('انقفل · استبدال', 'Closed · replaced'),
  refund: tx('انقفل · استرداد', 'Closed · refunded'),
  rejected: tx('انقفل · رفض', 'Closed · rejected'),
}
const DECISION_VERB = {
  replace: tx('بالتبديل', 'by replacement'),
  refund: tx('بالاسترداد', 'by refund'),
  reject: tx('بالرفض', 'by rejection'),
  lapsed: tx('بعد ما خلصت المهلة', 'after the deadline lapsed'),
}

/** The option record of a dispute for a decision ({ key, days?, amount? }). */
export const optionOf = (d, key) => (d?.options ?? []).find((o) => o.key === key) ?? (DISPUTE_DECISIONS.includes(key) ? { key } : null)

/** May `role` decide this dispute now? (open, no decision yet, role supply.dispute). */
export const canDecideDispute = (role, d) => isOpenDispute(d) && !d.decision && can(role, 'supply.dispute')

/** Why a decision is refused → 'role' | 'closed' | 'decision' | null. */
export function decisionError(role, d, key) {
  if (!d || !isOpenDispute(d) || d.decision) return 'closed'
  if (!can(role, 'supply.dispute')) return 'role'
  if (!DISPUTE_DECISIONS.includes(key)) return 'decision'
  return null
}

/* ------------------------------------------------------------------ next supply week + supply charges */

/** «SST-1448-28» → «SST-1448-29». */
export function nextSupplyWeekId(id) {
  const m = String(id ?? '').match(/^(SST-\d{4}-)(\d+)$/)
  return m ? `${m[1]}${String(Number(m[2]) + 1).padStart(m[2].length, '0')}` : null
}
const nextFinanceId = (id) => {
  const m = String(id ?? '').match(/^(ST-\d{4}-)(\d+)$/)
  return m ? `${m[1]}${String(Number(m[2]) + 1).padStart(m[2].length, '0')}` : null
}

/**
 * The supply week after `week` (SST-1448-29 after 28): 7 days later, no lines yet, status 'upcoming' (so supplyWeek()
 * keeps reading the open one). Pushed after the open week. Returns it.
 */
export function ensureNextSupplyWeek(draft, week) {
  const id = nextSupplyWeekId(week?.id)
  if (!id) return null
  draft.data.supplySettlements ??= []
  const have = draft.data.supplySettlements.find((w) => w.id === id)
  if (have) return have
  const next = {
    id,
    status: 'upcoming',
    weekStart: addDays(week.weekStart, 7),
    weekEnd: addDays(week.weekEnd, 7),
    transferOn: addDays(week.transferOn, 7),
    financeSettlementId: nextFinanceId(week.financeSettlementId),
    lines: [],
    others: { suppliers: 0, orders: 0, sales: 0, rate: week.others?.rate ?? week.lines?.[0]?.rate },
  }
  draft.data.supplySettlements.push(next)
  return next
}

/**
 * Supply charge record (data.supplyCharges; the read model counts it on its week, see supplyChargesOn):
 * { id 'SSC-0001', kind 'disputeRefund', status 'pending', supplierId, weekId (the week it comes off, 'SST-1448-29'),
 *   raisedIn (the open week when raised, 'SST-1448-28'), source { type 'dispute', id }, facilityId, amount (halalas,
 *   positive = deducted from the supplier's net), reason {ar,en}, createdAt, createdBy, auditId }
 */
export const SUPPLY_CHARGE = 'disputeRefund'

/** A supplier's week line, charges counted (read model), or null when the supplier has nothing on that week. */
export function supplierWeekLine(state, weekId, supplierId) {
  return supplyWeekLines(state, weekId).find((l) => l.supplierId === supplierId) ?? null
}

/* ------------------------------------------------------------------ apply a decision */

const sarText = (h) => tx(`${formatAmount(h, { decimals: 'auto' })} ر.س`, `SAR ${formatAmount(h, { decimals: 'auto' })}`)
const nameOf = (rec, short = true) => (short ? (rec?.shortName ?? rec?.name) : rec?.name) ?? tx('', '')

/** Close a dispute with a decision (shared by the admin decisions and the lapse). */
function closeWith(draft, d, { key, who }) {
  const facility = facilityOf(draft, d)
  const supplier = supplierOf(draft, d)
  const amount = d.held ?? d.amount ?? 0
  const week = d.heldOnSettlement ? supplyWeek(draft, d.heldOnSettlement) : null
  const option = optionOf(d, key === 'lapsed' ? 'refund' : key)
  const decision = { key, at: DEMO_NOW, by: who?.id ?? null }
  let charge = null

  if (key === 'replace') {
    decision.releaseOn = addDays(DEMO_TODAY, option?.days ?? 2)
    d.heldReleasedAt = `${decision.releaseOn}T12:00:00+03:00`
  } else {
    d.heldReleasedAt = DEMO_NOW
  }
  if ((key === 'refund' || key === 'lapsed') && amount > 0) {
    const next = week ? ensureNextSupplyWeek(draft, week) : null
    draft.data.supplyCharges ??= []
    charge = {
      id: nextId('SSC', draft.data.supplyCharges, { width: 4 }),
      kind: SUPPLY_CHARGE,
      status: 'pending',
      supplierId: d.supplierId,
      weekId: next?.id ?? null,
      raisedIn: week?.id ?? null,
      source: { type: 'dispute', id: d.id },
      facilityId: d.facilityId,
      amount,
      reason: key === 'lapsed' ? tx(`مهلة النزاع ${d.id} خلصت`, `Dispute ${d.id} deadline lapsed`) : tx(`استرداد النزاع ${d.id}`, `Dispute ${d.id} refund`),
      createdAt: DEMO_NOW,
      createdBy: who?.id ?? null,
      auditId: null,
    }
    draft.data.supplyCharges.push(charge)
    decision.chargeId = charge.id
    decision.weekId = charge.weekId
  }

  d.status = 'closed'
  d.resolution = RESOLUTION_OF[key]
  d.decision = decision
  d.closedOn = DEMO_TODAY

  // The facility is no longer «عليها نزاع» once it has no open dispute; the order leaves «فيه نزاع».
  if (facility && facility.status === 'inDispute' && !openDisputes(draft).some((x) => x.facilityId === facility.id)) facility.status = 'active'
  const order = orderOf(draft, d)
  // Replace / reject: the order stands as delivered; refund / lapse: the money went back, so it reads closed (nit 5).
  if (order && order.status === 'disputed') order.status = key === 'refund' || key === 'lapsed' ? 'closed' : 'delivered'

  const amountText = sarText(amount)
  const resolution = RESOLUTION_TEXT[d.resolution]
  const verb = who ? (isShe(who.id) ? 'حسمته' : 'حسمه') : null
  const appliesWeek = charge?.weekId ?? week?.id ?? null
  const audit = addAudit(draft, {
    area: 'supply',
    section: 'supply',
    kind: 'status',
    action: 'supply.dispute',
    change: tx(`حسم النزاع ${d.id} ${DECISION_VERB[key].ar}`, `Resolved dispute ${d.id} ${DECISION_VERB[key].en}`),
    target: { type: 'dispute', id: d.id, name: tx(d.id, d.id) },
    before: tx(`مفتوح · ${amountText.ar} معلّق`, `Open · ${amountText.en} held`),
    after: resolution,
    amount,
    appliesTo: appliesWeek ? tx(`تسوية ${appliesWeek}`, `Settlement ${appliesWeek}`) : null,
    reason: d.issue ?? null,
    href: `/supply/disputes/${d.id}`,
    timeline: [
      { text: who ? tx(`${verb} ${who.name?.ar ?? ''}`.trim(), `Resolved by ${who.name?.en ?? ''}`.trim()) : tx('حسمه النظام بعد المهلة', 'Resolved by the system after the deadline'), at: DEMO_NOW },
      key === 'replace'
        ? { text: tx(`${nameOf(supplier).ar} يبدّل خلال ${option?.days ?? 2} يوم، والمبلغ يتحرّر بعد الاستلام`, `${nameOf(supplier).en} replaces within ${option?.days ?? 2} days; money released on receipt`), at: DEMO_NOW }
        : charge
          ? { text: tx(`${amountText.ar} ترجع لـ${nameOf(facility).ar} وتنخصم من تسوية ${charge.weekId}`, `${amountText.en} back to ${nameOf(facility).en}, off settlement ${charge.weekId}`), at: DEMO_NOW }
          : { text: tx(`المبلغ يتحرّر لـ${nameOf(supplier).ar} كامل`, `${nameOf(supplier).en} gets the full amount`), at: DEMO_NOW },
      { text: tx('بلّغنا المنشأة والمزوّد', 'Facility and supplier told'), at: DEMO_NOW },
    ],
  })
  d.decision.auditId = audit.id
  if (charge) charge.auditId = audit.id
  logEvent(draft, { type: 'supplyDisputeDecision', disputeId: d.id, decision: key, amount, chargeId: charge?.id ?? null, weekId: charge?.weekId ?? null, auditId: audit.id })
  logEvent(draft, { type: 'supplyDisputeNotice', disputeId: d.id, to: [d.facilityId, d.supplierId].filter(Boolean), channels: ['portal', 'email', 'sms'] })
  return { decision: key, auditId: audit.id, chargeId: charge?.id ?? null, weekId: charge?.weekId ?? null, dispute: d }
}

/**
 * «احسمه» (B 1032:6463 → toast 10.8). decision: replace | refund | reject. Returns { decision, auditId, chargeId,
 * weekId, dispute } or null (no right / closed / unknown decision).
 */
export function applyResolveDispute(draft, { disputeId, decision }) {
  const who = currentUser(draft)
  const d = disputeById(draft, disputeId)
  if (!who || decisionError(who.role, d, decision)) return null
  return closeWith(draft, d, { key: decision, who })
}

/**
 * Deadline lapse: every open dispute past its deadline with no decision closes as a refund to the facility (the held
 * amount goes back; the supplier's next week carries the charge). No role (the system). Returns the closed ids.
 */
export function applyLapsedDisputes(draft, { today = DEMO_TODAY } = {}) {
  const ids = []
  for (const d of draft.data.disputes ?? []) {
    if (!disputeLapsed(d, today)) continue
    closeWith(draft, d, { key: 'lapsed', who: null })
    ids.push(d.id)
  }
  return ids
}

/** Any dispute to close by lapse? (read; the pages run the store form only then). */
export const hasLapsed = (state, today = DEMO_TODAY) => (state.data.disputes ?? []).some((d) => disputeLapsed(d, today))

/* ------------------------------------------------------------------ ask for more photos */

/**
 * «اطلب صور زيادة» goes through the shared Supply MessageDialog (supply-sections.js messageSupply: role supply.message,
 * two channels at least, `facility.messages` with `about` = the dispute id). The case path reads them back from there.
 */
export function photoRequestsOf(state, d) {
  const f = facilityOf(state, d)
  return (f?.messages ?? []).filter((m) => m.about === d?.id).sort((a, b) => String(a.at).localeCompare(String(b.at)))
}

/* ------------------------------------------------------------------ timeline («مسار البلاغ», new) */

/**
 * Case path as data: [{ key, state, at?, by? }]. Dispute: delivered (the carrier claim) ✓ · opened ✓ · photos asked ✓
 * (each) · decision (current while open / done) · released (future / done). Return: opened ✓ · collecting (current) ·
 * refunded (future) — closed returns are all done.
 */
export function disputeTrail(state, d) {
  if (!d) return []
  if (isReturn(d)) {
    const closed = d.status === 'closed'
    return [
      { key: 'returnOpened', state: 'done', at: d.openedOn },
      { key: 'returnCollecting', state: closed ? 'done' : 'current' },
      { key: closed ? `returnClosed.${d.resolution ?? 'refund'}` : 'returnRefund', state: closed ? 'done' : 'future', at: d.closedOn ?? null },
    ]
  }
  const order = orderOf(state, d)
  const steps = []
  if (order?.at && d.claims?.length) steps.push({ key: 'delivered', state: 'done', at: order.at })
  steps.push({ key: 'opened', state: 'done', at: d.openedAt ?? d.openedOn })
  for (const p of photoRequestsOf(state, d)) steps.push({ key: 'photosAsked', state: 'done', at: p.at, by: p.by })
  if (d.status === 'open') {
    steps.push({ key: 'waiting', state: 'current', at: d.deadline })
    steps.push({ key: 'release', state: 'future' })
    return steps
  }
  const key = d.decision?.key ?? (d.resolution === 'rejected' ? 'reject' : d.resolution ?? 'closed')
  steps.push({ key: `decided.${key}`, state: 'done', at: d.decision?.at ?? d.closedOn, by: d.decision?.by ?? null })
  if (d.decision?.key === 'replace') steps.push({ key: 'releaseOn', state: 'future', at: d.decision.releaseOn })
  return steps
}

/* ------------------------------------------------------------------ store form */

const run = (fn) => (args) => {
  let out = null
  write((d) => {
    out = fn(d, args)
  })
  return out
}
export const resolveDispute = run(applyResolveDispute)
export const settleLapsedDisputes = run(applyLapsedDisputes)
