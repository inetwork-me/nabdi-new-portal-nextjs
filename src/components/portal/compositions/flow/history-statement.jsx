'use client'

// Tables (WAVE0_MAP §15).
// Change history (A 21:8642, Taiba › العقد والعمولة «سجل تغييرات العمولة»): card title + Outline sm «سجل التدقيق» at the
//   end; DS Table, header h40 (muted), rows h60. Columns in reading order التغيير · بواسطة · من تاريخ (the map lists them
//   reversed; the frame draws التغيير at the start). The change cell is two lines: change (Label sm 14 Medium) over the
//   note (Caption muted). A scheduled row (brief §6b: 10% → 9% from 1 Shaaban 1448) carries a Soft badge after the
//   change line.
// Statement (B 1020:4649 / EN 1024:16663): not a grid table but cards of info rows grouped Payments by service ·
//   Deductions · Net. Money in halalas, one formatter.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { FLOW_CARD, FlowCardHead, InfoCard } from './info-rows'
import { FlowAction } from './role-gate'

/**
 * ChangeHistoryCard. title («سجل تغييرات العمولة»). rows: [{ key, change, note, by, from, badge: { label, variant } }]
 * (strings or nodes; wrap figures in <bdi dir="ltr"> when a cell starts with one). auditHref / onAudit: the
 * «سجل التدقيق» button (omit both to hide it).
 */
export function ChangeHistoryCard({ title, rows = [], auditHref, onAudit, className, ...props }) {
  const t = useTranslations('portal.flow.history')
  const audit = auditHref || onAudit ? <FlowAction action={{ label: t('audit'), icon: 'clipboard-text', variant: 'outline', size: 'sm', href: auditHref, onClick: onAudit }} /> : null
  return (
    <Card data-slot="change-history" className={cn(FLOW_CARD, className)} {...props}>
      <FlowCardHead title={title} action={audit} />
      <ChangeHistoryTable rows={rows} />
    </Card>
  )
}

/** The bare table (inside a bordered, rounded box like the frame). */
export function ChangeHistoryTable({ rows = [], className }) {
  const t = useTranslations('portal.flow.history')
  return (
    <div className={cn('overflow-hidden rounded-lg border border-border', className)}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('change')}</TableHead>
            <TableHead className="w-50">{t('by')}</TableHead>
            <TableHead className="w-42.5">{t('from')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r, i) => (
            <TableRow key={r.key ?? i}>
              <TableCell>
                <div className="flex flex-col py-2">
                  <span className="flex flex-wrap items-center gap-2 type-label-sm text-foreground">
                    {r.change}
                    {r.badge && <Badge variant={r.badge.variant ?? 'info'}>{r.badge.label}</Badge>}
                  </span>
                  {r.note && <span className="type-caption text-muted-foreground">{r.note}</span>}
                </div>
              </TableCell>
              <TableCell className="text-foreground">{r.by}</TableCell>
              <TableCell className="whitespace-nowrap text-foreground">{r.from}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

/**
 * StatementCards. groups: [{ key, title, rows: [{ key, label, amount (halalas) | value, ltr }] }] — e.g. Payments by
 * service (… + «المجموع»), Deductions (… + «مجموع الخصومات»), Net. Stacked with gap 16.
 */
export function StatementCards({ groups = [], className }) {
  return (
    <div data-slot="statement-cards" className={cn('flex flex-col gap-4', className)}>
      {groups.map((g, i) => (
        <InfoCard key={g.key ?? i} title={g.title} rows={g.rows} />
      ))}
    </div>
  )
}
