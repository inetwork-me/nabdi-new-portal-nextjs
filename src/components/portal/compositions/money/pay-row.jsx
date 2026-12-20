'use client'

// Pay row + Payments card (WAVE0_MAP §4.10, B 2021:711). Pay row py 10 gap 12: text (Label sm + Caption sub) at the
// start, Soft badge, amount at the end (Label 16/28 Medium). Total row pt 12, Title. Rows separated by Separators.
// Money directions (brief §6b): «من حسابكم لنبضي» (funding, extras) · «من الحجز للمزود» (deposits, final payments).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { formatMoney } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { MONEY_CARD } from './stage-card'

/** Payment status → Soft badge variant (copy in portal.money.status). */
export const PAY_STATUS = {
  waitingRelease: 'warning',
  heldInNabdi: 'secondary',
  released: 'success',
  onHold: 'warning',
  dueFromYou: 'warning',
  awaitingApproval: 'warning',
  booked: 'info',
  depositDue: 'warning',
  received: 'success',
  paidOut: 'success',
  awaitingTransfer: 'warning',
  paid: 'success',
}

const DIRECTION_ICON = { toNabdi: 'money-send', toProvider: 'money-recive' }

/** Amount at the edge: "SAR 2,670" / «2,670 ر.س» (Latin digits, number kept LTR by formatMoney). */
export function Amount({ halalas, className, decimals = 'auto' }) {
  const locale = useLocale()
  return <span className={cn('whitespace-nowrap tabular-nums', className)}>{formatMoney(halalas, locale, { decimals })}</span>
}

/** Soft status badge from a PAY_STATUS key, or a custom { label, variant }. */
export function PayStatusBadge({ status }) {
  const t = useTranslations('portal.money.status')
  if (!status) return null
  if (typeof status === 'object') return <Badge variant={status.variant ?? 'secondary'}>{status.label}</Badge>
  return <Badge variant={PAY_STATUS[status] ?? 'secondary'}>{t(status)}</Badge>
}

/**
 * PayRow. label, sub: strings. status: PAY_STATUS key | { label, variant } | null. amount: halalas.
 * direction: 'toNabdi' | 'toProvider' — adds the money-direction caption under the sub.
 */
export function PayRow({ label, sub, status, amount, direction, className }) {
  const t = useTranslations('portal.money.direction')
  return (
    <div data-slot="pay-row" className={cn('flex items-center gap-3 py-2.5', className)}>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="type-label-sm text-foreground">{label}</span>
        {sub && <span className="type-caption text-muted-foreground">{sub}</span>}
        {direction && (
          <span className="inline-flex items-center gap-1 type-caption text-muted-foreground">
            <Icon name={DIRECTION_ICON[direction]} size={14} />
            {t(direction)}
          </span>
        )}
      </div>
      <PayStatusBadge status={status} />
      <Amount halalas={amount} className="type-label text-foreground" />
    </div>
  )
}

/** Total row (pt 12): Title label + amount. */
export function PayTotalRow({ label, amount, className }) {
  return (
    <div data-slot="pay-total" className={cn('flex items-center gap-3 pt-3', className)}>
      <span className="flex-1 type-title text-foreground">{label}</span>
      <Amount halalas={amount} className="type-title text-foreground" />
    </div>
  )
}

/** Rows with Separators between (shared by PaymentsCard and InvoiceLines). */
export function SeparatedRows({ children }) {
  const items = React.Children.toArray(children).filter(Boolean)
  return items.map((child, i) => (
    <React.Fragment key={child.key ?? i}>
      {i > 0 && <Separator />}
      {child}
    </React.Fragment>
  ))
}

/**
 * PaymentsCard. rows: [{ key, label, sub, status, amount, direction }]. total: halalas (defaults to the sum of rows).
 * description: optional line under the title. title / totalLabel default to «الدفعات» / «الإجمالي».
 */
export function PaymentsCard({ title, description, rows = [], total, totalLabel, className, ...props }) {
  const t = useTranslations('portal.money.payments')
  const sum = total ?? rows.reduce((s, r) => s + r.amount, 0)
  return (
    <Card data-slot="payments-card" className={cn(MONEY_CARD, 'h-full gap-0', className)} {...props}>
      <div className="flex flex-col gap-1 pb-2">
        <CardTitle as="h3">{title ?? t('title')}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </div>
      <SeparatedRows>
        {rows.map((r, i) => (
          <PayRow key={r.key ?? i} {...r} />
        ))}
      </SeparatedRows>
      <Separator />
      <PayTotalRow label={totalLabel ?? t('total')} amount={sum} />
    </Card>
  )
}
