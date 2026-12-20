'use client'

// Role-only Notifications actions (brief §6g, roles.js ACTIONS 15–17; WAVE7_MAP §15 Roles, §17.11): the matrix save
// (notifications.matrix), template edit / new (template.edit), test send (template.test), new campaign (campaign.send)
// = super + marketing; resend / another channel (message.resend) = super + marketing + support. The log export is open
// to every role that opens Notifications. Never hidden: a role without the right sees the action disabled with the
// reason as a tooltip; the auditor reads «المدقق يشوف بس».
import { useTranslations } from 'next-intl'
import { useAccess } from '@/lib/domain/session'
import { canExportLog } from '@/lib/domain/notifications'

/** → { role, isAuditor, allowed(key), reason(key) }. key = a roles.js action or 'messages.export'. */
export function useNotifyAccess() {
  const t = useTranslations('notifications.deny')
  const { role, can } = useAccess()
  const allowed = (key) => (key === 'messages.export' ? canExportLog(role) : can(key))
  const reason = (key) => {
    if (allowed(key)) return null
    if (role === 'auditor') return t('auditor')
    return key === 'message.resend' ? t('resend') : t('role')
  }
  return { role, isAuditor: role === 'auditor', allowed, reason }
}
