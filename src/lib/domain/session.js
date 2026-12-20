// The signed-in admin (with the ?as= view applied) read from the store.
import { useStore } from '@/lib/store/use-store'
import { roleOverride, ROLE_LABELS } from './roles'

export function currentUser(state) {
  const base = state.data.admins?.find((u) => u.id === state.session.userId) ?? null
  const o = roleOverride(state.session.asRole)
  // Under a role view the drawn title («مشرفة عامة») no longer fits: the shell falls back to the role label.
  return base && o ? { ...base, ...o, title: undefined } : base
}

export const useCurrentUser = () => useStore(currentUser)

export { ROLE_LABELS }
