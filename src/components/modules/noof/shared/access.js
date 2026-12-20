'use client'

// Role-only Noof conversation actions (roles.js noof.takeOver / reply / handBack / ticket = super · operations ·
// support). Never hidden: a role without the right sees the action disabled with pages.deny.noof.* as the tooltip. The
// export is open to every role that opens Noof (canExportConversations).
import { useTranslations } from 'next-intl'
import { useAccess } from '@/lib/domain/session'
import { canExportConversations } from '@/lib/domain/noof'

/** → { role, allowed(key), reason(key) } (reason = undefined when allowed, for `disabledReason`). */
export function useNoofAccess() {
  const t = useTranslations('pages.deny')
  const { role, can } = useAccess()
  const allowed = (key) => (key === 'conversations.export' ? canExportConversations(role) : can(key))
  return { role, allowed, reason: (key) => (allowed(key) ? undefined : t(key)) }
}
