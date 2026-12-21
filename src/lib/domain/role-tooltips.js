// One role tooltip for every role-only action (brief §6b / §6g «visible but disabled with tooltip»; WAVE10 §3.3e).
// Figma pattern, word for word (A 58:12149 / EN 59:13218, WAVE10_REVIEW M1): who can do it + the action —
//   only    «التشغيل والمشرف العام بس يدعون مزودين» / "Only operations and the super admin can invite providers".
//           The roles are the ones that CAN do the action under the matrix in force (roles.js can()), ROLES order with
//           the super admin last; the verb phrase is one key per action (pages.roleTips.verbs.<action>), and the AR verb
//           agrees with the subject through ICU plural on the role count («المدير المالي بس يعتمد التسوية» vs
//           «… بس يعتمدون»). The auditor reads the same who-can sentence (no separate «المدقق يشوف بس»).
//   nobody  no role can do it under the current matrix («ما أحد يقدر يسوّي هذا بالصلاحيات الحالية»).
// Role names come from one message group (pages.roleTips.names; operations = «التشغيل», as Figma draws it). State
// reasons («لازم تكتمل المستندات أول», «{name} ماسكة المحادثة») and amount ladders stay in their modules.
import { ACTIONS, ROLES, can, canOpenSettingsSection } from './roles'

/** Roles listed in a tooltip: ROLES order, the super admin last (Figma «… والمشرف العام بس»). */
export const TOOLTIP_ROLE_ORDER = [...ROLES.filter((r) => r !== 'super'), 'super']

/**
 * Pseudo-actions: rights that are not a roles.js ACTIONS key but get the same tooltip. audit.open = opening Settings ›
 * Audit log (Dashboard «افتح سجل التدقيق», WAVE10_REVIEW m4).
 */
export const PSEUDO_ACTIONS = {
  'audit.open': (role, matrix) => canOpenSettingsSection(role, 'audit', matrix),
}

/**
 * Verbs for rights whose roles are not one matrix answer but a per-record list, passed in by the module:
 * refund.approve = approversOf(refund) (the amount ladder, refund-flow.js). See rolesTooltipText.
 */
export const LISTED_VERBS = ['refund.approve']

/** Every key that has a tooltip verb (pages.roleTips.verbs): the ACTIONS keys + the pseudo-actions + LISTED_VERBS. */
export const TOOLTIP_ACTIONS = [...Object.keys(ACTIONS), ...Object.keys(PSEUDO_ACTIONS), ...LISTED_VERBS]

const allowedTo = (role, action, matrix) => (PSEUDO_ACTIONS[action] ? PSEUDO_ACTIONS[action](role, matrix) : can(role, action, matrix))

/**
 * Who-can-do-it for `action`, seen by `role`: null when the role can do it, else { kind: 'only' | 'nobody', roles }
 * (roles = the roles that can, tooltip order). Keys outside ACTIONS / PSEUDO_ACTIONS (module exports) → null: the
 * module keeps its own rule for those.
 */
export function roleTooltip(action, role, matrix) {
  if (!(action in ACTIONS) && !(action in PSEUDO_ACTIONS)) return null
  if (allowedTo(role, action, matrix)) return null
  const roles = TOOLTIP_ROLE_ORDER.filter((r) => allowedTo(r, action, matrix))
  return { kind: roles.length ? 'only' : 'nobody', roles }
}

/**
 * The role list as one phrase. names(role) → definite name («المشرف العام» / "the super admin"); AR joins with «و»
 * («التشغيل والدعم والمشرف العام»), EN "operations, support and the super admin".
 */
export function roleListText(roles, locale, names, and = locale === 'ar' ? 'و' : 'and') {
  const list = roles.map(names)
  if (locale === 'ar') return list.map((n, i) => (i ? `${and}${n}` : n)).join(' ')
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
  return rolesTooltipText(tip.roles, action, t, locale)
}

/** The same sentence for an explicit role list (any order; sorted to tooltip order). verb = a pages.roleTips.verbs key. */
export function rolesTooltipText(roles, verb, t, locale) {
  const list = TOOLTIP_ROLE_ORDER.filter((r) => roles.includes(r))
  if (!list.length) return t('nobody')
  return t('only', { roles: roleListText(list, locale, (r) => t(`names.${r}`)), verb: t(`verbs.${verb}`, { n: list.length }) })
}
