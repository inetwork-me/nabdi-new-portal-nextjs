// My alerts read model (Wave 9, WAVE9_MAP §4.1–4.2, §12.7, §15 "My alerts"; lead decision 5). Pure reads over
// data.alerts. Alerts stay stored messages (their text keeps the counts it was sent with); «تحتاج إجراء» is LIVE:
// an alert stops needing action as soon as its condition is gone (isResolved). Builder C adds the apply* flows (mark
// read, mark all read — the toast counts what it actually marked, «4 تنبيهات» at load — and the delivery switches).
//   groups    Hijri calendar day of `at` vs today: «اليوم» · «أمس» · «أقدم» / Today · Yesterday · Earlier, newest first.
//   tabs      all · unread (not read by the viewing admin) · action (needsAction && !resolved).
//   read      per admin: `readBy: [adminId]` (a seeded `read: true` = read before the demo, for everyone).
//   roles     each admin sees alerts addressed to them (`to`) or, without `to`, from a module they can open.
import { DEMO_TODAY, addDays } from '@/lib/dates'
import { write, logEvent } from '@/lib/store/store'
import { accessLevel, can, canOpen, canOpenSettingsSection } from './roles'
import { currentUser } from './session'
import { docSummary } from './provider-requests'
import { isOpenHandover } from './noof'
import { keyExpiringSoon } from './settings-platform'
import { lateVisits } from './home-visits'

const tx = (ar, en) => ({ ar, en })
const dayOf = (at) => String(at ?? '').slice(0, 10)

export const ALERT_TABS = ['all', 'unread', 'action']

/** Group keys and labels. */
export const ALERT_GROUPS = [
  { key: 'today', label: tx('اليوم', 'Today') },
  { key: 'yesterday', label: tx('أمس', 'Yesterday') },
  { key: 'earlier', label: tx('أقدم', 'Earlier') },
]

/** Source → row icon, the source label («source · time») and the module whose access shows the alert. */
export const ALERT_SOURCES = {
  bookings: { icon: 'truck-fast', label: tx('الحجوزات والطلبات', 'Bookings & orders'), module: 'bookings', area: 'homeVisitTracking' }, // V1.5 late home visit (needs the tracking area too)
  shipping: { icon: 'danger', label: tx('الشحن والتوصيل', 'Shipping & delivery'), module: 'shipping' },
  noof: { icon: 'profile-2-user', label: tx('نوف', 'Noof'), module: 'noof' },
  providers: { icon: 'hospital', label: tx('مزودو الخدمة', 'Providers'), module: 'providers' },
  finance: { icon: 'wallet-money', label: tx('المالية والتسويات', 'Finance & settlements'), module: 'finance' },
  integrations: { icon: 'key', label: tx('الربط', 'Integrations'), module: 'settings', section: 'integrations' },
  audit: { icon: 'shield-tick', label: tx('سجل التدقيق', 'Audit log'), module: 'settings', section: 'audit' },
  team: { icon: 'send-2', label: tx('فريق الإدارة', 'Admin team'), module: 'settings', section: 'team' },
}

export function alertGroupKey(alert, today = DEMO_TODAY) {
  const d = dayOf(alert?.at)
  if (d === today) return 'today'
  if (d === addDays(today, -1)) return 'yesterday'
  return 'earlier'
}

const newest = (a, b) => String(b.at ?? '').localeCompare(String(a.at ?? '')) || String(b.id).localeCompare(String(a.id))

/** [{ key, label, items }] with empty groups left out. */
export function alertGroups(list = [], today = DEMO_TODAY) {
  const sorted = [...list].sort(newest)
  return ALERT_GROUPS.map((g) => ({ ...g, items: sorted.filter((a) => alertGroupKey(a, today) === g.key) })).filter((g) => g.items.length)
}

/** Where the row's action goes (null = an in-place action: AL-112 resend invite). */
export function alertHref(alert) {
  if (!alert) return null
  if (alert.href) return alert.href
  if (alert.providerId) return `/providers/requests/${alert.providerId}`
  if (alert.settlementId) return `/finance/settlements/${alert.settlementId}`
  if (alert.integration) return `/settings/integrations?renew=${alert.integration}`
  if (alert.auditId) return `/settings/audit/${alert.auditId}`
  return null
}

/**
 * Is the alert's condition gone (decision 7)? bookings → no late home visit (V1.5) · shipping → no late shipment · noof → no open handover · provider request →
 * nothing missing or the request moved on · settlement → transferred · integration → key no longer ending soon ·
 * invite → accepted or cancelled. Info alerts (needsAction false) are never «resolved».
 */
export function isResolved(state, alert) {
  const d = state.data
  switch (alert?.source) {
    case 'shipping':
      return !(d.shipments ?? []).some((s) => s.status === 'late')
    case 'bookings':
      return lateVisits(d.bookings ?? []).length === 0
    case 'noof':
      return !(d.conversations ?? []).some(isOpenHandover)
    case 'providers': {
      const p = (d.providers ?? []).find((x) => x.id === alert.providerId)
      return !p || p.stage !== 'new' || docSummary(p).toSend.length === 0
    }
    case 'finance': {
      const s = (d.settlements ?? []).find((x) => x.id === alert.settlementId)
      return !s || s.status === 'transferred'
    }
    case 'integrations': {
      const i = (d.integrations ?? []).find((x) => x.key === alert.integration)
      return !i || !keyExpiringSoon(i)
    }
    case 'team': {
      const a = (d.admins ?? []).find((x) => x.id === alert.adminId)
      return !a || (a.status ?? 'active') !== 'invited'
    }
    default:
      return false
  }
}

/** Still needs a decision now. */
export const needsActionNow = (state, alert) => Boolean(alert?.needsAction) && !isResolved(state, alert)

/** Alerts the admin sees: addressed to them, or (no `to`) from a module (Settings: the section) their role opens. */
export function visibleAlerts(state, { role = 'super', selfId = state.session?.userId, matrix } = {}) {
  return (state.data.alerts ?? []).filter((a) => {
    if (a.to) return a.to === selfId
    const src = ALERT_SOURCES[a.source]
    const m = matrix ?? state.data.roleMatrix
    if (src?.section) return canOpenSettingsSection(role, src.section, m)
    if (src?.area && accessLevel(role, src.area, m) === 'none') return false
    return src?.module ? canOpen(role, src.module, m) : true
  })
}

/** Has this admin read the alert? Seeded `read: true` = read by everyone; marks made in the demo are per admin. */
export const isReadBy = (alert, adminId) => alert?.read === true || (Array.isArray(alert?.readBy) && alert.readBy.includes(adminId))

/** Rows of a tab (all · unread · action), newest first. */
export function alertsForTab(state, tab = 'all', opts = {}) {
  const list = visibleAlerts(state, opts)
  const selfId = opts.selfId ?? state.session?.userId
  if (tab === 'unread') return list.filter((a) => !isReadBy(a, selfId))
  if (tab === 'action') return list.filter((a) => needsActionNow(state, a))
  return list
}

/** { all, unread, action } counts for the tabs / bell. */
export function alertCounts(state, opts = {}) {
  return Object.fromEntries(ALERT_TABS.map((t) => [t, alertsForTab(state, t, opts).length]))
}

/** «علّم الكل مقروء» marks these (the toast says how many: 4 at load, 5 after the Taiba flow). */
export const unreadIds = (state, opts = {}) => alertsForTab(state, 'unread', opts).map((a) => a.id)

/** The «وش يوصلني» switches of an admin (all on by default). */
export const ALERT_PREF_KEYS = ['bell', 'dailyEmail', 'urgentSms']
export const alertPrefsOf = (state, adminId = state.session?.userId) => ({ bell: true, dailyEmail: true, urgentSms: true, ...(state.data.alertPrefs?.[adminId] ?? {}) })

/* ================================================================== actions (Wave 9 builder C)
 * Draft forms apply…(draft, args) (unit-tested) + store forms through the single write() (run()). Guards: alerts.read
 * (mark read / all read) and alerts.prefs (the «وش يوصلني» switches) — everyone, on their own alerts only. No audit:
 * reading an alert or a delivery switch is a personal setting (WAVE9_MAP §15, lead decision 6).
 */

const actor = (draft, action) => {
  const who = currentUser(draft)
  return who && can(who.role, action) ? who : null
}
/** The view options of the admin acting (role view under «شوف البوابة كـ…» = that role's stand-in admin). */
export const viewerOf = (state) => {
  const who = currentUser(state)
  return { role: who?.role ?? 'super', selfId: who?.id ?? state.session?.userId }
}

/** Reads are per admin («تنبيهاتي» is mine): add the admin to the alert's readBy. */
function markReadBy(alert, adminId) {
  if (isReadBy(alert, adminId)) return
  alert.readBy = [...(alert.readBy ?? []), adminId]
}

/** Mark one alert read (clicking its action does this too). → the alert | null (not visible to the admin / no right). */
export function applyMarkRead(draft, { id } = {}) {
  const who = actor(draft, 'alerts.read')
  if (!who) return null
  const alert = visibleAlerts(draft, viewerOf(draft)).find((a) => a.id === id)
  if (!alert) return null
  const row = draft.data.alerts.find((a) => a.id === id)
  markReadBy(row, who.id)
  return row
}

/** «علّم الكل مقروء»: every unread alert the admin sees → { count, ids } (count = how many it actually marked). */
export function applyMarkAllRead(draft) {
  const who = actor(draft, 'alerts.read')
  if (!who) return null
  const ids = unreadIds(draft, viewerOf(draft))
  for (const a of draft.data.alerts) if (ids.includes(a.id)) markReadBy(a, who.id)
  if (ids.length) logEvent(draft, { type: 'alertsRead', ids })
  return { count: ids.length, ids }
}

/** One «وش يوصلني» switch: { key: bell | dailyEmail | urgentSms, on } → the admin's prefs | null. */
export function applyAlertPref(draft, { key, on } = {}) {
  const who = actor(draft, 'alerts.prefs')
  if (!who || !ALERT_PREF_KEYS.includes(key)) return null
  draft.data.alertPrefs ??= {}
  const next = { ...alertPrefsOf(draft, who.id), [key]: Boolean(on) }
  draft.data.alertPrefs[who.id] = next
  return next
}

const run = (fn) => (args) => {
  let out = null
  write((d) => {
    out = fn(d, args)
  })
  return out
}
export const markAlertRead = run(applyMarkRead)
export const markAllAlertsRead = run(applyMarkAllRead)
export const saveAlertPref = run(applyAlertPref)
