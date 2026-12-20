'use client'

// Final invoice lines + extras cap (WAVE0_MAP §4.10; invoice B 2021:2756 in frame 2021:2347 / EN 2023:6840).
// Head: title «الفاتورة النهائية» + Secondary badge with the invoice id (LTR). Lines = pay rows: the agreed offer (no
// badge), approved extras (Secondary «إضافة»), extras added without approval (Destructive soft «ما انطلبت موافقتكم»).
// Total «الإجمالي شامل الضريبة» (amounts include VAT 15%, brief §6b). Extras cap below: pt 8 gap 8, 6 px MeterBar.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { formatAmount } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Card, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { MeterBar } from '@/components/portal/compositions/shared/meter-bar'
import { MONEY_CARD } from './stage-card'
import { PayRow, PayTotalRow, SeparatedRows } from './pay-row'
import { extrasCap } from './money-math'

const pct = (n) => Number(n).toFixed(1).replace(/\.0$/, '')

/**
 * ExtrasCap. offer: offer total (halalas). used: extras total (halalas). capPct: default 5.
 * Row «سقف الإضافات 5%» / «2,750 من 3,120 ر.س», bar (used / cap), note «الإضافات 4.4% من قيمة العرض…».
 */
export function ExtrasCap({ offer, used, capPct = 5, className }) {
  const t = useTranslations('portal.money.extras')
  const x = extrasCap(offer, used, capPct)
  const n = (h) => formatAmount(h, { decimals: 'auto' })
  return (
    <div data-slot="extras-cap" data-tour="extras-cap" className={cn('flex flex-col gap-2 pt-2', className)}>
      <div className="flex items-center gap-3">
        <span className="flex-1 type-body-sm text-muted-foreground">{t('cap', { pct: capPct })}</span>
        <span className="type-label-sm text-foreground tabular-nums">{t('used', { used: n(x.used), cap: n(x.cap) })}</span>
      </div>
      <MeterBar value={Math.min(100, x.ratio * 100)} label={t('barLabel')} />
      <p className="type-caption text-muted-foreground">
        {t('within', { pct: pct(x.ofOfferPct) })}
      </p>
    </div>
  )
}

const LINE_BADGE = { offer: null, extra: { variant: 'secondary', key: 'extra' }, unapproved: { variant: 'destructive', key: 'unapproved' } }

/**
 * InvoiceLines (the final-invoice card). invoiceId: "INV-RW-48217". lines: [{ key, label, sub, amount, kind:
 * 'offer' | 'extra' | 'unapproved' }]. total: halalas (defaults to the sum). extras: { offer, capPct } shows the cap
 * under the total, counting every non-offer line as used.
 */
export function InvoiceLines({ invoiceId, title, lines = [], total, extras, className, ...props }) {
  const t = useTranslations('portal.money')
  const sum = total ?? lines.reduce((s, l) => s + l.amount, 0)
  const used = lines.filter((l) => l.kind && l.kind !== 'offer').reduce((s, l) => s + l.amount, 0)
  return (
    <Card data-slot="invoice-lines" className={cn(MONEY_CARD, 'h-full gap-0', className)} {...props}>
      <div className="flex items-center gap-3 pb-2">
        <CardTitle as="h3" className="flex-1">
          {title ?? t('invoice.title')}
        </CardTitle>
        {invoiceId && (
          <Badge variant="secondary">
            <bdi dir="ltr">{invoiceId}</bdi>
          </Badge>
        )}
      </div>
      <SeparatedRows>
        {lines.map((l, i) => {
          const b = LINE_BADGE[l.kind ?? 'offer']
          return (
            <PayRow
              key={l.key ?? i}
              label={l.label}
              sub={l.sub}
              amount={l.amount}
              status={b ? { variant: b.variant, label: t(`invoice.${b.key}`) } : null}
            />
          )
        })}
      </SeparatedRows>
      <Separator />
      <PayTotalRow label={t('payments.totalInclVat')} amount={sum} />
      {extras && <ExtrasCap offer={extras.offer} used={extras.used ?? used} capPct={extras.capPct} className="pt-4" />}
    </Card>
  )
}
