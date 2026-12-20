'use client'

// User menu (Shell 3:3757 / EN 5:5661; brief §5d): DS Dropdown Menu (w-56) from the header avatar, the sidebar user
// card and the rail avatar. Label = name · role (AR and EN) · ملفي الشخصي · الإعدادات · المساعدة · English (the other
// language, keeps the page) · separator · سجّلي خروجك (destructive → Sign in). Logout lives ONLY here.
// The role switcher «شوف البوابة كـ…» (brief §6i, not drawn) joins in Wave 1 through `extraItems`.
// Below md: DS Bottom Sheet menu with 48 rows.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import { usePathname, useRouter } from '@/i18n/navigation'
import { pick } from '@/lib/format'
import { useMediaQuery } from '@/hooks/use-media-query'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { DEMO_USER } from '@/components/portal/nav-config'
import { useCurrentUser } from '@/lib/domain/session'

/** Default targets; onSelect(key) replaces the routing when given. Profile = the signed-in user's own page (Wave 8). */
const TARGETS = { profile: '/settings/team', settings: '/settings', help: '/help', logout: '/sign-in' }
const profileHref = (id) => (id ? `/settings/team/${encodeURIComponent(id)}` : TARGETS.profile)
const OTHER = { ar: { locale: 'en', label: 'English' }, en: { locale: 'ar', label: 'العربية' } }

export function UserMenu({ trigger, user = DEMO_USER, onLogout, onSelect, extraItems = [], align = 'end', side, hideSettings = false }) {
  const t = useTranslations('shell.user')
  const locale = useLocale()
  const router = useRouter()
  const pathname = usePathname()
  const desktop = useMediaQuery('(min-width: 768px)')
  const selfId = useCurrentUser()?.id ?? user.id
  const go = (key) => () => (onSelect ? onSelect(key) : router.push(key === 'profile' ? profileHref(selfId) : TARGETS[key]))
  const other = OTHER[locale] ?? OTHER.ar
  const switchLanguage = () => {
    const query = Object.fromEntries(new URLSearchParams(window.location.search))
    router.replace({ pathname, query }, { locale: other.locale, scroll: false })
  }
  const items = [
    { key: 'profile', icon: 'user', label: t('profile'), onSelect: go('profile') },
    // My profile stays open to every role (own row only); Settings hides when the role can't open it (review S12).
    ...(hideSettings ? [] : [{ key: 'settings', icon: 'setting-2', label: t('settings'), onSelect: go('settings') }]),
    { key: 'help', icon: 'message-question', label: t('help'), onSelect: go('help') },
    ...extraItems,
    { key: 'language', icon: 'translate', label: <span lang={other.locale}>{other.label}</span>, onSelect: switchLanguage },
    { key: 'logout', icon: 'logout', label: t('logout'), variant: 'destructive', separatorBefore: true, onSelect: onLogout ?? go('logout') },
  ]
  // Figma 3:3757 / 5:5661: name · role in both languages.
  const name = user.role ? `${pick(user.name, locale)} · ${pick(user.role, locale)}` : pick(user.name, locale)

  if (!desktop) return <ResponsiveMenu mode="mobile" title={name} trigger={trigger} items={items} />

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent align={align} side={side} className="w-56">
        <DropdownMenuLabel className="type-label-sm text-foreground">{name}</DropdownMenuLabel>
        {items.map((it) => (
          <React.Fragment key={it.key}>
            {it.separatorBefore && <DropdownMenuSeparator />}
            <DropdownMenuItem variant={it.variant} disabled={it.disabled} onSelect={it.onSelect} data-tour={`user-menu-${it.key}`}>
              <Icon name={it.icon} size={16} />
              {it.label}
            </DropdownMenuItem>
          </React.Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
