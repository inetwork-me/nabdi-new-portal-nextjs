'use client'

// Portal Sidebar (file A Components · local 2:3677 · RTL 2:1974 / LTR 2:3158; brief §5a).
// w-64 (256) p-3 gap-4 bg-sidebar, 1 px sidebar-border on the inner edge (border-e), full height.
// Header (px-1 py-2 gap-2): Nabdi tile 44×32 → admin identity tile (32, primary-soft, icon `shield-tick`; «إدارة نبضي»
// Label sm + «لوحة الإدارة» Caption) → Collapse Icon Button ghost sm (`sidebar-left`). Dashboard alone on top (no group
// label), then التشغيل · المال · النمو والتواصل · المنصة (label p-2 Label xs muted) + DS Sidebar Items; counts = Badge
// primary, soft — SOLID on the active item. Spacer → user card (Avatar sm + name/role + `more`) that opens the User menu
// (Logout lives there). While the portal is viewed as another role (brief §6i) the DS Badge «عرض تجريبي · الدعم» sits
// right above the user card. Copied from the Charity Portal (f97c7a8) with the identity tile in place of the charity tile.
import * as React from 'react'
import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { Icon } from '@/components/icons'
import { Link, usePathname } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { sidebarItemClass } from '@/components/nabdi/sidebar-item'
import { useEndSide } from '@/components/nabdi/rail-item'
import { UserMenu } from '@/components/portal/user-menu'
import { DemoBadge } from '@/components/portal/session/demo-badge'
import { IDENTITY, DEMO_USER, isActive, visibleGroups } from '@/components/portal/nav-config'
import { withBase } from '@/lib/demo'

/** Nabdi tile: bg-primary + the white logo (Nabdi owns the system; always the first tile). compact = rail 40×32. */
export function NabdiTile({ className, compact = false }) {
  const t = useTranslations('shell.nav')
  return (
    <span className={cn('inline-flex h-8 shrink-0 items-center justify-center rounded-md bg-primary', compact ? 'w-10' : 'w-11', className)}>
      <Image src={withBase('/brand/nabdi-logo-mark-on-dark.svg')} alt={t('nabdi')} width={compact ? 32 : 34} height={compact ? 13 : 14} unoptimized />
    </span>
  )
}

/** Admin identity tile 32: primary-soft + `shield-tick` 20. */
export function IdentityTile({ className }) {
  return (
    <span className={cn('inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md bg-primary-soft text-primary', className)}>
      <Icon name={IDENTITY.icon} size={20} />
    </span>
  )
}

/** Sidebar Item with the portal count rule (solid badge when active). Same box as the DS Sidebar Item. */
function PortalNavItem({ item, label, count, active }) {
  return (
    <Link
      href={item.href}
      data-slot="sidebar-item"
      data-module={item.module}
      data-tour={`nav-${item.module}`}
      data-active={active}
      aria-current={active ? 'page' : undefined}
      className={sidebarItemClass}
    >
      <Icon name={item.icon} size={20} className={active ? 'text-sidebar-primary' : 'text-muted-foreground'} />
      <span className={cn('min-w-0 flex-1 truncate', active ? 'type-label-sm text-sidebar-accent-foreground' : 'type-body-sm text-sidebar-foreground')}>
        {label}
      </span>
      {count != null && count !== 0 && (
        <Badge variant="primary" tone={active ? 'solid' : 'soft'} className="ms-auto shrink-0 tabular-nums">
          {count}
        </Badge>
      )}
    </Link>
  )
}

export function PortalSidebar({
  counts = {},
  activeHref,
  pathname: pathnameProp,
  hiddenModules = [],
  onCollapse,
  collapseLabel,
  user = DEMO_USER,
  onLogout,
  className,
}) {
  const locale = useLocale()
  const t = useTranslations('shell.nav')
  const routePath = usePathname()
  const current = activeHref ?? pathnameProp ?? routePath
  const groups = visibleGroups(hiddenModules)
  const endSide = useEndSide()
  const collapse = collapseLabel ?? t('collapse')

  return (
    <aside
      data-slot="portal-sidebar"
      className={cn('flex h-full w-64 shrink-0 flex-col gap-4 overflow-hidden border-e border-sidebar-border bg-sidebar p-3 text-sidebar-foreground', className)}
    >
      <div className="flex items-center gap-2 px-1 py-2">
        <NabdiTile />
        <div data-tour="identity" className="flex min-w-0 flex-1 items-center gap-2">
          <IdentityTile />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="line-clamp-2 type-label-sm text-foreground">{pick(IDENTITY.name, locale)}</span>
            <span className="truncate type-caption text-muted-foreground">{pick(IDENTITY.line, locale)}</span>
          </span>
        </div>
        {onCollapse !== null && (
          <SimpleTooltip label={collapse} side={endSide}>
            <Button variant="ghost" size="icon-sm" data-shell-toggle aria-label={collapse} aria-expanded onClick={onCollapse} className="text-muted-foreground">
              <Icon name="sidebar-left" size={16} />
            </Button>
          </SimpleTooltip>
        )}
      </div>

      <nav aria-label={t('main')} data-tour="nav" className="-mx-3 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3">
        {groups.map((g) => (
          <div
            key={g.key}
            role="group"
            {...(g.label ? { 'aria-labelledby': `portal-nav-${g.key}` } : { 'aria-label': g.items[0].label[locale] })}
            className="flex flex-col gap-0.5"
          >
            {g.label && (
              <div id={`portal-nav-${g.key}`} className="p-2 type-label-xs text-muted-foreground">
                {g.label[locale]}
              </div>
            )}
            {g.items.map((i) => (
              <PortalNavItem key={i.module} item={i} label={i.label[locale]} count={counts[i.module]} active={isActive(current, i.href)} />
            ))}
          </div>
        ))}
      </nav>

      <div className="flex flex-col gap-2">
      <DemoBadge viewAs={user.viewAs} className="ms-1" />
      <UserMenu
        user={user}
        hideSettings={hiddenModules.includes('settings')}
        onLogout={onLogout}
        align="start"
        side="top"
        trigger={
          <button
            type="button"
            data-tour="user-menu"
            className="flex w-full items-center gap-2.5 rounded-md border border-sidebar-border p-2 text-start outline-none transition-colors hover:bg-sidebar-accent/60 focus-visible:ring-[3px] focus-visible:ring-sidebar-ring/50"
          >
            <Avatar size="sm">
              <AvatarFallback>{pick(user.initials, locale)}</AvatarFallback>
            </Avatar>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate type-label-sm text-foreground">{pick(user.name, locale)}</span>
              <span className="truncate type-caption text-muted-foreground">{pick(user.role, locale)}</span>
            </span>
            <Icon name="more" size={16} className="shrink-0 text-muted-foreground" />
          </button>
        }
      />
      </div>
    </aside>
  )
}
