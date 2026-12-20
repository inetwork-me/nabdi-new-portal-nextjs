'use client'

// Supplier profile `/supply/suppliers/[id]` (WAVE6_MAP §4; B 1028:4388 / EN 1036:15569). Every approved or suspended
// supplier opens this layout with its own data (SP-0274 drawn; SP-0318 once approved shows «—» / «جديد», §15).
//   Page top: crumbs «الرئيسية › نبضي للتوريد › المزوّدون › الخليج للمستلزمات», actions-only row: «راسل المزوّد» (Outline
//   `sms`) + «أوقف المزوّد» (`lock`; drawn Destructive sm — Outline on the page top, as Waves 2–3). Suspended: «رجّع
//   المزوّد» (`unlock`, gap) + a Warning alert «… طلباته المفتوحة تكمل لين توصل …».
//   Main column: 3 stat cards (sales «52 طلب» · score supplierScore → 4.8 · on-time onTimePercent → 96%) → «كيف نحسب
//   التقييم» (5 rows, weights 30/25/20/15/10) → latest orders (added, rows → /supply/orders/<id>) → documents (added).
//   Side 360: «بيانات المزوّد» (drawn rows) → this week's settlement line from supplyWeekLines (added).
// A request-stage id (new / returned / rejected) goes to its request page.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { usePathname, useRouter } from '@/i18n/navigation'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { weekdayName } from '@/lib/dates'
import { recordHref } from '@/lib/domain/record-href'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { SCORE_KEYS, SCORE_WEIGHTS, docsProgress, onTimePercent, supplierScore, supplyWeek, supplyWeekLines, upcomingSupplyCharges } from '@/lib/domain/supply'
import { isRequestStage, supplierById, supplierOrders } from '@/lib/domain/supply-suppliers'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { StatCard } from '@/components/nabdi/stat-card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { ActionsRow } from '@/components/portal/page-top'
import { DocumentsCard } from '@/components/portal/compositions/flow/document-check'
import { FLOW_CARD, FlowCardHead, InfoCard, SeparatedList } from '@/components/portal/compositions/flow/info-rows'
import { matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { MessageDialog } from '../shared'
import { SuspendSupplierDialog, UnsuspendSupplierAlert } from './profile-dialogs'
import { DOC_ICON, docNumber, useSupplyCrumbs } from './request-page'
import { IdMeta, Ltr, OrderStatusBadge, useSettled, useSupplyText } from './text'
import { useSupplyAccess } from '../shared/access'

const LIST = '/supply/suppliers'

export function SupplierProfilePage() {
  const pathname = usePathname()
  const router = useRouter()
  const hydrated = useHydrated()
  const x = useSupplyText()
  const [id] = matchDetail('supplier', pathname) ?? []
  const s = useStore((st) => (id ? supplierById(st, id) : null))
  const settled = useSettled(id === PLACEHOLDER, pathname)
  const toRequest = s && isRequestStage(s)
  React.useEffect(() => {
    if (hydrated && toRequest) router.replace(recordHref('suppliers', s))
  }, [hydrated, toRequest, s, router])
  const crumbs = useSupplyCrumbs('suppliers', s ? x.short(s) : id && id !== PLACEHOLDER ? id : '')
  let body
  if (!hydrated || !settled || toRequest) body = <LoadingCard />
  else if (!s) body = <RecordNotFound id={id} back={LIST} />
  else body = <Profile key={s.id} s={s} />
  return (
    <div data-slot="supplier-profile" data-supplier={s?.id} data-stage={s?.stage} className="flex flex-col gap-6">
      <PageCrumbs items={crumbs} />
      {body}
    </div>
  )
}

function Profile({ s }) {
  const t = useTranslations('supply.suppliers.profile')
  const x = useSupplyText()
  const access = useSupplyAccess()
  const [dialog, setDialog] = React.useState(null) // message | suspend | unsuspend
  const close = (o) => !o && setDialog(null)
  const suspended = s.stage === 'suspended'
  // Reading order (WAVE6_MAP §4): Outline «راسل المزوّد» · Destructive sm «أوقف المزوّد» (EN "Message supplier · Suspend
  // supplier"); reactivate (not drawn) takes the same place as an Outline sm.
  const actions = {
    secondary: { label: t('actions.message'), icon: 'sms', onClick: () => setDialog('message'), disabledReason: access.reason('supply.message') ?? undefined },
    after: suspended
      ? { label: t('actions.unsuspend'), icon: 'unlock', size: 'sm', onClick: () => setDialog('unsuspend'), disabledReason: access.reason('supplier.suspend') ?? undefined }
      : { label: t('actions.suspend'), icon: 'lock', variant: 'destructive', size: 'sm', onClick: () => setDialog('suspend'), disabledReason: access.reason('supplier.suspend') ?? undefined },
  }
  return (
    <>
      <ActionsRow actions={actions} />
      {suspended && (
        <Alert variant="warning" data-slot="supplier-suspended">
          <AlertDescription>{t('suspendedAlert', { date: x.hijri(s.suspendedOn), reason: x.pick(s.suspension?.text) || '—' })}</AlertDescription>
        </Alert>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22.5rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <Stats s={s} />
          <ScoreCard s={s} />
          <OrdersCard s={s} />
          <ProfileDocuments s={s} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <DetailsCard s={s} />
          <WeekCard s={s} />
        </div>
      </div>
      <MessageDialog target="supplier" record={s} open={dialog === 'message'} onOpenChange={close} />
      <SuspendSupplierDialog supplier={s} open={dialog === 'suspend'} onOpenChange={close} />
      <UnsuspendSupplierAlert supplier={s} open={dialog === 'unsuspend'} onOpenChange={close} />
    </>
  )
}

function Stats({ s }) {
  const t = useTranslations('supply.suppliers.profile.stats')
  const x = useSupplyText()
  const score = supplierScore(s)
  const onTime = onTimePercent(s)
  return (
    <section aria-label={t('label')} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard label={t('sales')} icon="wallet-money" value={s.salesThisMonth == null ? '—' : x.money(s.salesThisMonth)} caption={t('orders', { count: s.ordersThisMonth ?? 0 })} data-stat="sales" />
      <StatCard label={t('score')} icon="chart" value={x.score(score)} caption={score == null ? t('scoreNew') : t('scoreCaption')} data-stat="score" />
      <StatCard
        label={t('onTime')}
        icon="truck-fast"
        value={onTime == null ? '—' : `${onTime}%`}
        caption={onTime == null ? t('onTimeNone') : t('onTimeCaption', { onTime: s.onTime.onTime, total: s.onTime.total })}
        data-stat="onTime"
      />
    </section>
  )
}

/** «كيف نحسب التقييم» (B 1028:4388): name + «وزنها 30%» caption at the start, the sub-score at the end. */
function ScoreCard({ s }) {
  const t = useTranslations('supply.suppliers.profile.score')
  const x = useSupplyText()
  const scores = s.scores
  return (
    <Card data-slot="supplier-score" className={FLOW_CARD}>
      <FlowCardHead title={t('title')} />
      {scores ? (
        <div className="flex flex-col">
          <SeparatedList>
            {SCORE_KEYS.map((k) => (
              <div key={k} data-score={k} className="flex items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 flex-col">
                  <span className="type-label-sm text-foreground">{t(k)}</span>
                  <span className="type-caption text-muted-foreground">{t('weight', { pct: x.locale === 'ar' ? `⁦${SCORE_WEIGHTS[k] * 100}%⁩` : `${SCORE_WEIGHTS[k] * 100}%` })}</span>
                </div>
                <span className="type-label tabular-nums text-foreground">{x.score(scores[k])}</span>
              </div>
            ))}
          </SeparatedList>
        </div>
      ) : (
        <p className="type-body-sm text-muted-foreground">{t('none')}</p>
      )}
    </Card>
  )
}

function OrdersCard({ s }) {
  const t = useTranslations('supply.suppliers.profile.orders')
  const x = useSupplyText()
  const orders = useStore(React.useCallback((st) => supplierOrders(st, s.id).slice(0, 5), [s.id]))
  const facilities = useStore((st) => st.data.facilities)
  const facilityName = (id) => x.short(facilities?.find((f) => f.id === id)) || id
  const columns = [
    { key: 'order', header: t('order'), mobile: 'title', cell: (o) => (o.summary ? <TwoLine value={x.pick(o.summary)} caption={<IdMeta id={o.id} rest={x.hijri(o.at, { year: false })} />} /> : <TwoLine value={<Ltr>{o.id}</Ltr>} caption={x.hijri(o.at, { year: false })} />) },
    { key: 'facility', header: t('facility'), width: 170, mobile: 'meta', cell: (o) => facilityName(o.facilityId) },
    { key: 'status', header: t('status'), width: 140, mobile: 'status', cell: (o) => <OrderStatusBadge status={o.status} /> },
    { key: 'amount', header: t('amount'), width: 130, align: 'end', mobile: 'amount', cell: (o) => <span className="type-price whitespace-nowrap">{x.money(o.total)}</span> },
  ]
  return (
    <Card data-slot="supplier-orders" className={FLOW_CARD}>
      <FlowCardHead title={t('title')} />
      {orders.length ? (
        <DataTable columns={columns} rows={orders} rowHref={(o) => recordHref('supplyOrders', o)} rowLabel={(o) => o.id} caption={t('title')} />
      ) : (
        <p className="type-body-sm text-muted-foreground">{t('empty')}</p>
      )}
    </Card>
  )
}

function ProfileDocuments({ s }) {
  const ts = useTranslations('supply.suppliers')
  const t = useTranslations('supply.suppliers.request.docs')
  const x = useSupplyText()
  const p = docsProgress(s)
  const docs = (s.documents ?? []).map((d) => {
    const base = { key: d.key, icon: DOC_ICON[d.key], name: ts(`docName.${d.key}`), meta: d.number ? <Ltr>{docNumber(d)}</Ltr> : undefined, action: null }
    if (d.state === 'verified') return { ...base, status: 'confirmed' }
    if (d.state === 'expired') return { ...base, status: 'missing', badgeLabel: t('expiredBadge'), meta: t('expired', { date: x.hijri(d.validUntil) }) }
    return { ...base, status: 'pending' }
  })
  if (!docs.length) return null
  return <DocumentsCard data-slot="supplier-profile-documents" docs={docs} title={t('titleCount', { done: p.done, total: p.total })} />
}

function DetailsCard({ s }) {
  const t = useTranslations('supply.suppliers.profile.details')
  const x = useSupplyText()
  const lic = (s.documents ?? []).find((d) => d.key === 'warehouseLicence')
  const validUntil = s.warehouseLicence?.validUntil ?? lic?.validUntil
  const licence = lic?.state === 'expired' ? t('licenceExpired', { date: x.hijri(lic.validUntil) }) : validUntil ? t('licenceValid', { date: x.hijri(validUntil) }) : lic?.state === 'verified' ? t('licenceVerified') : '—'
  const pct = x.locale === 'ar' ? `⁦${x.pct(s.rate)}⁩` : x.pct(s.rate)
  const rows = [
    { key: 'id', label: t('id'), value: s.id, ltr: true },
    { key: 'approved', label: t('approvedSince'), value: x.hijri(s.approvedOn) },
    s.stage === 'suspended' && { key: 'suspended', label: t('suspendedSince'), value: x.hijri(s.suspendedOn) },
    s.stage === 'suspended' && { key: 'reason', label: t('reason'), value: x.pick(s.suspension?.text) || '—' },
    { key: 'city', label: t('city'), value: x.city(s.city) || '—' },
    { key: 'cr', label: t('cr'), value: s.cr ?? '—', ltr: Boolean(s.cr) },
    { key: 'licence', label: t('licence'), value: licence },
    { key: 'commission', label: t('commission'), value: t('commissionValue', { pct }) },
  ].filter(Boolean)
  return <InfoCard data-slot="supplier-details" title={t('title')} rows={rows} className="h-auto" />
}

const WEEK_TONE = { ready: 'success', partOnHold: 'warning' }
const sameLine = (a, b) => a === b || (a && b && a.supplierId === b.supplierId && a.net === b.net && a.held === b.held && a.charges === b.charges && a.orders === b.orders)

function WeekCard({ s }) {
  const t = useTranslations('supply.suppliers.profile.week')
  const x = useSupplyText()
  const line = useStore(React.useCallback((st) => supplyWeekLines(st).find((l) => l.supplierId === s.id) ?? null, [s.id]), sameLine)
  const week = useStore((st) => supplyWeek(st))
  // A dispute refund taken from NEXT week's settlement (SST-1448-29 −2,400; review S6).
  const allCharges = useStore((st) => st.data.supplyCharges)
  const charges = React.useMemo(() => upcomingSupplyCharges({ data: { supplyCharges: allCharges, supplySettlements: week ? [week] : [] } }, s.id), [allCharges, week, s.id])
  const ts = useTranslations('supply')
  const iso = (v) => (x.locale === 'ar' && v ? `\u2066${v}\u2069` : v)
  const chargeRows = charges.map((c) => ({ key: `charge-${c.id}`, label: t('nextCharge', { label: ts('charges.disputeRefund', { id: iso(c.source?.id ?? '') }), week: iso(c.weekId) }), amount: -c.amount }))
  if (!line) {
    if (chargeRows.length)
      return <InfoCard data-slot="supplier-week" title={t('title')} rows={chargeRows} className="h-auto" />
    return (
      <InfoCard data-slot="supplier-week" title={t('title')} className="h-auto">
        <p className="type-body-sm text-muted-foreground">{t('none')}</p>
      </InfoCard>
    )
  }
  const pct = x.locale === 'ar' ? `⁦${x.pct(line.rate)}⁩` : x.pct(line.rate)
  const rows = [
    { key: 'orders', label: t('orders'), value: <bdi className="tabular-nums">{line.orders}</bdi> },
    { key: 'sales', label: t('sales'), amount: line.sales },
    { key: 'commission', label: t('commission', { pct }), amount: -line.commission },
    line.held > 0 && { key: 'held', label: t('held'), amount: -line.held },
    line.charges > 0 && { key: 'charges', label: t('charges'), amount: -line.charges },
    { key: 'net', label: t('net'), amount: line.net, strong: true },
    week?.transferOn && { key: 'transfer', label: t('transfer'), value: `${weekdayName(week.transferOn, x.locale, 'long')} ${x.hijri(week.transferOn, { year: false })}` },
    ...chargeRows,
  ].filter(Boolean)
  return (
    <InfoCard
      data-slot="supplier-week"
      data-status={line.status}
      title={t('title')}
      action={<Badge variant={WEEK_TONE[line.status] ?? 'secondary'}>{x.settlementStatus(line.status)}</Badge>}
      rows={rows}
      className="h-auto"
    />
  )
}
