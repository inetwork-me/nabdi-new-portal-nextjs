'use client'

// Page patterns (WAVE0_MAP §23; Providers A 15:4376 / EN 27:11613, 768 17:6346 / EN 27:14735, show more 15:6352 /
// EN 27:13664). Stat cards row (4 at 1440, 2×2 below lg), the list table (DS DataTable + status Badge + trailing ⋯ row
// menu), the 768 card list, the Filter Bar (desktop / compact) and the show-more row.
// Rows come in through props (seed / showcase sample); copy lives in portal.growth.providers.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { formatHijri } from '@/lib/dates'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { StatCard } from '@/components/nabdi/stat-card'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { IconTile } from '@/components/portal/icon-tile'
import { RowMenuTrigger } from '@/components/portal/row-menu-trigger'

/** Request status → Badge tone (Soft, as in tables): missing = warning, ready = success, review = info. */
export const PROVIDER_STATUS_TONE = { missing: 'warning', ready: 'success', review: 'info' }

/** Status badge. long: the 768 card wording (EN "Missing documents" vs the table's "Missing docs"). */
export function ProviderStatusBadge({ status, long = false }) {
  const t = useTranslations('portal.growth.providers.status')
  return <Badge variant={PROVIDER_STATUS_TONE[status] ?? 'secondary'}>{t(long && status === 'missing' ? 'missingLong' : status)}</Badge>
}

/**
 * Stat cards row (A 15:5436): 4 per row from lg (268×162 at 1440), 2×2 below (320 wide at 768). Equal height.
 * stats: [{ key, label, value, caption, icon }].
 */
export function StatCardsRow({ stats = [], className }) {
  return (
    <div className={cn('grid grid-cols-2 gap-4 lg:grid-cols-4', className)}>
      {stats.map((s) => (
        <StatCard key={s.key} label={s.label} value={s.value} caption={s.caption} icon={s.icon} />
      ))}
    </div>
  )
}

/** Providers stat cards with the Figma copy. counts = { new, missing, waiting, active, suspended }. */
export function ProviderStats({ counts = {}, className }) {
  const t = useTranslations('portal.growth.providers.stats')
  return (
    <StatCardsRow
      className={className}
      stats={[
        { key: 'new', label: t('new'), value: counts.new ?? 0, caption: t('newCaption', { n: counts.missing ?? 0 }), icon: 'document-text' },
        { key: 'waiting', label: t('waiting'), value: counts.waiting ?? 0, caption: t('waitingCaption'), icon: 'timer-1' },
        { key: 'active', label: t('active'), value: counts.active ?? 0, caption: t('activeCaption'), icon: 'tick-circle' },
        { key: 'suspended', label: t('suspended'), value: counts.suspended ?? 0, caption: t('suspendedCaption'), icon: 'shield-tick' },
      ]}
    />
  )
}

/** Row ⋯ menu (DS Dropdown Menu ≥768, Bottom Sheet below): View + the main action for the row's status. */
export function ProviderRowMenu({ row, onAction }) {
  const t = useTranslations('portal.growth.providers.menu')
  const label = t('label', { name: row.name })
  return (
    <ResponsiveMenu
      title={label}
      trigger={<RowMenuTrigger label={label} />}
      items={[
        { key: 'view', label: t('view'), icon: 'eye', onSelect: () => onAction?.('view', row) },
        { key: row.status, label: t(row.status), icon: row.status === 'ready' ? 'document-text' : 'task-square', onSelect: () => onAction?.(row.status, row) },
      ]}
    />
  )
}

/**
 * Providers table (A 15:5438): Provider (name + «‏PR-0142 · مجمع طبي · الرياض») · Documents · Requested (Hijri) ·
 * Status badge · Suggested commission (Price 16, LTR) · ⋯. rows: [{ id, name, meta, docs: [done, total], requested
 * (ISO), status, commission ('10%') }]. rowHref(row) optional. Shown from lg; ProviderCards take over below.
 */
export function ProvidersTable({ rows = [], rowHref, onAction, className }) {
  const t = useTranslations('portal.growth.providers')
  const locale = useLocale()
  const columns = [
    { key: 'name', header: t('cols.provider'), mobile: 'title', cell: (r) => <TwoLine value={r.name} caption={<bdi>{r.meta}</bdi>} /> },
    { key: 'docs', header: t('cols.documents'), width: 200, cell: (r) => t('docsOf', { done: r.docs[0], total: r.docs[1] }) },
    { key: 'requested', header: t('cols.requested'), width: 170, cell: (r) => <bdi>{formatHijri(r.requested, locale)}</bdi> },
    { key: 'status', header: t('cols.status'), width: 130, mobile: 'status', cell: (r) => <ProviderStatusBadge status={r.status} /> },
    {
      key: 'commission',
      header: t('cols.commission'),
      width: 120,
      align: 'end',
      cell: (r) => (
        <bdi dir="ltr" className="type-price">
          {r.commission}
        </bdi>
      ),
    },
  ]
  return (
    <DataTable
      className={cn('max-lg:hidden', className)}
      columns={columns}
      rows={rows}
      rowHref={rowHref}
      rowLabel={(r) => r.name}
      actionsHeader={t('cols.actions')}
      rowActions={(r) => <ProviderRowMenu row={r} onAction={onAction} />}
      caption={t('tabs.new')}
    />
  )
}

/**
 * The 768 card list (A 17:6346): 2 per row (320×248), icon tile + name + meta + status badge, Separator, three
 * lines with icons (documents · requested · suggested commission). Shown below lg. kindIcon(row) → tile icon.
 */
export function ProviderCards({ rows = [], onAction, kindIcon = (r) => r.icon ?? 'hospital', className }) {
  const t = useTranslations('portal.growth.providers')
  const locale = useLocale()
  return (
    <ul className={cn('grid gap-4 sm:grid-cols-2 lg:hidden', className)}>
      {rows.map((r) => (
        <li key={r.id}>
          <Card className="h-full gap-4 md:p-5">
            <div className="flex items-start gap-3">
              <IconTile icon={kindIcon(r)} />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                <p className="type-label text-foreground">{r.name}</p>
                <p className="type-caption text-muted-foreground">
                  <bdi>{r.meta}</bdi>
                </p>
                <ProviderStatusBadge status={r.status} long />
              </div>
              <ProviderRowMenu row={r} onAction={onAction} />
            </div>
            <Separator />
            <ul className="flex flex-col gap-3 type-body-sm text-foreground">
              <li className="flex items-center gap-2">
                <Icon name="document-text" size={16} className="text-muted-foreground" />
                {t('card.documents', { done: r.docs[0], total: r.docs[1] })}
              </li>
              <li className="flex items-center gap-2">
                <Icon name="calendar-2" size={16} className="text-muted-foreground" />
                {t('card.requested', { date: formatHijri(r.requested, locale) })}
              </li>
              <li className="flex items-center gap-2">
                <Icon name="percentage-square" size={16} className="text-muted-foreground" />
                <span>
                  {t('card.commission')} <bdi dir="ltr">{r.commission}</bdi>
                </span>
              </li>
            </ul>
          </Card>
        </li>
      ))}
    </ul>
  )
}

function FilterSelect({ value, onValueChange, options, label, className }) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger aria-label={label} className={cn('w-full', className)}>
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

/**
 * Providers filter bar (A 15:5044): search «دوّر بالاسم أو رقم الطلب» + City (180) + Type (160) Selects + Clear filters;
 * results «4 طلبات». Desktop from lg, the compact bar (search + Filters button → Bottom Sheet) below (768 frame).
 * cities / types: [{ value, label }] — the first option is «كل …». mode: 'auto' | 'desktop' | 'mobile' (showcase).
 */
export function ProvidersFilterBar({ query, onQueryChange, city, onCityChange, cities = [], type, onTypeChange, types = [], count = 0, mode = 'auto', className }) {
  const t = useTranslations('portal.growth.providers')
  const allCity = cities[0]?.value
  const allType = types[0]?.value
  const changed = (query ? 1 : 0) + (city !== allCity ? 1 : 0) + (type !== allType ? 1 : 0)
  return (
    <FilterBar
      className={className}
      mode={mode}
      breakpoint="lg"
      search={{ value: query, onChange: (e) => onQueryChange?.(e?.target ? e.target.value : e), placeholder: t('search'), shortcut: 'hint' }}
      controls={[
        <FilterSelect key="city" label={t('allCities')} value={city} onValueChange={onCityChange} options={cities} />,
        <FilterSelect key="type" label={t('allTypes')} value={type} onValueChange={onTypeChange} options={types} />,
      ]}
      slotClassNames={['w-45', 'w-40']}
      onReset={() => {
        onQueryChange?.('')
        onCityChange?.(allCity)
        onTypeChange?.(allType)
      }}
      resetDisabled={changed === 0}
      activeCount={changed}
      results={t('results', { n: count })}
    />
  )
}

/** Show-more row (A 15:6352): centred Outline «اعرض 20 مزود زيادة» with `arrow-down-2` at the icon start. */
export function ShowMoreRow({ count = 20, onClick, label, className }) {
  const t = useTranslations('portal.growth.providers')
  return (
    <div className={cn('flex justify-center', className)}>
      <Button variant="outline" onClick={onClick}>
        <Icon name="arrow-down-2" size={16} />
        {label ?? t('showMore', { n: count })}
      </Button>
    </div>
  )
}
