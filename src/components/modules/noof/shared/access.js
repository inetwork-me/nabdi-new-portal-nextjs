'use client'

// Role-only Noof conversation actions (roles.js noof.takeOver / reply / handBack / ticket = super · operations ·
// support). Never hidden: a role without the right sees the action disabled with pages.deny.noof.* as the tooltip. The
// export is open to every role that opens Noof (canExportConversations). The auditor reads the same who-can sentence (role-tooltips.js).
import { useAccess } from '@/lib/domain/session'
import { canExportConversations } from '@/lib/domain/noof'

/** → { role, allowed(key), reason(key) } (reason = undefined when allowed, for `disabledReason`). */
export function useNoofAccess() {
  const { role, can, deny } = useAccess()
  const allowed = (key) => (key === 'conversations.export' ? canExportConversations(role) : can(key))
  const reason = (key) => (allowed(key) ? undefined : (deny(key) ?? null))
  return { role, allowed, reason }
}
