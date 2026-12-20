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

/** `?as=<role>` (brief §6i): a role key, or null. Wave 1 maps it to that role's seeded admin. */
export function roleOverride(as) {
  return ROLES.includes(as) ? { role: as } : null
}
