'use client'

// Role-only Supply actions (brief §6b / §6i, roles.js ACTIONS; WAVE6_MAP §17 #10): supplier.review (approve / return /
// reject) · supplier.invite · supplier.suspend · supply.blockBuying · supply.message · supply.dispute ·
// supply.commission · supply.catalogue · supply.noof — all super + supply. Finance, finance manager and auditor open
// Supply read-only: every action stays visible, disabled with the reason as a tooltip. The auditor acts on nothing
// («المدقق يشوف بس»). Export ('supply.export', not a roles.js key) is open to every role that opens Supply.
import { useTranslations } from 'next-intl'
import { useAccess } from '@/lib/domain/session'
import { canExportSupply } from '@/lib/domain/supply-sections'

export const SUPPLY_ACTIONS = [
  'supplier.review',
  'supplier.invite',
  'supplier.suspend',
  'supply.blockBuying',
  'supply.message',
  'supply.dispute',
  'supply.commission',
  'supply.catalogue',
  'supply.noof',
  'supply.export',
]

/** → { role, isAuditor, allowed(key), reason(key) }. key = a roles.js action or 'supply.export'. reason = null when allowed. */
export function useSupplyAccess() {
  const t = useTranslations('supply.deny')
  const { role, can } = useAccess()
  const allowed = (key) => (key === 'supply.export' ? canExportSupply(role) : can(key))
  const reason = (key) => {
    if (allowed(key)) return null
    if (role === 'auditor') return t('auditor')
    return t.has(key) ? t(key) : t('auditor')
  }
  return { role, isAuditor: role === 'auditor', allowed, reason }
}
