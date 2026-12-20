// Settlement run (Wave 5; B 1019:2719 run frames, 1020:5448 Wafeq failed, dialogs 10.1–10.5 / 10.12, toasts 11.1–11.5 /
// 11.10; WAVE5_MAP §6, §7, §8, §9.1, §17 #8 #9 #10). Brief §6c: the numbers must tie; only the finance manager approves
// and transfers. The read model (weekTotals, linesOf, journal…) is ./finance.js; this file only holds the run actions.
//
// Order (each step gated on the previous):
//   exceptions → startRun          «جهّز التسوية»: exceptions reviewed (actor = current admin) → step wafeq
//   wafeq      → postWafeq         10.1 → 10.2 progress → 11.1. `fail: true` (the page passes it for ?fail=wafeq) makes the
//                                  first attempt fail (9.1, nothing posted); the retry posts. Posting freezes the totals in
//                                  run.snapshot, ST-1448-28 status → running, and creates the next open week (ST-1448-29,
//                                  11–17 Rajab, transfer 18 Rajab) so later refunds / charges go there.
//   bankFile   → exportBankFile    10.3 → NB-BF-1448-<week> (SARIE bulk) → 11.2
//   statements → sendStatements    10.4 → 11.3 (provider portal + email by default; never one channel alone)
//   approve    → sendForApproval   finance / super: alerts the finance manager (My alerts) → 11.4
//              → approveTransfer   10.5, finance manager only → status transferred, TRF-1448-<week>-0091 → 11.5 + audit
// sendStatement (10.12 → 11.10) sends one provider's statement at any time before the transfer.
//
// The demo clock never moves (Thu 8 Rajab 4:30 pm); run events carry the drawn run-day stamps instead: the run day is the
// transfer day (Sun 11 Rajab) at 6:42 (JV), 7:05 (bank file), 7:10 (statements), 10:05 (transfer).
// Role guards live here (the page also disables the buttons): prepare = roles.js 'settlement.prepare' (super · finance ·
// finance manager), approve = 'settlement.approve' (finance manager only). The auditor acts on nothing.
// Every action has a draft form (apply…(draft, args), unit-tested) and a store form (…(args) → write()).
import { write, logEvent } from '@/lib/store/store'
import { DEMO_NOW } from '@/lib/clock'
import { addDays } from '@/lib/dates'
import { formatAmount } from '@/lib/money'
import { addAudit, nextId } from './audit'
import { adminForRole, currentUser } from './session'
import { can } from './roles'
import { isShe } from './providers'
import { CHARGE_KINDS, RUN_STEPS, freezeLines, isFrozen, isPaid, linesOf, openSettlementOf, runStatus, settlementById, settlementHref, statementHref, weekTotals } from './finance'

export { RUN_STEPS }

const tx = (ar, en) => ({ ar, en })
/** Statement channels (10.4 / 10.12 draw portal ✓ · email ✓ · WhatsApp ☐; SMS added: providers get portal + email + SMS). */
export const STATEMENT_CHANNELS = ['portal', 'email', 'sms', 'whatsapp']
export const DEFAULT_STATEMENT_CHANNELS = ['portal', 'email']
/** A statement never goes by one channel alone. */
export const MIN_STATEMENT_CHANNELS = 2
/** Bank file formats (10.3 draws «تحويلات جماعية (SARIE)» only). */
export const BANK_FORMATS = ['sarie']

/** Drawn run-day times (Riyadh). */
export const RUN_TIMES = { exceptions: '06:30', wafeq: '06:42', bankFile: '07:05', statements: '07:10', sentForApproval: '07:15', transferred: '10:05' }

/** The run day = the transfer day; «2026-12-20T06:42:00+03:00». */
export const runStamp = (st, key) => `${st.transferOn}T${RUN_TIMES[key] ?? '12:00'}:00+03:00`

/** «ST-1448-28» → '28' (the week number used by NB-BF- / TRF- ids). */
export const weekNo = (id) => String(id ?? '').split('-').at(-1)
export const bankFileId = (st) => `NB-BF-1448-${weekNo(st.id)}`
export const bankFileName = (st) => `${bankFileId(st)}.xml`
export const bankRefOf = (st) => `TRF-1448-${weekNo(st.id)}-0091`
/** «ST-1448-28» → «ST-1448-29». */
export function nextSettlementId(id) {
  const parts = String(id).split('-')
  const n = Number(parts.at(-1)) + 1
  return [...parts.slice(0, -1), String(n).padStart(parts.at(-1).length, '0')].join('-')
}

/** A fresh run record (seed shape). */
export const emptyRun = () => ({ step: 'exceptions', startedAt: null, failedAt: null, events: [], statementsSentAt: null, sentForApprovalAt: null, transferredAt: null, approvedBy: null, snapshot: null })

/* ------------------------------------------------------------------ reads */

export const runOf = (st) => st?.run ?? null
/** Current step key ('transferred' for a transferred week, also past ones without a run). */
export function stepOf(st) {
  if (!st) return null
  if (st.status === 'transferred') return 'transferred'
  return st.run?.step ?? 'exceptions'
}
/** 0-based index for the stepper (5 = all done). */
export const stepIndex = (st) => Math.max(0, RUN_STEPS.indexOf(stepOf(st)))
/** Wafeq posting failed and wasn't retried yet (9.1). */
export const isFailed = (st) => stepOf(st) === 'wafeq' && Boolean(st?.run?.failedAt)
/** A week with a run (ST-1448-28 and the weeks created after it) vs a past, stored week (ST-27…24). */
export const hasRun = (st) => Boolean(st?.run)
export const eventOf = (st, key) => (st?.run?.events ?? st?.events ?? []).find((e) => e.key === key) ?? null

/** Header status: running (steps 1–4) · waiting (step 5) · transferred · notPosted (Wafeq failed). finance.js runStatus
 * without its 'open' (a week with a run page reads «running» before it starts). */
export function headerStatus(st) {
  const k = runStatus(st)
  return k === 'open' ? 'running' : k
}

export const canPrepare = (role) => can(role, 'settlement.prepare')
export const canApprove = (role) => can(role, 'settlement.approve')

/**
 * Why `role` can't do `action` on this run now → a deny key the page turns into copy, or null when it can.
 * action: startRun | postWafeq | exportBankFile | sendStatements | sendForApproval | approveTransfer | downloadBankFile.
 * Keys: 'auditor' (read-only) · 'role' (prepare roles only) · 'manager' («يعتمدها المدير المالي») · 'order' (an earlier
 * step isn't done) · 'bankFileFirst' · 'statementsFirst' · 'sent' (already sent for approval) · 'done'.
 */
export function denyOf(role, st, action) {
  if (!st) return 'done'
  const step = stepOf(st)
  if (role === 'auditor') return 'auditor'
  const need = { startRun: 'exceptions', postWafeq: 'wafeq', exportBankFile: 'bankFile', sendStatements: 'statements', sendForApproval: 'approve', approveTransfer: 'approve' }[action]
  if (action === 'approveTransfer') {
    if (!canApprove(role)) return 'manager'
    if (step === 'transferred') return 'done'
    if (step === 'bankFile') return 'bankFileFirst'
    if (step === 'statements' || (step === 'approve' && !st.run?.statementsSentAt)) return 'statementsFirst'
    return step === 'approve' ? null : 'order'
  }
  if (action === 'downloadBankFile') return canPrepare(role) || canApprove(role) ? (st.bankFile ? null : 'bankFileFirst') : 'role'
  if (!canPrepare(role)) return 'role'
  if (action === 'sendForApproval') {
    if (step === 'bankFile') return 'bankFileFirst'
    if (step === 'statements') return 'statementsFirst'
    if (step !== 'approve') return step === 'transferred' ? 'done' : 'order'
    return st.run?.sentForApprovalAt ? 'sent' : null
  }
  if (action === 'sendStatements' && step === 'bankFile') return 'bankFileFirst'
  if (step === need) return null
  return RUN_STEPS.indexOf(step) > RUN_STEPS.indexOf(need) ? 'done' : 'order'
}

/** Paid lines of the run (transfer list) from the frozen snapshot's moment: lines not held and not negative. */
export const paidLines = (state, st) => linesOf(state, st).filter(isPaid)

/* ------------------------------------------------------------------ helpers */

const sarText = (h) => tx(`${formatAmount(h, { decimals: 'auto' })} ر.س`, `SAR ${formatAmount(h, { decimals: 'auto' })}`)
const pushEvent = (st, ev) => {
  st.run.events = [...(st.run.events ?? []).filter((e) => e.key !== ev.key), ev]
}
const guard = (draft, stId, action) => {
  const st = settlementById(draft, stId)
  const who = currentUser(draft)
  if (!st || !who || !st.run) return null
  if (denyOf(who.role, st, action)) return null
  return { st, who }
}

/** The next open week after `st` (ST-1448-29 after 28): 7 days later, empty lines, same run shape. Returns it. */
export function ensureNextWeek(draft, st) {
  const id = nextSettlementId(st.id)
  const have = settlementById(draft, id)
  if (have) return have
  const weekStart = addDays(st.weekStart, 7)
  const weekEnd = addDays(st.weekEnd, 7)
  const next = {
    id,
    status: 'open',
    weekStart,
    weekEnd,
    closesAt: `${weekEnd}T23:59:00+03:00`,
    transferOn: addDays(st.transferOn, 7),
    providers: 0,
    transferProviders: 0,
    // Stored parts so the read model's no-lines branch reads zeros until lines arrive.
    payments: 0,
    commission: 0,
    fees: 0,
    refunds: 0,
    net: 0,
    wafeqEntry: null,
    wafeqCompany: st.wafeqCompany ?? null,
    bankAccount: st.bankAccount ?? null,
    bankFile: null,
    bankRef: null,
    run: emptyRun(),
    lines: [],
    exceptions: [],
  }
  draft.data.settlements.unshift(next)
  ensureChargeLines(draft, next)
  return next
}

/* ------------------------------------------------------------------ settlement charges (off-Nabdi, Rules builder) */

/** Pending / applied charges (data.settlementCharges: SC-xxxx) that come off a provider in a settlement. */
export const chargesOf = (state, stId, providerId) =>
  (state.data.settlementCharges ?? []).filter((c) => c.settlementId === stId && (providerId == null || c.providerId === providerId) && (c.status === 'pending' || c.status === 'applied'))

/**
 * Every provider with a pending charge for `st` gets a line (payments 0 until its week's payments arrive), so the charge
 * shows on that week's run and statement. Idempotent; the Rules action can call it after it adds a charge to a week that
 * already exists. The amounts themselves are read by finance.js lineOf (amount → commission, vat → commission VAT).
 */
export function ensureChargeLines(draft, st) {
  if (!st || st.run?.snapshot || st.status === 'transferred') return []
  st.lines ??= []
  const added = []
  for (const c of chargesOf(draft, st.id)) {
    if (c.status !== 'pending' || st.lines.some((l) => l.providerId === c.providerId)) continue
    const p = (draft.data.providers ?? []).find((x) => x.id === c.providerId)
    const line = { providerId: c.providerId, providerName: c.lineName ?? c.providerName ?? p?.name ?? null, rate: p?.commission ?? 0.1, payments: 0, status: 'ready', note: null }
    st.lines.push(line)
    added.push(line)
  }
  st.providers = st.lines.length
  return added
}

/** On a week's freeze its pending charges become applied (appliedIn = that week). → the ids. */
function applyCharges(draft, st) {
  const ids = []
  for (const c of draft.data.settlementCharges ?? []) {
    if (c.settlementId !== st.id || c.status !== 'pending') continue
    c.status = 'applied'
    c.appliedIn = st.id
    c.appliedAt = st.run?.postedAt ?? null
    ids.push(c.id)
  }
  return ids
}

/* ------------------------------------------------------------------ refunds given back after a freeze */

/**
 * A refund that came off a frozen week (posted or transferred) is given back (declined, or no longer the provider's
 * fault): the frozen week stays as posted, and the provider gets a credit on the next open week instead — a
 * data.settlementCharges record { kind 'refundRelease', amount −refund, vat 0, total −refund, settlementId <open week>,
 * providerId, raisedIn <frozen week>, source { type 'refund', id } }; finance.js reads it as parts.adjustments (+net).
 * The provider gets a line in the open week (ensureChargeLines). → the credit, or null when the refund's week isn't
 * frozen (then the caller releases it in its own week, as before).
 */
export function applyRefundRelease(draft, r, { by = null, at = DEMO_NOW } = {}) {
  const st = r?.settlementId ? settlementById(draft, r.settlementId) : null
  if (!st || !isFrozen(st) || !r.providerId) return null
  const open = openSettlementOf(draft) ?? ensureNextWeek(draft, st)
  if (!open || open.id === st.id) return null
  draft.data.settlementCharges ??= []
  const frozenLine = (st.lines ?? []).find((l) => l.providerId === r.providerId)
  const credit = {
    id: nextId('SC', draft.data.settlementCharges, { width: 4 }),
    kind: CHARGE_KINDS.refundRelease,
    status: 'pending',
    providerId: r.providerId,
    providerName: r.providerName ?? null,
    lineName: frozenLine?.providerName ?? null,
    settlementId: open.id,
    raisedIn: st.id,
    source: { type: 'refund', id: r.id },
    amount: -r.amount,
    vat: 0,
    total: -r.amount,
    reason: tx(`رجّعنا استرداد ${r.id}`, `Refund ${r.id} given back`),
    createdAt: at,
    createdBy: by,
  }
  draft.data.settlementCharges.push(credit)
  ensureChargeLines(draft, open)
  logEvent(draft, { type: 'refundReleaseCredit', refundId: r.id, chargeId: credit.id, settlementId: open.id, frozenIn: st.id, amount: r.amount })
  return credit
}

/** The pending credit a refund got on an open week (applyRefundRelease), or null. */
export const pendingRelease = (state, refundId) =>
  (state.data.settlementCharges ?? []).find((c) => c.kind === CHARGE_KINDS.refundRelease && c.status === 'pending' && c.source?.id === refundId) ?? null

/** Undo a pending credit (the provider is at fault again): it's cancelled; the frozen week's deduction stands. → it or null. */
export function cancelRefundRelease(draft, refundId) {
  const c = pendingRelease(draft, refundId)
  if (!c) return null
  c.status = 'cancelled'
  c.cancelledAt = DEMO_NOW
  return c
}

/* ------------------------------------------------------------------ step 1 · exceptions */

/** «جهّز التسوية»: the exceptions are reviewed; held / carried lines stay as the seed marks them. → { step } or null. */
export function applyStartRun(draft, { settlementId }) {
  const g = guard(draft, settlementId, 'startRun')
  if (!g) return null
  const { st, who } = g
  const lines = linesOf(draft, st)
  st.run.startedAt = runStamp(st, 'exceptions')
  st.run.step = 'wafeq'
  pushEvent(st, { key: 'closed', at: st.closesAt ?? `${st.weekEnd}T23:59:00+03:00`, auto: true })
  pushEvent(st, { key: 'exceptions', at: runStamp(st, 'exceptions'), by: who.id, held: lines.filter((l) => l.status === 'onHold').length, carried: lines.filter((l) => l.net < 0).length })
  logEvent(draft, { type: 'settlementStart', settlementId: st.id })
  return { step: st.run.step }
}

/* ------------------------------------------------------------------ step 2 · Wafeq */

/**
 * Post the 6-line entry to Wafeq (10.1 → 10.2). fail: the ?fail=wafeq demo flag — the first attempt fails (nothing
 * posted, run.failedAt set, 9.1); a retry posts. entryDate: ISO (10.1's Date Field; default the transfer day).
 * → { ok: true, entry, snapshot, next } | { ok: false, failed: true } | null (not allowed / wrong step).
 */
export function applyPostWafeq(draft, { settlementId, fail = false, entryDate } = {}) {
  const g = guard(draft, settlementId, 'postWafeq')
  if (!g) return null
  const { st, who } = g
  if (fail && !st.run.failedAt) {
    st.run.failedAt = runStamp(st, 'wafeq')
    st.run.failures = (st.run.failures ?? 0) + 1
    logEvent(draft, { type: 'wafeqFailed', settlementId: st.id })
    return { ok: false, failed: true }
  }
  ensureChargeLines(draft, st)
  // Freeze the totals and every line as posted: later refund changes go to the next open week (M1).
  const snapshot = { ...weekTotals(draft, st), lines: freezeLines(draft, st) }
  st.run.snapshot = snapshot
  st.run.postedAt = runStamp(st, 'wafeq')
  st.run.postedBy = who.id
  st.run.entryDate = entryDate ?? st.transferOn
  st.run.retried = Boolean(st.run.failedAt)
  st.run.failedAt = null
  st.run.step = 'bankFile'
  st.status = 'running'
  st.transferProviders = snapshot.paidProviders
  pushEvent(st, { key: 'wafeq', at: st.run.postedAt, by: who.id, entry: st.wafeqEntry, lines: 6 })
  const charges = applyCharges(draft, st)
  const next = ensureNextWeek(draft, st)
  logEvent(draft, { type: 'wafeqPosted', settlementId: st.id, entry: st.wafeqEntry, debit: snapshot.payments, nextSettlementId: next.id, charges })
  return { ok: true, entry: st.wafeqEntry, snapshot, next, charges }
}

/* ------------------------------------------------------------------ step 3 · bank file */

/** Export the bank file (10.3) → NB-BF-1448-<week>. Audit entry (a money file leaves the portal). → { file, name, count, amount } or null. */
export function applyExportBankFile(draft, { settlementId, format = 'sarie' } = {}) {
  const g = guard(draft, settlementId, 'exportBankFile')
  if (!g || !BANK_FORMATS.includes(format)) return null
  const { st, who } = g
  const totals = weekTotals(draft, st)
  const file = bankFileId(st)
  st.bankFile = file
  st.run.bankFormat = format
  st.run.bankFileAt = runStamp(st, 'bankFile')
  st.run.step = 'statements'
  pushEvent(st, { key: 'bankFile', at: st.run.bankFileAt, by: who.id, file, count: totals.paidProviders, amount: totals.transfer })
  const audit = addAudit(draft, {
    area: 'settlements',
    section: 'finance',
    kind: 'export',
    action: 'settlement.bankFile',
    at: st.run.bankFileAt,
    change: tx(`صدّر ملف البنك لتسوية ${st.id}`, `Exported the bank file for settlement ${st.id}`),
    target: { type: 'settlement', id: st.id, name: tx(st.id, st.id) },
    before: null,
    after: tx(`${bankFileName(st)} · ${totals.paidProviders} تحويل`, `${bankFileName(st)} · ${totals.paidProviders} transfers`),
    appliesTo: tx(`تسوية ${st.id}`, `Settlement ${st.id}`),
    file: bankFileName(st),
    href: settlementHref(st.id),
  })
  logEvent(draft, { type: 'bankFileExport', settlementId: st.id, file, format, count: totals.paidProviders, amount: totals.transfer, auditId: audit.id })
  return { file, name: bankFileName(st), count: totals.paidProviders, amount: totals.transfer, auditId: audit.id }
}

/* ------------------------------------------------------------------ step 4 · statements */

/** Channels check: known keys, at least two (never one channel alone). → 'channels' | null. */
export function channelsError(channels) {
  const keys = [...new Set((channels ?? []).filter((c) => STATEMENT_CHANNELS.includes(c)))]
  return keys.length >= MIN_STATEMENT_CHANNELS ? null : 'channels'
}
const cleanChannels = (channels) => STATEMENT_CHANNELS.filter((c) => (channels ?? []).includes(c))

/** Send every provider its statement (10.4). → { count, channels } or null. */
export function applySendStatements(draft, { settlementId, channels = DEFAULT_STATEMENT_CHANNELS } = {}) {
  const g = guard(draft, settlementId, 'sendStatements')
  if (!g || channelsError(channels)) return null
  const { st, who } = g
  const ch = cleanChannels(channels)
  const count = st.lines?.length ?? 0
  st.run.statementsSentAt = runStamp(st, 'statements')
  st.run.statementsChannels = ch
  st.run.step = 'approve'
  pushEvent(st, { key: 'statements', at: st.run.statementsSentAt, by: who.id, count, channels: ch })
  logEvent(draft, { type: 'statementsSent', settlementId: st.id, count, channels: ch })
  return { count, channels: ch }
}

/* ------------------------------------------------------------------ step 5 · approval */

/** The finance manager who approves (Hind AD-05). */
export const approverOf = (state) => adminForRole(state.data.admins ?? [], 'financeManager')

/** Finance / super send the run for approval: a My alerts item for the finance manager (11.4). → { alertId, to } or null. */
export function applySendForApproval(draft, { settlementId }) {
  const g = guard(draft, settlementId, 'sendForApproval')
  if (!g) return null
  const { st, who } = g
  const manager = approverOf(draft)
  const totals = weekTotals(draft, st)
  st.run.sentForApprovalAt = runStamp(st, 'sentForApproval')
  st.run.sentForApprovalBy = who.id
  pushEvent(st, { key: 'sentForApproval', at: st.run.sentForApprovalAt, by: who.id, to: manager?.id ?? null })
  draft.data.alerts ??= []
  const alertId = nextId('AL', draft.data.alerts)
  const amount = sarText(totals.transfer)
  const verb = isShe(who.id) ? 'أرسلت' : 'أرسل'
  // My alerts has no per-admin list yet: `to` names the admin it is for (the finance manager).
  draft.data.alerts.unshift({
    id: alertId,
    source: 'finance',
    to: manager?.id ?? null,
    text: tx(`${who.name.ar} ${verb} تسوية ${st.id} للاعتماد · ${amount.ar}`, `${who.name.en} sent settlement ${st.id} for approval · ${amount.en}`),
    at: DEMO_NOW,
    read: false,
    needsAction: true,
    action: tx('افتح التسوية', 'Open settlement'),
    href: settlementHref(st.id),
    settlementId: st.id,
  })
  logEvent(draft, { type: 'settlementSentForApproval', settlementId: st.id, to: manager?.id ?? null, alertId })
  return { alertId, to: manager?.id ?? null }
}

/**
 * Approve & transfer (10.5), finance manager only (finance, super and the auditor are refused here too). → status
 * transferred, bank ref, audit entry (area settlements), the sender told (My alerts). → { bankRef, amount, count, auditId } or null.
 */
export function applyApproveTransfer(draft, { settlementId }) {
  const g = guard(draft, settlementId, 'approveTransfer')
  if (!g) return null
  const { st, who } = g
  const totals = weekTotals(draft, st)
  const at = runStamp(st, 'transferred')
  // The finance manager ran the steps herself (nothing sent for approval): her approval is the hand-off too.
  if (!st.run.sentForApprovalAt) {
    st.run.sentForApprovalAt = at
    st.run.sentForApprovalBy = who.id
    st.run.selfApproved = true
  }
  st.status = 'transferred'
  st.bankRef = bankRefOf(st)
  st.transferredAt = at
  st.approvedBy = who.id
  st.reachedOn = addDays(st.transferOn, 1)
  st.run.transferredAt = at
  st.run.approvedBy = who.id
  st.run.step = 'transferred'
  pushEvent(st, { key: 'transferred', at, by: who.id, bankRef: st.bankRef, amount: totals.transfer, count: totals.paidProviders })
  const amount = sarText(totals.transfer)
  const verb = isShe(who.id) ? 'اعتمدتها' : 'اعتمدها'
  const audit = addAudit(draft, {
    area: 'settlements',
    section: 'finance',
    kind: 'status',
    action: 'settlement.transfer',
    at,
    change: tx(`اعتماد وتحويل ${amount.ar} لـ ${totals.paidProviders} مزود · ${st.id}`, `Approved and transferred ${amount.en} to ${totals.paidProviders} providers · ${st.id}`),
    target: { type: 'settlement', id: st.id, name: tx(st.id, st.id) },
    before: tx('بانتظار الاعتماد', 'Waiting for approval'),
    after: tx('حوّلناها', 'Transferred'),
    appliesTo: tx(`${totals.paidProviders} مزود · مرجع البنك ${st.bankRef}`, `${totals.paidProviders} providers · bank ref ${st.bankRef}`),
    bankRef: st.bankRef,
    amount: totals.transfer,
    href: settlementHref(st.id),
    timeline: [
      { text: tx(`${verb} ${who.name.ar}`, `Approved by ${who.name.en}`), at },
      { text: tx('يوصل للمزودين خلال يوم عمل', 'Reaches providers within 1 working day'), at },
    ],
  })
  st.auditId = audit.id
  const sender = st.run.sentForApprovalBy ? (draft.data.admins ?? []).find((a) => a.id === st.run.sentForApprovalBy) : null
  if (sender && sender.id !== who.id) {
    draft.data.alerts ??= []
    draft.data.alerts.unshift({
      id: nextId('AL', draft.data.alerts),
      source: 'finance',
      to: sender.id,
      text: tx(`${who.name.ar} ${verb} وحوّلنا تسوية ${st.id} · ${amount.ar}`, `${who.name.en} approved settlement ${st.id} and we transferred ${amount.en}`),
      at: DEMO_NOW,
      read: false,
      needsAction: false,
      action: tx('افتح التسوية', 'Open settlement'),
      href: settlementHref(st.id),
      settlementId: st.id,
    })
  }
  logEvent(draft, { type: 'settlementTransfer', settlementId: st.id, bankRef: st.bankRef, amount: totals.transfer, count: totals.paidProviders, auditId: audit.id, selfApproved: Boolean(st.run.selfApproved) })
  return { bankRef: st.bankRef, amount: totals.transfer, count: totals.paidProviders, auditId: audit.id }
}

/* ------------------------------------------------------------------ one statement */

/** Statement sends of a provider in a settlement, newest first. */
export const statementSends = (st, providerId) => (st?.statementSends ?? []).filter((s) => s.providerId === providerId)

/** Send one provider's statement (10.12 → 11.10). Prepare roles; any time before the transfer. → { channels } or null. */
export function applySendStatement(draft, { settlementId, providerId, channels = DEFAULT_STATEMENT_CHANNELS } = {}) {
  const st = settlementById(draft, settlementId)
  const who = currentUser(draft)
  if (!st || !who || !canPrepare(who.role) || st.status === 'transferred' || channelsError(channels)) return null
  const line = (st.lines ?? []).find((l) => l.providerId === providerId)
  if (!line) return null
  const ch = cleanChannels(channels)
  st.statementSends = [{ providerId, channels: ch, at: DEMO_NOW, by: who.id, draft: !st.run?.snapshot }, ...(st.statementSends ?? [])]
  logEvent(draft, { type: 'statementSent', settlementId: st.id, providerId, channels: ch })
  return { channels: ch }
}

/**
 * An export of the run / a statement (.xlsx / .pdf / bank file .xml): log + audit entry, area settlements. No patient
 * details are ever in these files (refund ids only). kind: 'report' | 'statement' | 'statementPdf' | 'bankFile'.
 */
export function applyExportLog(draft, { settlementId, providerId = null, file, kind = 'report', rows = null }) {
  const who = currentUser(draft)
  const st = settlementById(draft, settlementId)
  if (!who || !st) return null
  const allowed = kind === 'bankFile' ? canPrepare(who.role) || canApprove(who.role) : can(who.role, 'report.export')
  if (!allowed) return null
  logEvent(draft, { type: 'settlementExport', settlementId: st.id, providerId, file, kind, rows })
  return addAudit(draft, {
    area: 'settlements',
    section: 'finance',
    kind: 'export',
    action: `settlement.export.${kind}`,
    change: providerId ? tx(`صدّر كشف ${providerId} في ${st.id}`, `Exported statement ${providerId} in ${st.id}`) : tx(`صدّر ملف تسوية ${st.id}`, `Exported the ${st.id} settlement file`),
    target: { type: 'file', id: file, name: tx(file, file) },
    before: null,
    after: tx(file, file),
    appliesTo: tx(`تسوية ${st.id}`, `Settlement ${st.id}`),
    file,
    rows,
    href: providerId ? statementHref(st.id, providerId) : settlementHref(st.id),
  })
}

/* ------------------------------------------------------------------ store form */

const run = (fn) => (args) => {
  let out = null
  write((d) => {
    out = fn(d, args)
  })
  return out
}
export const startRun = run(applyStartRun)
export const postWafeq = run(applyPostWafeq)
export const exportBankFile = run(applyExportBankFile)
export const sendStatements = run(applySendStatements)
export const sendForApproval = run(applySendForApproval)
export const approveTransfer = run(applyApproveTransfer)
export const sendStatement = run(applySendStatement)
export const logSettlementExport = run(applyExportLog)
