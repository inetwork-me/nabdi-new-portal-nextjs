'use client'

// Portal Header (file A Components · local 4:3906 · RTL 4:3829 / LTR 4:3905; brief §5a).
// = DS Dashboard Header (h-16 px-6 gap-3 bg-card border-b), start → end: Breadcrumb · spacer · Search
// («دوّر على مزود أو مستخدم», hidden below 1024 → Search Icon Button; ⌘K → DS Command dialog over the store records,
// portal-search) · Language Switch · Notifications · [Demo view Badge while viewing as another role, ≥768] · Avatar (User menu).
// The Provider Portal header WITHOUT the Bookings status pill. Crumbs default from the route (nav-config).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { DashboardHeader } from '@/components/nabdi/dashboard-header'
import { UserMenu } from '@/components/portal/user-menu'
import { usePortalSearch } from '@/components/portal/portal-search'
import { DEMO_USER } from '@/components/portal/nav-config'
import { DemoBadge } from '@/components/portal/session/demo-badge'

/** crumbs: [{ label, href }] (last = the page name). unread: the bell's dot. */
export function PortalHeader({ crumbs, unread = true, user = DEMO_USER, onLogout, sticky = true, className, hiddenModules = [] }) {
  const locale = useLocale()
  const t = useTranslations('shell')
  const searchResults = usePortalSearch()
  const searchCopy = {
    searchTitle: t('search.title'),
    searchDesc: t('search.description'),
    empty: t('search.empty'),
    goTo: t('search.goTo'),
    open: t('search.open'),
  }
  return (
    <DashboardHeader
      crumbs={crumbs}
      hiddenModules={hiddenModules}
      unread={unread}
      user={user}
      sticky={sticky}
      className={className}
      searchPlaceholder={t('header.search')}
      searchResults={searchResults}
      searchCopy={searchCopy}
      accountMenu={
        <>
        <DemoBadge viewAs={user.viewAs} className="max-md:hidden" />
        <UserMenu
          user={user}
          onLogout={onLogout}
          trigger={
            <button
              type="button"
              data-tour="user-menu"
              aria-label={`${t('user.menu')} · ${pick(user.name, locale)}`}
              className="shrink-0 rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 max-md:p-1.5"
            >
              <Avatar size="sm">
                <AvatarFallback>{pick(user.initials, locale)}</AvatarFallback>
              </Avatar>
            </button>
          }
        />
        </>
      }
    />
  )
}
