// Charity Portal navigation (Portal Sidebar 4:3570 / Rail 4:3571, file A Components · local 4:4; brief §5a).
// The Sidebar and the Rail are built ONLY from this list. Each item has a `module` key so a role can hide it
// (hiddenModules): a hidden module simply isn't rendered and an empty group disappears with it. No flow breaks.
// Labels word for word from Figma (AR 4:1930 / EN 4:3067). Logout lives in the user menu, not here.
// «Team & roles» everywhere (brief §5c naming: file C EN said «Team and roles»).

export const NAV_GROUPS = [
  {
    key: 'cases',
    label: { ar: 'الحالات', en: 'Cases' },
    items: [
      { module: 'dashboard', href: '/', icon: 'category', label: { ar: 'الرئيسية', en: 'Home' } },
      { module: 'cases', href: '/cases', icon: 'clipboard-text', label: { ar: 'حالاتي', en: 'My cases' } },
      { module: 'offers', href: '/offers', icon: 'ticket-discount', label: { ar: 'عروض بانتظار القرار', en: 'Pending offers' } },
      { module: 'beneficiaries', href: '/beneficiaries', icon: 'profile-2-user', label: { ar: 'المستفيدون', en: 'Beneficiaries' } },
    ],
  },
  {
    key: 'money',
    label: { ar: 'المال', en: 'Money' },
    items: [
      { module: 'payments', href: '/payments', icon: 'wallet-money', label: { ar: 'المدفوعات والفواتير', en: 'Payments & bills' } },
      { module: 'reports', href: '/reports', icon: 'graph', label: { ar: 'التقارير', en: 'Reports' } },
    ],
  },
  {
    key: 'charity',
    label: { ar: 'الجمعية', en: 'Charity' },
    items: [
      { module: 'team', href: '/team', icon: 'security-user', label: { ar: 'الفريق والصلاحيات', en: 'Team & roles' } },
      { module: 'notifications', href: '/notifications', icon: 'notification', label: { ar: 'الإشعارات', en: 'Notifications' } },
      { module: 'settings', href: '/settings', icon: 'setting-2', label: { ar: 'بيانات الجمعية', en: 'Settings' } },
      { module: 'help', href: '/help', icon: 'message-question', label: { ar: 'المساعدة', en: 'Help' } },
    ],
  },
]

/** Modules that can never be hidden (the shell needs them). */
export const ALWAYS_ON = ['dashboard', 'notifications', 'help']

/** Counts drawn in the Figma shell (My cases 3, Pending offers 2, Notifications 4). Real counts come from the store (Wave 1). */
export const DEMO_COUNTS = { cases: 3, offers: 2, notifications: 4 }

/** Charity + signed-in user as drawn (brief §5a, §6a). */
export const DEMO_CHARITY = {
  name: { ar: 'جمعية وصل الصحية', en: 'Wasl Health Charity' },
  city: { ar: 'الرياض', en: 'Riyadh' },
}
export const DEMO_USER = {
  initials: { ar: 'نق', en: 'NQ' },
  name: { ar: 'نورة القحطاني', en: 'Noura Al-Qahtani' },
  role: { ar: 'مديرة الجمعية', en: 'Charity admin' },
}

/** Groups with hidden modules removed (and empty groups dropped). */
export function visibleGroups(hiddenModules = []) {
  const hidden = new Set(hiddenModules.filter((m) => !ALWAYS_ON.includes(m)))
  return NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => !hidden.has(i.module)) })).filter((g) => g.items.length > 0)
}

// Compare / offer detail / committee live under /cases/<id>/… but sit under «عروض بانتظار القرار» in Figma
// (B 2016:2413, 2015:3202, 2016:4359 breadcrumbs).
const OFFER_PAGES = /^\/cases\/[^/]+\/(compare|committee|offers)(\/|$)/

/** Active when the pathname (locale stripped by next-intl usePathname) is the href or below it. Home is exact. */
export function isActive(pathname, href) {
  if (!pathname) return false
  const p = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname // trailingSlash: true
  if (href === '/') return p === '/'
  if (OFFER_PAGES.test(p)) return href === '/offers'
  return p === href || p.startsWith(`${href}/`)
}

/** The nav item for a pathname (for breadcrumbs). */
export function findNavItem(pathname) {
  for (const g of NAV_GROUPS) for (const i of g.items) if (isActive(pathname, i.href)) return i
  return null
}

/** Sub-route crumbs, filled per wave from the Figma breadcrumbs. Detail pages with a record name set their own. */
export const SUB_CRUMBS = {}
