'use client'

// Role-only Settings actions (brief §6b / §6g; roles.js ACTIONS: city.edit · invoice.edit · integration.test ·
// integration.key = super; audit.export = super · finance manager · auditor). Never hidden: without the right the
// action shows disabled with the Figma short tooltip (settings.deny.*, «المشرف العام بس …»).
import { useAccess } from '@/lib/domain/session'

/** → { role, sections, allowed(action), reason(action) (undefined when allowed) }. */
export function useSettingsAccess() {
  const access = useAccess()
  const allowed = (action) => access.can(action)
  return { ...access, allowed, reason: (action) => (allowed(action) ? undefined : access.deny(action)) }
}
