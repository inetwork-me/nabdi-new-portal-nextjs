'use client'

// Bookings & orders tab (A 31:6926, table 31:7099; WAVE3_MAP §2.4): the user's records from the store (data.bookings by
// userId), newest first, the 5 newest (no Show more and no filters, as drawn). Columns: booking or order (title + «‏BK-…
// · حجز عبر نبضي» meta) · provider · date · status · amount · ⋯. Rows open the record page (Bookings module). Info
// Alert under the table.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { recordHref } from '@/lib/domain/record-href'
import { shallowEqual, useStore } from '@/lib/store/use-store'
import { userOrders } from '@/lib/domain/users'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { ProviderRowMenu } from '@/components/modules/providers/shared'
import { useUserText } from '../shared'
import { ORDER_TONE, useRecordText } from './parts'

const hrefOf = (r) => recordHref('bookings', r)

export function OrdersTab({ user }) {
  const t = useTranslations('users.profile.orders')
  const x = useUserText()
  const rows = useStore((s) => userOrders(s, user.id), shallowEqual)
  const text = useRecordText(user)
  const columns = [
    {
      key: 'item',
      header: t('cols.item'),
      mobile: 'title',
      cell: (r) => {
        const { title, meta } = text(r)
        return <TwoLine value={title} caption={meta} />
      },
    },
    { key: 'provider', header: t('cols.provider'), width: 220, mobile: 'meta', cell: (r) => x.pick(r.providerName) },
    { key: 'date', header: t('cols.date'), width: 190, cell: (r) => x.hijri(r.at?.slice(0, 10)) },
    { key: 'status', header: t('cols.status'), width: 130, mobile: 'status', cell: (r) => <Badge variant={ORDER_TONE[r.status] ?? 'secondary'}>{t.has(`status.${r.status}`) ? t(`status.${r.status}`) : r.status}</Badge> },
    { key: 'amount', header: t('cols.amount'), width: 120, align: 'end', mobile: 'amount', cell: (r) => <span className="whitespace-nowrap tabular-nums">{x.money(r.amount ?? 0)}</span> },
  ]
  const menu = (r) => <ProviderRowMenu label={t('options', { id: r.id })} items={[{ key: 'view', label: t('view'), icon: 'eye', href: hrefOf(r) }]} />
  return (
    <div data-slot="user-orders" className="flex flex-col gap-4">
      <DataTable
        columns={columns}
        rows={rows}
        rowHref={hrefOf}
        rowLabel={(r) => `${text(r).title} ${r.id}`}
        actionsHeader={t('cols.actions')}
        rowActions={menu}
        caption={t('title')}
        empty={
          <Card className="items-center justify-center py-10 shadow-none">
            <p className="type-body-sm text-muted-foreground">{t('empty')}</p>
          </Card>
        }
      />
      <Alert variant="info">
        <AlertDescription>{t('info')}</AlertDescription>
      </Alert>
    </div>
  )
}
