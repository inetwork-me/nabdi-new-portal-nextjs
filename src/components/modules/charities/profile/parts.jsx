'use client'

// Shared parts of the charity profile tabs: the 4-stat row (equal height, 2×2 below 1024), the case table (≥ 1024) /
// case cards (below; A 36:11745: icon tile clipboard-text + title + meta + badge, lines hospital · wallet-money ·
// calendar-2) and the «العمولة والحجز» card (4 info rows, A 36:10254 / 36:11557).
// Case rows are not links: the case page is not designed (WAVE3_MAP §5.3 "Not wired"); no ⋯ menu either (its content is
// not drawn), so nothing on a case row is a dead control. Beneficiaries show as «مستفيد 4471», never a name.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { CASE_TONE, settingsAt } from '@/lib/domain/charities'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { StatCard } from '@/components/nabdi/stat-card'
import { IconTile } from '@/components/portal/icon-tile'
import { InfoCard } from '@/components/portal/compositions/flow'
import { Ltr, useCharityText } from '../shared'

/** stats: [{ key, label, icon, value, caption, trend }]. */
export function ProfileStats({ stats, label }) {
  return (
    <section aria-label={label} className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 lg:grid-cols-4">
      {stats.map((s) => (
        <StatCard key={s.key} label={s.label} icon={s.icon} value={s.value} caption={s.caption} trend={s.trend} data-stat={s.key} />
      ))}
    </section>
  )
}

/** «‏CH-0318 · مستفيد 4471» / "CH-0318 · Beneficiary 4471". */
export function CaseMeta({ item }) {
  const t = useTranslations('charities.profile.cases')
  return (
    <span>
      <Ltr>{item.id}</Ltr>
      {` · ${t('beneficiary', { n: String(item.beneficiary) })}`}
    </span>
  )
}

export function CaseBadge({ status }) {
  const t = useTranslations('charities.profile.cases.status')
  return <Badge variant={CASE_TONE[status] ?? 'secondary'}>{t(status)}</Badge>
}

/** Case table. full: Cases tab columns (case · provider · date · status · amount); otherwise Overview (case · status · amount). */
export function CasesTable({ rows, full = false, caption, className }) {
  const t = useTranslations('charities.profile.cases')
  const x = useCharityText()
  const columns = [
    { key: 'case', header: t('cols.case'), mobile: 'title', cell: (k) => <TwoLine value={x.pick(k.title)} caption={<CaseMeta item={k} />} /> },
    full ? { key: 'provider', header: t('cols.provider'), width: 220, cell: (k) => x.pick(k.provider) } : null,
    full ? { key: 'date', header: t('cols.date'), width: 160, cell: (k) => x.hijri(k.on) } : null,
    { key: 'status', header: t('cols.status'), width: 160, mobile: 'status', cell: (k) => <CaseBadge status={k.status} /> },
    { key: 'amount', header: t('cols.amount'), width: 140, align: 'end', mobile: 'amount', cell: (k) => <span className="type-price whitespace-nowrap">{x.money(k.amount)}</span> },
  ].filter(Boolean)
  return <DataTable className={className} columns={columns} rows={rows} caption={caption} />
}

function Line({ icon, children }) {
  return (
    <li className="flex items-center gap-2">
      <Icon name={icon} size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
      <span className="min-w-0">{children}</span>
    </li>
  )
}

/** Case cards in 2 columns (below 1024). */
export function CaseCards({ rows, label, className }) {
  const x = useCharityText()
  return (
    <ul className={className ?? 'grid gap-4 sm:grid-cols-2 lg:hidden'} aria-label={label}>
      {rows.map((k) => (
        <li key={k.id} data-row={k.id}>
          <Card className="h-full gap-4 p-4 shadow-none md:p-5">
            <div className="flex items-start gap-3">
              <IconTile icon="clipboard-text" />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                <span className="type-label text-foreground">{x.pick(k.title)}</span>
                <span className="type-caption text-muted-foreground">
                  <CaseMeta item={k} />
                </span>
                <CaseBadge status={k.status} />
              </div>
            </div>
            <Separator />
            <ul className="flex flex-col gap-3 type-body-sm text-foreground">
              <Line icon="hospital">{x.pick(k.provider)}</Line>
              <Line icon="wallet-money">{x.money(k.amount)}</Line>
              <Line icon="calendar-2">{x.hijri(k.on)}</Line>
            </ul>
          </Card>
        </li>
      ))}
    </ul>
  )
}

/** «العمولة والحجز» (4 rows, values in force today). action: the card-head button (Commission tab only). */
export function SettingsCard({ charity, action, className }) {
  const t = useTranslations('charities.settings')
  const x = useCharityText()
  const s = settingsAt(charity)
  const rows = [
    { key: 'commission', label: t('commission'), value: s.commission ? t('commissionOn') : t('commissionOff') },
    { key: 'hold', label: t('hold'), value: s.hold ? t('holdOn') : t('holdOff') },
    { key: 'limit', label: t('limit'), value: x.money(s.caseLimit) },
    { key: 'release', label: t('release'), value: s.hold ? t('releaseHold') : t('releaseDirect') },
  ]
  return <InfoCard title={t('title')} action={action} rows={rows} className={className} data-slot="charity-settings" />
}
