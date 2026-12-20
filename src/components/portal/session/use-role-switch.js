'use client'

// Role switcher state (brief §6i; not drawn in Figma, a filled gap from DS parts). The 8 roles, each shown as its
// seeded admin «سارة العنزي · الدعم»; the current view is checked. select(role) sets session.asRole (the real
// admin's own role clears it), keeps the page when the new role can open it, else goes to the Dashboard, and always
// shows one toast.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { usePathname, useRouter } from '@/i18n/navigation'
import { useStore, shallowEqual } from '@/lib/store/use-store'
import { setAsRole } from '@/lib/store/actions'
import { adminForRole, realUser, currentRole } from '@/lib/domain/session'
import { ROLES, ROLE_LABELS } from '@/lib/domain/roles'
import { pick } from '@/lib/format'
import { notify } from '@/components/nabdi/notify'
import { canOpenPath, quietGuard } from './access'

const selectSwitch = (s) => ({ admins: s.data.admins, real: realUser(s), role: currentRole(s) })

export function useRoleSwitch() {
  const t = useTranslations('session.viewAs')
  const locale = useLocale()
  const router = useRouter()
  const pathname = usePathname()
  const { admins, real, role } = useStore(selectSwitch, shallowEqual)
  const realRole = real?.role ?? 'super'

  const standIn = React.useCallback(
    (r) => (r === realRole ? real : adminForRole(admins ?? [], r)),
    [admins, real, realRole],
  )

  const options = React.useMemo(
    () =>
      ROLES.map((r) => {
        const admin = standIn(r)
        const roleLabel = pick(ROLE_LABELS[r], locale)
        return {
          role: r,
          roleLabel,
          admin,
          // The admin's own drawn title when they have one («ريم الحربي · مشرفة عامة»), else the role label.
          label: admin ? t('item', { name: pick(admin.name, locale), role: pick(admin.title, locale) || roleLabel }) : roleLabel,
        }
      }),
    [standIn, locale, t],
  )

  const select = React.useCallback(
    (r) => {
      if (!ROLES.includes(r) || r === role) return
      const next = r === realRole ? null : r
      const admin = standIn(r)
      const roleLabel = pick(ROLE_LABELS[r], locale)
      const blocked = !canOpenPath(r, pathname, admin?.id)
      quietGuard()
      setAsRole(next)
      const title = next ? t('switched', { role: roleLabel }) : t('back', { name: pick(real?.name, locale) || roleLabel })
      if (blocked) {
        router.replace('/')
        notify.info(title, { description: t('redirected', { role: roleLabel }) })
      } else {
        notify.info(title)
      }
    },
    [role, realRole, standIn, locale, pathname, router, t, real],
  )

  return { role, options, select }
}
