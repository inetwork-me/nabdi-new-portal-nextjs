'use client'

// Role-only Finance actions (brief §6b / §6i, roles.js ACTIONS; WAVE5_MAP §17.9): settlement.prepare (super · finance ·
// finance manager), settlement.approve (finance manager only: «يعتمدها المدير المالي»), settlement.message (super ·
// finance · finance manager), rules.edit (super · finance manager), offNabdi.decide (super · finance · finance manager),
// report.export (+ auditor). Never hidden: a role without the right sees the action disabled with the reason as a
// tooltip. The auditor acts on nothing (export only) and reads «المدقق يشوف بس» / "Auditors can only view".
import { useTranslations } from 'next-intl'
import { useAccess } from '@/lib/domain/session'

export const FINANCE_ACTIONS = ['settlement.prepare', 'settlement.approve', 'settlement.message', 'rules.edit', 'offNabdi.decide', 'report.export']

/** → { role, isAuditor, allowed(key), reason(key) }. key = a roles.js action. reason = null when allowed. */
export function useFinanceAccess() {
  const t = useTranslations('finance.deny')
  const { role, can } = useAccess()
  const allowed = (key) => can(key)
  const reason = (key) => {
    if (allowed(key)) return null
    if (role === 'auditor') return t('auditor')
    return t.has(key) ? t(key) : t('auditor')
  }
  return { role, isAuditor: role === 'auditor', allowed, reason }
}
