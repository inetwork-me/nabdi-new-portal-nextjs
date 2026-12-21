'use client'

// Notifications `/notifications?tab=matrix|templates|campaigns|log` (file C page 1002:3, tabs 1007:53; WAVE7_MAP §1, §4).
// Crumb «الرئيسية › الإشعارات» / "Home › Notifications" (no title block, brief §5b), then the tab's own tabs row +
// content. Default tab = matrix; ?state=loading|error forces those states. Campaigns = builder C's <CampaignsTab />
// under this page's tabs row, with its own page actions (useCampaignsActions).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { NOTIFICATION_TABS } from '@/lib/domain/notifications'
import { PageCrumbs, compactTrail } from '@/components/portal/app-shell/page-crumbs'
import { CampaignsTab, useCampaignsActions } from '@/components/modules/notifications/campaigns'
import { MatrixTab, TemplatesTab } from '../tabs'
import { LogTab } from '../log'
import { NotifyLoading } from '../shared'
import { NotificationsTabsRow } from './tabs-row'

export function NotificationsPage() {
  return (
    <div data-slot="notifications-page" className="flex flex-col gap-6 max-lg:gap-4">
      <React.Suspense fallback={<NotifyLoading />}>
        <FromQuery />
      </React.Suspense>
    </div>
  )
}

function FromQuery() {
  const sp = useSearchParams()
  const q = sp.get('tab')
  const tab = NOTIFICATION_TABS.includes(q) ? q : 'matrix'
  const tc = useTranslations('common')
  const tp = useTranslations('pages.notifications')
  // 768: «module › <tab>» without «الرئيسية» (file C frames, WAVE10 §3.3d); 1440: «الرئيسية › <module>».
  const crumbs = compactTrail([{ label: tc('home'), href: '/' }, { label: tp('title') }], { tab: tp(`tabs.${tab}`), href: '/notifications' })
  const forced = sp.get('state')
  let body
  if (tab === 'templates') body = <TemplatesTab key={tab} forced={forced} />
  else if (tab === 'campaigns') body = <CampaignsTabPage key={tab} />
  else if (tab === 'log') body = <LogTab key={tab} forced={forced} />
  else body = <MatrixTab key={tab} forced={forced} />
  return (
    <>
      <PageCrumbs items={crumbs} />
      {body}
    </>
  )
}

function CampaignsTabPage() {
  const actions = useCampaignsActions()
  return (
    <>
      <NotificationsTabsRow tab="campaigns" actions={actions} />
      <CampaignsTab />
    </>
  )
}
