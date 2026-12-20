'use client'

// Role-only user actions (brief §6b / §6i, roles.js ACTIONS user.block / user.points / user.message = super + support):
// never hidden — a role without the right sees the action disabled with the tooltip naming who can do it (users.deny.*).
import { useTranslations } from 'next-intl'
import { useAccess } from '@/lib/domain/session'

const ACTION = { block: 'user.block', points: 'user.points', message: 'user.message' }

/** → { role, allowed(key), reason(key) } with key = block | points | message. reason = null when allowed. */
export function useUserAccess() {
  const t = useTranslations('users.deny')
  const { role, can } = useAccess()
  const allowed = (key) => can(ACTION[key])
  return { role, allowed, reason: (key) => (allowed(key) ? null : t(key)) }
}
