'use client'

// The portal shell (brief §5d; Shell 8:54 · 8:2202 · 8:2610 · 8:2870 · 8:3131 · 8:3623, EN 11:2014…).
//   ≥1024: Portal Sidebar (256) on the logical start; its collapse button swaps to the Portal Rail (64) and back.
//          The choice is remembered (prefs.sidebarCollapsed through `onCollapsedChange`, the store in Wave 1).
//   <1024: the Rail (tablet 8:2870); its expand button opens the full Sidebar as an overlay = DS Sheet from the logical
//          start over the scrim (8:3131: scrim / Esc / collapse / a nav link close it, focus goes back to expand).
//   Header: crumbs from the page (<PageCrumbs>) or the route fallback · search · language · bell · avatar → User menu.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { usePathname } from '@/i18n/navigation'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { PortalSidebar } from '@/components/portal/portal-sidebar'
import { PortalRail } from '@/components/portal/portal-rail'
import { PortalHeader } from '@/components/portal/portal-header'
import { useNavCountsHidden, useNavHref, usePageCrumbs } from '@/components/portal/app-shell/page-crumbs'

const DESKTOP = '(min-width: 1024px)'

/**
 * shell = { charity, user, counts, unread, hiddenModules, sidebarCollapsed }.
 * onCollapsedChange(next): persist the sidebar ⇄ rail choice. onLogout: user menu «سجّلي خروجك».
 */
export function AppShell({ shell = {}, onCollapsedChange, onLogout, children }) {
  const t = useTranslations('shell')
  const pageCrumbs = usePageCrumbs()
  const countsHidden = useNavCountsHidden() // Dashboard first run: no sidebar counters (design log)
  const navHref = useNavHref()
  const expandRef = React.useRef(null)
  const rootRef = React.useRef(null)

  /* ---------- sidebar ⇄ rail (≥1024), overlay (<1024) ---------- */
  const [collapsed, setCollapsed] = React.useState(Boolean(shell.sidebarCollapsed))
  const [syncedFrom, setSyncedFrom] = React.useState(shell.sidebarCollapsed)
  if (shell.sidebarCollapsed !== syncedFrom) {
    // The saved choice arrived (the store loads after the first render).
    setSyncedFrom(shell.sidebarCollapsed)
    setCollapsed(Boolean(shell.sidebarCollapsed))
  }
  const [overlay, setOverlay] = React.useState(false)
  const pathname = usePathname()
  const [overlayPath, setOverlayPath] = React.useState(pathname)
  if (pathname !== overlayPath) {
    setOverlayPath(pathname)
    setOverlay(false)
  }

  const focusIn = (selector) => requestAnimationFrame(() => rootRef.current?.querySelector(selector)?.focus())
  const persistCollapsed = (next) => {
    setCollapsed(next)
    // The pressed button unmounts: move focus to its twin (expand ⇄ collapse).
    focusIn(next ? '[data-shell-nav] [data-slot="portal-rail"] [data-shell-toggle]' : '[data-shell-nav] [data-slot="portal-sidebar"] [data-shell-toggle]')
    onCollapsedChange?.(next)
  }
  const onExpand = (e) => {
    if (window.matchMedia(DESKTOP).matches) return persistCollapsed(false)
    expandRef.current = e?.currentTarget ?? document.activeElement
    setOverlay(true)
  }
  const closeOnLink = (e) => {
    if (e.target instanceof Element && e.target.closest('a[href]')) setOverlay(false)
  }

  const nav = {
    counts: countsHidden === true ? {} : Array.isArray(countsHidden) ? Object.fromEntries(Object.entries(shell.counts ?? {}).filter(([k]) => !countsHidden.includes(k))) : (shell.counts ?? {}),
    ...(navHref ? { activeHref: navHref } : {}),
    hiddenModules: shell.hiddenModules ?? [],
    ...(shell.charity ? { charity: shell.charity } : {}),
    ...(shell.user ? { user: shell.user } : {}),
    onLogout,
  }

  return (
    <div ref={rootRef} data-slot="app-shell" className="flex min-h-dvh bg-background">
      <div data-shell-nav className="sticky top-0 z-20 flex h-dvh shrink-0 self-start">
        {!collapsed && <PortalSidebar {...nav} onCollapse={() => persistCollapsed(true)} className="max-lg:hidden" />}
        <PortalRail {...nav} onExpand={onExpand} className={collapsed ? undefined : 'lg:hidden'} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <PortalHeader crumbs={pageCrumbs ?? undefined} unread={shell.unread ?? true} {...(shell.user ? { user: shell.user } : {})} onLogout={onLogout} />
        <main id="main" data-slot="app-content" className="flex min-w-0 flex-1 flex-col gap-6 p-8 max-lg:p-6 max-md:gap-4 max-md:p-4">
          {children}
        </main>
      </div>

      <Sheet open={overlay} onOpenChange={setOverlay}>
        <SheetContent
          side="start"
          showCloseButton={false}
          aria-describedby={undefined}
          className="w-64 border-0 lg:hidden"
          onClickCapture={closeOnLink}
          // Focus the current nav link, not the collapse button: its focus tooltip would take the first Esc.
          onOpenAutoFocus={(e) => {
            const link = e.currentTarget.querySelector('a[aria-current="page"], a[href]')
            if (link) {
              e.preventDefault()
              link.focus()
            }
          }}
          onCloseAutoFocus={(e) => {
            if (expandRef.current?.isConnected) {
              e.preventDefault()
              expandRef.current.focus()
            }
          }}
        >
          <SheetTitle className="sr-only">{t('nav.main')}</SheetTitle>
          <PortalSidebar {...nav} onCollapse={() => setOverlay(false)} className="border-e-0" />
        </SheetContent>
      </Sheet>
    </div>
  )
}
