'use client'

// Notifications › Campaigns tab body (C 1007:1549 / EN 1015:11360; WAVE7_MAP §4.3, §12.1, §15, §17.5). Rendered by the
// Notifications page (builder B) under its tabs row for `?tab=campaigns`; the row's page action is «حملة جديدة»
// (`send-2`) = useCampaignsActions() (the same spec as routes.js, disabled with the role tooltip for the auditor).
//   3 stat cards (equal height): حملات هالشهر = aggregate 6 + campaigns the demo scheduled, caption = scheduled count
//   («وحدة مجدولة» · «ما فيه وحدة مجدولة» after Cancel) · وصلت لـ 86,420 «مستخدم» · نسبة الفتح 41% (aggregates).
//   Table الحملة · الجمهور · الإرسال · الوضع · وصلت · ⋯ — drafts first, then newest send time (campaignRows). Rows → the
//   campaign page (a draft → the wizard at its step, recordHref). ⋯: view / continue draft; scheduled → «ألغِ الحملة»
//   (Cancel alert 9.8 → toast → stays on the tab). Below md the DataTable stacks the rows into cards.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { AGGREGATES } from '@/data/seed'
import { recordHref } from '@/lib/domain/record-href'
import { useHydrated, useStore, shallowEqual } from '@/lib/store/use-store'
import { campaignRows, campaignStats, canCancelCampaign } from '@/lib/domain/notifications-campaigns'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { StatCard } from '@/components/nabdi/stat-card'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { ProviderRowMenu } from '@/components/modules/providers/shared/row-menu'
import { LoadingCard } from '@/components/modules/placeholder/placeholder-parts'
import { CancelCampaignAlert } from './dialogs'
import { CampaignStatusBadge, IdMeta, Ltr, useCampaignText } from './text'
import { useCampaignAccess } from './access'

const NEW_HREF = '/notifications/campaigns/new'
const href = (c) => recordHref('campaigns', c)
const caption = (key) => (AGGREGATES.notifications?.campaigns ?? []).find((s) => s.key === key)?.caption ?? null

/** The tab's page actions (PageActions shape): Primary «حملة جديدة» `send-2`. */
export function useCampaignsActions() {
  const t = useTranslations('pages.notifications.actions')
  const access = useCampaignAccess()
  const reason = access.reason('campaign.send')
  return { primary: { label: t('newCampaign'), icon: 'send-2', href: reason ? undefined : NEW_HREF, disabledReason: reason } }
}

export function CampaignsTab({ className }) {
  const t = useTranslations('notifications.campaign')
  const hydrated = useHydrated()
  const rows = useStore(campaignRows, shallowEqual)
  const stats = useStore(campaignStats, shallowEqual)
  const [cancelling, setCancelling] = React.useState(null)
  if (!hydrated) return <LoadingCard />
  return (
    <div data-slot="campaigns-tab" className={className ?? 'flex min-w-0 flex-col gap-6'}>
      <Stats stats={stats} />
      {rows.length ? (
        <CampaignsTable rows={rows} onCancel={setCancelling} />
      ) : (
        <Card data-slot="campaigns-empty" className="items-center justify-center py-12 shadow-none">
          <Empty icon="sms" title={t('empty.title')} description={t('empty.body')} />
        </Card>
      )}
      <CancelCampaignAlert campaign={cancelling} open={Boolean(cancelling)} onOpenChange={(o) => !o && setCancelling(null)} onDone={() => setCancelling(null)} />
    </div>
  )
}

function Stats({ stats }) {
  const t = useTranslations('notifications.campaign.stats')
  const x = useCampaignText()
  return (
    <section aria-label={t('label')} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard label={t('thisMonth')} icon="send-2" value={x.num(stats.thisMonth)} caption={t('scheduled', { n: stats.scheduled })} data-stat="thisMonth" />
      <StatCard label={t('reached')} icon="profile-2-user" value={x.num(stats.reached)} caption={x.pick(caption('reached'))} data-stat="reached" />
      <StatCard
        label={t('openRate')}
        icon="chart"
        value={<Ltr>{`${Math.round((stats.openRate ?? 0) * 100)}%`}</Ltr>}
        caption={x.pick(caption('openRate'))}
        data-stat="openRate"
      />
    </section>
  )
}

function CampaignsTable({ rows, onCancel }) {
  const t = useTranslations('notifications.campaign')
  const x = useCampaignText()
  const access = useCampaignAccess()
  const menu = (c) => (
    <ProviderRowMenu
      label={t('menu.options', { name: x.pick(c.name) })}
      items={[
        c.status === 'draft'
          ? { key: 'resume', label: t('menu.resume'), icon: 'edit-2', href: href(c) }
          : { key: 'view', label: t('menu.view'), icon: 'eye', href: href(c) },
        canCancelCampaign(c) && {
          key: 'cancel',
          label: t('menu.cancel'),
          icon: 'close-circle',
          variant: 'destructive',
          onSelect: () => onCancel(c),
          disabledReason: access.reason('campaign.cancel'),
        },
      ]}
    />
  )
  const meta = (c) => (c.status === 'draft' ? t('draftMeta', { date: x.hijri(c.savedAt ?? c.createdAt, { year: false }) }) : x.channels(c.channels))
  const columns = [
    { key: 'name', header: t('cols.campaign'), mobile: 'title', cell: (c) => <TwoLine value={x.pick(c.name)} caption={<IdMeta id={c.id} rest={meta(c)} />} /> },
    { key: 'audience', header: t('cols.audience'), width: 240, mobile: 'meta', cell: (c) => x.pick(c.audience) },
    { key: 'send', header: t('cols.sendTime'), width: 200, mobile: 'meta', cell: (c) => <span className="whitespace-nowrap">{x.sendTime(c)}</span> },
    { key: 'status', header: t('cols.status'), width: 110, mobile: 'status', cell: (c) => <CampaignStatusBadge status={c.status} /> },
    {
      key: 'delivered',
      header: t('cols.delivered'),
      width: 110,
      align: 'end',
      mobile: 'amount',
      cell: (c) => <span className="type-label-sm tabular-nums">{c.status === 'sent' && c.delivered != null ? <Ltr>{x.num(c.delivered)}</Ltr> : '—'}</span>,
    },
  ]
  return (
    <div data-slot="campaigns-table">
      <DataTable
        columns={columns}
        rows={rows}
        rowHref={href}
        rowLabel={(c) => x.pick(c.name)}
        actionsHeader={t('cols.actions')}
        rowActions={menu}
        caption={t('label')}
      />
    </div>
  )
}
