'use client'

// Settings › Audit log `/settings/audit` (AR A 46:5700 · EN 53:11325; no results 48:8267 / 53:17541; WAVE9_MAP §2.3,
// §8.3, §12.3, §15, lead decision 2). Actions: Outline sm «صدّر» (audit.export: super, finance manager, auditor; others
// disabled with «المشرف العام والمدير المالي والمدقق بس يصدّرون السجل») → CSV of the filtered rows (id, time, section,
// change, by, applies from, type — no device, no IP) + its own audit entry (audit.export) → toast «جهّزنا الملف · audit-…».
// Filter Bar (reading order): search «دوّر برقم التغيير أو الاسم» (AU id, change, target, who) · «كل الأقسام» (every
// section earlier waves write) · «آخر 30 يوم» (default; computed from the demo clock). Count «13 تغيير من 214» =
// rows matching / olderTotal 208 + entries ≥ AU-20871. Table ≥ 1024 (reading order): التغيير (change + «‏AU-… · section
// · time») · بواسطة · يطبّق من · النوع (Badge by kind) · ⋯; below 1024 cards. Every row → `/settings/audit/<id>`.
// No results: Empty `search-normal-1` + Primary «امسح الفلاتر».
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { Link, useRouter } from '@/i18n/navigation'
import { DEMO_TODAY } from '@/lib/dates'
import { csvDocument } from '@/lib/csv'
import { downloadBlob } from '@/lib/pdf'
import { useHydrated, useStore } from '@/lib/store/use-store'
import {
  AUDIT_DEFAULT_FILTERS,
  AUDIT_PERIODS,
  AUDIT_SECTIONS,
  auditExportRows,
  auditFileName,
  auditQueryFilters,
  auditRows,
  auditSectionLabel,
  auditTypeBadge,
  logAuditExport,
} from '@/lib/domain/audit-log'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { notify } from '@/components/nabdi/notify'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { RowMenuTrigger } from '@/components/portal/row-menu-trigger'
import { IconTile } from '@/components/portal/icon-tile'
import { FlowAction } from '@/components/portal/compositions/flow'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { LoadingCard } from '@/components/modules/placeholder/placeholder-parts'
import { useSettingsAccess } from './access'
import { SettingsFrame } from '@/components/modules/settings/team'
import { Ltr, useSettingsText } from './text'

const ALL = 'all'
const selAudit = (s) => s.data.audit
export const auditHref = (e) => `/settings/audit/${encodeURIComponent(e.id)}`

const CARD_LINK =
  "type-label text-foreground no-underline outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"

function FilterSelect({ value, onValueChange, options, label, testId }) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger aria-label={label} data-testid={testId} className="w-full max-lg:h-11">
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

/** Type Badge (Soft) by kind: «رسوم» Info · «عمولة» Warning · «قاعدة» Secondary … */
export function AuditTypeBadge({ entry, className }) {
  const x = useSettingsText()
  const b = auditTypeBadge(entry)
  return (
    <Badge data-slot="audit-type" data-kind={entry?.kind} variant={b.variant} className={className}>
      {x.pick(b.label)}
    </Badge>
  )
}

/** «‏AU-20917 · المزودين · 7 رجب 2:14 م». */
function MetaLine({ e }) {
  const x = useSettingsText()
  const section = auditSectionLabel(e)
  return (
    <>
      <Ltr>{e.id}</Ltr>
      {` · ${section ? `${x.pick(section)} · ` : ''}${x.when(e.at)}`}
    </>
  )
}

/** The Audit log export action (page actions `export` slot, Outline sm). rows: the filtered rows. */
export function useAuditExport(rows) {
  const t = useTranslations('settings.audit')
  const access = useSettingsAccess()
  const x = useSettingsText()
  const run = () => {
    const file = auditFileName(DEMO_TODAY)
    const data = auditExportRows(rows)
    const entry = logAuditExport({ file, rows: data.length })
    if (!entry) return notify.error(t('export.error'))
    const keys = ['id', 'time', 'section', 'change', 'by', 'appliesFrom', 'type']
    const table = [
      keys.map((k) => t(`export.cols.${k}`)),
      ...data.map((r) => [r.id, x.stamp(r.at), x.pick(auditSectionLabel(r.section)), x.pick(r.change), x.pick(r.by), r.appliesFrom ? x.hijri(r.appliesFrom) : '', x.pick(auditTypeBadge(r.kind).label)]),
    ]
    downloadBlob(file, new Blob([csvDocument(table)], { type: 'text/csv;charset=utf-8' }))
    notify.success(t('export.toast'), { description: file })
  }
  return { label: t('actions.export'), icon: 'export', size: 'sm', onClick: run, disabledReason: access.reason('audit.export') }
}

/** Deep link filter (brief §5d «شوف سجل التدقيق», WAVE10 §3.1 #15): `?q=` / `?id=` / `?target=` / `?section=`, applied once per value. */
function AuditQuery({ onApply }) {
  const params = useSearchParams()
  const key = JSON.stringify(auditQueryFilters(params))
  const applied = React.useRef('null')
  React.useEffect(() => {
    if (key === 'null' || applied.current === key) return
    applied.current = key
    onApply(JSON.parse(key))
  }, [key, onApply])
  return null
}

export function AuditSection({ section = 'audit', sections = [], forced } = {}) {
  const t = useTranslations('settings.audit')
  const router = useRouter()
  const hydrated = useHydrated()
  const x = useSettingsText()
  const audit = useStore(selAudit)
  const [filters, setFilters] = React.useState(AUDIT_DEFAULT_FILTERS)
  const result = React.useMemo(() => auditRows({ data: { audit } }, filters), [audit, filters])
  const exportAction = useAuditExport(result.rows)
  // Typing in the search box drops a deep link's exact target filter (`?target=`, WAVE10 m9): the box shows what filters.
  const set = (k) => (v) =>
    setFilters((f) => {
      const next = { ...f, [k]: v?.target ? v.target.value : v }
      if (k === 'q') delete next.target
      return next
    })
  const clear = () => setFilters(AUDIT_DEFAULT_FILTERS)
  const changed = (filters.q.trim() ? 1 : 0) + (filters.section !== ALL ? 1 : 0) + (filters.period !== AUDIT_DEFAULT_FILTERS.period ? 1 : 0)

  const sectionOptions = [{ value: ALL, label: t('filters.allSections') }, ...AUDIT_SECTIONS.map((s) => ({ value: s.key, label: x.pick(s.label) }))]
  const periods = AUDIT_PERIODS.map((p) => ({ value: p.key, label: x.pick(p.label) }))

  let body
  if (forced === 'loading' || !hydrated) body = <LoadingCard />
  else if (forced === 'error')
    body = (
      <Card data-slot="audit-error" className="min-h-84 items-center justify-center py-12 shadow-none">
        <Empty icon="danger" title={t('error.title')} description={t('error.body')} action={<FlowAction action={{ label: t('error.action'), icon: 'refresh', variant: 'outline', onClick: () => router.replace('/settings/audit') }} />} />
      </Card>
    )
  else
    body = (
      <>
        <FilterBar
          breakpoint="lg"
          search={{ value: filters.q, onChange: set('q'), placeholder: t('filters.search'), tour: 'audit-filter' }}
          controls={[
            <FilterSelect key="section" testId="audit-section-filter" label={t('filters.section')} value={filters.section} onValueChange={set('section')} options={sectionOptions} />,
            <FilterSelect key="period" testId="audit-period-filter" label={t('filters.period')} value={filters.period} onValueChange={set('period')} options={periods} />,
          ]}
          slotClassNames={['w-44', 'w-40']}
          onReset={clear}
          resetDisabled={!changed}
          activeCount={changed}
          results={result.count > 0 ? <span data-testid="audit-count">{t('count', { count: result.count, total: x.num(result.total) })}</span> : null}
        />
        {result.count === 0 ? (
          <Card data-slot="audit-no-results" className="min-h-84 items-center justify-center py-12 shadow-none">
            <Empty icon="search-normal-1" title={t('noResults.title')} description={t('noResults.body')} action={<FlowAction action={{ label: t('noResults.action'), onClick: clear }} />} />
          </Card>
        ) : (
          <>
            <AuditTable rows={result.rows} />
            <AuditCards rows={result.rows} />
          </>
        )}
      </>
    )

  return (
    <SettingsFrame section={section} sections={sections} actions={{ export: exportAction }}>
      <React.Suspense fallback={null}>
        <AuditQuery onApply={setFilters} />
      </React.Suspense>
      <div data-slot="audit-log" className="flex min-w-0 flex-col gap-4">
        {body}
      </div>
    </SettingsFrame>
  )
}

function AuditTable({ rows }) {
  const t = useTranslations('settings.audit')
  const router = useRouter()
  const x = useSettingsText()
  const columns = [
    { key: 'change', header: t('cols.change'), cell: (e) => <TwoLine value={x.pick(e.change)} caption={<MetaLine e={e} />} /> },
    { key: 'by', header: t('cols.by'), width: 150, cell: (e) => x.pick(e.by?.name) || '—' },
    { key: 'from', header: t('cols.appliesFrom'), width: 140, cell: (e) => <span className="whitespace-nowrap">{x.hijri(e.appliesFrom)}</span> },
    { key: 'type', header: t('cols.type'), width: 110, cell: (e) => <AuditTypeBadge entry={e} /> },
  ]
  const menu = (e) => {
    const label = t('menu.options', { id: e.id })
    return <ResponsiveMenu title={label} trigger={<RowMenuTrigger label={label} />} items={[{ key: 'open', label: t('menu.open'), icon: 'eye', onSelect: () => router.push(auditHref(e)) }]} />
  }
  return (
    <DataTable
      className="max-lg:hidden"
      columns={columns}
      rows={rows}
      rowHref={auditHref}
      rowLabel={(e) => `${x.pick(e.change)} · ${e.id}`}
      rowActions={menu}
      actionsHeader={t('cols.actions')}
      caption={t('caption')}
    />
  )
}

function CardLine({ icon, children }) {
  return (
    <li className="flex items-center gap-2">
      <Icon name={icon} size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
      <span className="min-w-0">{children}</span>
    </li>
  )
}

/** Below 1024: one card per change (tile document-text, change, meta line, type Badge; by + applies-from lines). */
function AuditCards({ rows }) {
  const t = useTranslations('settings.audit')
  const x = useSettingsText()
  return (
    <ul className="flex flex-col gap-4 lg:hidden" aria-label={t('caption')}>
      {rows.map((e) => (
        <li key={e.id} data-row={e.id}>
          <Card className="relative h-full gap-4 p-4 shadow-none hover:bg-muted/50 md:p-5">
            <div className="flex items-start gap-3">
              <IconTile icon="document-text" />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                <Link href={auditHref(e)} className={CARD_LINK}>
                  {x.pick(e.change)}
                </Link>
                <span className="type-caption text-muted-foreground">
                  <MetaLine e={e} />
                </span>
              </div>
              <AuditTypeBadge entry={e} />
            </div>
            <Separator />
            <ul className="flex flex-col gap-3 type-body-sm text-foreground">
              <CardLine icon="profile-circle">{`${t('cols.by')}: ${x.pick(e.by?.name) || '—'}`}</CardLine>
              <CardLine icon="calendar-2">{`${t('cols.appliesFrom')}: ${x.hijri(e.appliesFrom)}`}</CardLine>
            </ul>
          </Card>
        </li>
      ))}
    </ul>
  )
}
