// The signed-in admin, with the role view applied (brief §6i).
// session.userId stays the real admin (Reem). session.asRole (role switcher / ?as=) swaps in that role's seeded admin
// («سارة العنزي · الدعم»), so the user card, greeting, sidebar and role-only actions all follow it.
import { useStore } from '@/lib/store/use-store'
import { ROLES, ROLE_LABELS, hiddenModulesFor, canOpen, can } from './roles'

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
/** { role, can(action), canOpen(module), hidden: modules hidden from this role's sidebar } */
export function useAccess() {
  const role = useCurrentRole()
  return { role, can: (a) => can(role, a), canOpen: (m) => canOpen(role, m), hidden: hiddenModulesFor(role) }
}

export { ROLE_LABELS }
