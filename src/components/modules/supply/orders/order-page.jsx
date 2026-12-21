'use client'

// Supply order `/supply/orders/<id>` (B SO-20488 AR 1030:4756 · EN 1036:17076; WAVE6_MAP §6, §12.2, §15 Orders, §17 #1).
// Every order renders with this layout; only SO-20488 is drawn. Crumbs «الرئيسية › نبضي للتوريد › الطلبات › SO-20488».
// Actions (AR reading order): Outline «راسل المزوّد» `sms` (role supply.message → MessageDialog) · Outline «حمّل
// الفاتورة» `document-download` (client-side PDF `SO-20488-invoice.pdf`, logged in the audit; no patient data). No Primary.
// Main col (736): «الأصناف · 24» (the drawn lines; «فيه 20 صنف ثاني · شوفها كلها» expands the rest in place) · «المبالغ»
// from orderAmounts (16,043.48 + 2,406.52 = 18,450.00; commission 4% of the items 641.74; supplier net 17,808.26 —
// computed wins over the drawn 16,043 / 2,407 / 642 / 17,808). An order with a dispute / return shows a Warning alert
// linking `/supply/disputes/<id>`. Side (360): «مسار الطلب» (7 steps) · «الأطراف» (facility + supplier links).
// Before hydration → loading; an unknown id → Not found (back to the Orders list).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { usePathname } from '@/i18n/navigation'
import { Link } from '@/i18n/navigation'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { documentPdf, downloadBlob } from '@/lib/pdf'
import { orderAmounts } from '@/lib/domain/supply'
import { facilityById, logSupplyExport, orderCase, orderItems, orderTimeline, supplierById, supplyOrderById } from '@/lib/domain/supply-sections'
import { notify } from '@/components/nabdi/notify'
import { PageCrumbs, compactTrail } from '@/components/portal/app-shell/page-crumbs'
import { ActionsRow } from '@/components/portal/page-top'
import { FlowCardHead, InfoCard } from '@/components/portal/compositions/flow'
import { ActivityTimelineCard } from '@/components/portal/compositions/ops'
import { matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Ltr, MessageDialog, useSupplyAccess, useSupplyText } from '../shared'

/** Waits one short beat on a `_` URL so <RestorePath> can put the real id back before we say Not found. */
function useSettled(waiting, pathname) {
  const [waited, setWaited] = React.useState(null)
  React.useEffect(() => {
    if (!waiting) return
    const id = setTimeout(() => setWaited(pathname), 300)
    return () => clearTimeout(id)
  }, [waiting, pathname])
  return !waiting || waited === pathname
}

export function SupplyOrderPage() {
  const tc = useTranslations('common')
  const ts = useTranslations('supply')
  const pathname = usePathname()
  const hydrated = useHydrated()
  const [id] = matchDetail('supplyOrder', pathname) ?? []
  const order = useStore((s) => (id ? supplyOrderById(s, id) : null))
  const settled = useSettled(id === PLACEHOLDER, pathname)
  const crumbs = [
    { label: tc('home'), href: '/' },
    { label: ts('title'), href: '/supply' },
    { label: ts('crumbs.orders'), href: '/supply/orders' },
    { label: id ?? '' },
  ]
  let body
  if (!hydrated || !settled) body = <LoadingCard />
  else if (!order) body = <RecordNotFound id={id} back="/supply/orders" />
  else body = <OrderView order={order} />
  return (
    <div data-slot="supply-order-page" data-order={id} data-state={hydrated && settled && !order ? 'not-found' : undefined} className="flex flex-col gap-6">
      <PageCrumbs items={compactTrail(crumbs)} />
      {body}
    </div>
  )
}

function OrderView({ order }) {
  const t = useTranslations('supply.orders')
  const ts = useTranslations('supply')
  const x = useSupplyText()
  const access = useSupplyAccess()
  const facility = useStore((s) => facilityById(s, order.facilityId))
  const supplier = useStore((s) => supplierById(s, order.supplierId))
  const kase = useStore((s) => orderCase(s, order))
  const [messaging, setMessaging] = React.useState(false)
  const a = orderAmounts(order)
  const items = orderItems(order)

  const invoice = async () => {
    const file = `${order.id}-invoice.pdf`
    if (!logSupplyExport({ file, section: 'invoice', rows: (items.lines.length || 0) + (items.other ? 1 : 0) })) return notify.error(ts('export.error'))
    try {
      const lines = items.lines.map((l) => ({ label: `${x.pick(l.name)} · ${l.qty} ${x.pick(l.unit)}`, value: x.money(l.amount) }))
      if (items.other) lines.push({ label: items.other.all ? t('items.all', { items: x.count('items', items.other.count), num: x.num(items.other.count) }) : t('items.other', { items: x.count('items', items.other.count), num: x.num(items.other.count) }), value: x.money(items.other.amount) })
      const blob = await documentPdf({
        dir: x.locale === 'ar' ? 'rtl' : 'ltr',
        title: t('invoice.title', { id: order.id }),
        subtitle: `${x.name(facility)} · ${x.short(supplier)} · ${x.dayTime(order.at)}`,
        sections: [
          { heading: t('items.title', { n: x.num(items.count) }), rows: lines },
          { heading: t('amounts.title'), rows: amountRows(t, x, a).map((r) => ({ label: r.label, value: x.money(r.amount), strong: r.strong })) },
        ],
        footer: t('invoice.footer'),
      })
      downloadBlob(file, blob)
      notify.success(t('invoice.toast'), { description: file })
    } catch {
      notify.error(ts('export.error'))
    }
  }

  // Reading order (WAVE6_MAP §6): Outline «راسل المزوّد» · Outline sm «حمّل الفاتورة» (EN "Message supplier · Download invoice").
  const actions = {
    secondary: { label: ts('actions.messageSupplier'), icon: 'sms', onClick: () => setMessaging(true), disabledReason: access.reason('supply.message') ?? undefined },
    after: { label: ts('actions.downloadInvoice'), icon: 'document-download', size: 'sm', onClick: invoice, disabledReason: access.reason('supply.export') ?? undefined },
  }

  return (
    <>
      <ActionsRow actions={actions} />
      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          {kase && <CaseAlert kase={kase} />}
          <ItemsCard order={order} items={items} />
          <InfoCard data-testid="supply-order-amounts" title={t('amounts.title')} rows={amountRows(t, x, a)} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <Timeline order={order} />
          <InfoCard
            title={t('parties.title')}
            rows={[
              { key: 'facility', label: t('parties.facility'), value: facility ? <PartyLink href={`/supply/facilities/${facility.id}`}>{x.short(facility)}</PartyLink> : <Ltr>{order.facilityId}</Ltr> },
              order.branch && { key: 'branch', label: t('parties.branch'), value: branchName(facility, order.branch, x) },
              { key: 'supplier', label: t('parties.supplier'), value: supplier ? <PartyLink href={`/supply/suppliers/${supplier.id}`}>{x.short(supplier)}</PartyLink> : <Ltr>{order.supplierId}</Ltr> },
              order.suggestedByNoof != null && { key: 'noof', label: t('parties.noof'), value: order.suggestedByNoof ? t('parties.noofYes', { name: x.pick(order.approvedBy) }) : t('parties.noofNo') },
            ].filter(Boolean)}
          />
        </div>
      </div>
      <MessageDialog target="supplier" record={supplier} about={order.id} open={messaging} onOpenChange={setMessaging} />
    </>
  )
}

/** The «المبالغ» rows (orderAmounts; computed decimals win). */
function amountRows(t, x, a) {
  return [
    { key: 'items', label: t('amounts.items'), amount: a.itemsValue },
    { key: 'vat', label: t('amounts.vat', { rate: x.pctText(0.15) }), amount: a.vat },
    { key: 'total', label: t('amounts.total'), amount: a.total, strong: true },
    { key: 'commission', label: t('amounts.commission', { rate: x.pctText(a.rate) }), amount: a.commission },
    { key: 'net', label: t('amounts.net'), amount: a.supplierNet, strong: true },
  ]
}

const branchName = (facility, key, x) => {
  const b = (facility?.branchList ?? []).find((br) => br.key === key)
  return b ? x.pick(b.name) : key
}

/** Inline record link: a 44 px touch target below 1024 (brief §7 rule 9). */
function PartyLink({ href, children }) {
  return (
    <Link href={href} className="text-primary underline-offset-4 hover:underline max-lg:inline-flex max-lg:min-h-11 max-lg:items-center">
      {children}
    </Link>
  )
}

function CaseAlert({ kase }) {
  const t = useTranslations('supply.orders.case')
  const x = useSupplyText()
  const kind = kase.kind === 'return' ? 'return' : 'dispute'
  const state = kase.status === 'closed' ? 'closed' : 'open'
  return (
    <Alert variant={state === 'open' ? 'warning' : 'info'} data-testid="supply-order-case">
      <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
        <span className="type-label-sm">
          {t(`${kind}.${state}`, { issue: x.pick(kase.issue) })} · <Ltr>{kase.id}</Ltr>
        </span>
        <Button variant="outline" size="sm" asChild className="max-lg:h-11">
          <Link href={`/supply/disputes/${kase.id}`}>{t(`${kind}.action`)}</Link>
        </Button>
      </AlertDescription>
    </Alert>
  )
}

function ItemsCard({ order, items }) {
  const t = useTranslations('supply.orders.items')
  const x = useSupplyText()
  const [all, setAll] = React.useState(false)
  // «‏تشغيلة GL-2611 · تنتهي 1449» / "Batch GL-2611 · expires 1449" (the batch id LTR).
  const batch = (l) => (
    <>
      {t('batch')} <Ltr>{l.batch}</Ltr>
      {l.expires?.hijriYear && <> · {t('expires', { year: String(l.expires.hijriYear) })}</>}
      {l.expires?.warrantyYears && <> · {t('warranty', { n: l.expires.warrantyYears })}</>}
    </>
  )
  const rows = items.lines.map((l, i) => ({ key: `${l.batch}-${i}`, name: x.pick(l.name), meta: batch(l), qty: `${x.num(l.qty)} ${x.pick(l.unit)}`, amount: l.amount }))
  const otherRow = items.other && {
    key: 'other',
    name: items.other.all ? (x.pick(order.summary) || t('all', { items: x.count('items', items.other.count), num: x.num(items.other.count) })) : t('other', { items: x.count('items', items.other.count), num: x.num(items.other.count) }),
    meta: null,
    qty: x.count('items', items.other.count),
    amount: items.other.amount,
  }
  const showOther = otherRow && (items.other.all || all)
  const list = showOther ? [...rows, otherRow] : rows
  return (
    <Card data-slot="supply-order-items" className="gap-4 shadow-none">
      <FlowCardHead title={t('title', { n: x.num(items.count) })} />
      <Table>
        <TableCaption className="sr-only">{t('title', { n: x.num(items.count) })}</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>{t('cols.item')}</TableHead>
            <TableHead className="w-32">{t('cols.qty')}</TableHead>
            <TableHead className="w-32 text-end">{t('cols.amount')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {list.map((r) => (
            <TableRow key={r.key} data-line={r.key}>
              <TableCell>
                <div className="flex min-w-0 flex-col">
                  <span className="type-label-sm text-foreground">{r.name}</span>
                  {r.meta && <span className="type-caption text-muted-foreground">{r.meta}</span>}
                </div>
              </TableCell>
              <TableCell className="type-body-sm whitespace-nowrap">{r.qty}</TableCell>
              <TableCell className="text-end type-label-sm whitespace-nowrap tabular-nums">{x.money(r.amount)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {otherRow && !items.other.all && !all && (
        <Button variant="link" className="self-start px-0 max-lg:h-11" onClick={() => setAll(true)} data-testid="supply-order-more-items">
          {t('more', { items: x.count('items', items.other.count), num: x.num(items.other.count) })}
        </Button>
      )}
    </Card>
  )
}

function Timeline({ order }) {
  const t = useTranslations('supply.orders.path')
  const x = useSupplyText()
  const steps = orderTimeline(order).map((s) => {
    let desc = null
    if (s.at) desc = [x.dayTime(s.at), x.pick(s.by)].filter(Boolean).join(' · ')
    else if (s.key === 'shipped' && s.state === 'current') desc = order.carrier ? t('shippedWith', { carrier: order.carrier, day: x.day(order.eta) }) : t('onTheWay')
    else if (s.key === 'supplierAccepted' && s.state === 'current') desc = t('waitingSupplier')
    else if (s.key === 'delivered' && s.state === 'future') desc = t('deliveredHint')
    else if (s.key === 'closed' && s.state !== 'done') desc = t('closedHint')
    return { key: s.key, title: t(`steps.${s.key}`), desc, state: s.state }
  })
  return <ActivityTimelineCard data-testid="supply-order-path" title={t('title')} steps={steps} />
}
