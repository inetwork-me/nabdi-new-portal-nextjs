'use client'

// Provider profile `/providers/[id]?tab=overview|reviews|settlements|contract` (A 2:3 Taiba PR-0009: Overview 21:8011 /
// 768 23:12003 · Reviews 22:8706 · Settlements 22:9327 · Contract & commission 21:8642; EN 28:18447 · 28:20162 ·
// 28:21071 · 28:19328; WAVE2_MAP §6). Every active (or suspended) provider opens the same layout with its own data.
// Page top: crumbs «الرئيسية › مزودو الخدمة › <name>» · 4 tabs · Outline «أوقف المزود» (lock; «رجّع المزود» when
// suspended) + Primary «راسل المزود» (sms). Below 1024 the Outline folds into ⋯ next to a round primary (23:12249).
// Ids come from the pathname (a provider activated in this browser opens through 404.html → `_`, src/lib/id-fallback.js).
// A request-stage id goes to its request page.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { usePathname, useRouter } from '@/i18n/navigation'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { providerById, providerHref } from '@/lib/domain/providers'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { TabsRow } from '@/components/portal/page-top'
import { matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { MessageProviderDialog, ReactivateProviderDialog, SuspendProviderDialog, useProviderAccess, useProviderText } from '../shared'
import { OverviewTab } from './overview-tab'
import { ReviewsTab } from './reviews-tab'
import { SettlementsTab } from './settlements-tab'
import { ContractTab } from './contract-tab'

export const PROFILE_TABS = ['overview', 'reviews', 'settlements', 'contract']

/** Waits one short beat on a `_` URL so <RestorePath> can put the real id back before we say Not found. */
function useSettled(waiting, pathname) {
  const [waited, setWaited] = React.useState(null)
  React.useEffect(() => {
    if (!waiting) return
    const id = setTimeout(() => setWaited(pathname), 300)
    return () => clearTimeout(id)
  }, [waiting, pathname])
  return !waiting || waited === pathname
}

export function ProviderProfilePage() {
  const tc = useTranslations('common')
  const tl = useTranslations('providers.list')
  const pathname = usePathname()
  const router = useRouter()
  const hydrated = useHydrated()
  const [id] = matchDetail('provider', pathname) ?? []
  const provider = useStore((s) => (id ? providerById(s, id) : null))
  const settled = useSettled(id === PLACEHOLDER, pathname)
  const x = useProviderText()
  const isRequest = provider && provider.stage !== 'active' && provider.stage !== 'suspended'

  React.useEffect(() => {
    if (hydrated && isRequest) router.replace(providerHref(provider))
  }, [hydrated, isRequest, provider, router])

  const listHref = provider?.stage === 'suspended' ? '/providers?tab=suspended' : '/providers?tab=active'
  const crumbs = [{ label: tc('home'), href: '/' }, { label: tl('title'), href: listHref }, { label: provider ? x.name(provider) : id }]

  let body
  if (!hydrated || !settled || isRequest) body = <LoadingCard />
  else if (!provider) body = <RecordNotFound id={id} back="/providers?tab=active" />
  else
    body = (
      <React.Suspense fallback={<Profile provider={provider} tab="overview" />}>
        <TabFromQuery provider={provider} />
      </React.Suspense>
    )

  return (
    <div data-slot="provider-profile" data-provider={provider?.id} className="flex flex-col gap-6">
      <PageCrumbs items={crumbs} />
      {body}
    </div>
  )
}

function TabFromQuery({ provider }) {
  const q = useSearchParams().get('tab')
  return <Profile provider={provider} tab={PROFILE_TABS.includes(q) ? q : 'overview'} />
}

function Profile({ provider, tab }) {
  const t = useTranslations('providers.profile')
  const tp = useTranslations('providers')
  const access = useProviderAccess()
  const [dialog, setDialog] = React.useState(null) // message | suspend | reactivate
  const suspended = provider.stage === 'suspended'
  const base = `/providers/${encodeURIComponent(provider.id)}`
  const tabs = PROFILE_TABS.map((v) => ({ value: v, label: t(`tabs.${v}`), href: `${base}?tab=${v}` }))
  const actions = {
    secondary: suspended
      ? { label: tp('actions.reactivate'), icon: 'unlock', onClick: () => setDialog('reactivate'), disabledReason: access.reason('suspend') ?? undefined, tour: 'menu-reactivate' }
      : { label: tp('actions.suspend'), icon: 'lock', onClick: () => setDialog('suspend'), disabledReason: access.reason('suspend') ?? undefined, tour: 'menu-suspend' },
    primary: { label: tp('actions.message'), icon: 'sms', onClick: () => setDialog('message'), disabledReason: access.reason('message') ?? undefined },
  }
  const close = (o) => !o && setDialog(null)
  return (
    <>
      <TabsRow tabs={tabs} value={tab} label={t('tabsLabel')} actions={actions} />
      {tab === 'overview' && <OverviewTab provider={provider} />}
      {tab === 'reviews' && <ReviewsTab provider={provider} />}
      {tab === 'settlements' && <SettlementsTab provider={provider} />}
      {tab === 'contract' && <ContractTab provider={provider} />}
      <MessageProviderDialog provider={provider} open={dialog === 'message'} onOpenChange={close} />
      <SuspendProviderDialog provider={provider} open={dialog === 'suspend'} onOpenChange={close} />
      <ReactivateProviderDialog provider={provider} open={dialog === 'reactivate'} onOpenChange={close} />
    </>
  )
}
