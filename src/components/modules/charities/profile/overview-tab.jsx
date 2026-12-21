'use client'

// Overview (A 36:10254 / EN 42:25166; 768 36:11745): 4 stats (active cases · held in Nabdi · completed cases · paid to
// providers, Up) → Main: «آخر الحالات» (3 rows + Outline sm «كل الحالات» → Cases tab) + Side 360: Contact, Commission &
// hold (no edit button here). Columns are top-aligned stacks (Figma 300 / 520, WAVE3_MAP §12 #16).
// Below 1024 (36:11745): stats 2×2 → 2 case cards (CH-0318 · CH-0321) → Commission & hold; Contact and «كل الحالات» drop.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { profileOf } from '@/lib/domain/charities'
import { Card } from '@/components/ui/card'
import { FLOW_CARD, FlowAction, FlowCardHead, InfoCard } from '@/components/portal/compositions/flow'
import { Ltr, useCharityText } from '../shared'
import { CaseCards, CasesTable, ProfileStats, SettingsCard, useCaseSheet } from './parts'

export function OverviewTab({ charity }) {
  const t = useTranslations('charities.profile.overview')
  const x = useCharityText()
  const prof = profileOf(charity)
  const s = prof.stats
  const delta = s.paidDelta
  const stats = [
    { key: 'active', label: t('active'), icon: 'clipboard-text', value: (charity.activeCases ?? 0).toLocaleString('en-US'), caption: t('activeCaption', { n: s.inTreatment }) },
    { key: 'held', label: t('held'), icon: 'wallet-money', value: x.money(charity.held ?? 0), caption: t('heldCaption', { n: s.inTreatment }) },
    { key: 'completed', label: t('completed'), icon: 'tick-circle', value: s.completed.toLocaleString('en-US'), caption: t('completedCaption', { since: x.monthYear(s.completedSince) }) },
    {
      key: 'paid',
      label: t('paid'),
      icon: 'money',
      value: x.money(s.paidToProviders),
      caption: delta > 0 ? t('paidUp', { n: delta }) : delta < 0 ? t('paidDown', { n: -delta }) : t('paidSame'),
      trend: delta > 0 ? 'up' : delta < 0 ? 'down' : 'neutral',
    },
  ]
  const latest = prof.cases.slice(0, 3)
  const cases = useCaseSheet(charity)
  return (
    <>
      {cases.sheet}
      <ProfileStats stats={stats} label={t('statsLabel')} />
      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card data-slot="latest-cases" className={`${FLOW_CARD} max-lg:hidden`}>
            <FlowCardHead
              title={t('latest')}
              action={<FlowAction action={{ label: t('allCases'), variant: 'outline', size: 'sm', href: `/charities/${encodeURIComponent(charity.id)}?tab=cases` }} />}
            />
            {latest.length ? <CasesTable rows={latest} caption={t('latest')} onOpen={cases.open} /> : <p className="type-body-sm text-muted-foreground">{t('noCases')}</p>}
          </Card>
          {prof.cases.length > 0 && <CaseCards rows={prof.cases.slice(0, 2)} label={t('latest')} onOpen={cases.open} />}
        </div>
        <div className="flex min-w-0 flex-col gap-4 max-lg:gap-6">
          <ContactCard contact={prof.contact} className="max-lg:hidden" />
          <SettingsCard charity={charity} />
        </div>
      </div>
    </>
  )
}

function ContactCard({ contact, className }) {
  const t = useTranslations('charities.profile.overview')
  const x = useCharityText()
  if (!contact) return null
  const rows = [
    { key: 'name', label: t('contactName'), value: x.pick(contact.name) },
    contact.mobile ? { key: 'mobile', label: t('mobile'), value: <Ltr>{contact.mobile}</Ltr> } : null,
    contact.email ? { key: 'email', label: t('email'), value: <Ltr className="break-all">{contact.email}</Ltr> } : null,
    contact.location ? { key: 'city', label: t('city'), value: x.pick(contact.location) } : null,
  ].filter(Boolean)
  return <InfoCard title={t('contact')} rows={rows} className={className} data-slot="charity-contact" />
}
