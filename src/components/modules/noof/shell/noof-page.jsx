'use client'

// Noof `/noof?tab=conversations|handed-over|follow-ups|settings` (file C page 1002:5, tabs 1021:53; WAVE8_MAP §1, §4).
// Crumb «الرئيسية › نوف» / "Home › Noof" (no title block, brief §5b); each tab renders its own tabs row + content.
// Default tab = conversations; ?state=loading|error forces those states on the conversation lists. Follow-ups and
// Settings = builder C's tabs under this page's tabs row (Settings: the controller holds the unsaved state its Save needs).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { noofTab } from '@/lib/domain/noof'
import { PageCrumbs, compactTrail } from '@/components/portal/app-shell/page-crumbs'
import { ConversationsTab, HandedOverTab } from '../conversations'
import { NoofLoading } from '../shared'
import { FollowUpsTab, useFollowUpsActions } from '@/components/modules/noof/follow-ups'
import { NoofSettingsTab, useNoofSettingsActions } from '@/components/modules/noof/settings'
import { NoofTabsRow } from './tabs-row'

export function NoofPage() {
  return (
    <div data-slot="noof-page" className="flex flex-col gap-6 max-lg:gap-4">
      <React.Suspense fallback={<NoofLoading />}>
        <FromQuery />
      </React.Suspense>
    </div>
  )
}

function FromQuery() {
  const sp = useSearchParams()
  const tab = noofTab(sp.get('tab'))
  const tc = useTranslations('common')
  const tp = useTranslations('pages.noof')
  // 768: «module › <tab>» without «الرئيسية» (file C frames, WAVE10 §3.3d); 1440: «الرئيسية › <module>».
  const crumbs = compactTrail([{ label: tc('home'), href: '/' }, { label: tp('title') }], { tab: tp(`tabs.${tab}`), href: '/noof' })
  const forced = sp.get('state')
  let body
  if (tab === 'handed-over') body = <HandedOverTab key={tab} forced={forced} />
  else if (tab === 'follow-ups') body = <FollowUpsTabPage key={tab} />
  else if (tab === 'settings') body = <SettingsTabPage key={tab} />
  else body = <ConversationsTab key={tab} forced={forced} />
  return (
    <>
      <PageCrumbs items={crumbs} />
      {body}
    </>
  )
}

function FollowUpsTabPage() {
  const actions = useFollowUpsActions()
  return (
    <>
      <NoofTabsRow tab="follow-ups" actions={actions && Object.keys(actions).length ? actions : null} />
      <FollowUpsTab />
    </>
  )
}

function SettingsTabPage() {
  const settings = useNoofSettingsActions()
  return (
    <>
      <NoofTabsRow tab="settings" actions={settings.actions} />
      <NoofSettingsTab controller={settings} />
    </>
  )
}
