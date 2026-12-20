'use client'

// Shared card parts of the admin flow compositions (WAVE0_MAP §8–§11, §15).
// Card chrome: DS Card, padding 24 (16 below md), gap 16, flat (the admin frames draw border, no shadow).
// Info row (viewer 24:11925, Wafeq entry B 1019:2721, transfer 1019:4519, refund ladder 1008:4583, statement 1020:4649):
//   py 10, gap 8, label Body sm muted at the start, value Label sm foreground at the end. No separators.
// Header card (settlement 1019:*, refund 1008:4583, statement 1020:4649): icon tile 40 + title (Title) over meta
//   (Body sm muted) + status Badge (Soft) at the end.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { formatMoney } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Card, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { IconTile } from '@/components/portal/icon-tile'

/** Card chrome shared by the flow compositions. */
export const FLOW_CARD = 'gap-4 shadow-none'

/** Money at the end of a row: «1,642,380 ر.س» / "SAR 1,411,102.57" (halalas; ".00" dropped by default). */
export function Money({ halalas, decimals = 'auto', className }) {
  const locale = useLocale()
  return <span className={cn('whitespace-nowrap tabular-nums', className)}>{formatMoney(halalas, locale, { decimals })}</span>
}

/**
 * InfoRow. label: string. value: node, or pass `amount` (halalas) for money. ltr: the value is an id / number and
 * stays LTR inside Arabic (<bdi dir="ltr">). strong: the total row (bold value, e.g. «الصافي للمزود», A 21:8576).
 */
export function InfoRow({ label, value, amount, ltr = false, strong = false, className }) {
  const v = amount != null ? <Money halalas={amount} /> : ltr ? <bdi dir="ltr">{value}</bdi> : value
  return (
    <div data-slot="info-row" className={cn('flex items-center justify-between gap-2 py-2.5', className)}>
      <span className="min-w-0 type-body-sm text-muted-foreground">{label}</span>
      <span className={cn('min-w-0 text-end text-foreground', strong ? 'type-label font-bold' : 'type-label-sm')}>{v}</span>
    </div>
  )
}

/** rows: [{ key, label, value, amount, ltr, strong }]. */
export function InfoRows({ rows = [], className }) {
  return (
    <div data-slot="info-rows" className={cn('flex flex-col', className)}>
      {rows.map((r, i) => (
        <InfoRow key={r.key ?? i} {...r} />
      ))}
    </div>
  )
}

/** Children with DS Separators between them (row lists, brief §7.8). */
export function SeparatedList({ children }) {
  const items = React.Children.toArray(children).filter(Boolean)
  return items.map((child, i) => (
    <React.Fragment key={child.key ?? i}>
      {i > 0 && <Separator />}
      {child}
    </React.Fragment>
  ))
}

/** Card title row: Title at the start, optional action (Outline sm Button, Badge) at the end. */
export function FlowCardHead({ title, action, as = 'h3' }) {
  if (!action) return <CardTitle as={as}>{title}</CardTitle>
  return (
    <div className="flex items-center justify-between gap-3">
      <CardTitle as={as} className="min-w-0">
        {title}
      </CardTitle>
      <div className="flex shrink-0 items-center gap-2">{action}</div>
    </div>
  )
}

/** InfoCard: a titled card of info rows («قيود وافق · 6 أسطر», «التحويل», «الخصومات»…). Extra content via children. */
export function InfoCard({ title, action, rows, children, className, ...props }) {
  return (
    <Card data-slot="info-card" className={cn(FLOW_CARD, 'h-full gap-2', className)} {...props}>
      <FlowCardHead title={title} action={action} />
      {rows && <InfoRows rows={rows} />}
      {children}
    </Card>
  )
}

/**
 * RecordHeaderCard. icon: iconsax name; tone: IconTile tone. title, meta: strings (meta may hold ids: pass a node with
 * <bdi> where needed). badge: { label, variant: 'info' | 'warning' | 'success' | 'destructive' | 'secondary' }.
 */
export function RecordHeaderCard({ icon, tone = 'primary', title, meta, badge, as: Heading = 'h2', className, ...props }) {
  return (
    <Card data-slot="record-header" className={cn(FLOW_CARD, className)} {...props}>
      <div className="flex items-center gap-3">
        <IconTile icon={icon} tone={tone} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Heading className="type-title text-foreground">{title}</Heading>
          {meta && <p className="type-body-sm text-muted-foreground">{meta}</p>}
        </div>
        {badge && <Badge variant={badge.variant ?? 'secondary'}>{badge.label}</Badge>}
      </div>
    </Card>
  )
}
