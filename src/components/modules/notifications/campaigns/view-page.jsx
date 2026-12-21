'use client'

// `/notifications/campaigns/[id]` (WAVE7_MAP §13, §15, flow 7). The list row opens it (Figma: CP-0088 → step 4 Review;
// here the review read-only, so a scheduled campaign is not re-scheduled by mistake). Crumbs «الرئيسية › الإشعارات ›
// CP-0088». By status:
//   scheduled  Info alert «تنرسل الأحد 11 رجب الساعة 10:00 ص، على دفعات خلال ساعة …» + Destructive sm «ألغِ الحملة»
//              (Cancel alert 9.8 → toast «انلغت الحملة · CP-0088» → the Campaigns tab).
//   sent       3 result cards: delivered (of the reach) · opened · open rate.
//   cancelled  Warning alert «انلغت الحملة <date> وما انرسلت لأحد.».
//   draft      → the wizard at its step (`/notifications/campaigns/new?draft=…`).
// Main: the 3 review cards (no «عدّل»); side 360: preview + expected cost. CP-0091 and later (made in the browser)
// open through the `_` page (id fallback), so the id comes from the pathname.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { usePathname, useRouter } from '@/i18n/navigation'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { recordHref } from '@/lib/domain/record-href'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { campaignById, campaignPreviewText, campaignTotal, canCancelCampaign } from '@/lib/domain/notifications-campaigns'
import { StatCard } from '@/components/nabdi/stat-card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { PageCrumbs, compactTrail } from '@/components/portal/app-shell/page-crumbs'
import { ActionsRow } from '@/components/portal/page-top'
import { GroupCard } from '@/components/portal/compositions/shared/form-group'
import { ExpectedCostCard, ReviewSummaryCard } from '@/components/portal/compositions/growth/campaign-wizard'
import { ChatPreview } from '@/components/portal/compositions/growth/parts'
import { matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { useSettled } from '@/components/modules/supply/suppliers/text'
import { CancelCampaignAlert } from './dialogs'
import { CampaignStatusBadge, Ltr, TAB_HREF, useCampaignText } from './text'
import { useCampaignAccess } from './access'

export function CampaignViewPage() {
  const tp = useTranslations('pages')
  const tc = useTranslations('common')
  const pathname = usePathname()
  const router = useRouter()
  const hydrated = useHydrated()
  const [id] = matchDetail('campaign', pathname) ?? []
  const c = useStore((s) => (id ? campaignById(s, id) : null))
  const settled = useSettled(id === PLACEHOLDER, pathname)
  const isDraft = c?.status === 'draft'
  React.useEffect(() => {
    if (hydrated && isDraft) router.replace(recordHref('campaigns', c))
  }, [hydrated, isDraft, c, router])
  const crumbs = [{ label: tc('home'), href: '/' }, { label: tp('notifications.title'), href: TAB_HREF }, { label: c ? c.id : id && id !== PLACEHOLDER ? id : '' }]
  let body
  if (!hydrated || !settled || isDraft) body = <LoadingCard />
  else if (!c) body = <RecordNotFound id={id} back={TAB_HREF} />
  else body = <View key={c.id} c={c} />
  return (
    <div data-slot="campaign-view" data-campaign={c?.id} data-status={c?.status} className="flex flex-col gap-6">
      <PageCrumbs items={compactTrail(crumbs)} />
      {body}
    </div>
  )
}

function View({ c }) {
  const t = useTranslations('notifications.campaign')
  const tg = useTranslations('portal.growth.campaign')
  const tw = useTranslations('notifications.campaign.wizard')
  const router = useRouter()
  const x = useCampaignText()
  const access = useCampaignAccess()
  const state = useStore((s) => s)
  const [cancelling, setCancelling] = React.useState(false)
  const template = (state.data.templates ?? []).find((tp) => tp.id === c.templateId)
  const pace = c.pace ? tw(`options.pace.${c.pace}`) : '—'
  const actions = {
    primary: canCancelCampaign(c)
      ? { label: t('menu.cancel'), icon: 'close-circle', variant: 'destructive', onClick: () => setCancelling(true), disabledReason: access.reason('campaign.cancel') }
      : undefined,
    secondary: { label: t('view.back'), href: TAB_HREF },
  }
  const reach = { ...c.reach, total: campaignTotal(c) }
  return (
    <>
      <ActionsRow actions={actions} />
      {c.status === 'scheduled' && (
        <Alert variant="info" data-slot="campaign-scheduled-alert">
          <AlertDescription>
            {t('view.scheduledAlert', { day: x.day(c.sendAt), time: x.clock(c.sendAt), pace: x.locale === 'en' ? pace.charAt(0).toLowerCase() + pace.slice(1) : pace })}
          </AlertDescription>
        </Alert>
      )}
      {c.status === 'cancelled' && (
        <Alert variant="warning" data-slot="campaign-cancelled-alert">
          <AlertDescription>{t('view.cancelledAlert', { date: x.hijri(c.cancelled?.at, { year: false }) })}</AlertDescription>
        </Alert>
      )}
      {c.status === 'sent' && <Results c={c} />}
      <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_22.5rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <ReviewSummaryCard
            title={tg('steps.audience')}
            rows={[
              { key: 'name', label: tg('name.title'), value: x.pick(c.name) },
              { key: 'seg', label: tg('review.segment'), value: x.pick(c.audience) },
              c.segment === 'families' && c.childrenAge && { key: 'age', label: tg('review.age'), value: tw(`options.age.${c.childrenAge}`) },
              { key: 'reach', label: tg('review.reaches'), value: <bdi>{tg('review.reachesValue', { n: x.num(reach.total) })}</bdi> },
              { key: 'status', label: t('cols.status'), value: <CampaignStatusBadge status={c.status} /> },
            ].filter(Boolean)}
          />
          <ReviewSummaryCard
            title={tg('steps.message')}
            rows={[
              { key: 'tpl', label: tg('review.template'), value: template ? <bdi>{tw('templateOption', { id: template.id, name: x.pick(template.name) })}</bdi> : tw('ownText') },
              { key: 'ch', label: tg('review.channels'), value: x.channels(c.channels) },
              { key: 'to', label: tg('review.leadsTo'), value: c.leadsTo ? x.pick(c.leadsTo.label) : '—' },
            ]}
          />
          <ReviewSummaryCard
            title={tg('steps.schedule')}
            rows={[
              { key: 'day', label: tg('review.sendDay'), value: x.dayYear(c.sendAt) },
              { key: 'time', label: tg('review.time'), value: tw('timeValue', { time: x.clock(c.sendAt) }) },
              { key: 'pace', label: tg('review.pace'), value: pace },
            ]}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <GroupCard title={tg('preview')} className="gap-3">
            <ChatPreview text={campaignPreviewText(state, c, x.locale)} meta={tw('previewMeta', { time: x.clock(c.sendAt) })} />
          </GroupCard>
          <ExpectedCostCard reach={reach} className="flex-1" />
        </div>
      </div>
      <CancelCampaignAlert campaign={c} open={cancelling} onOpenChange={setCancelling} onDone={() => router.push(TAB_HREF)} />
    </>
  )
}

function Results({ c }) {
  const t = useTranslations('notifications.campaign.view.results')
  const x = useCampaignText()
  const total = campaignTotal(c)
  const rate = c.delivered ? Math.round(((c.opened ?? 0) * 100) / c.delivered) : 0
  return (
    <section aria-label={t('label')} data-slot="campaign-results" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard label={t('delivered')} icon="tick-circle" value={x.num(c.delivered)} caption={t('deliveredCaption', { n: x.num(total) })} data-stat="delivered" />
      <StatCard label={t('opened')} icon="eye" value={x.num(c.opened)} caption={t('openedCaption')} data-stat="opened" />
      <StatCard label={t('openRate')} icon="chart" value={<Ltr>{`${rate}%`}</Ltr>} caption={t('openRateCaption')} data-stat="openRate" />
    </section>
  )
}
