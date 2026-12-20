// Providers module (Wave 2): list tabs, filters, stats, the profile model, the commission schedule and the provider
// actions (commission change, suspend, reactivate, invite, message, export). Brief §6a–§6d, §6g; WAVE2_MAP §3, §6–§9.
// Pure helpers take the store document; every action has a draft form (apply…(draft, args), unit-tested) and a store
// form (…(args) → write()), so the change, its audit entry and its alert are saved together and survive a reload.
// Shared with the request builder (keep these exports stable): PROVIDER_TABS, TAB_STAGE, tabOf, STATUS_TONE, typeIcon,
// providerById, providerStats, filterProviders, providerHref, joinChannels.
import { write, logEvent } from '@/lib/store/store'
import { DEMO_NOW } from '@/lib/clock'
import { DEMO_TODAY } from '@/lib/dates'
import { AGGREGATES } from '@/data/seed'
import { SEED } from '@/data/seed'
import { addAudit, nextId } from './audit'
import { currentUser } from './session'
import { ROLE_LABELS } from './roles'
import { recordHref } from './record-href'

/* ------------------------------------------------------------------ tabs, stages, tones */

export const PROVIDER_TABS = ['new', 'waiting', 'active', 'suspended']
/** List tab → provider stage (WAVE1_SCHEMA). */
export const TAB_STAGE = { new: 'new', waiting: 'contract', active: 'active', suspended: 'suspended' }
/** Provider → its list tab (rejected requests sit on no tab). */
export const tabOf = (p) => Object.keys(TAB_STAGE).find((k) => TAB_STAGE[k] === p?.stage) ?? null

/** Status (data.status.providers key) → DS Badge variant, Soft (WAVE2_MAP §3.3). */
export const STATUS_TONE = {
  missingDocs: 'warning',
  readyForContract: 'success',
  inReview: 'info',
  awaitingSignature: 'warning',
  awaitingStamp: 'info',
  activatedToday: 'info',
  active: 'success',
  suspended: 'destructive',
  rejected: 'secondary',
}

/** 768 card / profile icon tile by type (WAVE2_MAP §3.5): eye centres `eye`, pharmacies `box`, home care `truck-fast`. */
export function typeIcon(p) {
  if (p?.type === 'eye') return 'eye'
  if (p?.type === 'pharmacy') return 'box'
  if (p?.type === 'homeCare') return 'truck-fast'
  return 'hospital'
}

export const providerById = (state, id) => (state.data.providers ?? []).find((p) => p.id === id) ?? null
/** Where a provider row opens: request pages for new / contract / rejected, the profile otherwise. */
export const providerHref = (p) => recordHref('providers', p)

/* ------------------------------------------------------------------ list */

/** First page and show-more step of the Activated tab (A 15:6352: 7 rows + «اعرض 20 مزود زيادة»). */
export const PAGE_SIZE = 7
export const SHOW_MORE = 20

/** A tab's rows in list order: seed order, with providers activated today first on Activated (A 15:6352). */
export function tabRows(state, tab) {
  const stage = TAB_STAGE[tab]
  const rows = (state.data.providers ?? []).filter((p) => p.stage === stage)
  if (tab !== 'active') return rows
  return [...rows.filter((p) => p.status === 'activatedToday'), ...rows.filter((p) => p.status !== 'activatedToday')]
}

const norm = (s) => String(s ?? '').toLowerCase().replace(/[ً-ْ]/g, '').trim()

/** Filters: q = name (AR or EN) or PR- id; city / type = keys ('all' or '' = any). */
export function filterProviders(rows, { q = '', city = 'all', type = 'all' } = {}) {
  const query = norm(q)
  return rows.filter((p) => {
    if (city && city !== 'all' && p.city !== city) return false
    if (type && type !== 'all' && p.type !== type) return false
    if (!query) return true
    return [p.id, p.name?.ar, p.name?.en].some((v) => norm(v).includes(query))
  })
}

const SEED_ACTIVE = (SEED.data.providers ?? []).filter((p) => p.stage === 'active').length

/**
 * Stats row (A 15:5436). Things to act on come from the store; Activated is a platform total ([P], aggregates 186)
 * that follows the store: + activations, − suspensions.
 */
export function providerStats(state) {
  const list = state.data.providers ?? []
  const fresh = list.filter((p) => p.stage === 'new')
  const waiting = list.filter((p) => p.stage === 'contract')
  const suspended = list.filter((p) => p.stage === 'suspended')
  const active = list.filter((p) => p.stage === 'active').length
  const oldest = waiting.map((p) => p.contract?.sentOn).filter(Boolean).sort()[0] ?? null
  const lastSuspended = suspended.map((p) => p.suspension?.on).filter(Boolean).sort().at(-1) ?? null
  return {
    new: fresh.length,
    missing: fresh.filter((p) => p.status === 'missingDocs').length,
    waiting: waiting.length,
    oldestContractOn: oldest,
    active: (AGGREGATES.providers?.activatedTotal ?? SEED_ACTIVE) + active - SEED_ACTIVE,
    suspended: suspended.length,
    lastSuspendedOn: lastSuspended,
  }
}

/** The count under the filter bar: store rows, except Activated without filters = the platform total. */
export function tabTotal(state, tab, filtered, hasFilters) {
  if (tab === 'active' && !hasFilters) return providerStats(state).active
  return filtered
}

/* ------------------------------------------------------------------ profile + commission */

export const COMMISSION_ITEMS = ['bookings', 'homeCare', 'lab', 'pharmacy']
const MAIN_ITEM = { pharmacy: 'pharmacy', lab: 'lab' }

/** The profile of a provider: its seeded one, or an empty one (a provider activated in this browser). */
export function profileOf(p) {
  if (p?.profile) return p.profile
  const main = MAIN_ITEM[p?.type] ?? 'bookings'
  const today = p?.activeSince ?? DEMO_TODAY
  return {
    location: null,
    departments: 0,
    doctors: 0,
    accountManager: null,
    confirmedBookings: 0,
    kpis: { bookingsMonth: 0, bookingsDelta: 0, salesWeek: 0, week: null, rating: null, reviews: 0, openComplaints: 0, oldestComplaintOn: null },
    reviewStats: { month: 0, fourPlus: 0, reported: 0, replyRate: 0 },
    branches: [],
    contact: p?.applicant ?? null,
    activity: [],
    reviews: [],
    settlements: [],
    ibanLast4: String(p?.iban ?? '').replace(/\s/g, '').slice(-4),
    contract: p?.contract ? { no: p.contract.no, template: p.contract.template ?? null, startedOn: today, endsOn: null, autoRenew: true, signatory: p.contract.signatory ?? null, reminderDays: 60, files: [] } : null,
    commission: { main, items: { [main]: p?.commission ?? 0.1 }, gatewayFee: 0.025, history: [] },
  }
}

/** The rate in force on `day` for an item: the last history entry for it that applies by then, else the item's rate. */
export function commissionRate(p, item, day = DEMO_TODAY) {
  const c = profileOf(p).commission
  // History is newest-first (unshift): on equal dates the newer entry (lower index) must win, so it sorts last.
  const due = c.history
    .map((h, i) => ({ h, i }))
    .filter(({ h }) => h.item === item && h.appliesFrom <= day)
    .sort((a, b) => a.h.appliesFrom.localeCompare(b.h.appliesFrom) || b.i - a.i)
  return due.length ? due.at(-1).h.to : (c.items[item] ?? null)
}

/** The list's commission column: the main item's rate today (falls back to the row's rate). */
export function mainRate(p, day = DEMO_TODAY) {
  if (!p?.profile) return p?.commission ?? null
  return commissionRate(p, profileOf(p).commission.main, day) ?? p.commission
}

/** History rows, newest first, each with `scheduled` (applies after `day`). */
export function commissionHistory(p, day = DEMO_TODAY) {
  return profileOf(p)
    .commission.history.map((h, i) => ({ h, i }))
    .sort((a, b) => b.h.appliesFrom.localeCompare(a.h.appliesFrom) || a.i - b.i)
    .map(({ h }) => ({ ...h, scheduled: h.appliesFrom > day }))
}

/** "10%" / "2.5%" (Latin digits, no trailing zeros). */
export const percent = (rate) => `${Math.round(rate * 1000) / 10}%`

/* ------------------------------------------------------------------ copy helpers shared by the actions */

const ITEM_LABEL = {
  bookings: { ar: 'حجوزات نبضي', en: 'Nabdi bookings' },
  homeCare: { ar: 'الرعاية المنزلية', en: 'Home care' },
  lab: { ar: 'طلبات المختبر', en: 'Lab orders' },
  pharmacy: { ar: 'طلبات الصيدلية', en: 'Pharmacy orders' },
}
export const itemLabel = (item) => ITEM_LABEL[item] ?? { ar: item, en: item }

/** Admins written in the feminine in Arabic («هند السالم غيّرت …»). */
const SHE = new Set(['AD-01', 'AD-03', 'AD-05', 'AD-06', 'AD-07'])
export const isShe = (adminId) => SHE.has(adminId)

/** «ل» + name (Arabic «لمستشفى طيبة», «للمستشفى»). */
const arTo = (name) => (String(name).startsWith('ال') ? `لل${String(name).slice(2)}` : `ل${name}`)

/**
 * Channel list → toast wording. AR: «بالرسائل النصية وواتساب والبريد» (prefix «ب» on the first, «و» before the rest);
 * EN: "By SMS, WhatsApp and email". words: { key: { ar, en } }.
 */
export function joinChannels(keys, words, locale, { prefixAr = 'ب', prefixEn = 'By ' } = {}) {
  const list = keys.map((k) => words[k]?.[locale] ?? k)
  if (!list.length) return ''
  if (locale === 'ar') return `${prefixAr}${list[0]}${list.slice(1).map((x) => ` و${x}`).join('')}`
  const body = list.length === 1 ? list[0] : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`
  return `${prefixEn}${body}`
}

/* ------------------------------------------------------------------ actions (draft form) */

/** The drawn demo change (Audit log A 46:5700, My alerts A 50:8139): Taiba 10% → 9% = AU-20917 at 7 Rajab 2:14 pm. */
// Only the drawn values (9% from 1 Shaaban 1448) reuse the drawn id and time; any other change gets DEMO_NOW + nextId.
const DRAWN_CHANGE = { providerId: 'PR-0009', item: 'bookings', to: 0.09, appliesFrom: '2027-01-09', auditId: 'AU-20917', alertId: 'AL-113', at: '2026-12-16T14:14:00+03:00' }

/**
 * Edit commission → Confirm (A 25:11532 → 25:11656): schedules `to` for `item` from `appliesFrom` (new payments only),
 * adds the audit entry (area commissions) and an alert «{admin} غيّرت عمولة {provider}» linking to it.
 * Returns { auditId, alertId, entry } (null when the provider is missing).
 */
export function applyCommissionChange(draft, { providerId, item, to, appliesFrom, reason }) {
  const p = draft.data.providers.find((x) => x.id === providerId)
  if (!p || !(to > 0 && to <= 1) || !appliesFrom) return null
  if (!p.profile) p.profile = profileOf(p)
  const who = currentUser(draft)
  // The rate the change replaces: what applies on its own date (a change already scheduled for that day counts).
  const from = commissionRate(p, item, appliesFrom > DEMO_TODAY ? appliesFrom : DEMO_TODAY)
  const drawn =
    providerId === DRAWN_CHANGE.providerId &&
    item === DRAWN_CHANGE.item &&
    Math.abs(to - DRAWN_CHANGE.to) < 1e-9 &&
    appliesFrom === DRAWN_CHANGE.appliesFrom &&
    !draft.data.audit?.some((a) => a.id === DRAWN_CHANGE.auditId)
  const at = drawn ? DRAWN_CHANGE.at : DEMO_NOW
  const label = itemLabel(item)
  const name = p.name
  const fromP = percent(from)
  const toP = percent(to)
  const isMain = item === 'bookings'
  const reasonText = { ar: reason, en: reason }
  const whoName = who?.name ?? { ar: '', en: '' }
  const audit = addAudit(draft, {
    ...(drawn ? { id: DRAWN_CHANGE.auditId } : {}),
    at,
    area: 'commissions',
    section: 'providers',
    kind: 'commission',
    action: 'commission.change',
    change: isMain
      ? { ar: `عمولة ${name.ar} من ${fromP} إلى ${toP}`, en: `${name.en} commission from ${fromP} to ${toP}` }
      : { ar: `عمولة ${label.ar} ${arTo(name.ar)} من ${fromP} إلى ${toP}`, en: `${name.en} ${label.en.toLowerCase()} commission from ${fromP} to ${toP}` },
    target: { type: 'provider', id: p.id, name, item },
    item: label,
    before: { ar: fromP, en: fromP },
    after: { ar: toP, en: toP },
    appliesFrom,
    appliesTo: { ar: 'المدفوعات الجديدة بس', en: 'New payments only' },
    reason: reasonText,
    href: `/providers/${p.id}?tab=contract`,
    timeline: [
      { text: { ar: `أكّدته ${whoName.ar}`, en: `Confirmed by ${whoName.en}` }, at },
      { text: { ar: 'انرسل للمزود بالإيميل وبوابة المزود', en: 'Sent to the provider by email and in the provider portal' }, at },
      { text: { ar: 'يبدأ التطبيق', en: 'Takes effect' }, at: `${appliesFrom}T00:00:00+03:00` },
    ],
  })
  p.profile.commission.history.unshift({
    id: `CH-${p.id.slice(3)}-${p.profile.commission.history.length + 1}`,
    kind: 'change',
    item,
    from,
    to,
    appliesFrom,
    reason: reasonText,
    by: who ? { id: who.id, name: who.name, title: who.title ?? ROLE_LABELS[who.role] } : null,
    at,
    auditId: audit.id,
  })
  if (appliesFrom <= DEMO_TODAY && item === p.profile.commission.main) p.commission = to

  draft.data.alerts ??= []
  const alertId = drawn && !draft.data.alerts.some((a) => a.id === DRAWN_CHANGE.alertId) ? DRAWN_CHANGE.alertId : nextId('AL', draft.data.alerts)
  const verb = isShe(who?.id) ? 'غيّرت' : 'غيّر'
  draft.data.alerts.unshift({
    id: alertId,
    source: 'audit',
    text: { ar: `${whoName.ar} ${verb} عمولة ${name.ar}`, en: `${whoName.en} changed ${name.en}’s commission` },
    at,
    read: false,
    needsAction: false,
    action: { ar: 'شوف التغيير', en: 'View change' },
    href: `/settings/audit/${audit.id}`,
    auditId: audit.id,
    providerId: p.id,
  })
  logEvent(draft, { type: 'providerCommission', providerId: p.id, item, from, to, appliesFrom, auditId: audit.id })
  return { auditId: audit.id, alertId, entry: audit }
}

/** Suspend reasons (Select; only «ترخيص وزارة الصحة منتهي» is drawn, A 25:11738 — the rest is new copy). */
export const SUSPEND_REASONS = ['licenceExpired', 'complaints', 'contractBreach', 'providerRequest', 'other']

/**
 * Suspend (A 25:11738): stage suspended (Suspended tab); confirmed bookings stay, due settlements are still paid.
 * Notifies the provider by email + SMS (mocked: log). Audit area providers. reasonLabel: { ar, en } of the reason.
 */
export function applySuspend(draft, { providerId, reason, reasonLabel, note = '' }) {
  const p = draft.data.providers.find((x) => x.id === providerId)
  if (!p || p.stage !== 'active') return null
  const who = currentUser(draft)
  const whoName = who?.name ?? { ar: '', en: '' }
  const confirmed = profileOf(p).confirmedBookings ?? 0
  const before = p.status
  p.stage = 'suspended'
  p.status = 'suspended'
  p.suspension = { reason, reasonLabel, note, on: DEMO_TODAY, at: DEMO_NOW, byId: who?.id ?? null, confirmedBookings: confirmed, previousStatus: before }
  const audit = addAudit(draft, {
    area: 'providers',
    section: 'providers',
    kind: 'status',
    action: 'provider.suspend',
    change: { ar: `إيقاف ${p.name.ar}`, en: `Suspended ${p.name.en}` },
    target: { type: 'provider', id: p.id, name: p.name },
    before: { ar: 'مفعّل', en: 'Active' },
    after: { ar: 'موقوف', en: 'Suspended' },
    appliesTo: { ar: 'الحجوزات الجديدة بس', en: 'New bookings only' },
    reason: reasonLabel ?? { ar: reason, en: reason },
    note: note ? { ar: note, en: note } : null,
    href: `/providers/${p.id}`,
    timeline: [
      { text: { ar: `${isShe(who?.id) ? 'أوقفته' : 'أوقفه'} ${whoName.ar}`, en: `Suspended by ${whoName.en}` }, at: DEMO_NOW },
      { text: { ar: 'انرسل للمزود بالإيميل والرسائل النصية', en: 'Sent to the provider by email and SMS' }, at: DEMO_NOW },
      { text: { ar: `الحجوزات المؤكدة (${confirmed}) تبقى، والتسويات المستحقة تتحوّل في موعدها`, en: `Confirmed bookings (${confirmed}) stay, and due settlements are paid on time` }, at: DEMO_NOW },
    ],
  })
  p.suspension.auditId = audit.id
  logEvent(draft, { type: 'providerSuspend', providerId: p.id, channels: ['email', 'sms'], reason, auditId: audit.id })
  return { auditId: audit.id }
}

/** Reactivate (gap: alert dialog in the Suspend style): back to active; audit area providers; email + SMS (mocked). */
export function applyReactivate(draft, { providerId }) {
  const p = draft.data.providers.find((x) => x.id === providerId)
  if (!p || p.stage !== 'suspended') return null
  const who = currentUser(draft)
  const whoName = who?.name ?? { ar: '', en: '' }
  const reason = p.suspension?.reasonLabel ?? null
  p.stage = 'active'
  p.status = 'active'
  p.lastSuspension = p.suspension ?? null
  delete p.suspension
  const audit = addAudit(draft, {
    area: 'providers',
    section: 'providers',
    kind: 'status',
    action: 'provider.reactivate',
    change: { ar: `رجّعنا ${p.name.ar}`, en: `Reactivated ${p.name.en}` },
    target: { type: 'provider', id: p.id, name: p.name },
    before: { ar: 'موقوف', en: 'Suspended' },
    after: { ar: 'مفعّل', en: 'Active' },
    appliesTo: null,
    reason,
    href: `/providers/${p.id}`,
    timeline: [
      { text: { ar: `${isShe(who?.id) ? 'رجّعته' : 'رجّعه'} ${whoName.ar}`, en: `Reactivated by ${whoName.en}` }, at: DEMO_NOW },
      { text: { ar: 'انرسل للمزود بالإيميل والرسائل النصية', en: 'Sent to the provider by email and SMS' }, at: DEMO_NOW },
    ],
  })
  logEvent(draft, { type: 'providerReactivate', providerId: p.id, channels: ['email', 'sms'], auditId: audit.id })
  return { auditId: audit.id }
}

/** Invite (A 24:11317): the sign-up link goes by the ticked channels (mocked: log only). */
export function applyInvite(draft, { name, type, city, mobile, email, channels }) {
  logEvent(draft, { type: 'providerInvite', name, providerType: type, city, mobile: mobile || null, email: email || null, channels, validDays: 7, reminderAfterDays: 3 })
  return { channels }
}

/** Message provider (A 26:12218): portal / email / SMS (mocked: log only). */
export function applyMessage(draft, { providerId, subject, body, channels }) {
  logEvent(draft, { type: 'providerMessage', providerId, subject, body, channels })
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
export const changeCommission = run(applyCommissionChange)
export const suspendProvider = run(applySuspend)
export const reactivateProvider = run(applyReactivate)
export const inviteProvider = run(applyInvite)
export const messageProvider = run(applyMessage)
export const logExport = run((d, { file, tab, rows }) => logEvent(d, { type: 'providersExport', file, tab, rows }))
