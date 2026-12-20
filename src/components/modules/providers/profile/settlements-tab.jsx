'use client'

// Settlements (A 22:9596 / EN 28:21074): 4 stats from the latest settlement (sales · Nabdi commission · gateway fees ·
// net with its transfer day) → table (Settlement: ST id + week, Sales, Transfer date, Status badge, Net, ⋯) → Info alert
// (weekly rule + IBAN ending). Rows open the provider's statement `/finance/settlements/<id>/statements/<providerId>`
// when the settlement has a line for it, else the settlement (Figma's Taiba weeks don't match the Finance seed, §10 #16).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useStore } from '@/lib/store/use-store'
import { profileOf } from '@/lib/domain/providers'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Money } from '@/components/portal/compositions/flow'
import { Ltr, ProviderRowMenu, useProviderText } from '../shared'
import { ProfileStats, settlementHref } from './parts'

const settlementsOf = (s) => s.data.settlements

export function SettlementsTab({ provider }) {
  const t = useTranslations('providers.profile.settlements')
  const tp = useTranslations('providers.actions')
  const x = useProviderText()
  const prof = profileOf(provider)
  const all = useStore(settlementsOf)
  const rows = prof.settlements
  const s = rows[0]
  const rate = prof.commission.items[prof.commission.main]
  const stats = [
    { key: 'sales', label: t('sales'), icon: 'wallet-money', value: s ? x.money(s.sales) : '—', caption: s ? x.range(s.start, s.end) : t('empty') },
    { key: 'commission', label: t('commission'), icon: 'percentage-square', value: s ? x.money(s.commission) : '—', caption: t('commissionCaption', { rate: x.pct(rate) }) },
    { key: 'fees', label: t('fees'), icon: 'card', value: s ? x.money(s.fees) : '—', caption: t('feesCaption', { rate: x.pct(prof.commission.gatewayFee) }) },
    {
      key: 'net',
      label: t('net'),
      icon: 'money',
      value: s ? x.money(s.net) : '—',
      caption: s ? t(s.status === 'paid' ? 'netPaid' : 'netScheduled', { day: x.weekday(s.transferOn) }) : '—',
    },
  ]
  const href = (r) => settlementHref(all, r.id, provider.id)
  const columns = [
    { key: 'id', header: t('cols.settlement'), mobile: 'title', cell: (r) => <TwoLine value={<Ltr>{r.id}</Ltr>} caption={x.range(r.start, r.end)} /> },
    { key: 'sales', header: t('cols.sales'), width: 200, mobile: 'meta', cell: (r) => <Money halalas={r.sales} /> },
    { key: 'transfer', header: t('cols.transfer'), width: 170, mobile: 'meta', cell: (r) => x.hijri(r.transferOn) },
    { key: 'status', header: t('cols.status'), width: 130, mobile: 'status', cell: (r) => <Badge variant={r.status === 'paid' ? 'success' : 'info'}>{t(`status.${r.status}`)}</Badge> },
    { key: 'net', header: t('cols.net'), width: 140, align: 'end', mobile: 'amount', cell: (r) => <Money halalas={r.net} className="type-price" /> },
  ]
  const menu = (r) => {
    const link = href(r)
    const isStatement = link?.includes('/statements/')
    return (
      <ProviderRowMenu
        label={tp('options', { name: r.id })}
        items={[
          isStatement ? { key: 'statement', label: t('viewStatement'), icon: 'document-text', href: link } : null,
          all?.some((st) => st.id === r.id) ? { key: 'settlement', label: t('viewSettlement'), icon: 'eye', href: `/finance/settlements/${encodeURIComponent(r.id)}` } : null,
        ]}
      />
    )
  }
  return (
    <>
      <ProfileStats stats={stats} label={t('sales')} />
      {rows.length ? (
        <DataTable
          columns={columns}
          rows={rows}
          rowHref={href}
          rowLabel={(r) => r.id}
          rowActions={menu}
          actionsHeader={t('cols.settlement')}
          caption={t('cols.settlement')}
        />
      ) : (
        <Card className="items-center py-12 shadow-none">
          <Empty icon="wallet-money" title={t('empty')} />
        </Card>
      )}
      {prof.ibanLast4 && (
        <Alert variant="info">
          <AlertDescription>{t('rule', { iban: prof.ibanLast4 })}</AlertDescription>
        </Alert>
      )}
    </>
  )
}
