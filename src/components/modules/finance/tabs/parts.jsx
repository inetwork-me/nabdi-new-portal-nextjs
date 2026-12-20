'use client'

// Finance tab parts: the page top (Tabs + Outline «صدّر» + the Weekly Primary), the .xlsx export (role report.export,
// audit entry, no patient details), stat rows, filter Selects, Show more, 768 card lines and the Loading / Error / Empty
// states (same DS parts as the Wave 4 lists).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { DEMO_TODAY, toHijri } from '@/lib/dates'
import { xlsxDocument, XLSX_TYPE } from '@/lib/xlsx'
import { downloadBlob } from '@/lib/pdf'
import { FINANCE_TABS, exportFileName, logFinanceExport } from '@/lib/domain/finance-tabs'
import { Icon } from '@/components/icons'
import { notify } from '@/components/nabdi/notify'
import { StatCard } from '@/components/nabdi/stat-card'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { TabsRow } from '@/components/portal/page-top'
import { FlowAction } from '@/components/portal/compositions/flow'
import { useFinanceAccess, useFinanceText } from '../shared'

/* ------------------------------------------------------------------ page top */

/**
 * The tabs row of every Finance tab: 4 tabs (routes) + Outline «صدّر» (.xlsx of what the tab shows) + an optional
 * primary (Weekly). exportTable: () => [[header…], [row…]…] (labels already applied).
 */
export function FinanceTabsRow({ tab, exportTable, primary }) {
  const t = useTranslations('finance.tabs')
  const tf = useTranslations('finance')
  const x = useFinanceText()
  const access = useFinanceAccess()
  const doExport = () => {
    const table = exportTable?.() ?? []
    const file = exportFileName(tab, toHijri(DEMO_TODAY))
    const bytes = xlsxDocument(table, { sheet: t(`tabs.${tab}`), rtl: x.locale === 'ar' })
    downloadBlob(file, new Blob([bytes], { type: XLSX_TYPE }))
    logFinanceExport({ file, tab, rows: Math.max(0, table.length - 1) })
    notify.success(t('export.toast'), { description: file })
  }
  const tabs = FINANCE_TABS.map((v) => ({ value: v, label: t(`tabs.${v}`), href: `/finance?tab=${v}` }))
  const actions = {
    export: { label: tf('actions.export'), icon: 'export', onClick: doExport, disabledReason: access.reason('report.export') ?? undefined },
    primary,
  }
  return <TabsRow tabs={tabs} value={tab} label={t('tabs.label')} actions={actions} />
}

/** Export header row from the tab's export column keys. */
export function useExportHeader() {
  const t = useTranslations('finance.tabs.export.cols')
  return (keys) => keys.map((k) => t(k))
}

/* ------------------------------------------------------------------ stats */

/** A row of 4 stat cards (2 per row below 1024, equal height). render(s) → { value, caption }. */
export function StatsRow({ group, stats, render, slotFor }) {
  const t = useTranslations('finance.tabs.stats')
  return (
    <section aria-label={t('label')} data-slot="finance-stats" className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 lg:grid-cols-4">
      {stats.map((s) => {
        const { value, caption } = render(s)
        return <StatCard key={s.key} label={t(`${group}.${s.key}`)} icon={s.icon} value={value} caption={caption} data-stat={s.key} className={cn('h-full', slotFor?.(s))} />
      })}
    </section>
  )
}

export function StatsSkeleton() {
  return (
    <div aria-hidden="true" className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 lg:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <Card key={i} className="h-full min-h-[166px] gap-3 shadow-none">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-16" />
          <Skeleton className="h-3 w-32" />
        </Card>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ filters, show more, card lines */

export function FilterSelect({ value, onValueChange, options, label }) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger aria-label={label} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function ShowMore({ label, onClick, className }) {
  return (
    <div data-slot="finance-show-more" className={cn('flex justify-center', className)}>
      <Button variant="outline" onClick={onClick} className="max-lg:h-11">
        <Icon name="arrow-down-2" size={16} />
        {label}
      </Button>
    </div>
  )
}

export function CardLine({ icon, children }) {
  return (
    <li className="flex items-center gap-2">
      <Icon name={icon} size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
      <span className="min-w-0">{children}</span>
    </li>
  )
}

export const CARD_LINK =
  "type-label text-foreground no-underline outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"

/* ------------------------------------------------------------------ states */

export function TableSkeleton({ label }) {
  return (
    <Card role="status" data-slot="finance-loading" className="gap-0 p-0 shadow-none md:p-0">
      <span className="sr-only">{label}</span>
      {[0, 1, 2, 3, 4].map((r) => (
        <div key={r} className={cn('flex items-center gap-6 px-5 py-4', r > 0 && 'border-t border-border')}>
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3 w-48 max-w-full" />
            <Skeleton className="h-3 w-32 max-w-full" />
          </div>
          {[0, 1, 2, 3].map((c) => (
            <Skeleton key={c} className={cn('h-3 w-20', c > 1 && 'max-lg:hidden')} />
          ))}
        </div>
      ))}
    </Card>
  )
}

/** A DS Empty in a card (Error, Empty, No results). action: { label, icon, onClick }. */
export function StateCard({ slot, icon, title, body, action }) {
  const button = action ? <FlowAction action={{ ...action, variant: 'outline' }} /> : null
  return (
    <Card data-slot={slot} className="items-center justify-center py-12 shadow-none">
      <Empty icon={icon} title={title} description={body} action={button} />
    </Card>
  )
}

/** Error card with «جرّب مرة ثانية» (back to the tab without ?state=). */
export function ErrorCard({ onRetry }) {
  const t = useTranslations('finance.tabs.error')
  return <StateCard slot="finance-error" icon="danger" title={t('title')} body={t('body')} action={{ label: t('action'), icon: 'refresh', onClick: onRetry }} />
}
