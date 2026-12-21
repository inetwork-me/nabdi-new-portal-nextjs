'use client'

// Commissions & settlements `/supply/commissions` (B AR 1027:2513 · EN 1036:11604; WAVE6_MAP §2.6, §12.2–§12.4, §17 #1–2).
// Actions: Outline «صدّر» (the week lines) + Primary «غيّر العمولة» `percentage-square` (role supply.commission; others
// see it disabled with the role tooltip) → 9.6 → 9.7 → 10.6. Stats (3): the rate in force («من 1 محرم 1448», plus
// «من 1 شعبان: ‪3.5%‬» once a change is scheduled) · commission this month (platform 1.86M × rate = 74,400) · this week's
// settlement (SST-1448-28 transfer 464,448 = 486,300 − 19,452 − 2,400 held; Figma's 466,848 is before the hold) «لـ 31
// مزوّد · الأحد 11 رجب». Table: the drawn supplier lines (supplyWeekLines): sales · commission (rate × sales, no VAT) ·
// status («جزء معلّق» while a dispute holds money, meta «نزاع مفتوح») · net; rows → the supplier profile. A caption sums
// the 28 suppliers not listed; then the Info alert.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useHydrated } from '@/lib/store/use-store'
import { supplyRate, supplyWeek, upcomingSupplyCharges } from '@/lib/domain/supply'
import { supplierById } from '@/lib/domain/supply-sections'
import { commissionStats, settlementRows, supplyExportRows } from '@/lib/domain/supply-sections'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Ltr, SupplierRowMenu, SupplyActions, SupplyLoading, SupplyStatsRow, SupplyStatusBadge, useSupplyAccess, useSupplyExport, useSupplyText } from '../shared'
import { CommissionChangeFlow } from './commission-dialog'
import { useSupplyState } from './use-supply-state'

export function CommissionsSection() {
  const t = useTranslations('supply.sections.commissions')
  const ts = useTranslations('supply')
  const x = useSupplyText()
  const access = useSupplyAccess()
  const doExport = useSupplyExport()
  const hydrated = useHydrated()
  const state = useSupplyState()
  const [open, setOpen] = React.useState(false)
  const stats = React.useMemo(() => commissionStats(state), [state])
  const rows = React.useMemo(() => settlementRows(state), [state])
  const week = React.useMemo(() => supplyWeek(state), [state])
  // Charges on next week's settlement (a dispute refund, SST-1448-29 −2,400 on Nukhba; review S6).
  const charges = React.useMemo(() => upcomingSupplyCharges(state), [state])
  const rate = supplyRate(state)

  const exportTable = () => {
    const keys = ['supplierId', 'supplier', 'orders', 'sales', 'rate', 'commission', 'held', 'net', 'status']
    return [
      keys.map((k) => t(`export.${k}`)),
      ...supplyExportRows(state, 'commissions', rows).map((r) => [r.supplierId, x.pick(r.supplier), r.orders, r.sales, x.pct(r.rate), r.commission, r.held, r.net, x.status('supplierSettlements', r.status)]),
    ]
  }
  const actions = {
    export: { label: ts('actions.export'), icon: 'export', onClick: () => doExport('commissions', exportTable()), disabledReason: access.reason('supply.export') ?? undefined },
    primary: { tour: 'supply-commission-edit', label: ts('actions.changeCommission'), icon: 'percentage-square', compactIcon: 'percentage-square', onClick: () => setOpen(true), disabledReason: access.reason('supply.commission') ?? undefined },
  }

  const statValue = (s) => (s.unit === 'percent' ? <Ltr>{x.pct(s.value)}</Ltr> : x.money(s.value))
  const caption = (s) => {
    const c = s.caption
    let text
    if (c.key === 'aggregate') text = x.pick(c.values.text)
    else if (c.key === 'fromSales') text = t('captions.fromSales', { sales: x.compact(c.values.amount) })
    else text = t('captions.suppliersOn', { suppliers: x.count('suppliers', c.values.n), day: x.weekday(c.values.day) })
    if (!s.upcoming) return text
    return (
      <span className="flex flex-col gap-0.5">
        <span>{text}</span>
        <span data-testid="supply-commission-upcoming" className="type-caption text-primary">
          {t('captions.upcoming', { day: x.day(s.upcoming.appliesFrom), rate: x.pctText(s.upcoming.after) })}
        </span>
      </span>
    )
  }

  const money = (h) => <span className="whitespace-nowrap tabular-nums">{x.money(h)}</span>
  const columns = [
    {
      key: 'supplier',
      header: t('cols.supplier'),
      mobile: 'title',
      cell: (l) => (
        <TwoLine
          value={x.short(l.supplier) || l.supplierId}
          caption={
            <>
              <Ltr>{l.supplierId}</Ltr> · {l.held > 0 ? t('meta.openDispute') : x.count('orders', l.orders)}
            </>
          }
        />
      ),
    },
    { key: 'sales', header: t('cols.sales'), width: 150, cell: (l) => money(l.sales) },
    { key: 'commission', header: <>{t('cols.commission')} <Ltr>{x.pct(rate)}</Ltr></>, width: 150, cell: (l) => money(l.commission) },
    { key: 'status', header: t('cols.status'), width: 140, mobile: 'status', cell: (l) => <SupplyStatusBadge kind="supplierSettlements" status={l.status} /> },
    { key: 'net', header: t('cols.net'), width: 150, align: 'end', mobile: 'amount', cell: (l) => <span className="whitespace-nowrap type-label-sm tabular-nums">{x.money(l.net)}</span> },
  ]
  const others = week?.others

  return (
    <>
      <SupplyActions actions={actions} />
      {!hydrated ? (
        <SupplyLoading />
      ) : (
        <>
          <SupplyStatsRow label={t('statsLabel')} stats={stats.map((s) => ({ key: s.key, label: t(`stats.${s.key}`), icon: s.icon, value: statValue(s), caption: caption(s) }))} />
          <div className="flex flex-col gap-3">
            <DataTable
              columns={columns}
              rows={rows}
              getRowKey={(l) => l.supplierId}
              rowHref={(l) => `/supply/suppliers/${l.supplierId}`}
              rowLabel={(l) => `${x.short(l.supplier)} ${l.supplierId}`}
              caption={t('caption', { id: week?.id ?? '' })}
              actionsHeader={ts('actions.options', { name: '' }).trim()}
              rowActions={(l) => <SupplierRowMenu supplierId={l.supplierId} name={x.short(l.supplier)} />}
            />
            {charges.map((c) => (
              <p key={c.id} data-testid="supply-settlement-charge" data-charge={c.id} className="type-caption text-muted-foreground">
                {t('nextCharge', { week: x.isolate(c.weekId), label: ts('charges.disputeRefund', { id: x.isolate(c.source?.id ?? '') }), supplier: x.short(supplierById(state, c.supplierId)) || c.supplierId, amount: x.money(c.amount) })}
              </p>
            ))}
            {others?.suppliers > 0 && (
              <p data-testid="supply-settlement-others" className="type-caption text-muted-foreground">
                {t('others', { suppliers: x.count('suppliers', others.suppliers), orders: x.count('orders', others.orders), sales: x.money(others.sales) })}
              </p>
            )}
          </div>
          <Alert variant="info">
            <AlertDescription>{t('alert')}</AlertDescription>
          </Alert>
        </>
      )}
      <CommissionChangeFlow open={open} onOpenChange={setOpen} />
    </>
  )
}
