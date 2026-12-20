'use client'

// Role-only provider actions (brief §6b / §6i, roles.js ACTIONS): never hidden — a role without the right sees the
// action disabled with the tooltip naming who can do it (providers.deny.*).
import { useTranslations } from 'next-intl'
import { useAccess } from '@/lib/domain/session'

const ACTION = { invite: 'provider.invite', message: 'provider.message', suspend: 'provider.suspend', commission: 'provider.commission' }

/** → { role, allowed(key), reason(key) } with key = invite | message | suspend | commission. reason = null when allowed. */
export function useProviderAccess() {
  const t = useTranslations('providers.deny')
  const { role, can } = useAccess()
  const allowed = (key) => can(ACTION[key])
  return { role, allowed, reason: (key) => (allowed(key) ? null : t(key)) }
}
