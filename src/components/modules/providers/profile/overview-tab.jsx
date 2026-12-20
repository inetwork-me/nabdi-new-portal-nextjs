'use client'

// Overview (A 21:8280 / EN 28:18450; 768 23:12003): 4 stats (bookings this month · sales this week · rating · open
// complaints) → Main (Provider card + info rows, Branches) + Side 360 (Latest settlement, Contact, Recent activity).
// Below 1024 one column: Provider → Branches → Latest settlement; Contact and Recent activity are not drawn at 768.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useStore } from '@/lib/store/use-store'
import { profileOf, typeIcon } from '@/lib/domain/providers'
import { Link } from '@/i18n/navigation'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { IconTile } from '@/components/portal/icon-tile'
import { FLOW_CARD, InfoCard, InfoRows } from '@/components/portal/compositions/flow'
import { ActivityTimelineCard } from '@/components/portal/compositions/ops'
import { Ltr, ProviderMeta, ProviderStatusBadge, useProviderText } from '../shared'
import { ProfileStats, RowListCard, settlementHref } from './parts'

const settlementsOf = (s) => s.data.settlements

export function OverviewTab({ provider }) {
  const t = useTranslations('providers.profile.overview')
  const x = useProviderText()
  const prof = profileOf(provider)
  const k = prof.kpis
  const delta = k.bookingsDelta
  const stats = [
    {
      key: 'bookings',
      label: t('bookings'),
      icon: 'calendar-2',
      value: k.bookingsMonth.toLocaleString('en-US'),
      caption: delta > 0 ? t('bookingsUp', { n: delta }) : delta < 0 ? t('bookingsDown', { n: -delta }) : t('bookingsSame'),
    },
    { key: 'sales', label: t('sales'), icon: 'wallet-money', value: x.money(k.salesWeek), caption: k.week ? x.range(k.week.start, k.week.end) : t('noWeek') },
    { key: 'rating', label: t('rating'), icon: 'star-1', value: k.rating != null ? k.rating.toFixed(1) : '—', caption: k.reviews ? t('ratingCaption', { n: k.reviews.toLocaleString('en-US') }) : t('noRating') },
    {
      key: 'complaints',
      label: t('complaints'),
      icon: 'message-question',
      value: k.openComplaints,
      caption: k.openComplaints ? t('complaintsCaption', { date: x.hijri(k.oldestComplaintOn, { year: false }) }) : t('noComplaints'),
    },
  ]
  return (
    <>
      <ProfileStats stats={stats} label={t('bookings')} />
      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <ProviderCard provider={provider} />
          <BranchesCard provider={provider} />
        </div>
        <div className="flex min-w-0 flex-col gap-4 max-lg:gap-6">
          <LatestSettlementCard provider={provider} />
          <ContactCard provider={provider} className="max-lg:hidden" />
          <ActivityCard provider={provider} className="max-lg:hidden" />
        </div>
      </div>
    </>
  )
}

function ProviderCard({ provider }) {
  const t = useTranslations('providers.profile.overview')
  const tl = useTranslations('providers.list')
  const x = useProviderText()
  const prof = profileOf(provider)
  const suspended = provider.stage === 'suspended'
  const rows = [
    { key: 'branches', label: t('branches'), value: tl('branches', { n: provider.branches ?? prof.branches.length }) },
    prof.departments
      ? { key: 'departments', label: t('departments'), value: prof.doctors ? t('departmentsValue', { d: prof.departments, doc: prof.doctors }) : t('departmentsOnly', { d: prof.departments }) }
      : null,
    { key: 'since', label: t('activeSince'), value: x.hijri(provider.activeSince) },
    suspended ? { key: 'suspendedOn', label: t('suspendedOn'), value: x.hijri(provider.suspension?.on) } : null,
    suspended ? { key: 'reason', label: t('suspendReason'), value: x.pick(provider.suspension?.reasonLabel) || '—' } : null,
    prof.accountManager ? { key: 'manager', label: t('manager'), value: x.pick(prof.accountManager) } : null,
  ].filter(Boolean)
  return (
    <Card data-slot="provider-card" className={FLOW_CARD}>
      <div className="flex items-center gap-3">
        <IconTile icon={typeIcon(provider)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="type-title text-foreground">{x.name(provider)}</h2>
          <ProviderMeta provider={provider} location={prof.location} className="type-body-sm text-muted-foreground" />
        </div>
        <ProviderStatusBadge status={provider.status} />
      </div>
      <Separator />
      <InfoRows rows={rows} />
    </Card>
  )
}

function BranchesCard({ provider }) {
  const t = useTranslations('providers.profile.overview')
  const x = useProviderText()
  const rows = profileOf(provider).branches.map((b) => ({
    key: b.key,
    icon: 'location',
    title: x.pick(b.name),
    desc: x.pick(b.desc),
    badge: { label: t(`branchStatus.${b.status}`), variant: b.status === 'open' ? 'success' : 'warning' },
  }))
  return <RowListCard title={t('branchesTitle')} rows={rows} empty={t('noBranches')} data-slot="branches-card" />
}

function LatestSettlementCard({ provider }) {
  const t = useTranslations('providers.profile.overview')
  const x = useProviderText()
  const prof = profileOf(provider)
  const s = prof.settlements[0]
  const settlements = useStore(settlementsOf)
  if (!s) return <InfoCard title={t('latest')}>{<p className="type-body-sm text-muted-foreground">{t('noSettlement')}</p>}</InfoCard>
  const rate = prof.commission.items[prof.commission.main]
  const href = settlementHref(settlements, s.id, provider.id)
  const badge = (
    <Badge variant={s.status === 'paid' ? 'success' : 'info'}>{t(s.status === 'paid' ? 'latestPaid' : 'latestScheduled', { day: x.weekday(s.transferOn) })}</Badge>
  )
  const rows = [
    { key: 'week', label: t('week'), value: href ? <Link href={href} className="text-primary underline-offset-4 hover:underline">{x.range(s.start, s.end)}</Link> : x.range(s.start, s.end) },
    { key: 'sales', label: t('salesRow'), amount: s.sales },
    { key: 'commission', label: t('commissionRow', { rate: x.pct(rate) }), amount: s.commission },
    { key: 'fees', label: t('feesRow', { rate: x.pct(prof.commission.gatewayFee) }), amount: s.fees },
    s.vat ? { key: 'vat', label: t('vatRow'), amount: s.vat } : null,
    s.refunds ? { key: 'refunds', label: t('refundsRow'), amount: s.refunds } : null,
    { key: 'net', label: t('netRow'), amount: s.net, strong: true },
  ].filter(Boolean)
  return <InfoCard title={t('latest')} action={badge} rows={rows} data-slot="latest-settlement" />
}

function ContactCard({ provider, className }) {
  const t = useTranslations('providers.profile.overview')
  const x = useProviderText()
  const c = profileOf(provider).contact
  if (!c) return null
  const rows = [
    { key: 'name', label: t('contactName'), value: x.pick(c.name) },
    c.mobile ? { key: 'mobile', label: t('mobile'), value: <Ltr>{c.mobile}</Ltr> } : null,
    c.email ? { key: 'email', label: t('email'), value: <Ltr className="break-all">{c.email}</Ltr> } : null,
  ].filter(Boolean)
  return <InfoCard title={t('contact')} rows={rows} className={className} />
}

function ActivityCard({ provider, className }) {
  const t = useTranslations('providers.profile.overview')
  const x = useProviderText()
  const steps = profileOf(provider).activity.map((a) => ({ key: a.key, title: x.pick(a.title), desc: x.pick(a.meta), state: 'done' }))
  if (!steps.length) return <InfoCard title={t('activity')} className={className}><p className="type-body-sm text-muted-foreground">{t('noActivity')}</p></InfoCard>
  return <ActivityTimelineCard title={t('activity')} steps={steps} className={className} />
}
