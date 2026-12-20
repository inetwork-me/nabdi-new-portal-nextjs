'use client'

// The Noof tabs row (C 1021:53; WAVE8_MAP §1, §4): Tabs Segmented «المحادثات · المحوّلة · رسائل المتابعة · الإعدادات»
// at the start (below 1024 the short AR set «… · المتابعة · …»), the tab's page actions at the end (PageActions:
// primary rightmost in AR, last in EN; below 1024 the round primary + ⋯). Every tab renders its own row, so a tab owns
// its actions (Follow-ups / Settings: the page renders this row with the hooks builder C exports).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { NOOF_TABS } from '@/lib/domain/noof'
import { TabsRow } from '@/components/portal/page-top'

/** tab: NOOF_TABS key. actions: PageActions shape (or null). */
export function NoofTabsRow({ tab, actions }) {
  const tp = useTranslations('pages.noof.tabs')
  const t = useTranslations('noof')
  const tabs = NOOF_TABS.map((v) => ({
    value: v,
    href: `/noof?tab=${v}`,
    label: (
      <>
        <span className="max-lg:hidden">{tp(v)}</span>
        <span className="lg:hidden">{t(`tabsShort.${v}`)}</span>
      </>
    ),
  }))
  return <TabsRow tabs={tabs} value={tab} label={t('tabsLabel')} actions={actions} />
}
