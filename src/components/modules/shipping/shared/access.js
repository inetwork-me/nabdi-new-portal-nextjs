'use client'

// Role-only Shipping actions (brief §6b / §6g; roles.js ACTIONS 18): notify / ticket / print / settings = super +
// operations; zone edit / new = super + finance manager. Export is open to every role that opens Shipping (auditor too).
// Never hidden: a role without the right sees the action disabled with the reason as a tooltip (pages.deny.*); the
// auditor reads «المدقق يشوف بس».
import { useTranslations } from 'next-intl'
import { useAccess } from '@/lib/domain/session'
import { canExportShipping } from '@/lib/domain/shipping'

const DENY = {
  'shipping.notify': 'shipping.notify',
  'shipping.ticket': 'shipping.ticket',
  'shipping.settings': 'shipping.settings',
  'zone.edit': 'zone.edit',
  'zone.new': 'zone.new',
}

/** → { role, isAuditor, allowed(key), reason(key) }. key = a roles.js action or 'shipping.export'. */
export function useShipAccess() {
  const tp = useTranslations('pages.deny')
  const t = useTranslations('shipping.deny')
  const { role, can } = useAccess()
  const allowed = (key) => (key === 'shipping.export' ? canExportShipping(role) : can(key))
  const reason = (key) => {
    if (allowed(key)) return null
    if (role === 'auditor') return t('auditor')
    if (key === 'shipping.handle') return t('print')
    return DENY[key] ? tp(DENY[key]) : t('auditor')
  }
  return { role, isAuditor: role === 'auditor', allowed, reason }
}
