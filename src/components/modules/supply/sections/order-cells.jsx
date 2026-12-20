'use client'

// Order list cells shared by Overview «آخر الطلبات» and the Orders list (B 1025:55 / 1025:2072): the order cell
// (facility name over «‏SO-20488 · 24 صنف»), the supplier's short name, the status Badge, the facility total.
import { useTranslations } from 'next-intl'
import { orderAmounts } from '@/lib/domain/supply'
import { TwoLine } from '@/components/nabdi/data-table'
import { Ltr, SupplyStatusBadge, useSupplyText } from '../shared'

export function OrderMeta({ order }) {
  const x = useSupplyText()
  return (
    <span>
      <Ltr>{order.id}</Ltr>
      {` · ${x.count('items', order.items)}`}
    </span>
  )
}

/** columns for DataTable. lookups: { facilities: Map, suppliers: Map }. keys: which columns (reading order). */
export function useOrderColumns(lookups, keys = ['order', 'supplier', 'date', 'status', 'amount'], { firstHeader } = {}) {
  const t = useTranslations('supply.sections.orders.cols')
  const x = useSupplyText()
  const all = {
    order: { key: 'order', header: firstHeader ?? t('order'), mobile: 'title', cell: (o) => <TwoLine value={x.name(lookups.facilities.get(o.facilityId))} caption={<OrderMeta order={o} />} /> },
    supplier: { key: 'supplier', header: t('supplier'), width: 190, mobile: 'meta', cell: (o) => <span className="type-body-sm text-foreground">{x.short(lookups.suppliers.get(o.supplierId))}</span> },
    date: { key: 'date', header: t('date'), width: 170, hideBelow: 'lg', cell: (o) => <span className="whitespace-nowrap type-body-sm text-muted-foreground">{x.dayTime(o.at)}</span> },
    status: { key: 'status', header: t('status'), width: 150, mobile: 'status', cell: (o) => <SupplyStatusBadge kind="supplyOrders" status={o.status} /> },
    amount: { key: 'amount', header: t('amount'), width: 140, align: 'end', mobile: 'amount', cell: (o) => <span className="whitespace-nowrap type-label-sm tabular-nums">{x.money(orderAmounts(o).total)}</span> },
  }
  return keys.map((k) => all[k])
}

export const lookupsOf = (state) => ({
  facilities: new Map((state.data.facilities ?? []).map((f) => [f.id, f])),
  suppliers: new Map((state.data.suppliers ?? []).map((s) => [s.id, s])),
})
