// Users module (Wave 3): list tabs, filters, stats, the profile model (bookings & orders and complaints read from the
// store by userId), the points ledger and the user actions (block, unblock, adjust points, message a user, message a
// group, export). Brief §6b, §6c (1 point = 5 halalas), §6g (never app-only); WAVE3_MAP §1, §2, §6.1, §7, §8, §13.
// Pure helpers take the store document; every action has a draft form (apply…(draft, args), unit-tested) and a store
// form (…(args) → write()), so the change, its audit entry and its side effects are saved together.
import { write, logEvent } from '@/lib/store/store'
import { DEMO_NOW } from '@/lib/clock'
import { DEMO_TODAY, fromHijri } from '@/lib/dates'
import { AGGREGATES } from '@/data/seed'
import { addAudit, nextId } from './audit'
import { currentUser } from './session'
import { ROLE_LABELS } from './roles'
import { POINT_VALUE_HALALAS, pointsValue } from './points'

export { POINT_VALUE_HALALAS, pointsValue }

/* ------------------------------------------------------------------ tabs, tones */

export const USER_TABS = ['all', 'active', 'blocked']
export const USER_STATUSES = ['active', 'new', 'blocked']
/** Status → DS Badge variant (Soft): نشط Success · جديد Info · محظور Destructive (WAVE3_MAP §1.3). */
export const STATUS_TONE = { active: 'success', new: 'info', blocked: 'destructive' }

export const userById = (state, id) => (state.data.users ?? []).find((u) => u.id === id) ?? null
export const userHref = (u) => `/users/${encodeURIComponent(u.id)}`
export const isBlocked = (u) => u?.status === 'blocked'

/** First page per tab (All A 30:5071 draws 6 rows, Active 30:5809 5 rows; Blocked has no Show more) and the step. */
export const PAGE_SIZE = { all: 6, active: 5, blocked: Infinity }
export const SHOW_MORE = 20

/** A tab's rows: seed order on All / Active; Blocked newest block first. */
export function tabRows(state, tab) {
  const list = state.data.users ?? []
  if (tab === 'active') return list.filter((u) => !isBlocked(u))
  if (tab === 'blocked') return list.filter(isBlocked).sort((a, b) => String(b.blockedOn ?? '').localeCompare(String(a.blockedOn ?? '')))
  return list
}

const norm = (s) => String(s ?? '').toLowerCase().replace(/[ً-ْ]/g, '').trim()
const digits = (s) => String(s ?? '').replace(/\D/g, '')

/** Filters: q = name (AR or EN), user no. or mobile digits; city / status = keys ('all' or '' = any). */
export function filterUsers(rows, { q = '', city = 'all', status = 'all' } = {}) {
  const query = norm(q)
  const qDigits = digits(q)
  return rows.filter((u) => {
    if (city && city !== 'all' && u.city !== city) return false
    if (status && status !== 'all' && u.status !== status) return false
    if (!query) return true
    if ([u.id, u.name?.ar, u.name?.en].some((v) => norm(v).includes(query))) return true
    // Mobile: the masked seed keeps the last 4 digits; the profile may hold the full number.
    if (qDigits.length >= 3) return [u.mobile, u.profile?.mobile].some((m) => digits(m).replace(/^966/, '0').includes(qDigits.replace(/^966/, '0')) || digits(m).endsWith(qDigits))
    return false
  })
}

const aggregate = (key) => AGGREGATES.users?.stats?.find((s) => s.key === key) ?? null

/** Stats row (A 30:4376): platform totals [P] from aggregates; Blocked counts the store (7, latest 2 Rajab). */
export function userStats(state) {
  const blocked = (state.data.users ?? []).filter(isBlocked)
  return {
    all: aggregate('all')?.value ?? (state.data.users ?? []).length,
    allCaption: aggregate('all')?.caption ?? null,
    activeMonth: aggregate('activeThisMonth')?.value ?? 0,
    activeMonthCaption: aggregate('activeThisMonth')?.caption ?? null,
    newWeek: aggregate('newThisWeek')?.value ?? 0,
    newWeekCaption: aggregate('newThisWeek')?.caption ?? null,
    blocked: blocked.length,
    lastBlockedOn: blocked.map((u) => u.blockedOn).filter(Boolean).sort().at(-1) ?? null,
  }
}

/** The count line under the filter bar: All = platform users, Active = active this month, Blocked = store count. */
export function tabTotal(state, tab, filtered, hasFilters) {
  if (hasFilters) return filtered
  const s = userStats(state)
  if (tab === 'all') return s.all
  if (tab === 'active') return s.activeMonth
  return s.blocked
}

/* ------------------------------------------------------------------ profile */

/** The profile of a user: its seeded slice, or an empty one with the same shape. */
export function profileOf(u) {
  if (u?.profile) return u.profile
  return {
    sex: 'male',
    source: 'app',
    mobile: null,
    email: null,
    district: null,
    dob: null,
    insurance: null,
    signIn: 'mobileCode',
    language: 'ar',
    lastSignIn: null,
    reach: ['sms'],
    hasApp: true,
    family: [],
    activity: null,
    forFamily: {},
    pharmacyOrders: 0,
    pointsLedger: [],
  }
}

/**
 * The user's gender as stored data (Wave 8 lead decision 8): 'f' | 'm', or null when unknown (no profile) — never
 * inferred from the name. Every seeded user carries it as `profile.sex` (user-profiles.js); an optional top-level
 * `gender: 'f' | 'm'` wins when present. Arabic copy addressed to or about the person follows it («انبلّغت المريضة» /
 * «انبلّغ المريض»); unknown → neutral wording. Admins use isShe() (providers.js).
 */
export function userGender(u) {
  if (u?.gender === 'f' || u?.gender === 'm') return u.gender
  const sex = u?.profile?.sex
  return sex === 'female' ? 'f' : sex === 'male' ? 'm' : null
}
export const isFemaleUser = (u) => userGender(u) === 'f'
/** ICU select value for gendered copy: 'female' | 'male' | 'other' (unknown → neutral branch). */
export const userSexKey = (u) => ({ f: 'female', m: 'male' })[userGender(u)] ?? 'other'

const UPCOMING = new Set(['confirmed', 'scheduled'])

/** A user's bookings, home visits and pharmacy orders, newest first. */
export const userRecords = (state, userId) =>
  (state.data.bookings ?? []).filter((b) => b.userId === userId).sort((a, b) => String(b.at).localeCompare(String(a.at)))

/** Bookings & orders tab (A 31:7099): the 5 newest records, no Show more (as drawn). */
// Figma draws 5 rows with no Show more; Noura has 6 records in the store (OR-11846 too), so every record is listed.
export const ORDERS_SHOWN = Infinity
export const userOrders = (state, userId) => userRecords(state, userId).slice(0, ORDERS_SHOWN)

/** Upcoming bookings / home visits (not pharmacy orders) that a block cancels with a full refund. */
export const upcomingBookings = (state, userId, now = DEMO_NOW) =>
  (state.data.bookings ?? []).filter((b) => b.userId === userId && b.kind !== 'pharmacy' && UPCOMING.has(b.status) && Date.parse(b.at) > Date.parse(now))

const OPEN = new Set(['open', 'escalated'])
/** A user's tickets: open ones first (soonest due first), then the rest newest first. */
export function userTickets(state, userId) {
  const list = (state.data.tickets ?? []).filter((t) => t.userId === userId)
  const open = list.filter((t) => OPEN.has(t.status)).sort((a, b) => String(a.dueAt).localeCompare(String(b.dueAt)))
  const rest = list.filter((t) => !OPEN.has(t.status)).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
  return [...open, ...rest]
}

/** Whole hours (rounded down) from `now` to `dueAt`; negative when over. */
export function hoursLeft(dueAt, now = DEMO_NOW) {
  const ms = Date.parse(dueAt) - Date.parse(now)
  return ms >= 0 ? Math.floor(ms / 3600000) : -Math.ceil(-ms / 3600000)
}

/**
 * Stats of the profile (A 31:6079): bookings (user.bookings, latest from the store), pharmacy orders (profile count,
 * at least the store's, latest from the store), points balance + its value, open complaints + hours left on the soonest.
 */
export function profileStats(state, u) {
  const p = profileOf(u)
  const recs = userRecords(state, u.id)
  const bookings = recs.filter((r) => r.kind !== 'pharmacy')
  const orders = recs.filter((r) => r.kind === 'pharmacy')
  const open = userTickets(state, u.id).filter((t) => OPEN.has(t.status))
  return {
    bookings: Math.max(u.bookings ?? 0, bookings.length),
    lastBookingAt: p.lastBookingAt ?? bookings[0]?.at ?? null,
    pharmacy: Math.max(p.pharmacyOrders ?? 0, orders.length),
    lastPharmacyAt: orders[0]?.at ?? null,
    points: u.points ?? 0,
    pointsHalalas: pointsValue(u.points ?? 0),
    openComplaints: open.length,
    soonestDueAt: open[0]?.dueAt ?? null,
  }
}

/* ------------------------------------------------------------------ copy helpers */

/** Admins written in the feminine in Arabic. */
const SHE = new Set(['AD-01', 'AD-03', 'AD-05', 'AD-06', 'AD-07'])
const arTo = (name) => (String(name).startsWith('ال') ? `لل${String(name).slice(2)}` : `ل${name}`)

/** Channel words for audit / timeline text. */
const CH = {
  sms: { ar: 'رسالة نصية', en: 'SMS' },
  whatsapp: { ar: 'واتساب', en: 'WhatsApp' },
  email: { ar: 'البريد', en: 'email' },
  app: { ar: 'التطبيق', en: 'the app' },
  portal: { ar: 'بوابة المزود', en: 'the provider portal' },
}
/** «برسالة نصية والبريد» / "By SMS and email". */
export function channelsText(keys, locale) {
  const list = keys.map((k) => CH[k]?.[locale] ?? k)
  if (!list.length) return ''
  if (locale === 'ar') return `ب${list[0]}${list.slice(1).map((x) => ` و${x}`).join('')}`
  return `By ${list.length === 1 ? list[0] : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`}`
}

/** Block reasons (Select; only «إساءة لموظفي المزود» is drawn, A 39:12238 — the rest is new copy). Seed keys. */
export const BLOCK_REASONS = ['abuse', 'repeatedCancellations', 'repeatedNoShows', 'chargebackFraud']
export const BLOCK_REASON_TEXT = {
  abuse: { ar: 'إساءة لموظفي المزود', en: 'Abuse towards provider staff' },
  repeatedCancellations: { ar: 'إلغاءات كثيرة ورا بعض', en: 'Repeated cancellations' },
  repeatedNoShows: { ar: 'يحجز وما يحضر مواعيده', en: 'Repeated no-shows' },
  chargebackFraud: { ar: 'اعتراض بنكي مو صحيح على دفعة', en: 'False chargeback on a payment' },
}

/** Channels of the Block dialog, reading order (A 39:12238: SMS ✓ · Email ✓ · WhatsApp ☐; no app: they can't sign in). */
export const BLOCK_CHANNELS = ['sms', 'email', 'whatsapp']
export const BLOCK_DEFAULT_CHANNELS = ['sms', 'email']

/* ------------------------------------------------------------------ actions (draft form) */

/**
 * Block (A 39:12238 → toast 39:13220): status blocked (Blocked tab), the user's upcoming bookings are cancelled with a
 * full automatic refund (one RF per booking, level 0, charged to Nabdi), audit entry area users, notify by the ticked
 * channels (mocked: log). Returns { auditId, cancelled: [bookingIds], refunds: [refundIds] } or null.
 */
export function applyBlock(draft, { userId, reason, note = '', channels = BLOCK_DEFAULT_CHANNELS }) {
  const u = draft.data.users.find((x) => x.id === userId)
  if (!u || isBlocked(u) || !BLOCK_REASONS.includes(reason) || !channels.length) return null
  const who = currentUser(draft)
  const whoName = who?.name ?? { ar: '', en: '' }
  const label = BLOCK_REASON_TEXT[reason]
  const upcoming = upcomingBookings(draft, userId)
  draft.data.refunds ??= []
  const refunds = []
  for (const b of upcoming) {
    const id = nextId('RF', draft.data.refunds)
    draft.data.refunds.unshift({
      id,
      userId,
      bookingId: b.id,
      reason: { ar: 'انلغى الحجز لأن المستخدم انحظر', en: 'Booking cancelled because the user was blocked' },
      level: 0,
      chargedTo: 'nabdi',
      providerId: b.providerId ?? null,
      providerName: b.providerName ?? null,
      status: 'auto',
      amount: b.amount ?? 0,
      requestedAt: DEMO_NOW,
      decidedAt: DEMO_NOW,
    })
    b.status = 'cancelled'
    b.refunded = true
    b.refundId = id
    b.cancelledBy = 'nabdi'
    refunds.push(id)
  }
  const before = u.status
  u.status = 'blocked'
  u.blockedOn = DEMO_TODAY
  u.blockReason = reason
  u.block = { reason, reasonLabel: label, note, channels, at: DEMO_NOW, byId: who?.id ?? null, previousStatus: before, cancelled: upcoming.map((b) => b.id), refunds }
  const n = upcoming.length
  const audit = addAudit(draft, {
    area: 'users',
    section: 'users',
    kind: 'status',
    action: 'user.block',
    change: { ar: `حظر ${u.name.ar}`, en: `Blocked ${u.name.en}` },
    target: { type: 'user', id: u.id, name: u.name },
    before: before === 'new' ? { ar: 'جديد', en: 'New' } : { ar: 'نشط', en: 'Active' },
    after: { ar: 'محظور', en: 'Blocked' },
    appliesTo: { ar: 'الحجوزات والطلبات الجديدة', en: 'New bookings and orders' },
    reason: label,
    note: note ? { ar: note, en: note } : null,
    href: userHref(u),
    timeline: [
      { text: { ar: `${SHE.has(who?.id) ? 'حظرته' : 'حظره'} ${whoName.ar}`, en: `Blocked by ${whoName.en}` }, at: DEMO_NOW },
      { text: { ar: `انرسل له ${channelsText(channels, 'ar').slice(1)}`, en: `Told ${channelsText(channels, 'en').toLowerCase()}` }, at: DEMO_NOW },
      ...(n
        ? [{ text: { ar: `انلغت حجوزاته الجاية (${n}) ورجع المبلغ كامل`, en: `${n} upcoming booking${n === 1 ? '' : 's'} cancelled with a full refund` }, at: DEMO_NOW }]
        : []),
    ],
  })
  u.block.auditId = audit.id
  logEvent(draft, { type: 'userBlock', userId: u.id, reason, channels, cancelled: u.block.cancelled, refunds, auditId: audit.id })
  return { auditId: audit.id, cancelled: u.block.cancelled, refunds }
}

/** Unblock (A 39:12448 → toast 39:13248): back to the status before the block; SMS + email (mocked); audit. */
export function applyUnblock(draft, { userId }) {
  const u = draft.data.users.find((x) => x.id === userId)
  if (!u || !isBlocked(u)) return null
  const who = currentUser(draft)
  const whoName = who?.name ?? { ar: '', en: '' }
  const reason = u.block?.reasonLabel ?? BLOCK_REASON_TEXT[u.blockReason] ?? null
  const back = u.block?.previousStatus && u.block.previousStatus !== 'blocked' ? u.block.previousStatus : 'active'
  u.lastBlock = { ...(u.block ?? {}), reason: u.blockReason, on: u.blockedOn, liftedAt: DEMO_NOW }
  u.status = back
  u.blockedOn = null
  u.blockReason = null
  delete u.block
  const channels = ['sms', 'email']
  const audit = addAudit(draft, {
    area: 'users',
    section: 'users',
    kind: 'status',
    action: 'user.unblock',
    change: { ar: `رفع الحظر عن ${u.name.ar}`, en: `Lifted the block on ${u.name.en}` },
    target: { type: 'user', id: u.id, name: u.name },
    before: { ar: 'محظور', en: 'Blocked' },
    after: back === 'new' ? { ar: 'جديد', en: 'New' } : { ar: 'نشط', en: 'Active' },
    appliesTo: null,
    reason,
    href: userHref(u),
    timeline: [
      { text: { ar: `${SHE.has(who?.id) ? 'رفعته' : 'رفعه'} ${whoName.ar}`, en: `Lifted by ${whoName.en}` }, at: DEMO_NOW },
      { text: { ar: 'انرسل له برسالة نصية وبالبريد', en: 'Told by SMS and email' }, at: DEMO_NOW },
    ],
  })
  logEvent(draft, { type: 'userUnblock', userId: u.id, channels, auditId: audit.id })
  return { auditId: audit.id, channels }
}

export const POINT_TYPES = ['add', 'deduct']

/** Validation of an adjustment: → null when fine, else 'amount' | 'floor' | 'reason'. */
export function pointsError({ type, amount, reason, balance }) {
  const n = Number(amount)
  if (!Number.isInteger(n) || n <= 0) return 'amount'
  if (type === 'deduct' && n > balance) return 'floor'
  if (!String(reason ?? '').trim()) return 'reason'
  return null
}

/**
 * Adjust points (A 39:12999 → 39:13107 → toast 39:13314): applies at once (no applies-from date, as drawn). Adds a
 * ledger row by the signed-in admin, updates the balance (never below 0), audit entry area users with before / after
 * points and the reason, tells the user by SMS (mocked: log). Returns { auditId, balance, row } or null.
 */
export function applyPoints(draft, { userId, type, amount, reason }) {
  const u = draft.data.users.find((x) => x.id === userId)
  if (!u || !POINT_TYPES.includes(type)) return null
  const before = u.points ?? 0
  if (pointsError({ type, amount, reason, balance: before })) return null
  const n = Number(amount)
  const delta = type === 'add' ? n : -n
  const after = before + delta
  const who = currentUser(draft)
  const whoName = who?.name ?? { ar: '', en: '' }
  const role = ROLE_LABELS[who?.role] ?? null
  const fmt = (v) => v.toLocaleString('en-US')
  if (!u.profile) u.profile = profileOf(u)
  u.profile.pointsLedger ??= []
  const audit = addAudit(draft, {
    area: 'users',
    section: 'users',
    kind: 'rule',
    action: type === 'add' ? 'user.points.add' : 'user.points.deduct',
    change:
      type === 'add'
        ? { ar: `إضافة ${fmt(n)} نقطة ${arTo(u.name.ar)}`, en: `Added ${fmt(n)} points for ${u.name.en}` }
        : { ar: `خصم ${fmt(n)} نقطة من ${u.name.ar}`, en: `Deducted ${fmt(n)} points from ${u.name.en}` },
    target: { type: 'user', id: u.id, name: u.name },
    before: { ar: `${fmt(before)} نقطة`, en: `${fmt(before)} points` },
    after: { ar: `${fmt(after)} نقطة`, en: `${fmt(after)} points` },
    points: { before, after, delta, halalas: pointsValue(Math.abs(delta)) },
    appliesTo: null,
    reason: { ar: reason.trim(), en: reason.trim() },
    href: `${userHref(u)}?tab=points`,
    timeline: [
      { text: { ar: `${SHE.has(who?.id) ? 'عدّلته' : 'عدّله'} ${whoName.ar}`, en: `Changed by ${whoName.en}` }, at: DEMO_NOW },
      { text: { ar: 'انرسل له برسالة نصية', en: 'Told by SMS' }, at: DEMO_NOW },
    ],
  })
  const row = {
    id: nextId('PT', u.profile.pointsLedger.map((r) => ({ id: r.id })), { start: 1, width: 3 }),
    kind: type === 'add' ? 'manualAdd' : 'manualDeduct',
    title: type === 'add' ? { ar: 'تعديل يدوي · إضافة', en: 'Manual adjustment · added' } : { ar: 'تعديل يدوي · خصم', en: 'Manual adjustment · deducted' },
    ref: null,
    note: { ar: reason.trim(), en: reason.trim() },
    by: { ar: `${whoName.ar}${role ? ` · ${role.ar}` : ''}`, en: `${whoName.en}${role ? ` · ${role.en}` : ''}` },
    byId: who?.id ?? null,
    on: DEMO_TODAY,
    at: DEMO_NOW,
    points: delta,
    auditId: audit.id,
  }
  u.profile.pointsLedger.unshift(row)
  u.points = after
  logEvent(draft, { type: 'userPoints', userId: u.id, delta, before, after, channels: ['sms'], auditId: audit.id })
  return { auditId: audit.id, balance: after, row }
}

/** Message user (A 39:12530): never app-only — at least one of SMS / WhatsApp / email besides the app. */
export const messageError = ({ subject, body, channels = [] }) => {
  if (!String(subject ?? '').trim()) return 'subject'
  if (!String(body ?? '').trim()) return 'body'
  if (!channels.some((c) => c !== 'app')) return 'channels'
  return null
}

export function applyMessage(draft, { userId, subject, body, channels }) {
  if (messageError({ subject, body, channels })) return null
  logEvent(draft, { type: 'userMessage', userId, subject, body, channels })
  return { channels }
}

/* ------------------------------------------------------------------ message a group */

/** Groups (only «حجزوا آخر 90 يوم» is drawn, A 39:12815 — the rest is new copy). */
export const GROUPS = ['booked90', 'pharmacy90', 'inactive90', 'newMonth', 'all']
/** Group sizes across all cities (fictional; marketing opt-outs already left out). */
const GROUP_BASE = { booked90: 9860, pharmacy90: 5230, inactive90: 14120, newMonth: 3910, all: 44870 }
/** Share of each city (fictional). Riyadh × booked90 = 3,214 (the drawn reach). */
const CITY_SHARE = { riyadh: 0.326, jeddah: 0.214, makkah: 0.082, madinah: 0.071, dammam: 0.093, khobar: 0.052, abha: 0.041, taif: 0.036, hail: 0.024, other: 0.061 }
export const GROUP_CITIES = Object.keys(CITY_SHARE)
/** The drawn sample (Riyadh, booked in the last 90 days) — aggregates.json should carry it as users.groupReach. */
export const DRAWN_REACH = { group: 'booked90', city: 'riyadh', reach: 3214 }

/** How many users a group message reaches (deterministic, fictional). city 'all' = every city. */
export function groupReach(group, city = 'all') {
  if (group === DRAWN_REACH.group && city === DRAWN_REACH.city) {
    const agg = AGGREGATES.users?.groupReach
    return typeof agg === 'number' ? agg : DRAWN_REACH.reach
  }
  const base = GROUP_BASE[group] ?? 0
  return Math.round(base * (city && city !== 'all' ? (CITY_SHARE[city] ?? 0) : 1))
}

/** Send times offered in the time Select (every hour 8 am → 10 pm). */
export const SEND_TIMES = Array.from({ length: 15 }, (_, i) => `${String(8 + i).padStart(2, '0')}:00`)
/** The drawn send time: 10 Rajab 1448 · 7:00 pm (= 19 Dec 2026 by the calendar, not the drawn «21 ديسمبر»). */
export const DRAWN_SEND = { date: fromHijri(1448, 7, 10), time: '19:00' }
export const sendAtOf = (date, time) => `${date}T${time}:00+03:00`

/** Group message validation → null | 'body' | 'when' (not after now) | 'channels' (never app-only). */
export function groupError({ body, date, time, channels = [] }, now = DEMO_NOW) {
  if (!String(body ?? '').trim()) return 'body'
  if (!date || !time || Date.parse(sendAtOf(date, time)) <= Date.parse(now)) return 'when'
  if (!channels.some((c) => c !== 'app')) return 'channels'
  return null
}

export function applyGroupMessage(draft, { group, city, date, time, body, channels }) {
  if (!GROUPS.includes(group) || groupError({ body, date, time, channels })) return null
  const reach = groupReach(group, city)
  const sendAt = sendAtOf(date, time)
  logEvent(draft, { type: 'userGroupMessage', group, city, sendAt, body, channels, reach, status: 'scheduled' })
  return { reach, sendAt }
}

/* ------------------------------------------------------------------ actions (store form) */

const run = (fn) => (args) => {
  let out = null
  write((d) => {
    out = fn(d, args)
  })
  return out
}
export const blockUser = run(applyBlock)
export const unblockUser = run(applyUnblock)
export const adjustPoints = run(applyPoints)
export const messageUser = run(applyMessage)
export const messageGroup = run(applyGroupMessage)
export const logExport = run((d, { file, tab, rows }) => logEvent(d, { type: 'usersExport', file, tab, rows }))

/** Halalas → points value helper for the hint («تساوي 15 ر.س»). */
export const pointsWorth = (n) => (Number.isFinite(Number(n)) && Number(n) > 0 ? Math.round(Number(n)) * POINT_VALUE_HALALAS : 0)
