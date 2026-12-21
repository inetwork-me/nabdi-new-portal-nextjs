// The signed-in admin, with the role view applied (brief §6i).
// session.userId stays the real admin (Reem). session.asRole (role switcher / ?as=) swaps in that role's seeded admin
// («سارة العنزي · الدعم»), so the user card, greeting, sidebar and role-only actions all follow it.
import { useLocale, useTranslations } from 'next-intl'
import { useStore } from '@/lib/store/use-store'
import { roleTooltipText, rolesTooltipText } from './role-tooltips'
import { ROLES, ROLE_LABELS, ADMIN_ROLE_CELLS, hiddenModulesFor, canOpen, can, settingsSectionsFor, canOpenSettingsSection } from './roles'

/** The seeded admin who stands for a role: the first active one, else any. */
export function adminForRole(admins = [], role) {
  const ofRole = admins.filter((a) => a.role === role)
  return ofRole.find((a) => (a.status ?? 'active') === 'active') ?? ofRole[0] ?? null
}

export function realUser(state) {
  return state.data.admins?.find((u) => u.id === state.session.userId) ?? null
}

export function currentUser(state) {
  const base = realUser(state)
  const as = state.session.asRole
  if (!base || !as || !ROLES.includes(as) || as === base.role) return base
  const stand = adminForRole(state.data.admins, as)
  return stand ? { ...stand, viewAs: as } : { ...base, role: as, title: undefined, viewAs: as }
}

/** true while the portal shows another role than the signed-in admin's own (drives the demo badge). */
export const isRoleView = (state) => Boolean(currentUser(state)?.viewAs)

export const currentRole = (state) => currentUser(state)?.role ?? 'super'

export const useCurrentUser = () => useStore(currentUser)
export const useCurrentRole = () => useStore(currentRole)
/** The roles matrix in force (Settings › Roles, store `data.roleMatrix`; the seed cells before Wave 9's slice). */
export const roleMatrix = (state) => state.data.roleMatrix ?? ADMIN_ROLE_CELLS
export const useRoleMatrix = () => useStore(roleMatrix)

/**
 * { role, matrix, can(action), deny(action) (role tooltip or undefined), canOpen(module), canOpenSection(settingsSection), sections (Settings side nav), hidden:
 * modules hidden from this role's sidebar }. Subscribes to the matrix, so a matrix save re-renders every role view.
 */
export function useAccess() {
  const role = useCurrentRole()
  const matrix = useRoleMatrix()
  const tip = useTranslations('pages.roleTips')
  const locale = useLocale()
  return {
    role,
    matrix,
    can: (a) => can(role, a, matrix),
    /** The role tooltip for a role-only action (role-tooltips.js), undefined when the role can do it (WAVE10 §3.3e). */
    deny: (a) => roleTooltipText(a, role, matrix, tip, locale),
    /** The same sentence for a per-record role list (e.g. a refund's approvers) and a pages.roleTips.verbs key. */
    denyFor: (roles, verb) => rolesTooltipText(roles, verb, tip, locale),
    canOpen: (m) => canOpen(role, m, matrix),
    canOpenSection: (s) => canOpenSettingsSection(role, s, matrix),
    sections: settingsSectionsFor(role, matrix),
    hidden: hiddenModulesFor(role, matrix),
  }
}

export { ROLE_LABELS }
