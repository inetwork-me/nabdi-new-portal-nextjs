// Charities module (Wave 3): list tabs, filters, stats, the approved-charity profile model, the settings schedule
// (charity commission switch · hold in Nabdi switch · case limit) and the charity actions (settings change, suspend,
// reactivate, invite, message, export). Brief §6a–§6d, §6g; WAVE3_MAP §3, §5, §9–§11.
// Pure helpers take the store document; every action has a draft form (apply…(draft, args), unit-tested) and a store
// form (…(args) → write()), so the change, its audit entry and its alert are saved together and survive a reload.
// Shared with the request builder (keep these exports stable): CHARITY_TABS, TAB_STAGES, tabOf, CHARITY_STATUS_TONE,
// charityById, charityHref, charityStats, filterCharities, CHARITY_CHANNELS, isMessageValid, messageCharity.
import { write, logEvent } from '@/lib/store/store'
import { DEMO_NOW } from '@/lib/clock'
import { DEMO_TODAY } from '@/lib/dates'
import { formatAmount } from '@/lib/money'
import { AGGREGATES, SEED } from '@/data/seed'
import { addAudit, nextId } from './audit'
import { currentUser } from './session'
import { recordHref } from './record-href'
import { isShe, joinChannels } from './providers'
import { CHARITY_COMMISSION_RATE } from './charity-requests'

export { joinChannels }

/* ------------------------------------------------------------------ tabs, stages, tones */

export const CHARITY_TABS = ['new', 'approved', 'rejected']
/** List tab → charity stages (WAVE1_SCHEMA): the third tab holds rejected requests and suspended charities. */
export const TAB_STAGES = { new: ['new'], approved: ['approved'], rejected: ['rejected', 'suspended'] }
export const tabOf = (c) => Object.keys(TAB_STAGES).find((k) => TAB_STAGES[k].includes(c?.stage)) ?? null

/** Status (data.status.charities key) → DS Badge variant, Soft (WAVE3_MAP §3.3). */
export const CHARITY_STATUS_TONE = { readyToApprove: 'success', approved: 'success', rejected: 'destructive', suspended: 'secondary' }

/** Case status → Badge variant (WAVE3_MAP §5.3). */
export const CASE_STATUSES = ['held', 'inTreatment', 'waitingOffers', 'completed']
export const CASE_TONE = { held: 'info', inTreatment: 'warning', waitingOffers: 'secondary', completed: 'success' }

export const charityById = (state, id) => (state.data.charities ?? []).find((c) => c.id === id) ?? null
/** Where a charity row opens: the request page for new / rejected, the profile for approved / suspended. */
export const charityHref = (c) => recordHref('charities', c)
/** A charity with a profile page (approved or suspended). */
export const hasProfile = (c) => c?.stage === 'approved' || c?.stage === 'suspended'

/* ------------------------------------------------------------------ list */

/** Approved tab: first page and show-more step (A 33:9138: 5 rows + «اعرض 18 جمعية زيادة»). */
export const PAGE_SIZE = 5
export const SHOW_MORE = 20

/** A tab's rows in seed order; on Rejected & suspended the latest decision first. */
export function tabRows(state, tab) {
  const stages = TAB_STAGES[tab] ?? []
  const rows = (state.data.charities ?? []).filter((c) => stages.includes(c.stage))
  if (tab !== 'rejected') return rows
  return [...rows].sort((a, b) => String(b.decidedOn ?? '').localeCompare(String(a.decidedOn ?? '')))
}

const norm = (s) => String(s ?? '').toLowerCase().replace(/[ً-ْ]/g, '').trim()

/** Filters: q = name (AR or EN) or CHR- id; city / status = keys ('all' or '' = any). */
export function filterCharities(rows, { q = '', city = 'all', status = 'all' } = {}) {
  const query = norm(q)
  return rows.filter((c) => {
    if (city && city !== 'all' && c.city !== city) return false
    if (status && status !== 'all' && c.status !== status) return false
    if (!query) return true
    return [c.id, c.name?.ar, c.name?.en].some((v) => norm(v).includes(query))
  })
}

const SEED_APPROVED = (SEED.data.charities ?? []).filter((c) => c.stage === 'approved').length
const agg = (key) => AGGREGATES.charities?.stats?.find((s) => s.key === key) ?? null

/**
 * Stats row (A 33:7854 …): New requests from the store; Approved is a platform total ([P] 23) that follows the store
 * (+ approvals, − suspensions); Active cases and Held in Nabdi are platform totals ([P] 41 · 1,284,500 ر.س).
 */
export function charityStats(state) {
  const list = state.data.charities ?? []
  const fresh = list.filter((c) => c.stage === 'new')
  const approved = list.filter((c) => c.stage === 'approved').length
  return {
    new: fresh.length,
    ready: fresh.filter((c) => c.status === 'readyToApprove').length,
    approved: (AGGREGATES.charities?.counts?.approved ?? agg('approved')?.value ?? SEED_APPROVED) + approved - SEED_APPROVED,
    approvedCaption: agg('approved')?.caption ?? null,
    activeCases: agg('activeCases')?.value ?? 0,
    activeCasesCaption: agg('activeCases')?.caption ?? null,
    held: agg('held')?.value ?? 0,
    heldCaption: agg('held')?.caption ?? null,
  }
}

/** The count under the filter bar: store rows, except Approved without filters = the platform total. */
export function tabTotal(state, tab, filtered, hasFilters) {
  if (tab === 'approved' && !hasFilters) return charityStats(state).approved
  return filtered
}

/* ------------------------------------------------------------------ profile + settings */

/** The profile of a charity: its seeded one, or an empty one (a charity approved in this browser). */
export function profileOf(c) {
  if (c?.profile) return c.profile
  const since = c?.approvedOn ?? DEMO_TODAY
  // A charity approved in this browser: its request slice (seed/charity-requests.js) gives the short name and applicant.
  const applicant = c?.request?.applicant ?? c?.applicant ?? null
  return {
    shortName: c?.request?.shortName ?? c?.name ?? { ar: '', en: '' },
    contact: applicant ? { name: applicant.name, mobile: applicant.mobile ?? null, email: applicant.email ?? null, location: null } : null,
    stats: { inTreatment: 0, completed: 0, completedSince: since, paidToProviders: 0, paidDelta: null },
    cases: [],
    settingsLog: [],
  }
}

export const SETTING_KEYS = ['commission', 'hold', 'caseLimit']

/** The settings in force on `day`: per key, the last log entry that applies by then, else the record's own value. */
export function settingsAt(c, day = DEMO_TODAY) {
  const base = { commission: null, hold: true, caseLimit: 0, ...(c?.settings ?? {}) }
  const log = profileOf(c).settingsLog ?? []
  const out = { ...base }
  for (const key of SETTING_KEYS) {
    // Log is newest-first (unshift): on equal dates the newer entry (lower index) wins, so it sorts last.
    const due = log
      .map((h, i) => ({ h, i }))
      .filter(({ h }) => h.key === key && h.appliesFrom <= day)
      .sort((a, b) => a.h.appliesFrom.localeCompare(b.h.appliesFrom) || b.i - a.i)
    if (due.length) out[key] = due.at(-1).h.to
  }
  return out
}

/** Change-log rows, newest first, each with `scheduled` (applies after `day`). */
export function settingsLog(c, day = DEMO_TODAY) {
  return (profileOf(c).settingsLog ?? [])
    .map((h, i) => ({ h, i }))
    .sort((a, b) => b.h.appliesFrom.localeCompare(a.h.appliesFrom) || a.i - b.i)
    .map(({ h }) => ({ ...h, scheduled: h.appliesFrom > day }))
}

/** Cases of a charity, filtered: q = CH- id or provider (AR / EN); city / status = keys ('all' = any). */
export function filterCases(cases, { q = '', city = 'all', status = 'all' } = {}) {
  const query = norm(q)
  return (cases ?? []).filter((k) => {
    if (city && city !== 'all' && k.city !== city) return false
    if (status && status !== 'all' && k.status !== status) return false
    if (!query) return true
    return [k.id, k.provider?.ar, k.provider?.en].some((v) => norm(v).includes(query))
  })
}

/** Cases tab: first page and show-more step (A 36:10876: 4 rows + «اعرض 14 حالة زيادة»). */
export const CASES_PAGE = 4
export const CASES_MORE = 14

/* ------------------------------------------------------------------ actions (draft form) */

const sarText = (h) => ({ ar: `${formatAmount(h, { decimals: false })} ر.س`, en: `SAR ${formatAmount(h, { decimals: false })}` })
const onOff = (v) => (v ? { ar: 'شغّال', en: 'On' } : { ar: 'مقفل', en: 'Off' })
const commissionText = (v) => (v ? { ar: 'خاصة بالجمعية', en: 'Charity-specific' } : { ar: 'تنخصم من المزود', en: 'Comes off the provider' })
const SETTING_TEXT = { commission: commissionText, hold: onOff, caseLimit: sarText }

/**
 * The drawn demo change (Audit log WAVE1_MAP §8 AU-20905 «حد حالات جمعية وصل من 50,000 إلى 75,000», Hind Al-Salem,
 * 6 Rajab 11:30 am, applies 1 Shaaban 1448). Only exactly these values (limit only, switches unchanged) reuse the drawn
 * id and time; any other change gets DEMO_NOW + nextId (same rule as AU-20917 in providers.js).
 */
const DRAWN_CHANGE = { charityId: 'CHR-0007', from: 5000000, to: 7500000, appliesFrom: '2027-01-09', auditId: 'AU-20905', at: '2026-12-15T11:30:00+03:00' }

/** Validation of an Edit settings submission (the dialog shows the same rules). → { key: true } for each problem. */
export function settingsErrors(c, { commission, hold, caseLimit, appliesFrom, reason } = {}) {
  const now = settingsAt(c, appliesFrom && appliesFrom > DEMO_TODAY ? appliesFrom : DEMO_TODAY)
  const errors = {}
  if (!(Number.isInteger(caseLimit) && caseLimit > 0)) errors.caseLimit = true
  if (!appliesFrom || appliesFrom < DEMO_TODAY) errors.appliesFrom = true
  if (!String(reason ?? '').trim()) errors.reason = true
  const changed = Boolean(commission) !== Boolean(now.commission) || Boolean(hold) !== Boolean(now.hold) || (caseLimit > 0 && caseLimit !== now.caseLimit)
  if (!changed) errors.unchanged = true
  return errors
}

/**
 * Edit charity settings → Confirm (A 40:12820 → 40:12952): schedules every changed setting from `appliesFrom` (new
 * cases only; current cases keep theirs), adds ONE audit entry (area commissions, section charities) and an alert
 * «{admin} غيّرت إعدادات جمعية وصل» linking to it. caseLimit in halalas; commission / hold booleans.
 * Returns { auditId, alertId, entry, changes } or null (missing charity / invalid / nothing changed).
 */
export function applySettingsChange(draft, { charityId, commission, hold, caseLimit, appliesFrom, reason }) {
  const c = draft.data.charities.find((x) => x.id === charityId)
  if (!c || !hasProfile(c)) return null
  const args = { commission: Boolean(commission), hold: Boolean(hold), caseLimit, appliesFrom, reason }
  if (Object.keys(settingsErrors(c, args)).length) return null
  if (!c.profile) c.profile = profileOf(c)
  c.profile.settingsLog ??= []
  const who = currentUser(draft)
  const whoName = who?.name ?? { ar: '', en: '' }
  // What each change replaces: the value in force on its own date (a change already scheduled for that day counts).
  const before = settingsAt(c, appliesFrom > DEMO_TODAY ? appliesFrom : DEMO_TODAY)
  const changes = SETTING_KEYS.filter((k) => (k === 'caseLimit' ? args[k] !== before[k] : Boolean(args[k]) !== Boolean(before[k]))).map((key) => ({
    key,
    from: key === 'caseLimit' ? before[key] : Boolean(before[key]),
    to: args[key],
  }))
  const drawn =
    charityId === DRAWN_CHANGE.charityId &&
    changes.length === 1 &&
    changes[0].key === 'caseLimit' &&
    changes[0].from === DRAWN_CHANGE.from &&
    changes[0].to === DRAWN_CHANGE.to &&
    appliesFrom === DRAWN_CHANGE.appliesFrom &&
    !draft.data.audit?.some((a) => a.id === DRAWN_CHANGE.auditId)
  const at = drawn ? DRAWN_CHANGE.at : DEMO_NOW
  const name = c.name
  const short = c.profile.shortName ?? name
  const limit = changes.find((x) => x.key === 'caseLimit')
  const amount = (h) => formatAmount(h, { decimals: false })
  const describe = (x) => ({ ar: `${SETTING_TEXT[x.key](x.from).ar} ← ${SETTING_TEXT[x.key](x.to).ar}`, en: `${SETTING_TEXT[x.key](x.from).en} → ${SETTING_TEXT[x.key](x.to).en}` })
  const change =
    changes.length === 1 && limit
      ? { ar: `حد حالات ${short.ar} من ${amount(limit.from)} إلى ${amount(limit.to)}`, en: `${short.en} case limit from ${amount(limit.from)} to ${amount(limit.to)}` }
      : { ar: `إعدادات ${short.ar}`, en: `${short.en} settings` }
  const reasonText = { ar: String(reason).trim(), en: String(reason).trim() }
  const single = changes.length === 1 ? changes[0] : null
  const audit = addAudit(draft, {
    ...(drawn ? { id: DRAWN_CHANGE.auditId } : {}),
    at,
    area: 'commissions',
    section: 'charities',
    kind: single && single.key === 'caseLimit' ? 'limit' : 'rule',
    action: 'charity.settings',
    change,
    target: { type: 'charity', id: c.id, name },
    before: single ? SETTING_TEXT[single.key](single.from) : { ar: changes.map((x) => SETTING_TEXT[x.key](x.from).ar).join(' · '), en: changes.map((x) => SETTING_TEXT[x.key](x.from).en).join(' · ') },
    after: single ? SETTING_TEXT[single.key](single.to) : { ar: changes.map((x) => SETTING_TEXT[x.key](x.to).ar).join(' · '), en: changes.map((x) => SETTING_TEXT[x.key](x.to).en).join(' · ') },
    changes: changes.map((x) => ({ key: x.key, ...describe(x) })),
    appliesFrom,
    appliesTo: { ar: 'الحالات الجديدة بس', en: 'New cases only' },
    reason: reasonText,
    href: `/charities/${c.id}?tab=commission`,
    timeline: [
      { text: { ar: `أكّدته ${whoName.ar}`, en: `Confirmed by ${whoName.en}` }, at },
      { text: { ar: 'انرسل للجمعية بالإيميل وبوابة الجمعيات', en: 'Sent to the charity by email and in the Charity Portal' }, at },
      { text: { ar: 'يبدأ التطبيق', en: 'Takes effect' }, at: `${appliesFrom}T00:00:00+03:00` },
    ],
  })
  const base = c.profile.settingsLog.length
  changes.forEach((x, i) => {
    c.profile.settingsLog.unshift({
      id: `LOG-${c.id.slice(4)}-${base + i + 1}`,
      key: x.key,
      from: x.from,
      to: x.to,
      appliesFrom,
      reason: reasonText,
      by: who ? { id: who.id, name: who.name } : null,
      at,
      auditId: audit.id,
    })
    if (appliesFrom <= DEMO_TODAY) c.settings = { ...(c.settings ?? {}), [x.key]: x.key === 'commission' ? (x.to ? CHARITY_COMMISSION_RATE : null) : x.to } // commission: a rate or null, same shape as approve
  })

  draft.data.alerts ??= []
  const alertId = nextId('AL', draft.data.alerts)
  const verb = isShe(who?.id) ? 'غيّرت' : 'غيّر'
  draft.data.alerts.unshift({
    id: alertId,
    source: 'audit',
    text: { ar: `${whoName.ar} ${verb} إعدادات ${short.ar}`, en: `${whoName.en} changed ${short.en}’s settings` },
    at,
    read: false,
    needsAction: false,
    action: { ar: 'شوف التغيير', en: 'View change' },
    href: `/settings/audit/${audit.id}`,
    auditId: audit.id,
    charityId: c.id,
  })
  logEvent(draft, { type: 'charitySettings', charityId: c.id, changes, appliesFrom, auditId: audit.id })
  return { auditId: audit.id, alertId, entry: audit, changes }
}

/** Suspend reasons (Select; only «ترخيص المركز الوطني منتهي» is drawn, A 40:13034 — the rest is new copy). */
export const SUSPEND_REASONS = ['licenceExpired', 'charityRequest', 'caseTerms', 'complaints', 'other']
export const SUSPEND_REASON_TEXT = {
  licenceExpired: { ar: 'ترخيص المركز الوطني منتهي', en: 'NCNP licence expired' },
  charityRequest: { ar: 'طلبت الإيقاف بنفسها', en: 'Asked to be suspended' },
  caseTerms: { ar: 'مخالفة شروط رفع الحالات', en: 'Broke the case posting terms' },
  complaints: { ar: 'شكاوى متكررة من المزودين', en: 'Repeated complaints from providers' },
  other: { ar: 'سبب ثاني', en: 'Another reason' },
}

/**
 * Suspend (A 40:13034): stage suspended (Rejected & suspended tab); current cases continue, held amounts are still
 * paid to providers on time. Notifies the charity by email + SMS (mocked: log). Audit area providers, section charities.
 */
export function applySuspend(draft, { charityId, reason, note = '' }) {
  const c = draft.data.charities.find((x) => x.id === charityId)
  if (!c || c.stage !== 'approved' || !SUSPEND_REASON_TEXT[reason]) return null
  if (reason === 'other' && !String(note).trim()) return null
  const who = currentUser(draft)
  const whoName = who?.name ?? { ar: '', en: '' }
  const label = SUSPEND_REASON_TEXT[reason]
  const cases = c.activeCases ?? 0
  c.stage = 'suspended'
  c.status = 'suspended'
  c.reason = label
  c.decidedOn = DEMO_TODAY
  c.suspension = { reason, reasonLabel: label, note: String(note).trim(), on: DEMO_TODAY, at: DEMO_NOW, byId: who?.id ?? null, activeCases: cases }
  const audit = addAudit(draft, {
    area: 'providers',
    section: 'charities',
    kind: 'status',
    action: 'charity.suspend',
    change: { ar: `إيقاف ${c.name.ar}`, en: `Suspended ${c.name.en}` },
    target: { type: 'charity', id: c.id, name: c.name },
    before: { ar: 'معتمدة', en: 'Approved' },
    after: { ar: 'موقوفة', en: 'Suspended' },
    appliesTo: { ar: 'الحالات الجديدة بس', en: 'New cases only' },
    reason: label,
    note: String(note).trim() ? { ar: String(note).trim(), en: String(note).trim() } : null,
    href: `/charities/${c.id}`,
    timeline: [
      { text: { ar: `${isShe(who?.id) ? 'أوقفتها' : 'أوقفها'} ${whoName.ar}`, en: `Suspended by ${whoName.en}` }, at: DEMO_NOW },
      { text: { ar: 'انرسل للجمعية بالإيميل والرسائل النصية', en: 'Sent to the charity by email and SMS' }, at: DEMO_NOW },
      { text: { ar: `حالاتها الحالية (${cases}) تكمل، والمبالغ المحجوزة تنصرف في وقتها`, en: `Its current cases (${cases}) continue, and held amounts are paid on time` }, at: DEMO_NOW },
    ],
  })
  c.suspension.auditId = audit.id
  logEvent(draft, { type: 'charitySuspend', charityId: c.id, channels: ['email', 'sms'], reason, auditId: audit.id })
  return { auditId: audit.id }
}

/** Reactivate (gap: alert dialog like the providers' one): back to approved; audit area providers; email + SMS (mocked). */
export function applyReactivate(draft, { charityId }) {
  const c = draft.data.charities.find((x) => x.id === charityId)
  if (!c || c.stage !== 'suspended') return null
  const who = currentUser(draft)
  const whoName = who?.name ?? { ar: '', en: '' }
  const reason = c.suspension?.reasonLabel ?? c.reason ?? null
  c.stage = 'approved'
  c.status = 'approved'
  c.lastSuspension = c.suspension ?? { reasonLabel: c.reason ?? null, on: c.decidedOn ?? null }
  delete c.suspension
  delete c.reason
  delete c.decidedOn
  const audit = addAudit(draft, {
    area: 'providers',
    section: 'charities',
    kind: 'status',
    action: 'charity.reactivate',
    change: { ar: `رجّعنا ${c.name.ar}`, en: `Reactivated ${c.name.en}` },
    target: { type: 'charity', id: c.id, name: c.name },
    before: { ar: 'موقوفة', en: 'Suspended' },
    after: { ar: 'معتمدة', en: 'Approved' },
    appliesTo: null,
    reason,
    href: `/charities/${c.id}`,
    timeline: [
      { text: { ar: `${isShe(who?.id) ? 'رجّعتها' : 'رجّعها'} ${whoName.ar}`, en: `Reactivated by ${whoName.en}` }, at: DEMO_NOW },
      { text: { ar: 'انرسل للجمعية بالإيميل والرسائل النصية', en: 'Sent to the charity by email and SMS' }, at: DEMO_NOW },
    ],
  })
  logEvent(draft, { type: 'charityReactivate', charityId: c.id, channels: ['email', 'sms'], auditId: audit.id })
  return { auditId: audit.id }
}

/** Message channels (A 40:13147, reading order): Charity Portal ✓ · Email ✓ · SMS ☐. Never the portal alone (§6g). */
export const CHARITY_CHANNELS = ['portal', 'email', 'sms']
export const EXTERNAL_CHANNELS = ['email', 'sms']

/** Message validation → { subject, body, channels, external } flags (true = problem). */
export function messageErrors({ subject = '', body = '', channels = [] } = {}) {
  const errors = {}
  if (!String(subject).trim()) errors.subject = true
  if (!String(body).trim()) errors.body = true
  if (!channels.length) errors.channels = true
  else if (!channels.some((k) => EXTERNAL_CHANNELS.includes(k))) errors.external = true
  return errors
}
export const isMessageValid = (m) => Object.keys(messageErrors(m)).length === 0

/** Message charity (A 40:13147): portal / email / SMS (mocked: log only). null when invalid. */
export function applyMessage(draft, { charityId, subject, body, channels }) {
  if (!isMessageValid({ subject, body, channels })) return null
  logEvent(draft, { type: 'charityMessage', charityId, subject: String(subject).trim(), body: String(body).trim(), channels })
  return { channels }
}

/** Invite (A 40:12427): the Charity Portal sign-up link goes by the ticked channels (mocked: log only; link valid 7 days). */
export function applyInvite(draft, { name, contact, mobile, email, channels }) {
  if (!String(name ?? '').trim() || !channels?.length) return null
  logEvent(draft, { type: 'charityInvite', name: String(name).trim(), contact: contact || null, mobile: mobile || null, email: email || null, channels, validDays: 7 })
  return { channels }
}

/* ------------------------------------------------------------------ actions (store form) */

const run = (fn) => (args) => {
  let out = null
  write((d) => {
    out = fn(d, args)
  })
  return out
}
export const changeSettings = run(applySettingsChange)
export const suspendCharity = run(applySuspend)
export const reactivateCharity = run(applyReactivate)
export const inviteCharity = run(applyInvite)
export const messageCharity = run(applyMessage)
export const logExport = run((d, { file, tab, rows }) => logEvent(d, { type: 'charitiesExport', file, tab, rows }))
