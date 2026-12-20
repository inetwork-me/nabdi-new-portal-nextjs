'use client'

// Finance & settlements `/finance?tab=weekly|history|refunds|rules` (B page 1002:3, tabs 1017:53; WAVE5_MAP §1–5).
// Breadcrumb «الرئيسية › المالية والتسويات» / "Home › Finance & settlements" (no title block, brief §5b), then the tab's
// own tabs row + content. The tab comes from ?tab= (default weekly); ?state=loading|error forces those states.
// Rules: the tabs row (Tabs + «صدّر») is rendered here; its content is <RulesTab /> from the Rules builder.
// ?report=<FU-id> (Wave 8: Noof › Follow-ups deep link) is passed to <RulesTab /> to open / highlight that report.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { useStore } from '@/lib/store/use-store'
import { exportRows, financeTab } from '@/lib/domain/finance-tabs'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { RulesTab } from '@/components/modules/finance/rules'
import { useFinanceText } from '../shared'
import { FinanceTabsRow, useExportHeader } from './parts'
import { WeeklyTab } from './weekly'
import { HistoryTab } from './history'
import { RefundsTab } from './refunds'

export function FinancePage() {
  const tc = useTranslations('common')
  const t = useTranslations('finance')
  return (
    <div data-slot="finance-page" className="flex flex-col gap-6">
      <PageCrumbs items={[{ label: tc('home'), href: '/' }, { label: t('title') }]} />
      <React.Suspense fallback={<WeeklyTab forced="loading" />}>
        <FromQuery />
      </React.Suspense>
    </div>
  )
}

function FromQuery() {
  const sp = useSearchParams()
  const tab = financeTab(sp.get('tab'))
  const forced = sp.get('state')
  if (tab === 'history') return <HistoryTab key={tab} forced={forced} />
  if (tab === 'refunds') return <RefundsTab key={tab} forced={forced} />
  if (tab === 'rules') return <RulesTabPage key={tab} forced={forced} report={sp.get('report')} />
  return <WeeklyTab key={tab} forced={forced} />
}

const selRules = (s) => s.data.rules ?? null

function RulesTabPage({ forced, report }) {
  const t = useTranslations('finance.tabs.export.rules')
  const header = useExportHeader()
  const x = useFinanceText()
  const rules = useStore(selRules)
  const exportTable = () => {
    const rows = exportRows({ data: { rules } }, 'rules')
    const shown = (r) => (['earnRate', 'centre', 'pharmacy', 'firstBooking', 'addOn'].includes(r.rule) ? x.pct(r.value) : r.value)
    return [header(['rule', 'value']), ...rows.map((r) => [t(r.rule), shown(r)])]
  }
  return (
    <>
      <FinanceTabsRow tab="rules" exportTable={exportTable} />
      <RulesTab forced={forced} report={report} />
    </>
  )
}
