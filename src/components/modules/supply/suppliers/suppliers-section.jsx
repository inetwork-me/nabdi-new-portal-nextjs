'use client'

// Supply › Suppliers section body (B 1025:1483 / EN 1036:8857; 768 1034:5598 / EN 1036:18601; WAVE6_MAP §2.3, §8.1).
// Rendered by the Supply shell (builder A) inside the section layout, under its page-top row (Export + «ادعُ مزوّد»:
// see useSupplierInvite in ./invite-dialog). Body:
//   3 stat cards (equal height): مزوّدون معتمدون = approvedSuppliersCount (46 ± demo changes) «في 9 مدن» · طلبات انضمام
//   = joinRequests (2 «وحدة تنتظر مستند») · متوسط تقييم المزوّد 4.6 (platform figure) — not drawn at 768.
//   One table, as drawn (no tabs: WAVE6 review lead decision 1).
//   ≥ 1024 the table (المزوّد · المستندات · المدينة · الوضع · مبيعات هالشهر · ⋯), rows → request (new / returned /
//   rejected) or profile; < 1024 one column of cards (tile `box`, name, «‏SP-0318 · الرياض», badge, 2 icon lines).
//   Info alert under the table (1440 only, as drawn).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { AGGREGATES } from '@/data/seed'
import { recordHref } from '@/lib/domain/record-href'
import { useHydrated, useStore, shallowEqual } from '@/lib/store/use-store'
import { approvedSuppliersCount, docsProgress, joinRequests, supplierScore } from '@/lib/domain/supply'
import { REJECT_REASON_TEXT, RETURN_MISSING_TEXT, supplierStatus } from '@/lib/domain/supply-suppliers'
import { Icon } from '@/components/icons'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { StatCard } from '@/components/nabdi/stat-card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Separator } from '@/components/ui/separator'
import { IconTile } from '@/components/portal/icon-tile'
import { ProviderRowMenu } from '@/components/modules/providers/shared/row-menu'
import { LoadingCard } from '@/components/modules/placeholder/placeholder-parts'
import { IdMeta, SupplierStatusBadge, useSupplyText } from './text'
import { useSupplyAccess } from '../shared/access'
import { useSupplyExport } from '../shared/export'

const agg = (key) => (AGGREGATES.supply?.suppliers ?? []).find((s) => s.key === key) ?? null
const supplierHref = (s) => recordHref('suppliers', s)
const countsOf = (s) => ({ approved: approvedSuppliersCount(s), ...joinRequests(s) })
const NONE = []
const suppliersOf = (s) => s.data.suppliers ?? NONE
/** halalas → riyals for the .xlsx cells (as the Orders export). */
const riyals = (h) => (h == null ? null : Number((h / 100).toFixed(2)))

/** The Suppliers «صدّر» action (Figma 1025:1483 / EN 1036:8857, review M1): id · name · documents n/3 · city · status · sales. */
export function useSuppliersExportAction() {
  const t = useTranslations('supply.suppliers.list')
  const ts = useTranslations('supply')
  const x = useSupplyText()
  const access = useSupplyAccess()
  const doExport = useSupplyExport()
  const rows = useStore(suppliersOf)
  const table = () => [
    ['id', 'supplier', 'documents', 'city', 'status', 'sales'].map((k) => t(`export.${k}`)),
    ...rows.map((s) => {
      const p = docsProgress(s)
      return [s.id, x.name(s), `${p.done}/${p.total}`, x.city(s.city), x.supplierStatus(supplierStatus(s)), hasSales(s) ? riyals(s.salesThisMonth) : null]
    }),
  ]
  return { label: ts('actions.export'), icon: 'export', onClick: () => doExport('suppliers', table()), disabledReason: access.reason('supply.export') ?? undefined }
}

export function SuppliersSection({ className }) {
  const t = useTranslations('supply.suppliers.list')
  const hydrated = useHydrated()
  const counts = useStore(countsOf, shallowEqual)
  const rows = useStore(suppliersOf)
  if (!hydrated) return <LoadingCard />
  return (
    <div data-slot="supply-suppliers" className={className ?? 'flex min-w-0 flex-1 flex-col gap-6'}>
      <Stats counts={counts} />
      {rows.length ? (
        <>
          <SuppliersTable rows={rows} />
          <SupplierCards rows={rows} />
        </>
      ) : (
        <Card data-slot="supply-suppliers-empty" className="items-center justify-center py-12 shadow-none">
          <Empty icon="box" title={t('empty.title')} description={t('empty.body')} />
        </Card>
      )}
      <Alert variant="info" data-slot="supply-suppliers-alert" className="max-lg:hidden">
        <AlertDescription>{t('alert')}</AlertDescription>
      </Alert>
    </div>
  )
}

function Stats({ counts }) {
  const t = useTranslations('supply.suppliers.list.stats')
  const x = useSupplyText()
  const approved = agg('approved')
  const avg = agg('avgRating')
  return (
    <section aria-label={t('label')} className="grid grid-cols-3 gap-4 max-lg:hidden">
      <StatCard label={t('approved')} icon="box" value={counts.approved.toLocaleString('en-US')} caption={x.pick(approved?.caption)} data-stat="approved" />
      <StatCard label={t('requests')} icon="timer-1" value={counts.total} caption={t('requestsCaption', { n: counts.missingDocument })} data-stat="requests" />
      <StatCard label={t('average')} icon="chart" value={x.score(avg?.value)} caption={t('averageCaption')} data-stat="average" />
    </section>
  )
}

/** The second line under the name: by stage (WAVE6_MAP §2.3 metas; returned / rejected are gaps). */
function useMetaRest() {
  const t = useTranslations('supply.suppliers.list.meta')
  const x = useSupplyText()
  return (s) => {
    const day = (iso) => x.hijri(iso, { year: false })
    switch (s.stage) {
      case 'new':
        return t('requested', { date: day(s.requestedOn) })
      case 'returned':
        return t('returned', { date: day(s.returned?.at) })
      case 'rejected':
        return t('rejected', { date: day(s.rejection?.at) })
      case 'suspended':
        return t('suspended', { date: x.hijri(s.suspendedOn, { year: false }) })
      default: {
        const score = supplierScore(s)
        return score == null ? t('noScore') : t('score', { score: x.score(score) })
      }
    }
  }
}

const hasSales = (s) => (s.stage === 'approved' || s.stage === 'suspended') && s.salesThisMonth != null

function SuppliersTable({ rows }) {
  const t = useTranslations('supply.suppliers.list')
  const x = useSupplyText()
  const rest = useMetaRest()
  const menu = (s) => {
    const req = supplierHref(s).includes('/requests/')
    return (
      <ProviderRowMenu
        label={t('menu.options', { name: x.name(s) })}
        items={[{ key: 'open', label: req ? t('menu.request') : t('menu.profile'), icon: 'eye', href: supplierHref(s) }]}
      />
    )
  }
  const columns = [
    { key: 'name', header: t('cols.supplier'), mobile: 'title', cell: (s) => <TwoLine value={x.name(s)} caption={<IdMeta id={s.id} rest={rest(s)} />} /> },
    {
      key: 'docs',
      header: t('cols.documents'),
      width: 130,
      cell: (s) => {
        const p = docsProgress(s)
        return <span data-docs={`${p.done}/${p.total}`}>{t('docsOf', { done: p.done, total: p.total })}</span>
      },
    },
    { key: 'city', header: t('cols.city'), width: 120, cell: (s) => x.city(s.city) },
    { key: 'status', header: t('cols.status'), width: 150, mobile: 'status', cell: (s) => <SupplierStatusBadge status={supplierStatus(s)} /> },
    {
      key: 'sales',
      header: t('cols.sales'),
      width: 160,
      align: 'end',
      cell: (s) => <span className="type-price whitespace-nowrap">{hasSales(s) ? x.money(s.salesThisMonth) : '—'}</span>,
    },
  ]
  return (
    <div data-slot="supply-suppliers-table" className="max-lg:hidden">
      <DataTable
        columns={columns}
        rows={rows}
        rowHref={supplierHref}
        rowTour="supplier-row"
        rowLabel={(s) => x.name(s)}
        actionsHeader={t('cols.actions')}
        rowActions={menu}
        caption={t('label')}
      />
    </div>
  )
}

function Line({ icon, tone, children }) {
  return (
    <li className="flex items-center gap-2">
      <Icon name={icon} size={16} aria-hidden="true" className={tone === 'warning' ? 'shrink-0 text-warning' : 'shrink-0 text-muted-foreground'} />
      <span className="min-w-0">{children}</span>
    </li>
  )
}

function SupplierCards({ rows }) {
  const t = useTranslations('supply.suppliers.list')
  const x = useSupplyText()
  const lines = (s) => {
    const day = (iso) => x.hijri(iso, { year: false })
    if (s.stage === 'new') {
      const p = docsProgress(s)
      const missing = (s.documents ?? []).find((d) => d.state === 'missing')
      return [
        missing ? (
          <Line key="d" icon="warning-2" tone="warning">
            {t(`card.missing.${missing.key}`)}
          </Line>
        ) : (
          <Line key="d" icon="document-text">
            {t('card.docs', { done: p.done, total: p.total })}
          </Line>
        ),
        <Line key="a" icon="calendar-2">
          {t('card.applied', { date: day(s.requestedOn) })}
        </Line>,
      ]
    }
    if (s.stage === 'returned')
      return [
        <Line key="r" icon="refresh" tone="warning">
          {t('card.returned', { date: day(s.returned?.at), missing: x.pick(RETURN_MISSING_TEXT[s.returned?.missing]) || '—' })}
        </Line>,
        <Line key="a" icon="calendar-2">
          {t('card.applied', { date: day(s.requestedOn) })}
        </Line>,
      ]
    if (s.stage === 'rejected')
      return [
        <Line key="r" icon="close-circle">
          {t('card.rejected', { date: day(s.rejection?.at), date2: x.hijri(s.rejection?.reapplyOn) })}
        </Line>,
        <Line key="w" icon="info-circle">
          {x.pick(REJECT_REASON_TEXT[s.rejection?.reason]) || '—'}
        </Line>,
      ]
    if (s.stage === 'suspended')
      return [
        <Line key="s" icon="lock">
          {t('card.suspended', { date: day(s.suspendedOn), reason: x.pick(s.suspension?.text) || '—' })}
        </Line>,
      ]
    const score = supplierScore(s)
    return [
      <Line key="m" icon="wallet-money">
        {t('card.sales', { amount: s.salesThisMonth == null ? '—' : x.money(s.salesThisMonth) })}
      </Line>,
      <Line key="c" icon="chart">
        {score == null ? t('card.noScore') : t('card.score', { score: x.score(score) })}
      </Line>,
    ]
  }
  return (
    <ul data-slot="supply-suppliers-cards" className="grid gap-4 lg:hidden" aria-label={t('label')}>
      {rows.map((s, i) => (
        <li key={s.id} data-row={s.id} data-tour={i === 0 ? 'supplier-row' : undefined}>
          <Card className="relative h-full gap-4 p-4 shadow-none hover:bg-muted/50 md:p-5">
            <div className="flex items-start gap-3">
              <IconTile icon="box" />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                <Link
                  href={supplierHref(s)}
                  className="type-label text-foreground no-underline outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
                >
                  {x.name(s)}
                </Link>
                <IdMeta id={s.id} rest={x.city(s.city)} className="type-caption text-muted-foreground" />
              </div>
              <SupplierStatusBadge status={supplierStatus(s)} />
            </div>
            <Separator />
            <ul className="flex flex-col gap-3 type-body-sm text-foreground">{lines(s)}</ul>
          </Card>
        </li>
      ))}
    </ul>
  )
}
