// Main Portal navigation (Portal Sidebar 2:3677 / Rail 2:3678, file A Components · local 2:7; brief §5a).
// The Sidebar and the Rail are built ONLY from this list. Each item has a `module` key so a role can hide it
// (hiddenModules, brief §6i): a hidden module simply isn't rendered and an empty group disappears with it. No flow breaks.
// Labels word for word from Figma (AR 2:1974 / LTR 2:3158). Dashboard sits alone on top (group with no label).
// EN sidebar label for Finance is «Finance»; breadcrumbs keep «Finance & settlements» (crumbLabel).
// Logout lives in the user menu, not here.

export const NAV_GROUPS = [
  {
    key: 'top',
    label: null,
    items: [{ module: 'dashboard', href: '/', icon: 'category', label: { ar: 'لوحة التحكم', en: 'Dashboard' } }],
  },
  {
    key: 'operations',
    label: { ar: 'التشغيل', en: 'Operations' },
    items: [
      { module: 'users', href: '/users', icon: 'profile-2-user', label: { ar: 'المستخدمون', en: 'Users' } },
      { module: 'providers', href: '/providers', icon: 'hospital', label: { ar: 'مزودو الخدمة', en: 'Providers' } },
      { module: 'charities', href: '/charities', icon: 'lovely', label: { ar: 'الجمعيات الخيرية', en: 'Charities' } },
      { module: 'bookings', href: '/bookings', icon: 'calendar-2', label: { ar: 'الحجوزات والطلبات', en: 'Bookings & orders' } },
    ],
  },
  {
    key: 'money',
    label: { ar: 'المال', en: 'Money' },
    items: [
      {
        module: 'finance',
        href: '/finance',
        icon: 'wallet-money',
        label: { ar: 'المالية والتسويات', en: 'Finance' },
        crumbLabel: { ar: 'المالية والتسويات', en: 'Finance & settlements' },
      },
    ],
  },
  {
    key: 'growth',
    label: { ar: 'النمو والتواصل', en: 'Growth' },
    items: [
      { module: 'banners', href: '/banners', icon: 'gallery', label: { ar: 'البانرات والعروض', en: 'Banners & offers' } },
      { module: 'notifications', href: '/notifications', icon: 'notification', label: { ar: 'الإشعارات', en: 'Notifications' } },
    ],
  },
  {
    key: 'platform',
    label: { ar: 'المنصة', en: 'Platform' },
    items: [
      { module: 'shipping', href: '/shipping', icon: 'truck-fast', label: { ar: 'الشحن والتوصيل', en: 'Shipping & delivery' } },
      { module: 'noof', href: '/noof', icon: 'magic-star', label: { ar: 'نوف', en: 'Noof' } },
      { module: 'supply', href: '/supply', icon: 'box', label: { ar: 'نبضي للتوريد', en: 'Nabdi Supply' } },
      { module: 'reports', href: '/reports', icon: 'graph', label: { ar: 'التقارير', en: 'Reports' } },
      { module: 'settings', href: '/settings', icon: 'setting-2', label: { ar: 'الإعدادات', en: 'Settings' } },
    ],
  },
]

/** Modules that can never be hidden (the shell needs them). My alerts + Help sit outside the sidebar (bell / user menu). */
export const ALWAYS_ON = ['dashboard']

/** Admin identity tile (Shell 3:54): icon `shield-tick`, «إدارة نبضي» / "Nabdi admin", line «لوحة الإدارة». */
export const IDENTITY = {
  icon: 'shield-tick',
  name: { ar: 'إدارة نبضي', en: 'Nabdi admin' },
  line: { ar: 'لوحة الإدارة', en: 'Admin console' },
}

/** Signed-in admin as drawn (brief §6a). The shell reads the real one from the store. */
export const DEMO_USER = {
  initials: { ar: 'رح', en: 'RH' },
  name: { ar: 'ريم الحربي', en: 'Reem Al-Harbi' },
  role: { ar: 'مشرفة عامة', en: 'Super admin' },
}

/** Groups with hidden modules removed (and empty groups dropped). */
export function visibleGroups(hiddenModules = []) {
  const hidden = new Set(hiddenModules.filter((m) => !ALWAYS_ON.includes(m)))
  return NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => !hidden.has(i.module)) })).filter((g) => g.items.length > 0)
}

/** Active when the pathname (locale stripped by next-intl usePathname) is the href or below it. Dashboard is exact. */
export function isActive(pathname, href) {
  if (!pathname) return false
  const p = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname // trailingSlash: true
  if (href === '/') return p === '/'
  return p === href || p.startsWith(`${href}/`)
}

/** The nav item for a pathname (for breadcrumbs). */
export function findNavItem(pathname) {
  for (const g of NAV_GROUPS) for (const i of g.items) if (isActive(pathname, i.href)) return i
  return null
}

/** Sub-route crumbs, filled per wave from the Figma breadcrumbs. Detail pages with a record name set their own. */
export const SUB_CRUMBS = {}
