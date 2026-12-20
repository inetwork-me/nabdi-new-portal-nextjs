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
