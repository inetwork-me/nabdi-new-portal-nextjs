'use client'

// Display helpers for the Supply suppliers + facilities pages (Wave 6): thin text / badge helpers. Role checks use the
// one shared hook (`supply/shared/access.js` useSupplyAccess, roles.js keys, the who-can sentence for the auditor too).
// Dates Hijri as Figma writes them («6 رجب», «12 صفر 1447»); money with ".00" dropped (formatMoney decimals 'auto');
// ids, %, CR / VAT / IBAN / phones LTR via <Ltr>.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { hijriText, Ltr } from '@/components/modules/providers/shared/text'

export { Ltr, hijriText }

/** Badge tones (WAVE6_MAP §2.2–§2.4; returned / rejected / buyingBlocked are gaps). */
export const SUPPLIER_TONE = { newRequest: 'info', missingDocument: 'warning', approved: 'success', suspended: 'destructive', returned: 'warning', rejected: 'destructive' }
export const FACILITY_TONE = { active: 'success', inDispute: 'warning', noOrders: 'secondary', buyingBlocked: 'destructive' }
export const ORDER_TONE = { shipped: 'info', delivered: 'success', waitingSupplier: 'secondary', disputed: 'warning', closed: 'secondary', hasReturn: 'warning' }

export function useSupplyText() {
  const locale = useLocale()
  const td = useTranslations('data')
  const tf = useTranslations('supply.facilities')
  return React.useMemo(
    () => ({
      locale,
      pick: (v) => pick(v, locale),
      name: (r) => pick(r?.name, locale),
      short: (r) => pick(r?.shortName, locale) || pick(r?.name, locale),
      city: (key) => (key ? td(`city.${key}`) : ''),
      supplierStatus: (k) => (k ? td(`status.suppliers.${k}`) : ''),
      facilityStatus: (k) => (k === 'buyingBlocked' ? tf('status.buyingBlocked') : k ? td(`status.facilities.${k}`) : ''),
      orderStatus: (k) => (k ? td(`status.supplyOrders.${k}`) : ''),
      settlementStatus: (k) => (k ? td(`status.supplierSettlements.${k}`) : ''),
      hijri: (iso, opts) => hijriText(iso ? String(iso).slice(0, 10) : iso, locale, opts),
      /** halalas → «142,600 ر.س» / "SAR 142,600" (real decimals shown when there are any). */
      money: (h) => formatMoney(h ?? 0, locale, { decimals: 'auto' }),
      compact: (h) => formatMoney(h ?? 0, locale, { compact: true }),
      /** 0.04 → "4%" (wrap in <Ltr> inside Arabic). */
      pct: (rate) => (rate == null ? '—' : `${Math.round(rate * 1000) / 10}%`),
      /** 4.8 → "4.8" (one decimal). */
      score: (n) => (n == null ? '—' : Number(n).toFixed(1)),
    }),
    [locale, td, tf],
  )
}

export function SupplierStatusBadge({ status, className }) {
  const x = useSupplyText()
  if (!status) return null
  return (
    <Badge variant={SUPPLIER_TONE[status] ?? 'secondary'} className={cn(className)} data-status={status}>
      {x.supplierStatus(status)}
    </Badge>
  )
}

export function FacilityStatusBadge({ status, className }) {
  const x = useSupplyText()
  if (!status) return null
  return (
    <Badge variant={FACILITY_TONE[status] ?? 'secondary'} className={cn(className)} data-status={status}>
      {x.facilityStatus(status)}
    </Badge>
  )
}

export function OrderStatusBadge({ status, className }) {
  const x = useSupplyText()
  if (!status) return null
  return (
    <Badge variant={ORDER_TONE[status] ?? 'secondary'} className={cn(className)} data-status={status}>
      {x.orderStatus(status)}
    </Badge>
  )
}

/** «‏SP-0318 · طلب 6 رجب» — the id first (LTR), then the rest. */
export function IdMeta({ id, rest, className }) {
  return (
    <span className={className}>
      <Ltr>{id}</Ltr>
      {rest ? ` · ${rest}` : ''}
    </span>
  )
}

/** Waits one short beat on a `_` URL so <RestorePath> can put the real id back before we say Not found. */
export function useSettled(waiting, pathname) {
  const [waited, setWaited] = React.useState(null)
  React.useEffect(() => {
    if (!waiting) return
    const id = setTimeout(() => setWaited(pathname), 300)
    return () => clearTimeout(id)
  }, [waiting, pathname])
  return !waiting || waited === pathname
}

/** Reset a dialog's form each time it opens (render-time, no effect). */
export function useOpenReset(open, reset) {
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) reset()
  }
}
