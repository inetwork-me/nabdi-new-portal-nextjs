// Provider requests (brief §6d; WAVE2_MAP §4 PR-0142, §5 PR-0143, §7 dialogs, §9 toasts).
// One request = one provider record (stage new · contract · rejected, then active). Its slice (seed/provider-requests.js)
// adds: area, facts, chips, applicant, documents [{ key, state verified|missing|returned|received, … }], template,
// contract, events (the Activity card) and reminders.
// Phases: docs (some document not verified) → ready (6 of 6 verified) → contract (sent, awaiting signature / stamp) →
// signed (ready to activate) → active. rejected at any point before active.
// Every change goes through write() (store actions at the bottom); the apply* mutators are pure on a draft (unit tests).
import { write, logEvent } from '@/lib/store/store'
import { DEMO_NOW } from '@/lib/clock'
import { DEMO_TODAY, addDays, parseISO } from '@/lib/dates'
import { currentUser } from './session'
import { can } from './roles'

export const DOC_KEYS = ['cr', 'moh', 'vat', 'address', 'iban', 'signatory']

/** Contract templates (A 19:13315 «مجمعات طبية · الإصدار 4» 10%, 20:7541 «صيدليات · الإصدار 3» 5%; the rest are new). */
export const TEMPLATES = {
  medicalComplexes: { rate: 0.1, item: 'bookings' },
  hospitals: { rate: 0.1, item: 'bookings' },
  centres: { rate: 0.1, item: 'bookings' },
  pharmacies: { rate: 0.05, item: 'pharmacy' },
  homeCare: { rate: 0.12, item: 'bookings' },
  labs: { rate: 0.08, item: 'bookings' },
}
export const TEMPLATE_KEYS = Object.keys(TEMPLATES)
const TYPE_TEMPLATE = {
  medicalComplex: 'medicalComplexes',
  clinic: 'medicalComplexes',
  dental: 'medicalComplexes',
  hospital: 'hospitals',
  eye: 'centres',
  physio: 'centres',
  pharmacy: 'pharmacies',
  homeCare: 'homeCare',
  lab: 'labs',
}
/** The payment gateway fee shown on the commission card (brief §6c: 2.5% + VAT). */
export const GATEWAY_FEE = 0.025
export const STARTS = ['activation', 'nextMonth']
export const TERMS = ['2y', '1y', '3y']
export const REJECT_REASONS = ['docsIncomplete', 'docsMismatch', 'licence', 'notCovered', 'other']
/** A rejected provider can apply again after this many days (brief §6d). */
export const REAPPLY_DAYS = 30

export const templateFor = (p) => p?.contract?.template ?? p?.template ?? TYPE_TEMPLATE[p?.type] ?? 'medicalComplexes'

/** «10» from 0.1 (percent as typed in the dialog). */
export const toPercent = (rate) => String(Math.round(rate * 1000) / 10)

/** Commission above the template's rate needs the finance manager (DESIGN_LOG flow 3). */
export function isAboveTemplate(templateKey, percent) {
  const rate = TEMPLATES[templateKey]?.rate ?? 0
  return Number(percent) * 10 > Math.round(rate * 1000)
}
/** Who may send a contract with that commission: provider.contract, and provider.commission when above the template. */
export function canSendContract(role, templateKey, percent) {
  if (!can(role, 'provider.contract')) return false
  return !isAboveTemplate(templateKey, percent) || can(role, 'provider.commission')
}

/** Document counts. in = received and not returned (the list's «4 من 6»). open = not verified yet. */
export function docSummary(p) {
  const docs = p?.documents ?? []
  const by = (s) => docs.filter((d) => d.state === s).map((d) => d.key)
  const missing = by('missing')
  const returned = by('returned')
  const pending = by('received')
  const verified = by('verified')
  return {
    total: docs.length || 6,
    verified: verified.length,
    in: verified.length + pending.length,
    missing,
    returned,
    pending,
    /** missing + returned: what the provider still has to send. */
    toSend: [...missing, ...returned],
    open: docs.filter((d) => d.state !== 'verified').map((d) => d.key),
    allVerified: docs.length > 0 && verified.length === docs.length,
  }
}

/** docs · ready · contract · signed · active · rejected · suspended. */
export function requestPhase(p) {
  if (!p) return null
  if (p.stage === 'rejected') return 'rejected'
  if (p.stage === 'active') return 'active'
  if (p.stage === 'suspended') return 'suspended'
  if (p.contract?.status === 'signed') return 'signed'
  if (p.stage === 'contract' || p.contract?.status === 'awaitingSignature' || p.contract?.status === 'awaitingStamp') return 'contract'
  return docSummary(p).allVerified ? 'ready' : 'docs'
}

/** Stepper: the current step index (0 Request · 1 Documents · 2 Contract · 3 Signature & stamp · 4 Activation; 5 = all done). */
const PHASE_STEP = { docs: 1, ready: 2, contract: 3, signed: 4, active: 5, suspended: 5 }
export function stepOf(p) {
  const phase = requestPhase(p)
  if (phase === 'rejected') return p.rejection?.step ?? 1
  return PHASE_STEP[phase] ?? 1
}

/** «أصدر العقد» turns on at 6 of 6 verified, before a contract exists. */
export const canIssueContract = (p) => ['docs', 'ready'].includes(requestPhase(p)) && docSummary(p).allVerified
/** Review actions (verify, return, remind, reject) are open until the provider is activated or rejected. */
export const isOpenRequest = (p) => ['docs', 'ready', 'contract', 'signed'].includes(requestPhase(p))
/** Documents can still change before the contract is issued. */
export const docsEditable = (p) => ['docs', 'ready'].includes(requestPhase(p))

/** Next contract number. Figma's first one is NB-CT-1448-0412 (A 20:7602), so numbering starts there. */
export function nextContractNo(providers = []) {
  let max = 411
  for (const p of providers) {
    const m = String(p?.contract?.no ?? '').match(/^NB-CT-1448-(\d+)$/)
    if (m) max = Math.max(max, Number(m[1]))
  }
  return `NB-CT-1448-${String(max + 1).padStart(4, '0')}`
}

/** First settlement after activation: the Sunday after the first full week (Thu 8 Rajab → Sun 18 Rajab 1448, A 25:11314). */
export function firstSettlementDate(todayIso = DEMO_TODAY) {
  const dow = parseISO(todayIso).getUTCDay() // 0 = Sunday
  const nextSunday = addDays(todayIso, 7 - dow) // pays the week we are in
  return addDays(nextSunday, 7) // pays the first full week after activation
}

// ---------- mutators (on a draft document) ----------

const find = (draft, id) => draft.data.providers?.find((p) => p.id === id) ?? null
const actor = (draft) => {
  const u = currentUser(draft)
  return u ? { id: u.id, name: u.name } : null
}

/** Keep the list fields (status, docs «4 من 6») in step with the documents. */
export function syncStatus(p) {
  const s = docSummary(p)
  p.docs = { done: s.in, total: s.total, missing: s.toSend }
  const phase = requestPhase(p)
  if (phase === 'docs' || phase === 'ready') p.status = s.toSend.length ? 'missingDocs' : s.pending.length ? 'inReview' : 'readyForContract'
  else if (phase === 'contract') p.status = p.contract.status
  else if (phase === 'signed') p.status = 'readyToActivate'
  return p
}

function addEvent(draft, p, type, extra = {}) {
  p.events ??= []
  p.events.push({ type, at: DEMO_NOW, by: actor(draft)?.name ?? null, ...extra })
}

export function applyVerify(draft, id, key) {
  const p = find(draft, id)
  const doc = p?.documents?.find((d) => d.key === key)
  if (!p || !doc || !docsEditable(p) || doc.state === 'missing') return false
  if (doc.state === 'verified') return true
  doc.state = 'verified'
  doc.note = null
  addEvent(draft, p, 'docVerified', { doc: key })
  if (docSummary(p).allVerified) addEvent(draft, p, 'docsComplete')
  syncStatus(p)
  logEvent(draft, { type: 'providerDocVerified', providerId: id, doc: key })
  return true
}

export function applyReturn(draft, id, key, note) {
  const p = find(draft, id)
  const doc = p?.documents?.find((d) => d.key === key)
  if (!p || !doc || !docsEditable(p) || doc.state === 'missing' || !String(note ?? '').trim()) return false
  doc.state = 'returned'
  doc.note = String(note).trim()
  doc.returnedOn = DEMO_TODAY
  p.events = (p.events ?? []).filter((e) => e.type !== 'docsComplete')
  addEvent(draft, p, 'docReturned', { doc: key })
  syncStatus(p)
  // Mocked send (brief §6g: providers get email + SMS): logged, the toast follows in the page.
  logEvent(draft, { type: 'providerDocReturned', providerId: id, doc: key, note: doc.note, channels: ['email', 'sms'], to: p.applicant?.email })
  return true
}

/** kind 'docs' (missing documents, to the applicant) | 'contract' (to the signatory). channels: ['whatsapp', 'email'?]. */
export function applyReminder(draft, id, { kind = 'docs', channels = ['whatsapp'], text = '' } = {}) {
  const p = find(draft, id)
  if (!p || !isOpenRequest(p) || !channels.length || !String(text).trim()) return false
  p.reminders ??= []
  p.reminders.push({ at: DEMO_NOW, kind, channels: [...channels], by: actor(draft)?.name ?? null })
  logEvent(draft, { type: 'providerReminder', providerId: id, kind, channels: [...channels], text: String(text).trim() })
  return true
}

/**
 * terms: { template, percent ('5'), starts, term, signatory, email, nafath, stamped }. Returns the contract number, or
 * false when the gate is shut (documents not 6 of 6 verified).
 */
export function applyIssueContract(draft, id, terms) {
  const p = find(draft, id)
  if (!p || !canIssueContract(p)) return false
  const percent = Number(terms.percent)
  if (!(percent > 0 && percent <= 100) || !String(terms.signatory ?? '').trim() || !(terms.nafath || terms.stamped)) return false
  const template = TEMPLATES[terms.template] ? terms.template : templateFor(p)
  const no = nextContractNo(draft.data.providers)
  p.commission = Math.round(percent * 10) / 1000
  p.contract = {
    no,
    template,
    commission: p.commission,
    aboveTemplate: isAboveTemplate(template, percent),
    starts: STARTS.includes(terms.starts) ? terms.starts : 'activation',
    term: TERMS.includes(terms.term) ? terms.term : '2y',
    signatory: terms.signatoryName ?? { ar: terms.signatory.trim(), en: terms.signatory.trim() },
    email: String(terms.email ?? '').trim(),
    nafath: Boolean(terms.nafath),
    stamped: Boolean(terms.stamped),
    status: 'awaitingSignature',
    sentOn: DEMO_TODAY,
    sentAt: DEMO_NOW,
    sentBy: actor(draft)?.name ?? null,
    issuedInDemo: true, // keeps the request in the Providers badge until activation (counts.js inProviderReview)
  }
  p.stage = 'contract'
  addEvent(draft, p, 'contractIssued')
  syncStatus(p)
  logEvent(draft, { type: 'providerContractSent', providerId: id, contract: no, channels: ['email', 'whatsapp'], to: p.contract.email })
  return no
}

export function applyApproveSignature(draft, id) {
  const p = find(draft, id)
  if (!p || requestPhase(p) !== 'contract') return false
  p.contract.signedAt ??= DEMO_NOW
  if (p.contract.stamped) p.contract.stampedAt = DEMO_NOW
  p.contract.status = 'signed'
  p.contract.approvedBy = actor(draft)?.name ?? null
  addEvent(draft, p, 'signed', { by: null })
  syncStatus(p)
  logEvent(draft, { type: 'providerSignatureApproved', providerId: id, contract: p.contract.no })
  return true
}

/** Activation: stage active, «مفعّل اليوم», active since today; the Providers badge (stage new) is computed. */
export function applyActivate(draft, id) {
  const p = find(draft, id)
  if (!p || requestPhase(p) !== 'signed') return false
  p.stage = 'active'
  p.status = 'activatedToday'
  p.activeSince = DEMO_TODAY
  p.contract.status = 'active'
  p.contract.startsOn = DEMO_TODAY
  p.firstSettlement = firstSettlementDate(DEMO_TODAY)
  p.docs = { ...(p.docs ?? {}), done: 6, total: 6, missing: [] }
  addEvent(draft, p, 'activated')
  logEvent(draft, { type: 'providerActivated', providerId: id })
  return true
}

/** reason: a REJECT_REASONS key. The provider hears by email + SMS and can apply again after 30 days. */
export function applyReject(draft, id, { reason, note } = {}) {
  const p = find(draft, id)
  if (!p || !isOpenRequest(p) || !REJECT_REASONS.includes(reason) || !String(note ?? '').trim()) return false
  p.rejection = {
    reason,
    note: String(note).trim(),
    at: DEMO_NOW,
    by: actor(draft)?.name ?? null,
    step: stepOf(p),
    reapplyFrom: addDays(DEMO_TODAY, REAPPLY_DAYS),
  }
  p.stage = 'rejected'
  p.status = 'rejected'
  addEvent(draft, p, 'rejected')
  logEvent(draft, { type: 'providerRejected', providerId: id, reason, channels: ['email', 'sms'] })
  return true
}

// ---------- store actions (the page calls these) ----------

const run = (fn) => {
  let out = false
  write((d) => {
    out = fn(d)
  })
  return out
}
export const verifyDocument = (id, key) => run((d) => applyVerify(d, id, key))
export const returnDocument = (id, key, note) => run((d) => applyReturn(d, id, key, note))
export const sendReminder = (id, opts) => run((d) => applyReminder(d, id, opts))
export const issueContract = (id, terms) => run((d) => applyIssueContract(d, id, terms))
export const approveSignature = (id) => run((d) => applyApproveSignature(d, id))
export const activateProvider = (id) => run((d) => applyActivate(d, id))
export const rejectRequest = (id, opts) => run((d) => applyReject(d, id, opts))
