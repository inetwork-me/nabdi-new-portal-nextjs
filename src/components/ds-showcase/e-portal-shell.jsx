'use client'

// Showcase E — Charity Portal shell (brief §5a, §5b, §5d). Component copy lives in messages/*/shell.json; the demo copy
// below is word for word from file A (Shell 8:54 / 11:2014, Dashboard 28:5616 / 29:5405) and file B (My cases 2008:3172).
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
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { TabsRow, ActionsRow, GreetingRow } from '@/components/portal/page-top'
import { DEMO_COUNTS, DEMO_USER } from '@/components/portal/nav-config'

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
  cases: { ar: 'حالاتي', en: 'My cases' },
  tabs: [
    { value: 'active', label: { ar: 'نشطة', en: 'Active' } },
    { value: 'in-progress', label: { ar: 'في التنفيذ', en: 'In progress' } },
    { value: 'completed', label: { ar: 'مكتملة', en: 'Completed' } },
    { value: 'drafts', label: { ar: 'مسودات وملغاة', en: 'Drafts & cancelled' } },
  ],
  export: { ar: 'صدّر', en: 'Export' },
  publish: { ar: 'انشر حالة', en: 'Publish a case' },
  addBeneficiary: { ar: 'أضف مستفيد', en: 'Add a beneficiary' },
  greeting: { ar: 'مساء الخير، نورة', en: 'Good evening, Noura' },
  casesTip: { ar: 'حالاتي · 3 نشطة', en: 'My cases · 3 active' },
}

/**
 * Live shell (Shell 8:54 expanded · 8:2202 collapsed · 8:2870 tablet rail · 8:3131 tablet overlay; EN 11:2014…).
 * Desktop: the sidebar's collapse button swaps to the rail, the rail's expand button swaps back.
 * Tablet: rail by default; expand opens the sidebar as an overlay over the scrim (scrim / Esc / collapse closes it).
 */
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
        <PortalRail counts={DEMO_COUNTS} activeHref="/cases" onExpand={() => (tablet ? setOverlay(true) : setCollapsed(false))} />
      ) : (
        <PortalSidebar counts={DEMO_COUNTS} activeHref="/cases" onCollapse={() => setCollapsed(true)} />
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
            <PortalSidebar counts={DEMO_COUNTS} activeHref="/cases" onCollapse={() => setOverlay(false)} />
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
  const [tab, setTab] = React.useState('active')

  const crumbs = [{ label: L(D.home), href: '/' }, { label: L(D.cases) }]
  const tabs = D.tabs.map((x) => ({ value: x.value, label: L(x.label) }))
  const noop = () => {}

  return (
    <>
      <Section id="shell-states" title="Shell states (live)" figma="Shell 8:54 · 8:2202 · 8:2870 · 8:3131 (EN 11:2014 · 11:2865 · 11:3934 · 11:4375)" code="portal-sidebar + portal-rail + portal-header · collapse / expand · tablet overlay">
        <Frame label={L({ ar: 'سطح المكتب · جرّب زر التصغير والتكبير', en: 'Desktop · try collapse / expand' })} className="w-full">
          <ShellDemo crumbs={crumbs} />
        </Frame>
        <Frame label={L({ ar: 'تابلت 768 · الشريط، وزر التكبير يفتح القائمة فوق الصفحة', en: 'Tablet 768 · rail; expand opens the sidebar over the page' })} className="w-[768px] max-w-full">
          <ShellDemo tablet crumbs={crumbs} />
        </Frame>
      </Section>

      <Section id="portal-sidebar" title="Portal Sidebar" figma="4:3570 (RTL 4:1930 · LTR 4:3067)" code="portal/portal-sidebar.jsx · counts · hiddenModules · user menu">
        <div className="flex flex-wrap items-start gap-6">
          <Frame label={L({ ar: 'موسّعة 256 · حالاتي نشطة (العدد صلب)', en: 'Expanded 256 · My cases active (solid count)' })} className="h-[760px]">
            <PortalSidebar counts={DEMO_COUNTS} activeHref="/cases" onCollapse={noop} />
          </Frame>
          <Frame label={L({ ar: 'الرئيسية نشطة · بدون أعداد (أول دخول)', en: 'Home active · no counts (first run)' })} className="h-[760px]">
            <PortalSidebar activeHref="/" onCollapse={noop} />
          </Frame>
        </div>
      </Section>

      <Section id="portal-rail" title="Portal Rail" figma="4:3571 (RTL 4:2433 · LTR 4:3569) · tooltip 8:2610 / 11:3469" code="portal/portal-rail.jsx · counts go to the tooltip + aria-label">
        <div className="flex flex-wrap items-start gap-10">
          <Frame label={L({ ar: 'مطوية 64 · مرّر على أي أيقونة', en: 'Collapsed 64 · hover any icon' })} className="h-[760px] w-fit">
            <PortalRail counts={DEMO_COUNTS} activeHref="/cases" onExpand={noop} />
          </Frame>
          <Demo label={L({ ar: 'تلميح العنصر مع العدد (مفتوح دايم هنا)', en: 'Item tooltip with count (pinned open here)' })}>
            <Tooltip open>
              <TooltipTrigger asChild>
                <span className={railItemClass} aria-label={L(D.casesTip)}>
                  <Icon name="clipboard-text" size={20} />
                </span>
              </TooltipTrigger>
              <TooltipContent side={endSide}>{L(D.casesTip)}</TooltipContent>
            </Tooltip>
          </Demo>
        </div>
      </Section>

      <Section id="portal-header" title="Portal Header" figma="4:3906 (RTL 4:3829 · LTR 4:3905)" code="portal/portal-header.jsx · no Bookings status pill">
        <Frame>
          <PortalHeader sticky={false} crumbs={crumbs} />
        </Frame>
        <Frame label={L({ ar: 'الرئيسية · بدون إشعارات جديدة', en: 'Home · no new notifications' })}>
          <PortalHeader sticky={false} crumbs={[{ label: L(D.home) }]} unread={false} />
        </Frame>
      </Section>

      <Section id="user-menu" title="User menu" figma="8:3623 / 11:5261" code="portal/user-menu.jsx · Logout lives here">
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

      <Section id="popover" title="Popover" figma="DS Popover (used by the Date Picker and the tours)" code="ui/popover.jsx">
        <Demo label={L({ ar: 'مثال: ليش العروض مغلقة؟', en: 'Example: why are offers sealed?' })}>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline">
                <Icon name="lock" size={16} />
                {L({ ar: 'ليش العروض مغلقة؟', en: 'Why are offers sealed?' })}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-72 type-body-sm text-muted-foreground">
              {L({ ar: 'عشان كل المزودين يتنافسون بعدل: ما أحد يشوف سعر غيره، ولا يقدر يعدّل عرضه بعد ما ينفتح.', en: 'So every provider competes fairly: nobody sees another’s price, and nobody can change an offer after it opens.' })}
            </PopoverContent>
          </Popover>
        </Demo>
      </Section>

      <Section id="page-top" title="Page top · TabsRow · ActionsRow · GreetingRow" figma="My cases 2008:3172 / 2013:7386 · 768 2009:1112 · Dashboard 28:5616 / 29:5405" code="portal/page-top.jsx · below 1024 only the round primary">
        <Demo label={L({ ar: 'تبويبات + تصدير + أساسي (حالاتي)', en: 'Tabs + export + primary (My cases)' })} className="block">
          <div className="rounded-xl bg-background p-6">
            <TabsRow tabs={tabs} value={tab} onValueChange={setTab} label={L(D.cases)} actions={{ export: { label: L(D.export) }, primary: { label: L(D.publish), icon: 'add' } }} />
          </div>
        </Demo>
        <Demo label={L({ ar: 'أزرار بس (صفحة بدون تبويبات)', en: 'Actions only (page without tabs)' })} className="block">
          <div className="rounded-xl bg-background p-6">
            <ActionsRow actions={{ export: { label: L(D.export) }, primary: { label: L(D.publish), icon: 'add' } }} />
          </div>
        </Demo>
        <Demo label={L({ ar: 'سطر الترحيب (الرئيسية بس)', en: 'Greeting row (Dashboard only)' })} className="block">
          <div className="rounded-xl bg-background p-6">
            <GreetingRow
              title={L(D.greeting)}
              caption={
                locale === 'ar' ? (
                  <>
                    الثلاثاء 6 رجب 1448 · <bdi dir="ltr">15 Dec 2026</bdi>
                  </>
                ) : (
                  'Tuesday 6 Rajab 1448 · 15 Dec 2026'
                )
              }
              actions={{ secondary: { label: L(D.addBeneficiary), icon: 'add' }, primary: { label: L(D.publish), icon: 'add' } }}
            />
          </div>
        </Demo>
      </Section>
    </>
  )
}
