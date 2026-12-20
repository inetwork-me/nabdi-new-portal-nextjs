'use client'

// Portal Rail (file A Components · local 2:3678 · RTL 2:2493 / LTR 2:3676; brief §5a). w-16 (64) p-3 gap-4 bg-sidebar,
// border-e. Header (stacked, py-2 gap-2): Nabdi tile 40×32 · admin identity tile 32 · Expand Icon Button ghost sm
// (`sidebar-left`). Groups = DS Rail Items 40×40 (gap 0.5), a Separator between groups. Counts move into the tooltip +
// aria-label («مزودو الخدمة · 4»). Footer: Avatar sm → User menu; its tooltip + aria-label name the admin and, while the
// portal is viewed as another role (brief §6i), the demo view «عرض تجريبي · الدعم» (+ a warning dot on the avatar).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { Icon } from '@/components/icons'
import { usePathname } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { RailItem, useEndSide } from '@/components/nabdi/rail-item'
import { UserMenu } from '@/components/portal/user-menu'
import { useDemoLabel } from '@/components/portal/session/demo-badge'
import { NabdiTile, IdentityTile } from '@/components/portal/portal-sidebar'
import { IDENTITY, DEMO_USER, isActive, visibleGroups } from '@/components/portal/nav-config'

/** «حالاتي · 3 نشطة»: module label + count detail (tooltip and aria-label). */
export function useRailLabel() {
  const t = useTranslations('shell.nav.countDetail')
  return (module, label, count) => (count && t.has(module) ? `${label} · ${t(module, { count })}` : label)
}

export function PortalRail({
  counts = {},
  activeHref,
  pathname: pathnameProp,
  hiddenModules = [],
  onExpand,
  expandLabel,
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
  const railLabel = useRailLabel()
  const expand = expandLabel ?? t('expand')
  const identityLabel = `${pick(IDENTITY.name, locale)} · ${pick(IDENTITY.line, locale)}`
  const demoLabel = useDemoLabel(user.viewAs)
  const userLabel = [pick(user.name, locale), pick(user.role, locale), demoLabel].filter(Boolean).join(' · ')

  return (
    <aside
      data-slot="portal-rail"
      className={cn('flex h-full w-16 shrink-0 flex-col items-center gap-4 overflow-hidden border-e border-sidebar-border bg-sidebar p-3', className)}
    >
      <div className="flex flex-col items-center gap-2 py-2">
        <NabdiTile compact />
        <SimpleTooltip label={identityLabel} side={endSide}>
          <span data-tour="identity" role="img" aria-label={identityLabel} className="inline-flex">
            <IdentityTile />
          </span>
        </SimpleTooltip>
        {onExpand !== null && (
          <SimpleTooltip label={expand} side={endSide}>
            <Button variant="ghost" size="icon-sm" data-shell-toggle aria-label={expand} aria-expanded={false} onClick={onExpand} className="text-muted-foreground">
              <Icon name="sidebar-left" size={16} />
            </Button>
          </SimpleTooltip>
        )}
      </div>

      <nav aria-label={t('main')} data-tour="nav" className="-mx-3 flex min-h-0 flex-1 flex-col items-center gap-4 overflow-y-auto px-3">
        {groups.map((g, gi) => (
          <React.Fragment key={g.key}>
            {gi > 0 && <Separator className="w-10 shrink-0" />}
            <div role="group" aria-label={(g.label ?? g.items[0].label)[locale]} className="flex flex-col items-center gap-0.5">
              {g.items.map((i) => (
                <RailItem
                  key={i.module}
                  href={i.href}
                  icon={i.icon}
                  label={railLabel(i.module, i.label[locale], counts[i.module])}
                  active={isActive(current, i.href)}
                  data-module={i.module}
                  data-tour={`nav-${i.module}`}
                />
              ))}
            </div>
          </React.Fragment>
        ))}
      </nav>

      <div className="py-2">
        <UserMenu
          user={user}
          hideSettings={hiddenModules.includes('settings')}
          onLogout={onLogout}
          align="end"
          side={endSide}
          trigger={
            <button
              type="button"
              data-tour="user-menu"
              aria-label={userLabel}
              className="relative rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 max-md:p-1.5"
            >
              <Avatar size="sm">
                <AvatarFallback>{pick(user.initials, locale)}</AvatarFallback>
              </Avatar>
              {demoLabel && <span aria-hidden="true" data-slot="demo-dot" className="absolute -top-0.5 -end-0.5 size-2.5 rounded-full bg-warning ring-2 ring-sidebar" />}
            </button>
          }
          triggerTooltip={userLabel}
          tooltipSide={endSide}
        />
      </div>
    </aside>
  )
}
