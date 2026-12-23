// Admin roles (brief §6i, DESIGN_LOG "Roles"). Eight roles; Wave 1 adds the 12-area matrix (Settings › Roles 46:5114),
// the 26-flow table and the role switcher. Labels word for word from the brief / Figma.
export const ROLES = ['super', 'operations', 'support', 'finance', 'financeManager', 'marketing', 'supply', 'auditor']

export const ROLE_LABELS = {
  super: { ar: 'مشرف عام', en: 'Super admin' },
  operations: { ar: 'العمليات', en: 'Operations' },
  support: { ar: 'الدعم', en: 'Support' },
  finance: { ar: 'المالية', en: 'Finance' },
  financeManager: { ar: 'المدير المالي', en: 'Finance manager' },
  marketing: { ar: 'التسويق', en: 'Marketing' },
  supply: { ar: 'إدارة التوريد', en: 'Supply admin' },
  auditor: { ar: 'مدقق / مطّلع', en: 'Auditor / viewer' },
}

/** Short labels for the matrix head (Figma 46:5114 / 53:10455). */
export const ROLE_SHORT_LABELS = {
  ...ROLE_LABELS,
  financeManager: { ar: 'المدير المالي', en: 'Finance mgr' },
  supply: { ar: 'التوريد', en: 'Supply' },
  auditor: { ar: 'مدقق', en: 'Auditor' },
}

/** Settings › Roles: the 8 roles, reading order. */
export const ADMIN_ROLES = ROLES.map((key) => ({
  key,
  ...(key === 'super' ? { locked: true } : {}),
  label: ROLE_SHORT_LABELS[key],
}))

/** The 13 areas (rows), reading order. V1.5 adds «تتبّع الزيارات المنزلية» after «الحجوزات والتذاكر» (A 46:5438). */
export const ADMIN_AREAS = [
  { key: 'users', label: { ar: 'المستخدمين', en: 'Users' } },
  { key: 'providers', label: { ar: 'المزودين والجمعيات', en: 'Providers & charities' } },
  { key: 'bookings', label: { ar: 'الحجوزات والتذاكر', en: 'Bookings & tickets' } },
  { key: 'homeVisitTracking', label: { ar: 'تتبّع الزيارات المنزلية', en: 'Home visit tracking' } },
  { key: 'refunds', label: { ar: 'المبالغ المستردة', en: 'Refunds' } },
  { key: 'settlements', label: { ar: 'التسويات', en: 'Settlements' } },
  { key: 'commissions', label: { ar: 'العمولات والنقاط', en: 'Commissions & points' } },
  { key: 'growth', label: { ar: 'البانرات والإشعارات', en: 'Banners and notifications' } },
  { key: 'shipping', label: { ar: 'الشحن ونوف', en: 'Shipping & Noof' } },
  { key: 'supply', label: { ar: 'نبضي للتوريد', en: 'Nabdi Supply' } },
  { key: 'reports', label: { ar: 'التقارير', en: 'Reports' } },
  { key: 'team', label: { ar: 'الفريق والإعدادات', en: 'Team & settings' } },
  { key: 'audit', label: { ar: 'سجل التدقيق', en: 'Audit log' } },
]

const F = 'full'
const V = 'view'
const N = 'none'
/** Figma cells, role order as ADMIN_ROLES. Limits are text values. */
export const ADMIN_ROLE_CELLS = Object.fromEntries(
  Object.entries({
    users: [F, V, F, V, V, N, N, V],
    providers: [F, F, V, V, V, N, N, V],
    bookings: [F, F, F, V, V, N, N, V],
    homeVisitTracking: [F, F, F, V, V, N, N, V], // auditor «عرض*»: CELL_NOTES
    refunds: [F, N, { ar: 'لين 500', en: 'Up to 500' }, { ar: 'لين 2,000', en: 'Up to 2,000' }, F, N, N, V],
    settlements: [F, N, N, { ar: 'تجهيز', en: 'Prepare' }, { ar: 'اعتماد', en: 'Approve' }, N, N, V],
    commissions: [F, N, N, V, F, N, N, V],
    growth: [F, N, N, N, N, F, N, V],
    shipping: [F, F, { ar: 'التحويلات', en: 'Handovers' }, N, N, N, N, V],
    supply: [F, N, N, V, V, N, F, V],
    reports: [F, N, N, F, F, N, N, V],
    team: [F, N, N, N, N, N, N, V],
    audit: [F, N, N, N, V, N, N, V],
  }).map(([area, row]) => [area, Object.fromEntries(ADMIN_ROLES.map((r, i) => [r.key, row[i]]))]),
)

/**
 * Footnoted cells (V1.5): the matrix shows «عرض*» and the legend line. The auditor's «تتبّع الزيارات المنزلية» is View
 * without the live location (home-visits.js canSeeLiveLocation / LIVE_HIDDEN_ROLES).
 */
export const CELL_NOTES = {
  homeVisitTracking: {
    auditor: { mark: '*', note: { ar: 'بدون الموقع المباشر، خط السير والملخص بس.', en: 'No live location, only the timeline and summary.' } },
  },
}
/** The footnote of a cell, or null. */
export const cellNote = (area, role) => CELL_NOTES[area]?.[role] ?? null

/** `?as=<role>` (brief §6i): a role key, or null. Wave 1 maps it to that role's seeded admin. */
export function roleOverride(as) {
  return ROLES.includes(as) ? { role: as } : null
}

/* ------------------------------------------------------------------ access (one source: the store's matrix) */

// Wave 9 (WAVE9_MAP §17 decisions 1–2): the matrix lives in the store (`data.roleMatrix`, seeded from ADMIN_ROLE_CELLS) and
// is the single source of access — sidebar modules, Settings sections and every action read it, so a matrix save on
// Settings › Roles «يطبّق الحين». Every helper takes an optional `matrix`; without one it reads the live store document
// through the source the store registers (registerMatrixSource), falling back to the seed cells (prerender, pure tests).
let matrixSource = null
/** The store registers `() => state.data.roleMatrix` (store.js). Tests may pass null to forget it. */
export function registerMatrixSource(fn) {
  matrixSource = typeof fn === 'function' ? fn : null
}
/** The matrix in force: the given one, else the store's, else the seed cells. */
export function activeMatrix(matrix) {
  if (matrix) return matrix
  try {
    return matrixSource?.() ?? ADMIN_ROLE_CELLS
  } catch {
    return ADMIN_ROLE_CELLS
  }
}

/** Cell of the matrix for a role and area: 'full' | 'view' | 'none' | { ar, en } (a limited right, e.g. «لين 500»). */
export const accessLevel = (role, area, matrix) => activeMatrix(matrix)[area]?.[role] ?? 'none'
const opens = (role, area, matrix) => accessLevel(role, area, matrix) !== 'none'
/** A limited cell («لين 500», «تجهيز», «التحويلات»): neither full, view nor none. */
export const isLimited = (cell) => Boolean(cell) && typeof cell === 'object'
/** Can the role change things in the area (full or a limited right)? View and none can't. */
export const actsIn = (role, area, matrix) => {
  const c = accessLevel(role, area, matrix)
  return c === 'full' || isLimited(c)
}

/**
 * Documented exceptions to the matrix (kept as code rules, WAVE9_MAP §14.1 / §17.2):
 * - financeManagerShipping: the finance manager opens Shipping to set zone fees (Wave 1 user decision, flow 18) although
 *   «الشحن ونوف» is «—» for the role. The fee actions (zone.edit / zone.new / shipping.fees) ride on the role's
 *   «العمولات والنقاط» right, so the exception holds while that cell lets the finance manager act.
 * - shippingHandovers: a limited «الشحن ونوف» cell («التحويلات», support) opens Noof only, not Shipping.
 * - exportsOnView: report.export and audit.export are reading rights — a View cell is enough for the roles listed
 *   (the auditor exports reports and the audit log, the finance manager the audit log).
 */
export const ACCESS_EXCEPTIONS = {
  financeManagerShipping: { role: 'financeManager', module: 'shipping', area: 'commissions' },
  shippingHandovers: { area: 'shipping', module: 'noof' },
  exportsOnView: ['report.export', 'audit.export', 'report.open'],
}

/**
 * Sidebar modules a role can open (brief §6i: hidden from its sidebar otherwise). Derived from the matrix areas, with the
 * 26-flow table where a module spans areas: Noof handovers belong to support too (flow 19), Finance follows
 * settlements/commissions (support's ≤ 500 refunds happen on the booking's refund page). Dashboard is always on.
 */
export const MODULE_AREAS = {
  dashboard: () => true,
  users: (r, m) => opens(r, 'users', m),
  providers: (r, m) => opens(r, 'providers', m),
  charities: (r, m) => opens(r, 'providers', m),
  bookings: (r, m) => opens(r, 'bookings', m),
  finance: (r, m) => opens(r, 'settlements', m) || opens(r, 'commissions', m),
  banners: (r, m) => opens(r, 'growth', m),
  notifications: (r, m) => opens(r, 'growth', m),
  // «الشحن ونوف»: full / view open Shipping; a limited cell (support «التحويلات») is Noof only. Exception: the finance
  // manager opens Shipping for zone fees while their commissions cell lets them act (ACCESS_EXCEPTIONS).
  shipping: (r, m) => {
    const c = accessLevel(r, 'shipping', m)
    if (c === 'full' || c === 'view') return true
    const ex = ACCESS_EXCEPTIONS.financeManagerShipping
    return r === ex.role && actsIn(r, ex.area, m)
  },
  noof: (r, m) => opens(r, 'shipping', m),
  supply: (r, m) => opens(r, 'supply', m),
  reports: (r, m) => opens(r, 'reports', m),
  // Settings opens for «الفريق والإعدادات» OR «سجل التدقيق» (the finance manager: Audit log only, SETTINGS_SECTION_AREA).
  settings: (r, m) => opens(r, 'team', m) || opens(r, 'audit', m),
  // Not in the sidebar: every admin has their own alerts, help and profile («ملفي الشخصي» = /settings/team/<me>).
  alerts: () => true,
  help: () => true,
}

export const canOpen = (role, module, matrix) => Boolean(MODULE_AREAS[module]?.(role, activeMatrix(matrix)))
export const hiddenModulesFor = (role, matrix) => Object.keys(MODULE_AREAS).filter((m) => !canOpen(role, m, matrix))

/** Settings sections → the matrix area that opens them (WAVE9_MAP §17.2). */
export const SETTINGS_SECTION_AREA = { team: 'team', roles: 'team', audit: 'audit', cities: 'team', vat: 'team', integrations: 'team' }
export const SETTINGS_SECTIONS = Object.keys(SETTINGS_SECTION_AREA)
export const canOpenSettingsSection = (role, section, matrix) => {
  const area = SETTINGS_SECTION_AREA[section]
  return Boolean(area) && opens(role, area, activeMatrix(matrix))
}
/** The Settings sections a role sees in its side nav, in order (the finance manager: ['audit']). */
export const settingsSectionsFor = (role, matrix) => SETTINGS_SECTIONS.filter((s) => canOpenSettingsSection(role, s, matrix))
/** What bare /settings shows: the first section the role opens (Admin team, or Audit log for the finance manager). */
export const settingsLanding = (role, matrix) => settingsSectionsFor(role, matrix)[0] ?? null
/** An admin page /settings/team/<id>: the own profile always («ملفي الشخصي»), any other with the team area. */
export const canOpenAdminPage = (role, adminId, selfId, matrix) => (Boolean(selfId) && adminId === selfId) || canOpenSettingsSection(role, 'team', matrix)

/**
 * Actions from the 26-flow table (DESIGN_LOG "Roles"). Roles that may DO the action with the seed matrix; everyone who
 * can open the page sees it, disabled with the role tooltip (§6b). The auditor never acts (exports aside). Waves add
 * their actions here, and their matrix area in ACTION_AREA.
 */
export const ACTIONS = {
  // 2–5 providers
  'provider.invite': ['super', 'operations'],
  'provider.review': ['super', 'operations'],
  'provider.contract': ['super', 'operations'],
  'provider.commission': ['super', 'financeManager'],
  'provider.message': ['super', 'operations', 'support'],
  'provider.suspend': ['super', 'operations'],
  // 6 charities
  'charity.invite': ['super', 'operations'],
  'charity.review': ['super', 'operations'],
  'charity.commission': ['super', 'financeManager'],
  'charity.suspend': ['super', 'operations'],
  'charity.message': ['super', 'operations', 'support'],
  // 7–8 users
  'user.block': ['super', 'support'],
  'user.points': ['super', 'support'],
  'user.message': ['super', 'support'],
  // 9–11 bookings, tickets, refunds (refund approval by amount: see refundApprovers in refunds.js)
  'booking.message': ['super', 'operations', 'support'],
  'ticket.handle': ['super', 'support', 'operations'],
  // 27 home visit tracking (V1.5): message the provider about a visit, send the patient the tracking link
  'homeVisit.messageProvider': ['super', 'operations', 'support'],
  'homeVisit.sendLink': ['super', 'operations', 'support'],
  'refund.request': ['super', 'support', 'finance', 'financeManager'], // matrix: operations has no refunds
  // 12–14 finance
  'settlement.prepare': ['super', 'finance', 'financeManager'],
  'settlement.approve': ['financeManager'],
  'rules.edit': ['super', 'financeManager'],
  'offNabdi.decide': ['super', 'finance', 'financeManager'],
  // Wave 5: «راسل المزود» on a settlement exception (B 1022:6815) sits on the Finance page.
  'settlement.message': ['super', 'finance', 'financeManager'],
  // 15–17 growth
  'banner.edit': ['super', 'marketing'],
  'template.edit': ['super', 'marketing'],
  'campaign.send': ['super', 'marketing'],
  'notifications.matrix': ['super', 'marketing'],
  // Wave 7 (flows 15–17, WAVE7_MAP §13, §17). Banner actions (publish / schedule, pause / resume, end, duplicate, Home
  // order) and template / campaign steps = marketing + super; the auditor (growth: view) sees them disabled.
  'banner.publish': ['super', 'marketing'],
  'banner.pause': ['super', 'marketing'],
  'banner.end': ['super', 'marketing'],
  'banner.duplicate': ['super', 'marketing'],
  'banner.reorder': ['super', 'marketing'],
  'template.test': ['super', 'marketing'],
  'campaign.schedule': ['super', 'marketing'],
  'campaign.cancel': ['super', 'marketing'],
  // Resend / send by another channel (§17.11): support handles patients too. Support has no Notifications access
  // (matrix growth: —), so its right applies where a message is reachable from a module it opens (Users).
  'message.resend': ['super', 'marketing', 'support'],
  // 18–19 shipping, Noof
  'shipping.handle': ['super', 'operations'],
  'shipping.fees': ['super', 'financeManager'],
  'noof.handle': ['super', 'operations', 'support'],
  'noof.settings': ['super', 'operations'],
  // Wave 8 (flows 18–19, DESIGN_LOG "Flow → roles"; WAVE8_MAP §13, §15). Shipping: operations acts on shipments and
  // settings, the finance manager on zone fees (edit / new); the auditor sees every button disabled. Noof: support and
  // operations handle conversations (take over, reply, hand back, ticket); knowledge and handover rules = operations.
  'shipping.notify': ['super', 'operations'],
  'shipping.ticket': ['super', 'operations'],
  'shipping.settings': ['super', 'operations'],
  'zone.edit': ['super', 'financeManager'],
  'zone.new': ['super', 'financeManager'],
  'noof.takeOver': ['super', 'operations', 'support'],
  'noof.reply': ['super', 'operations', 'support'],
  'noof.handBack': ['super', 'operations', 'support'],
  'noof.ticket': ['super', 'operations', 'support'],
  'noof.knowledge': ['super', 'operations'],
  'noof.rules': ['super', 'operations'],
  // 20–21 Supply
  'supplier.review': ['super', 'supply'],
  'supply.dispute': ['super', 'supply'],
  'supply.commission': ['super', 'supply'],
  'supply.catalogue': ['super', 'supply'],
  'supply.noof': ['super', 'supply'],
  // Wave 6 (flows 20–21; approve / return / reject = supplier.review). Finance, finance manager and auditor see them disabled.
  'supplier.invite': ['super', 'supply'],
  'supplier.suspend': ['super', 'supply'],
  'supply.blockBuying': ['super', 'supply'],
  'supply.message': ['super', 'supply'],
  // 22–23 settings (Wave 9, WAVE9_MAP §17.3): the team, the matrix and the platform settings = the super admin
  // («الفريق والإعدادات» is Full for super only). The auditor sees every button disabled.
  'admin.invite': ['super'],
  'admin.resend': ['super'],
  'admin.cancelInvite': ['super'],
  'admin.role': ['super'],
  'admin.pause': ['super'],
  'admin.resume': ['super'],
  'admin.password': ['super'],
  'admin.signOut': ['super'],
  'roles.matrix': ['super'],
  'platform.edit': ['super'],
  'city.edit': ['super'],
  'invoice.edit': ['super'],
  'integration.test': ['super'],
  'integration.key': ['super'],
  // Audit log export (CSV of the filtered rows): everyone who opens the Audit log (super, finance manager, auditor).
  'audit.export': ['super', 'financeManager', 'auditor'],
  // Own alerts and help: every admin, on their own items.
  'alerts.read': ROLES,
  'alerts.prefs': ROLES,
  'help.contact': ROLES,
  // 24 reports
  'report.export': ['super', 'finance', 'financeManager', 'auditor'],
  // Opening Reports from another page's button (e.g. Dashboard «التقارير»): whoever opens Reports (matrix).
  'report.open': ROLES,
}

/**
 * The matrix area each action needs (null = not bound to one area: own alerts / help, and message.resend, which follows
 * the module the message is reached from). The message actions on providers / charities / bookings ride on «الحجوزات
 * والتذاكر» (who talks to patients and providers about bookings: super, operations, support).
 */
export const ACTION_AREA = {
  'provider.invite': 'providers',
  'provider.review': 'providers',
  'provider.contract': 'providers',
  'provider.commission': 'commissions',
  'provider.message': 'bookings',
  'provider.suspend': 'providers',
  'charity.invite': 'providers',
  'charity.review': 'providers',
  'charity.commission': 'commissions',
  'charity.suspend': 'providers',
  'charity.message': 'bookings',
  'user.block': 'users',
  'user.points': 'users',
  'user.message': 'users',
  'booking.message': 'bookings',
  'ticket.handle': 'bookings',
  'homeVisit.messageProvider': 'homeVisitTracking',
  'homeVisit.sendLink': 'homeVisitTracking',
  'refund.request': 'refunds',
  'settlement.prepare': 'settlements',
  'settlement.approve': 'settlements',
  'rules.edit': 'commissions',
  'offNabdi.decide': 'settlements',
  'settlement.message': 'settlements',
  'banner.edit': 'growth',
  'template.edit': 'growth',
  'campaign.send': 'growth',
  'notifications.matrix': 'growth',
  'banner.publish': 'growth',
  'banner.pause': 'growth',
  'banner.end': 'growth',
  'banner.duplicate': 'growth',
  'banner.reorder': 'growth',
  'template.test': 'growth',
  'campaign.schedule': 'growth',
  'campaign.cancel': 'growth',
  'message.resend': null,
  'shipping.handle': 'shipping',
  // Zone fees: the finance manager exception (ACCESS_EXCEPTIONS.financeManagerShipping) — fees are a money right.
  'shipping.fees': 'commissions',
  'zone.edit': 'commissions',
  'zone.new': 'commissions',
  'noof.handle': 'shipping',
  'noof.settings': 'shipping',
  'shipping.notify': 'shipping',
  'shipping.ticket': 'shipping',
  'shipping.settings': 'shipping',
  'noof.takeOver': 'shipping',
  'noof.reply': 'shipping',
  'noof.handBack': 'shipping',
  'noof.ticket': 'shipping',
  'noof.knowledge': 'shipping',
  'noof.rules': 'shipping',
  'supplier.review': 'supply',
  'supply.dispute': 'supply',
  'supply.commission': 'supply',
  'supply.catalogue': 'supply',
  'supply.noof': 'supply',
  'supplier.invite': 'supply',
  'supplier.suspend': 'supply',
  'supply.blockBuying': 'supply',
  'supply.message': 'supply',
  'admin.invite': 'team',
  'admin.resend': 'team',
  'admin.cancelInvite': 'team',
  'admin.role': 'team',
  'admin.pause': 'team',
  'admin.resume': 'team',
  'admin.password': 'team',
  'admin.signOut': 'team',
  'roles.matrix': 'team',
  'platform.edit': 'team',
  'city.edit': 'team',
  'invoice.edit': 'team',
  'integration.test': 'team',
  'integration.key': 'team',
  'audit.export': 'audit',
  'alerts.read': null,
  'alerts.prefs': null,
  'help.contact': null,
  'report.export': 'reports',
  'report.open': 'reports',
}

/**
 * Rights a Full cell does NOT grant to unlisted roles (segregation of duties): only the «اعتماد» holder approves a
 * settlement — the super admin's Full settlements cell prepares, it doesn't approve (flow 13).
 */
export const LISTED_ONLY = new Set(['settlement.approve'])

/**
 * Can `role` do `action` under the matrix in force?
 *  - no area → the ACTIONS list;
 *  - the role's cell is «—» → no; «عرض» → no, except the reading rights in ACCESS_EXCEPTIONS.exportsOnView for the
 *    roles listed;
 *  - Full → yes (a right granted on Settings › Roles applies now), except LISTED_ONLY actions;
 *  - a limited cell → only the roles listed (the limit itself — «لين 500», «تجهيز» — is the module's rule).
 * With the seed matrix this is exactly the 26-flow table (unit-tested for every role × action).
 */
export function can(role, action, matrix) {
  if (!(action in ACTIONS)) return false
  const listed = ACTIONS[action].includes(role)
  const area = ACTION_AREA[action]
  if (!area) return listed
  const cell = accessLevel(role, area, matrix)
  if (cell === 'none') return false
  if (cell === 'view') return listed && ACCESS_EXCEPTIONS.exportsOnView.includes(action)
  if (cell === 'full') return listed || !LISTED_ONLY.has(action)
  return listed
}
