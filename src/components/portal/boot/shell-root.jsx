'use client'

// The portal shell fed from the store (brief §5d): signed-in admin, sidebar counts, unread dot, the saved
// sidebar ⇄ rail choice, and «سجّلي خروجك» → Sign in. Signed out → Sign in (client redirect; static export).
// Wave 1: the role guard (brief §6i: a page the current role can't open → Dashboard + toast, `?as=` on load too; the
// admin's own profile stays open) and the 30-minute session expiry dialog (brief §5d, §6h).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { usePathname, useRouter } from '@/i18n/navigation'
import { useStore, useHydrated, shallowEqual } from '@/lib/store/use-store'
import { setSidebarCollapsed, signOut } from '@/lib/store/actions'
import { currentUser, roleMatrix } from '@/lib/domain/session'
import { hiddenModulesFor, ROLE_LABELS } from '@/lib/domain/roles'
import { navCounts, hasUnread } from '@/lib/domain/counts'
import { pick } from '@/lib/format'
import { notify } from '@/components/nabdi/notify'
import { CrumbsProvider } from '@/components/portal/app-shell/page-crumbs'
import { AppShell } from '@/components/portal/app-shell/app-shell'
import { SessionTimeout } from '@/components/portal/session/session-timeout'
import { canOpenPath, guardIsQuiet } from '@/components/portal/session/access'
import { BASE_PATH } from '@/lib/demo'
import { RestorePath } from './restore-path'
import { useFlushToasts } from '@/lib/pending-toast'

function useShell() {
  const user = useStore(currentUser)
  const counts = useStore(navCounts, shallowEqual)
  const unread = useStore(hasUnread)
  const sidebarCollapsed = useStore((s) => s.prefs.sidebarCollapsed)
  const matrix = useStore(roleMatrix)
  return React.useMemo(
    () => ({
      // The admin's own title as drawn («مشرفة عامة»), else the role label.
      user: user && { id: user.id, name: user.name, initials: user.initials, role: user.title ?? ROLE_LABELS[user.role], viewAs: user.viewAs ?? null },
      // Pages this role can't open are hidden from its sidebar (brief §6i); their counts go with them.
      hiddenModules: hiddenModulesFor(user?.role ?? 'super', matrix),
      counts,
      unread,
      sidebarCollapsed,
    }),
    [user, counts, unread, sidebarCollapsed, matrix],
  )
}

/** Role guard: false while the current role can't open this page (it is then replaced by the Dashboard + a toast). */
function useRoleGuard(active) {
  const t = useTranslations('session.viewAs')
  const locale = useLocale()
  const router = useRouter()
  const pathname = usePathname()
  const user = useStore(currentUser)
  const role = user?.role ?? 'super'
  const matrix = useStore(roleMatrix)
  const allowed = !active || canOpenPath(role, pathname, user?.id, matrix)
  const handled = React.useRef(null)
  React.useEffect(() => {
    if (allowed) {
      handled.current = null
      return
    }
    const key = `${role}|${pathname}`
    if (handled.current === key) return
    handled.current = key
    router.replace('/')
    // The role switcher already showed one toast for «switched + sent to the Dashboard».
    if (!guardIsQuiet()) notify.info(t('blocked', { role: pick(ROLE_LABELS[role], locale) }), { description: t('blockedBody') })
  }, [allowed, role, pathname, router, t, locale])
  return allowed
}

export function ShellRoot({ children }) {
  const router = useRouter()
  const hydrated = useHydrated()
  const signedIn = useStore((s) => s.session.signedIn)
  const shell = useShell()
  const leaving = React.useRef(false)
  useFlushToasts(hydrated && signedIn)
  const allowed = useRoleGuard(hydrated && signedIn)
  // A signed-out deep link goes to Sign in with ?next= so the admin comes back to it (brief §5d).
  React.useEffect(() => {
    if (!hydrated || signedIn || leaving.current) return
    const loc = window.location
    const base = BASE_PATH
    const path = loc.pathname.slice(loc.pathname.startsWith(base) ? base.length : 0).replace(/^\/(ar|en)(?=\/|$)/, '') || '/'
    const next = path + loc.search
    router.replace(next === '/' ? '/sign-in' : `/sign-in?next=${encodeURIComponent(next)}`)
  }, [hydrated, signedIn, router])

  /** Sign out, then go to `href` (logout, session expired: «ادخل من جديد» carries ?next=). */
  const leave = (href) => {
    leaving.current = true
    signOut()
    router.replace(href)
  }

  return (
    <CrumbsProvider>
      <RestorePath />
      <AppShell shell={shell} onCollapsedChange={setSidebarCollapsed} onLogout={() => leave('/sign-in')}>
        {/* A page the role can't open isn't rendered while the guard sends it to the Dashboard. */}
        {allowed ? children : null}
      </AppShell>
      <SessionTimeout active={hydrated && signedIn} onLeave={leave} />
    </CrumbsProvider>
  )
}
