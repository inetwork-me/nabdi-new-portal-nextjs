'use client'

// Cases (A 36:10876 / EN 42:26050): no stats. Filter Bar (search by case no. or provider · city · status · clear,
// count «18 حالة») → table (case · provider · date · status · amount) ≥ 1024 / 2-column case cards below →
// «اعرض 14 حالة زيادة». Rows open the read-only case Sheet (WAVE10 §3.1 #9; no case page in the admin portal). No
// results → the list's No results pattern.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { CASE_STATUSES, CASES_MORE, CASES_PAGE, filterCases, profileOf } from '@/lib/domain/charities'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { CaseCards, CasesTable, useCaseSheet } from './parts'

const ALL = 'all'
const NO_FILTERS = { q: '', city: ALL, status: ALL }
const CITIES = ['riyadh', 'jeddah', 'makkah', 'madinah', 'dammam', 'khobar', 'abha', 'taif', 'hail']

function FilterSelect({ value, onValueChange, options, label }) {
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

export function CasesTab({ charity }) {
  const t = useTranslations('charities.profile.cases')
  const tl = useTranslations('charities.list')
  const tc = useTranslations('charities')
  const td = useTranslations('data')
  const [filters, setFilters] = React.useState(NO_FILTERS)
  const [shown, setShown] = React.useState(CASES_PAGE)
  const cases = profileOf(charity).cases
  const filtered = React.useMemo(() => filterCases(cases, filters), [cases, filters])
  const visible = filtered.slice(0, shown)
  const remaining = filtered.length - visible.length
  const sheet = useCaseSheet(charity)
  const set = (k) => (v) => setFilters((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const changed = (filters.q ? 1 : 0) + (filters.city !== ALL ? 1 : 0) + (filters.status !== ALL ? 1 : 0)
  const cities = [{ value: ALL, label: tl('allCities') }, ...CITIES.map((k) => ({ value: k, label: td(`city.${k}`) }))]
  const statuses = [{ value: ALL, label: tl('allStatuses') }, ...CASE_STATUSES.map((k) => ({ value: k, label: t(`status.${k}`) }))]
  return (
    <>
      {sheet.sheet}
      <FilterBar
        breakpoint="lg"
        search={{ value: filters.q, onChange: set('q'), placeholder: t('search'), shortcut: 'hint' }}
        controls={[
          <FilterSelect key="city" label={tl('cityLabel')} value={filters.city} onValueChange={set('city')} options={cities} />,
          <FilterSelect key="status" label={tl('statusLabel')} value={filters.status} onValueChange={set('status')} options={statuses} />,
        ]}
        slotClassNames={['w-45', 'w-40']}
        onReset={() => setFilters(NO_FILTERS)}
        activeCount={changed}
        results={<span data-testid="cases-count" className="max-lg:hidden">{tc('common.cases', { count: filtered.length })}</span>}
      />
      {!cases.length ? (
        <Card data-slot="cases-empty" className="items-center justify-center py-12 shadow-none">
          <Empty icon="clipboard-text" title={t('empty.title')} description={t('empty.body')} />
        </Card>
      ) : !filtered.length ? (
        <Card data-slot="cases-no-results" className="items-center justify-center py-12 shadow-none">
          <Empty
            icon="search-normal-1"
            title={t('noResults.title')}
            description={t('noResults.body')}
            action={
              <Button variant="outline" onClick={() => setFilters(NO_FILTERS)} className="max-lg:h-11">
                <Icon name="refresh" size={16} />
                {tl('noResults.action')}
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <CasesTable rows={visible} full caption={t('caption')} className="max-lg:hidden" onOpen={sheet.open} />
          <CaseCards rows={visible} label={t('caption')} onOpen={sheet.open} />
          {remaining > 0 && (
            <div className="flex justify-center">
              <Button variant="outline" onClick={() => setShown((n) => n + CASES_MORE)} className="max-lg:h-11">
                <Icon name="arrow-down-2" size={16} />
                {t('showMore', { n: Math.min(CASES_MORE, remaining) })}
              </Button>
            </div>
          )}
        </>
      )}
    </>
  )
}
