'use client'

// The Notifications tabs row (C 1007:55 …; WAVE7_MAP §1, §4): Tabs Segmented «مصفوفة الإشعارات · القوالب · الحملات ·
// سجل الإرسال» at the start (768: short AR labels «المصفوفة · القوالب · الحملات · السجل»), the tab's page actions at the
// end (PageActions: primary rightmost in AR, last in EN; below 1024 the round primary + ⋯).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { NOTIFICATION_TABS } from '@/lib/domain/notifications'
import { TabsRow } from '@/components/portal/page-top'
import { useNotifyAccess } from '../shared'

/** «حملة جديدة» (send-2 → the wizard; role campaign.send): Matrix / Campaigns / Send log. */
export function useNewCampaignAction() {
  const tp = useTranslations('pages.notifications.actions')
  const access = useNotifyAccess()
  return { label: tp('newCampaign'), icon: 'send-2', href: '/notifications/campaigns/new', disabledReason: access.reason('campaign.send') ?? undefined }
}

/** tab: NOTIFICATION_TABS key. actions: PageActions shape. */
export function NotificationsTabsRow({ tab, actions }) {
  const tp = useTranslations('pages.notifications.tabs')
  const ts = useTranslations('notifications.tabsShort')
  const t = useTranslations('notifications.tabs')
  const tabs = NOTIFICATION_TABS.map((v) => ({
    value: v,
    href: `/notifications?tab=${v}`,
    label: (
      <>
        <span className="max-lg:hidden">{tp(v)}</span>
        <span className="lg:hidden">{ts(v)}</span>
      </>
    ),
  }))
  return <TabsRow tabs={tabs} value={tab} label={t('label')} actions={actions} />
}
