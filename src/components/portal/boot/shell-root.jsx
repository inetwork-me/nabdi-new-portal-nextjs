'use client'

// The portal shell fed from the store (brief §5d): signed-in admin, sidebar counts, unread dot, the saved
// sidebar ⇄ rail choice, and «سجّلي خروجك» → Sign in. Signed out → Sign in (client redirect; static export).
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { useStore, useHydrated, shallowEqual } from '@/lib/store/use-store'
import { setSidebarCollapsed, signOut } from '@/lib/store/actions'
import { currentUser } from '@/lib/domain/session'
import { hiddenModulesFor } from '@/lib/domain/roles'
import { navCounts, hasUnread } from '@/lib/domain/counts'
import { ROLE_LABELS } from '@/lib/domain/roles'
import { CrumbsProvider } from '@/components/portal/app-shell/page-crumbs'
import { AppShell } from '@/components/portal/app-shell/app-shell'
import { RestorePath } from './restore-path'
import { useFlushToasts } from '@/lib/pending-toast'

function useShell() {
  const user = useStore(currentUser)
  const counts = useStore(navCounts, shallowEqual)
  const unread = useStore(hasUnread)
  const sidebarCollapsed = useStore((s) => s.prefs.sidebarCollapsed)
  return React.useMemo(
    () => ({
      // The admin's own title as drawn («مشرفة عامة»), else the role label.
      user: user && { id: user.id, name: user.name, initials: user.initials, role: user.title ?? ROLE_LABELS[user.role], viewAs: user.viewAs ?? null },
      // Pages this role can't open are hidden from its sidebar (brief §6i); their counts go with them.
      hiddenModules: hiddenModulesFor(user?.role ?? 'super'),
      counts,
      unread,
      sidebarCollapsed,
    }),
    [user, counts, unread, sidebarCollapsed],
  )
}

export function ShellRoot({ children }) {
  const router = useRouter()
  const hydrated = useHydrated()
  const signedIn = useStore((s) => s.session.signedIn)
  const shell = useShell()
  useFlushToasts(hydrated && signedIn)
  React.useEffect(() => {
    if (hydrated && !signedIn) router.replace('/sign-in')
  }, [hydrated, signedIn, router])

  const onLogout = () => {
    signOut()
    router.replace('/sign-in')
  }

  return (
    <CrumbsProvider>
      <RestorePath />
      <AppShell shell={shell} onCollapsedChange={setSidebarCollapsed} onLogout={onLogout}>
        {children}
      </AppShell>
    </CrumbsProvider>
  )
}
