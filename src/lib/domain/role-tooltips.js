// One role tooltip for every role-only action (brief §6b / §6g «visible but disabled with tooltip»; WAVE10 §3.3e).
// Before Wave 10 each module wrote its own sentence (105 strings, 4 styles, «التشغيل» vs «العمليات»). Now:
//   only    «هذا الإجراء للعمليات والمشرف العام بس» / "Only operations and the super admin can do this" — the roles that
//           CAN do the action under the matrix in force (roles.js can()), in ROLES order with the super admin last;
//   auditor «المدقق يشوف بس» / "Auditors can only view" — the read-only role, everywhere (WAVE8_REVIEW nit 5);
//   nobody  no role can do it under the current matrix («ما أحد يقدر يسوّي هذا بالصلاحيات الحالية»).
// Role names come from one message group (pages.roleTips.names, definite forms of the roles matrix labels: «العمليات»,
// never «التشغيل»). State reasons («لازم تكتمل المستندات أول», «{name} ماسكة المحادثة») stay in their modules.
import { ACTIONS, ROLES, can } from './roles'

/** Roles listed in a tooltip: ROLES order, the super admin last (Figma «… والمشرف العام بس»). */
export const TOOLTIP_ROLE_ORDER = [...ROLES.filter((r) => r !== 'super'), 'super']

/**
 * Who-can-do-it for `action`, seen by `role`: null when the role can do it, else { kind: 'only' | 'auditor' | 'nobody',
 * roles } (roles = the roles that can, tooltip order). Keys outside roles.js ACTIONS (module exports) → null: the
 * module keeps its own rule for those.
 */
export function roleTooltip(action, role, matrix) {
  if (!(action in ACTIONS) || can(role, action, matrix)) return null
  const roles = TOOLTIP_ROLE_ORDER.filter((r) => can(r, action, matrix))
  if (role === 'auditor') return { kind: 'auditor', roles }
  return { kind: roles.length ? 'only' : 'nobody', roles }
}

/**
 * The role list as one phrase. names(role) → definite name («المشرف العام» / "the super admin"); AR prefixes the first
 * with «ل» («للعمليات والدعم والمشرف العام»), EN joins "operations, support and the super admin".
 */
export function roleListText(roles, locale, names, and = locale === 'ar' ? 'و' : 'and') {
  const list = roles.map(names)
  if (locale === 'ar') {
    if (!list.length) return ''
    const [first, ...rest] = list
    const lam = first.startsWith('ال') ? `لل${first.slice(2)}` : `ل${first}`
    return [lam, ...rest.map((n) => `${and}${n}`)].join(' ')
  }
  if (list.length <= 1) return list[0] ?? ''
  return `${list.slice(0, -1).join(', ')} ${and} ${list[list.length - 1]}`
}

/**
 * The tooltip text. t = a translator over `pages.roleTips` (next-intl useTranslations('pages.roleTips')).
 * → undefined when the role can do the action.
 */
export function roleTooltipText(action, role, matrix, t, locale) {
  const tip = roleTooltip(action, role, matrix)
  if (!tip) return undefined
  if (tip.kind === 'auditor') return t('auditor')
  if (tip.kind === 'nobody') return t('nobody')
  return t('only', { roles: roleListText(tip.roles, locale, (r) => t(`names.${r}`)) })
}
