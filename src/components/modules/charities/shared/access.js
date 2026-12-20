'use client'

// Role-only charity actions (brief §6b / §6i, roles.js ACTIONS 'charity.*'): never hidden — a role without the right
// sees the action disabled with the tooltip naming who can do it (charities.deny.*). Shared with the request pages:
// keep the API stable — useCharityAccess() → { role, allowed(key), reason(key) }.
import { useTranslations } from 'next-intl'
import { useAccess } from '@/lib/domain/session'

/** key → roles.js action. */
export const CHARITY_ACTION = {
  invite: 'charity.invite',
  review: 'charity.review',
  commission: 'charity.commission',
  suspend: 'charity.suspend',
  message: 'charity.message',
}

/** → { role, allowed(key), reason(key) } with key = invite | review | commission | suspend | message. reason = null when allowed. */
export function useCharityAccess() {
  const t = useTranslations('charities.deny')
  const { role, can } = useAccess()
  const allowed = (key) => can(CHARITY_ACTION[key])
  return { role, allowed, reason: (key) => (allowed(key) ? null : t(key)) }
}
