'use client'

// Showcase E — Main Portal shell (brief §5a, §5b, §5d; docs/WAVE0_MAP.md §2–§6, §23). Component copy lives in
// messages/*/shell.json; the demo copy below is word for word from file A (Shell 3:54 / 5:2172, Providers 15:4376,
// Dashboard 58:10873 / 59:11460).
// Demo-only labels (frame captions) are showcase text, not product copy.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Section, Demo, useL } from '@/components/ds-showcase/kit'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { railItemClass, useEndSide } from '@/components/nabdi/rail-item'
import { PortalSidebar } from '@/components/portal/portal-sidebar'
import { PortalRail } from '@/components/portal/portal-rail'
import { PortalHeader } from '@/components/portal/portal-header'
import { UserMenu } from '@/components/portal/user-menu'
import { TabsRow, ActionsRow, GreetingRow } from '@/components/portal/page-top'
import { DEMO_USER } from '@/components/portal/nav-config'
import { FIGMA_COUNTS as DEMO_COUNTS } from '@/lib/domain/counts'

/* ---------- framed preview box ---------- */
function Frame({ className, children, label }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {label && <div className="type-label-xs text-muted-foreground">{label}</div>}
      <div className={cn('overflow-hidden rounded-xl border border-border bg-background', className)}>{children}</div>
    </div>
  )
}

const D = {
  home: { ar: 'الرئيسية', en: 'Home' },
  providers: { ar: 'مزودو الخدمة', en: 'Providers' },
  dashboard: { ar: 'لوحة التحكم', en: 'Dashboard' },
  tabs: [
    { value: 'new', label: { ar: 'طلبات جديدة', en: 'New requests' } },
    { value: 'waiting', label: { ar: 'بانتظار العقد', en: 'Waiting for contract' } },
    { value: 'active', label: { ar: 'مفعّلون', en: 'Activated' } },
    { value: 'suspended', label: { ar: 'موقوفون', en: 'Suspended' } },
  ],
  export: { ar: 'صدّر', en: 'Export' },
  invite: { ar: 'ادعُ مزود', en: 'Invite a provider' },
  reports: { ar: 'التقارير', en: 'Reports' },
  greeting: { ar: 'مساء الخير، ريم', en: 'Good evening, Reem' },
  providersTip: { ar: 'مزودو الخدمة · 4', en: 'Providers · 4' },
}

/**
 * Live shell (Shell 8:54 expanded · 8:2202 collapsed · 8:2870 tablet rail · 8:3131 tablet overlay; EN 11:2014…).
 * Desktop: the sidebar's collapse button swaps to the rail, the rail's expand button swaps back.
 * Tablet: rail by default; expand opens the sidebar as an overlay over the scrim (scrim / Esc / collapse closes it).
 */
// Seeded support admin (brief §6i) for the Support-role demo.
const SUPPORT_USER = { id: 'AD-003', name: { ar: 'سارة العنزي', en: 'Sara Al-Anazi' }, role: { ar: 'الدعم', en: 'Support' }, initials: { ar: 'سع', en: 'SA' } }

function ShellDemo({ tablet = false, crumbs }) {
  const L = useL()
  const [collapsed, setCollapsed] = React.useState(false)
  const [overlay, setOverlay] = React.useState(false)
  React.useEffect(() => {
    if (!overlay) return
    const onKey = (e) => e.key === 'Escape' && setOverlay(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [overlay])
  const showRail = tablet || collapsed
  return (
    <div data-shell-demo={tablet ? 'tablet' : 'desktop'} className="relative flex h-[760px] min-w-0">
      {showRail ? (
        <PortalRail counts={DEMO_COUNTS} activeHref="/providers" onExpand={() => (tablet ? setOverlay(true) : setCollapsed(false))} />
      ) : (
        <PortalSidebar counts={DEMO_COUNTS} activeHref="/providers" onCollapse={() => setCollapsed(true)} />
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <PortalHeader sticky={false} crumbs={crumbs} />
        <div className="flex flex-1 flex-col gap-4 p-6">
          <div className="flex-1 rounded-xl border border-dashed border-border" />
        </div>
      </div>
      {tablet && overlay && (
        <>
          <button type="button" aria-label={L({ ar: 'سكّر القائمة', en: 'Close menu' })} className="absolute inset-0 z-40 bg-overlay" onClick={() => setOverlay(false)} />
          <div className="absolute inset-y-0 start-0 z-50 shadow-lg">
            <PortalSidebar counts={DEMO_COUNTS} activeHref="/providers" onCollapse={() => setOverlay(false)} />
          </div>
        </>
      )}
    </div>
  )
}

export function ShowcaseE() {
  const L = useL()
  const locale = useLocale()
  const endSide = useEndSide()
  const [tab, setTab] = React.useState('new')

  const crumbs = [{ label: L(D.home), href: '/' }, { label: L(D.providers) }]
  const tabs = D.tabs.map((x) => ({ value: x.value, label: L(x.label) }))
  const noop = () => {}

  return (
    <>
      <Section id="shell-states" title="Shell states (live)" figma="Shell 3:54 · 3:2251 · 3:2951 · 3:3225 (EN 5:2172 · 5:3100 · 5:4227 · 5:4694)" code="portal-sidebar + portal-rail + portal-header · collapse / expand · tablet overlay">
        <Frame label={L({ ar: 'سطح المكتب · جرّب زر التصغير والتكبير', en: 'Desktop · try collapse / expand' })} className="w-full">
          <ShellDemo crumbs={crumbs} />
        </Frame>
        <Frame label={L({ ar: 'تابلت 768 · الشريط، وزر التكبير يفتح القائمة فوق الصفحة', en: 'Tablet 768 · rail; expand opens the sidebar over the page' })} className="w-[768px] max-w-full">
          <ShellDemo tablet crumbs={crumbs} />
        </Frame>
      </Section>

      <Section id="portal-sidebar" title="Portal Sidebar" figma="2:3677 (RTL 2:1974 · LTR 2:3158)" code="portal/portal-sidebar.jsx · counts · hiddenModules · user menu">
        <div className="flex flex-wrap items-start gap-6">
          <Frame label={L({ ar: 'موسّعة 256 · مزودو الخدمة نشطة (العدد صلب)', en: 'Expanded 256 · Providers active (solid count)' })} className="h-[760px]">
            <PortalSidebar counts={DEMO_COUNTS} activeHref="/providers" onCollapse={noop} />
          </Frame>
          <Frame label={L({ ar: 'لوحة التحكم نشطة · دور الدعم (يخفي الوحدات اللي ما يفتحها)', en: 'Dashboard active · Support role (modules it can’t open are hidden)' })} className="h-[760px]">
            <PortalSidebar counts={{ bookings: 3, noof: 12 }} activeHref="/" user={SUPPORT_USER} hiddenModules={['charities', 'finance', 'banners', 'notifications', 'shipping', 'supply', 'reports', 'settings']} onCollapse={noop} />
          </Frame>
        </div>
      </Section>

      <Section id="portal-rail" title="Portal Rail" figma="2:3678 (RTL 2:2493 · LTR 2:3676) · tooltip 3:2678 / 5:3736" code="portal/portal-rail.jsx · counts go to the tooltip + aria-label">
        <div className="flex flex-wrap items-start gap-10">
          <Frame label={L({ ar: 'مطوية 64 · مرّر على أي أيقونة', en: 'Collapsed 64 · hover any icon' })} className="h-[760px] w-fit">
            <PortalRail counts={DEMO_COUNTS} activeHref="/providers" onExpand={noop} />
          </Frame>
          <Demo label={L({ ar: 'تلميح العنصر مع العدد (مفتوح دايم هنا)', en: 'Item tooltip with count (pinned open here)' })}>
            <Tooltip open>
              <TooltipTrigger asChild>
                <span className={railItemClass} aria-label={L(D.providersTip)}>
                  <Icon name="hospital" size={20} />
                </span>
              </TooltipTrigger>
              <TooltipContent side={endSide}>{L(D.providersTip)}</TooltipContent>
            </Tooltip>
          </Demo>
        </div>
      </Section>

      <Section id="portal-header" title="Portal Header" figma="2:4015 (RTL 2:3938 · LTR 2:4014)" code="portal/portal-header.jsx · no branch switcher, no status pill">
        <Frame>
          <PortalHeader sticky={false} crumbs={crumbs} />
        </Frame>
        <Frame label={L({ ar: 'لوحة التحكم · بدون تنبيهات جديدة', en: 'Dashboard · no new alerts' })}>
          <PortalHeader sticky={false} crumbs={[{ label: L(D.dashboard) }]} unread={false} />
        </Frame>
      </Section>

      <Section id="user-menu" title="User menu" figma="3:3757 / 5:5661" code="portal/user-menu.jsx · Logout lives here · role switcher joins in Wave 1">
        <Demo label={L({ ar: 'من صورة الحساب', en: 'From the avatar' })}>
          <UserMenu
            align="start"
            onLogout={noop}
            onSelect={noop}
            trigger={
              <button type="button" aria-label={L(DEMO_USER.name)} className="rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
                <Avatar size="sm">
                  <AvatarFallback>{L(DEMO_USER.initials)}</AvatarFallback>
                </Avatar>
              </button>
            }
          />
        </Demo>
      </Section>

      <Section id="page-top" title="Page top · TabsRow · ActionsRow · GreetingRow" figma="Providers 15:4376 / 27:11613 · 768 17:6346 · Dashboard 58:10873 / 59:11460" code="portal/page-top.jsx · below 1024 the primary turns round and the rest folds into ⋯">
        <Demo label={L({ ar: 'تبويبات + تصدير + أساسي (مزودو الخدمة)', en: 'Tabs + export + primary (Providers)' })} className="block">
          <div className="rounded-xl bg-background p-6">
            <TabsRow tabs={tabs} value={tab} onValueChange={setTab} label={L(D.providers)} actions={{ export: { label: L(D.export) }, primary: { label: L(D.invite), icon: 'user-add' } }} />
          </div>
        </Demo>
        <Demo label={L({ ar: 'أزرار بس (صفحة بدون تبويبات)', en: 'Actions only (page without tabs)' })} className="block">
          <div className="rounded-xl bg-background p-6">
            <ActionsRow actions={{ export: { label: L(D.export) }, primary: { label: L(D.invite), icon: 'user-add' } }} />
          </div>
        </Demo>
        <Demo label={L({ ar: 'زر معطّل لدور ما يسويه (تلميح يسمّي مين يسويه)', en: 'Disabled for a role (tooltip names who can)' })} className="block">
          <div className="rounded-xl bg-background p-6">
            <ActionsRow actions={{ primary: { label: L(D.invite), icon: 'user-add', disabledReason: L({ ar: 'يدعو المزودين المشرف العام والعمليات', en: 'Super admins and operations invite providers' }) } }} />
          </div>
        </Demo>
        <Demo label={L({ ar: 'سطر الترحيب (لوحة التحكم بس)', en: 'Greeting row (Dashboard only)' })} className="block">
          <div className="rounded-xl bg-background p-6">
            <GreetingRow
              title={L(D.greeting)}
              caption={
                // Figma 58:10873 writes the Gregorian month in Arabic («17 ديسمبر 2026»), not «17 Dec 2026» (brief §5b).
                locale === 'ar' ? (
                  'الخميس 8 رجب 1448 · 17 ديسمبر 2026'
                ) : (
                  'Thursday 8 Rajab 1448 · 17 Dec 2026'
                )
              }
              actions={{ secondary: { label: L(D.reports), icon: 'graph' }, primary: { label: L(D.invite), icon: 'user-add' } }}
            />
          </div>
        </Demo>
      </Section>
    </>
  )
}
