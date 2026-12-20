'use client'

// Charity profile `/charities/[id]?tab=overview|cases|commission` (A 2:4 Wasl CHR-0007: Overview 36:9985 / 768
// 36:11745 · Cases 36:10607 · Commission & hold 36:11288; EN 42:25163 · 42:27671 · 42:26047 · 42:26928; WAVE3_MAP §5).
// Every approved or suspended charity opens the same layout with its own data.
// Page top: crumbs «الرئيسية › الجمعيات الخيرية › <name>» · 3 tabs · Outline «أوقف الجمعية» (lock; «رجّع الجمعية» +
// unlock when suspended — gap) + Primary «راسل الجمعية» (sms). Below 1024 the Outline folds into ⋯ next to a round primary.
// A suspended charity shows a Warning alert under the tabs (gap, new copy).
// Ids come from the pathname (a charity approved in this browser opens through 404.html → `_`, src/lib/id-fallback.js).
// A request-stage id (new / rejected) goes to its request page.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { usePathname, useRouter } from '@/i18n/navigation'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { charityById, charityHref, hasProfile } from '@/lib/domain/charities'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { TabsRow } from '@/components/portal/page-top'
import { matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { MessageCharityDialog, ReactivateCharityDialog, SuspendCharityDialog, useCharityAccess, useCharityText } from '../shared'
import { OverviewTab } from './overview-tab'
import { CasesTab } from './cases-tab'
import { CommissionTab } from './commission-tab'

export const PROFILE_TABS = ['overview', 'cases', 'commission']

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

export function CharityProfilePage() {
  const tc = useTranslations('common')
  const tl = useTranslations('charities.list')
  const pathname = usePathname()
  const router = useRouter()
  const hydrated = useHydrated()
  const [id] = matchDetail('charity', pathname) ?? []
  const charity = useStore((s) => (id ? charityById(s, id) : null))
  const settled = useSettled(id === PLACEHOLDER, pathname)
  const x = useCharityText()
  const isRequest = charity && !hasProfile(charity)

  React.useEffect(() => {
    if (hydrated && isRequest) router.replace(charityHref(charity))
  }, [hydrated, isRequest, charity, router])

  const listHref = charity?.stage === 'suspended' ? '/charities?tab=rejected' : '/charities?tab=approved'
  const crumbs = [{ label: tc('home'), href: '/' }, { label: tl('title'), href: listHref }, { label: charity ? x.name(charity) : id }]

  let body
  if (!hydrated || !settled || isRequest) body = <LoadingCard />
  else if (!charity) body = <RecordNotFound id={id} back="/charities?tab=approved" />
  else
    body = (
      <React.Suspense fallback={<Profile charity={charity} tab="overview" />}>
        <TabFromQuery charity={charity} />
      </React.Suspense>
    )

  return (
    <div data-slot="charity-profile" data-charity={charity?.id} data-stage={charity?.stage} className="flex flex-col gap-6">
      <PageCrumbs items={crumbs} />
      {body}
    </div>
  )
}

function TabFromQuery({ charity }) {
  const q = useSearchParams().get('tab')
  return <Profile charity={charity} tab={PROFILE_TABS.includes(q) ? q : 'overview'} />
}

function Profile({ charity, tab }) {
  const t = useTranslations('charities.profile')
  const tc = useTranslations('charities')
  const x = useCharityText()
  const access = useCharityAccess()
  const [dialog, setDialog] = React.useState(null) // message | suspend | reactivate
  const suspended = charity.stage === 'suspended'
  const base = `/charities/${encodeURIComponent(charity.id)}`
  const tabs = PROFILE_TABS.map((v) => ({ value: v, label: t(`tabs.${v}`), href: `${base}?tab=${v}` }))
  const actions = {
    secondary: suspended
      ? { label: tc('actions.reactivate'), icon: 'unlock', onClick: () => setDialog('reactivate'), disabledReason: access.reason('suspend') ?? undefined }
      : { label: tc('actions.suspend'), icon: 'lock', onClick: () => setDialog('suspend'), disabledReason: access.reason('suspend') ?? undefined },
    primary: { label: tc('actions.message'), icon: 'sms', onClick: () => setDialog('message'), disabledReason: access.reason('message') ?? undefined },
  }
  const close = (o) => !o && setDialog(null)
  return (
    <>
      <TabsRow tabs={tabs} value={tab} label={t('tabsLabel')} actions={actions} />
      {suspended && (
        <Alert variant="warning" data-slot="charity-suspended">
          <AlertDescription>
            {t('suspended', { date: x.hijri(charity.decidedOn ?? charity.suspension?.on), reason: x.pick(charity.reason ?? charity.suspension?.reasonLabel) || '—' })}
          </AlertDescription>
        </Alert>
      )}
      {tab === 'overview' && <OverviewTab charity={charity} />}
      {tab === 'cases' && <CasesTab charity={charity} />}
      {tab === 'commission' && <CommissionTab charity={charity} />}
      <MessageCharityDialog charity={charity} open={dialog === 'message'} onOpenChange={close} />
      <SuspendCharityDialog charity={charity} open={dialog === 'suspend'} onOpenChange={close} />
      <ReactivateCharityDialog charity={charity} open={dialog === 'reactivate'} onOpenChange={close} />
    </>
  )
}
