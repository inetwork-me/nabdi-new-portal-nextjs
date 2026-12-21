'use client'

// Role-only Noof settings actions (roles.js ACTIONS, WAVE8_MAP §13, §15 Roles): noof.knowledge (add / edit an answer)
// and noof.rules (handover rules + staff hours) = super + operations. Never hidden: a role without the right sees the
// action disabled with the reason as a tooltip (pages.deny.noof.*); the auditor reads the same who-can sentence (role-tooltips.js).
import { useAccess } from '@/lib/domain/session'

/** → { role, isAuditor, allowed(key), reason(key), canOpen(module) }. key = 'noof.knowledge' | 'noof.rules'. */
export function useNoofSettingsAccess() {
  const { role, can, canOpen, deny } = useAccess()
  const reason = (key) => (can(key) ? null : (deny(key) ?? null))
  return { role, isAuditor: role === 'auditor', allowed: can, reason, canOpen }
}
