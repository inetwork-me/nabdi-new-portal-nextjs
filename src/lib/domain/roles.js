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

/** The 12 areas (rows), reading order. */
export const ADMIN_AREAS = [
  { key: 'users', label: { ar: 'المستخدمين', en: 'Users' } },
  { key: 'providers', label: { ar: 'المزودين والجمعيات', en: 'Providers & charities' } },
  { key: 'bookings', label: { ar: 'الحجوزات والتذاكر', en: 'Bookings & tickets' } },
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

/** `?as=<role>` (brief §6i): a role key, or null. Wave 1 maps it to that role's seeded admin. */
export function roleOverride(as) {
  return ROLES.includes(as) ? { role: as } : null
}

/* ------------------------------------------------------------------ access (one source: matrix + 26-flow table) */

/** Cell of the matrix for a role and area: 'full' | 'view' | 'none' | { ar, en } (a limited right, e.g. «لين 500»). */
export const accessLevel = (role, area) => ADMIN_ROLE_CELLS[area]?.[role] ?? 'none'
const opens = (role, area) => accessLevel(role, area) !== 'none'

/**
 * Sidebar modules a role can open (brief §6i: hidden from its sidebar otherwise). Derived from the matrix areas, with the
 * 26-flow table where a module spans areas: Noof handovers belong to support too (flow 19), Finance follows
 * settlements/commissions (support's ≤ 500 refunds happen on the booking's refund page). Dashboard is always on.
 */
export const MODULE_AREAS = {
  dashboard: () => true,
  users: (r) => opens(r, 'users'),
  providers: (r) => opens(r, 'providers'),
  charities: (r) => opens(r, 'providers'),
  bookings: (r) => opens(r, 'bookings'),
  finance: (r) => opens(r, 'settlements') || opens(r, 'commissions'),
  banners: (r) => opens(r, 'growth'),
  notifications: (r) => opens(r, 'growth'),
  // Matrix «الشحن ونوف»: support only has handovers (Noof). The finance manager sets zone fees (flow 18) so opens Shipping too.
  shipping: (r) => ['super', 'operations', 'financeManager', 'auditor'].includes(r),
  noof: (r) => opens(r, 'shipping'),
  supply: (r) => opens(r, 'supply'),
  reports: (r) => opens(r, 'reports'),
  settings: (r) => opens(r, 'team'),
  // Not in the sidebar: every admin has their own alerts, help and profile.
  alerts: () => true,
  help: () => true,
}

export const canOpen = (role, module) => Boolean(MODULE_AREAS[module]?.(role))
export const hiddenModulesFor = (role) => Object.keys(MODULE_AREAS).filter((m) => !canOpen(role, m))

/**
 * Actions from the 26-flow table (DESIGN_LOG "Roles"). Roles that may DO the action; everyone who can open the page
 * sees it, disabled with the role tooltip (§6b). The auditor never acts. Waves add their actions here.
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
  // 22–23 settings
  'admin.invite': ['super'],
  'admin.role': ['super'],
  'platform.edit': ['super'],
  // 24 reports
  'report.export': ['super', 'finance', 'financeManager', 'auditor'],
  // Opening a module from another page's button (e.g. Dashboard «التقارير»).
  'report.open': ROLES.filter((r) => canOpen(r, 'reports')),
}

export const can = (role, action) => Boolean(ACTIONS[action]?.includes(role))
