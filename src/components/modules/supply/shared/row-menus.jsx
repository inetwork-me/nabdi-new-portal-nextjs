'use client'

// The ⋯ row cell Figma draws on every Supply table (WAVE6_MAP §1; review S9). Each row's menu opens the records it
// points to, as the Orders list does: an order → the order · its supplier · its facility; a settlement line → the
// supplier; a catalogue item → each supplier selling it.
import { useTranslations } from 'next-intl'
import { ProviderRowMenu } from '@/components/modules/providers/shared/row-menu'

const enc = encodeURIComponent

/** Order row: «افتح الطلب» · «افتح المزوّد» · «افتح المنشأة». */
export function OrderRowMenu({ order }) {
  const t = useTranslations('supply.actions')
  return (
    <ProviderRowMenu
      label={t('options', { name: order.id })}
      items={[
        { key: 'order', label: t('openOrder'), icon: 'receipt-2', href: `/supply/orders/${enc(order.id)}` },
        order.supplierId && { key: 'supplier', label: t('openSupplier'), icon: 'box', href: `/supply/suppliers/${enc(order.supplierId)}` },
        order.facilityId && { key: 'facility', label: t('openFacility'), icon: 'hospital', href: `/supply/facilities/${enc(order.facilityId)}` },
      ]}
    />
  )
}

/** A supplier row (settlement line): «افتح المزوّد». name = the row's label for the menu title. */
export function SupplierRowMenu({ supplierId, name }) {
  const t = useTranslations('supply.actions')
  return <ProviderRowMenu label={t('options', { name: name || supplierId })} items={[{ key: 'supplier', label: t('openSupplier'), icon: 'box', href: `/supply/suppliers/${enc(supplierId)}` }]} />
}

/** extra rows for any menu: suppliers selling an item → [{ key, label (short name), icon, href }]. */
export const supplierLinks = (ids, nameOf) => (ids ?? []).map((id) => ({ key: `supplier-${id}`, label: nameOf(id) || id, icon: 'box', href: `/supply/suppliers/${enc(id)}` }))
