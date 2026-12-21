'use client'

// Role-only campaign actions (roles.js ACTIONS: campaign.send = new / draft, campaign.schedule, campaign.cancel — super +
// marketing). The auditor (growth: view) sees every action, disabled with the role tooltip (pages.deny.*).
import { useAccess } from '@/lib/domain/session'

/** → { role, allowed(key), reason(key) } (reason = undefined when allowed, for the page-top `disabledReason`). */
export function useCampaignAccess() {
  const { role, can, deny } = useAccess()
  return { role, allowed: (key) => can(key), reason: (key) => (can(key) ? undefined : deny(key)) }
}
