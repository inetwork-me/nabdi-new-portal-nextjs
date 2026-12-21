'use client'

// Nabdi Dashboard Header (DS 28:889) as used in Supply (WAVE0 map §3.3).
// Bar: h-16 px-6 gap-3 bg-card border-b, sticky. Logical order start → end:
//   Breadcrumb · spacer · Search (Input Group Search, w-280, ⌘K → CommandDialog; hidden below 1024 like the
//   Supply 768 frames; ⌘K still opens the command search) · Language Switch · Notifications (Ghost Icon Button + unread dot at the
//   top-right of the bell in both languages, as in Figma) · Avatar sm (account menu).
// The DS sidebar toggle is removed (the sidebar has its own collapse button). No 1×20 divider (the Portal Header 8:1267
// has none). Portal additions (all optional, backwards-compatible): `statusSlot` (Bookings status pill, between the
// breadcrumb spacer and the search), `accountMenu` (replaces the default avatar menu, e.g. the portal User menu),
// `searchPlaceholder`, `searchResults(query) → [{ key, heading, items: [{ key, icon, label, meta, href }] }]` (record
// results above the nav pages; the dialog then filters itself, cmdk's fuzzy match off) and `searchCopy` (searchTitle,
// searchDesc, empty, goTo, open overrides). Below 1024 a Search Icon Button (44px) opens the same dialog (tablets
// have no ⌘K).
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Link, usePathname, useRouter } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut } from '@/components/ui/command'
import { SearchInput } from '@/components/nabdi/search-input'
import { LanguageSwitch } from '@/components/nabdi/language-switch'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { DEMO_USER, NAV_GROUPS, findNavItem, SUB_CRUMBS } from '@/components/portal/nav-config'

const T = {
  home: { ar: 'الرئيسية', en: 'Home' },
  search: { ar: 'دوّر على مريض، حجز أو فاتورة', en: 'Search patients or bookings' },
  searchTitle: { ar: 'البحث', en: 'Search' },
  searchDesc: { ar: 'دوّر على مريض، حجز أو فاتورة، أو روح لأي صفحة', en: 'Search patients or bookings, or jump to a page' },
  goTo: { ar: 'روح إلى', en: 'Go to' },
  empty: { ar: 'ما لقينا شي يطابق بحثك', en: 'Nothing matches your search' },
  open: { ar: 'افتح البحث', en: 'Open search' },
  notifications: { ar: 'تنبيهاتي', en: 'My alerts' },
  unread: { ar: 'فيه تنبيهات جديدة', en: 'You have new alerts' },
  account: { ar: 'حسابي', en: 'My account' },
  settings: { ar: 'الإعدادات', en: 'Settings' },
  help: { ar: 'المساعدة', en: 'Help' },
  signOut: { ar: 'سجّل خروج', en: 'Sign out' },
}

/** Default crumbs from the current route: Home › Module (Figma: «الرئيسية › لوحة التحكم»). */
function useDefaultCrumbs(locale) {
  const pathname = usePathname()
  const item = findNavItem(pathname)
  if (!item) return [{ label: T.home[locale] }]
  const sub = SUB_CRUMBS[pathname]
  if (item.href === '/') return [{ label: item.label[locale] }]
  if (sub) return [{ label: T.home[locale], href: '/' }, { label: item.label[locale], href: item.href }, { label: sub[locale] }]
  return [{ label: T.home[locale], href: '/' }, { label: item.label[locale] }]
}

/**
 * crumbs: [{ label, href }] (last = current page). unread: show the dot. user: { initials, name } (bilingual pairs ok).
 * onSignOut: account menu action. searchSlot: replace the search (rare).
 */
export function DashboardHeader({
  crumbs,
  unread = true,
  user = DEMO_USER,
  onSignOut,
  className,
  sticky = true,
  statusSlot,
  accountMenu,
  searchPlaceholder,
  searchResults,
  searchCopy,
  hiddenModules = [],
}) {
  const locale = useLocale()
  const t = (k) => searchCopy?.[k] ?? T[k][locale]
  const pick = (v) => (v && typeof v === 'object' ? v[locale] : v)
  const fallbackCrumbs = useDefaultCrumbs(locale)
  const items = crumbs ?? fallbackCrumbs
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const openCommand = React.useCallback(() => setOpen(true), [])
  const [query, setQuery] = React.useState('')

  const go = (href) => {
    setOpen(false)
    router.push(href)
  }
  // «روح إلى» lists only the pages this role can open (the sidebar hides the rest).
  const navItems = NAV_GROUPS.flatMap((g) => g.items).filter((i) => !hiddenModules.includes(i.module))
  // Record search: our own matching (ids like CH-0318 must not fuzzy-match CH-0312); without it cmdk filters the pages.
  const custom = Boolean(searchResults)
  const needle = query.trim().toLowerCase()
  const groups = custom ? searchResults(query) : []
  const pages = custom && needle ? navItems.filter((i) => `${i.label.ar} ${i.label.en}`.toLowerCase().includes(needle)) : navItems

  return (
    <header
      data-slot="dashboard-header"
      className={cn('z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-card px-6 max-md:px-4 max-sm:gap-1', sticky && 'sticky top-0', className)}
    >
      <Breadcrumb className="min-w-0 flex-1">
        <BreadcrumbList className="flex-nowrap">
          {items.map((c, i) => {
            // 768 trails follow each Figma frame (WAVE10 §3.3d): `wide: true` = hidden below 1024 (Supply, file C and
            // Settings drop «الرئيسية»; the statement drops its ST id), `narrow: true` = only below 1024 (a list's tab as
            // the last crumb, «نوف › المحوّلة»). Files A/B keep the full trail. A crumb is the page (no link) where it is
            // the last one shown at that width.
            const rest = items.slice(i + 1)
            const lastLg = !rest.some((m) => !m.narrow)
            const lastSm = !rest.some((m) => !m.wide)
            const showLg = !c.narrow
            const showSm = !c.wide
            const vis = cn(!showLg && 'lg:hidden', !showSm && 'max-lg:hidden')
            const link = (extra) => (
              <BreadcrumbLink asChild className={extra}>
                <Link href={c.href} data-tour={i === 0 ? 'crumb-home' : undefined}>
                  {c.label}
                </Link>
              </BreadcrumbLink>
            )
            const page = (extra) => <BreadcrumbPage className={extra}>{c.label}</BreadcrumbPage>
            let node
            if (!c.href || (lastLg || !showLg) && (lastSm || !showSm)) node = page()
            else if (!(lastLg && showLg) && !(lastSm && showSm)) node = link()
            else if (lastLg) node = (
              <>
                {page('max-lg:hidden')}
                {link('lg:hidden')}
              </>
            )
            else node = (
              <>
                {link('max-lg:hidden')}
                {page('lg:hidden')}
              </>
            )
            const sepLg = showLg && !lastLg
            const sepSm = showSm && !lastSm
            return (
              <React.Fragment key={`${c.label}-${i}`}>
                <BreadcrumbItem className={cn(!(lastLg && lastSm) && 'shrink-0', vis)}>{node}</BreadcrumbItem>
                {(sepLg || sepSm) && <BreadcrumbSeparator className={cn(!sepLg && 'lg:hidden', !sepSm && 'max-lg:hidden')} />}
              </React.Fragment>
            )
          })}
        </BreadcrumbList>
      </Breadcrumb>
      {/* below md the breadcrumb is hidden; keep the end controls pushed to the end */}
      <div className="flex-1 md:hidden" aria-hidden="true" />

      {statusSlot}

      <div className="w-[280px] shrink-0 max-lg:hidden">
        <SearchInput
          placeholder={searchPlaceholder ?? t('search')}
          data-tour="header-search"
          value={query}
          shortcut
          onShortcut={openCommand}
          onChange={(e) => {
            const v = typeof e === 'string' ? e : e?.target?.value ?? ''
            setQuery(v)
            if (v) setOpen(true)
          }}
        />
      </div>
      <SimpleTooltip label={t('open')}>
        <Button variant="ghost" size="icon" className="size-11 md:hidden" aria-label={t('open')} aria-haspopup="dialog" onClick={openCommand} data-slot="header-search-button" data-tour="header-search-button">
          <Icon name="search-normal-1" size={16} />
        </Button>
      </SimpleTooltip>
      <LanguageSwitch />

      <SimpleTooltip label={t('notifications')}>
        <Button variant="ghost" size="icon" asChild className="relative max-lg:size-11">
          <Link href="/alerts" data-tour="alerts-bell" aria-label={unread ? `${t('notifications')} · ${t('unread')}` : t('notifications')}>
            <Icon name="notification" size={16} />
            {unread && <span aria-hidden="true" className="absolute top-2 size-2 ltr:end-2 rtl:start-2 rounded-full bg-destructive ring-2 ring-card" />}
          </Link>
        </Button>
      </SimpleTooltip>

      {accountMenu ?? (
      <ResponsiveMenu
        title={pick(user.name)}
        showLabel
        trigger={
          <button
            type="button"
            aria-label={`${t('account')} · ${pick(user.name)}`}
            className="shrink-0 rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 max-md:p-1.5"
          >
            <Avatar size="sm">
              <AvatarFallback>{pick(user.initials)}</AvatarFallback>
            </Avatar>
          </button>
        }
        items={[
          { key: 'account', label: t('account'), icon: 'user', onSelect: () => router.push('/settings') },
          { key: 'settings', label: t('settings'), icon: 'setting-2', onSelect: () => router.push('/settings') },
          { key: 'help', label: t('help'), icon: 'message-question', onSelect: () => router.push('/help') },
          { key: 'out', label: t('signOut'), icon: 'logout', variant: 'destructive', separatorBefore: true, onSelect: onSignOut },
        ]}
      />
      )}

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title={t('searchTitle')}
        description={t('searchDesc')}
        commandProps={custom ? { shouldFilter: false } : undefined}
      >
        <CommandInput placeholder={searchPlaceholder ?? t('search')} value={query} onValueChange={setQuery} />
        <CommandList>
          <CommandEmpty>{t('empty')}</CommandEmpty>
          {groups.map((g) => (
            <CommandGroup key={g.key} heading={g.heading} data-group={g.key}>
              {g.items.map((r) => (
                <CommandItem key={r.key} value={`${g.key}:${r.key}`} onSelect={() => go(r.href)}>
                  <Icon name={r.icon} size={16} />
                  <span className="min-w-0 flex-1 truncate">{r.label}</span>
                  {r.meta && (
                    <CommandShortcut className="tracking-normal">
                      <bdi>{r.meta}</bdi>
                    </CommandShortcut>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
          {pages.length > 0 && (
          <CommandGroup heading={t('goTo')}>
            {pages.map((i) => (
              <CommandItem key={i.module} value={`${i.label.en} ${i.label.ar}`} onSelect={() => go(i.href)}>
                <Icon name={i.icon} size={16} />
                {i.label[locale]}
              </CommandItem>
            ))}
          </CommandGroup>
          )}
        </CommandList>
      </CommandDialog>
    </header>
  )
}
