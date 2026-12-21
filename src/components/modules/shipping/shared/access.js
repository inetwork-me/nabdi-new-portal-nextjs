'use client'

// Role-only Shipping actions (brief §6b / §6g; roles.js ACTIONS 18): notify / ticket / print / settings = super +
// operations; zone edit / new = super + finance manager. Export is open to every role that opens Shipping (auditor too).
// Never hidden: a role without the right sees the action disabled with the role tooltip (useAccess().deny, WAVE10
// §3.3e); the auditor reads «المدقق يشوف بس».
import { useTranslations } from 'next-intl'
import { useAccess } from '@/lib/domain/session'
import { canExportShipping } from '@/lib/domain/shipping'

/** → { role, isAuditor, allowed(key), reason(key) }. key = a roles.js action or 'shipping.export'. */
export function useShipAccess() {
  const t = useTranslations('shipping.deny')
  const { role, can, deny } = useAccess()
  const allowed = (key) => (key === 'shipping.export' ? canExportShipping(role) : can(key))
  const reason = (key) => (allowed(key) ? null : (deny(key) ?? t('auditor')))
  return { role, isAuditor: role === 'auditor', allowed, reason }
}
