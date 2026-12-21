'use client'

// `/notifications/campaigns/new` (WAVE7_MAP §7, §17.5). «حملة جديدة» opens a blank wizard (Figma values as the name's
// placeholder, drawn Select values preselected); `?draft=CP-0090` resumes that draft at its saved step. Crumbs
// «الرئيسية › الإشعارات › حملة جديدة» (the module crumb → the Campaigns tab, map §14.16); a resumed draft ends in its id.
// The query is read under its own Suspense boundary (static export); before hydration a loading card.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { blankCampaignForm, campaignById, campaignForm } from '@/lib/domain/notifications-campaigns'
import { PageCrumbs, compactTrail } from '@/components/portal/app-shell/page-crumbs'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { CampaignWizard } from './wizard'
import { TAB_HREF } from './text'

function useCrumbs(last) {
  const tp = useTranslations('pages')
  const tc = useTranslations('common')
  return [{ label: tc('home'), href: '/' }, { label: tp('notifications.title'), href: TAB_HREF }, { label: last }]
}

function Body({ draftId }) {
  const tp = useTranslations('pages')
  const hydrated = useHydrated()
  const state = useStore((s) => s)
  const draft = draftId ? campaignById(state, draftId) : null
  const missing = draftId && (!draft || draft.status !== 'draft')
  const crumbs = useCrumbs(draftId ?? tp('notifications.actions.newCampaign'))
  let body
  if (!hydrated) body = <LoadingCard />
  else if (missing) body = <RecordNotFound id={draftId} back={TAB_HREF} />
  else
    body = (
      <CampaignWizard
        key={draftId ?? 'new'}
        initial={draft ? campaignForm(state, draft) : blankCampaignForm(state)}
        draftId={draft ? draft.id : null}
        initialStep={draft?.step ?? 0}
      />
    )
  return (
    <div data-slot="campaign-new" data-state={hydrated && missing ? 'not-found' : undefined} className="flex flex-col gap-6">
      <PageCrumbs items={compactTrail(crumbs)} />
      {body}
    </div>
  )
}

function FromQuery() {
  const draftId = useSearchParams().get('draft')
  return <Body draftId={draftId || null} />
}

export function CampaignWizardPage() {
  return (
    <React.Suspense fallback={<Body draftId={null} />}>
      <FromQuery />
    </React.Suspense>
  )
}
