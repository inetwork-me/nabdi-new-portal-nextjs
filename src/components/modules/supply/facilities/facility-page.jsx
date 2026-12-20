'use client'

// Facility profile `/supply/facilities/[id]` (WAVE6_MAP §5; B 1028:4828 / EN 1036:16263). Every facility row opens
// this layout with its own data (FC-0112 drawn; the others show «—» where the seed has no figure).
//   Page top: crumbs «الرئيسية › نبضي للتوريد › المنشآت › صيدليات الريحان», actions-only row: «راسل المنشأة» (Outline
//   `sms`) + «أوقف الشراء» (`lock`; drawn Destructive sm — Outline on the page top, as Waves 2–3) → alert 9.5 → toast
//   10.5 → audit. Blocked: «رجّع الشراء» (`unlock`, gap) + a Warning alert (gap).
//   Main column: 3 stat cards (مشتريات هالشهر «186 طلب» · مزوّدين تتعامل معهم 9 «أكثرها الخليج للمستلزمات» · اقتراحات
//   نوف المقبولة 72% «41 من 57 اقتراح») → «آخر الطلبات» (الطلب · الفرع · الوضع · المبلغ; rows → /supply/orders/<id>).
//   Side 360: «بيانات المنشأة» (drawn rows + mobile / email) → «الفروع» (added: the drawn branch names of the 14).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { usePathname } from '@/i18n/navigation'
import { arTo } from '@/lib/format'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { recordHref } from '@/lib/domain/record-href'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { blockFacilityBuying, facilityById, facilityOrders, noofAcceptedPercent, unblockFacilityBuying } from '@/lib/domain/supply-suppliers'
import { notify } from '@/components/nabdi/notify'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { StatCard } from '@/components/nabdi/stat-card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { ActionsRow } from '@/components/portal/page-top'
import { IconTile } from '@/components/portal/icon-tile'
import { FLOW_CARD, FlowCardHead, InfoCard, SeparatedList } from '@/components/portal/compositions/flow/info-rows'
import { matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { MessageDialog } from '../shared'
import { ConfirmAlert } from '../suppliers/request-dialogs'
import { useSupplyCrumbs } from '../suppliers/request-page'
import { IdMeta, Ltr, OrderStatusBadge, useSettled, useSupplyText } from '../suppliers/text'
import { useSupplyAccess } from '../shared/access'
import { OrderRowMenu } from '../shared/row-menus'

const LIST = '/supply/facilities'

export function FacilityProfilePage() {
  const pathname = usePathname()
  const hydrated = useHydrated()
  const x = useSupplyText()
  const [id] = matchDetail('facility', pathname) ?? []
  const f = useStore((st) => (id ? facilityById(st, id) : null))
  const settled = useSettled(id === PLACEHOLDER, pathname)
  const crumbs = useSupplyCrumbs('facilities', f ? x.short(f) : id && id !== PLACEHOLDER ? id : '')
  let body
  if (!hydrated || !settled) body = <LoadingCard />
  else if (!f) body = <RecordNotFound id={id} back={LIST} />
  else body = <Profile key={f.id} f={f} />
  return (
    <div data-slot="facility-profile" data-facility={f?.id} data-blocked={f ? Boolean(f.buyingBlocked) : undefined} className="flex flex-col gap-6">
      <PageCrumbs items={crumbs} />
      {body}
    </div>
  )
}

function Profile({ f }) {
  const t = useTranslations('supply.facilities.profile')
  const te = useTranslations('common.errors')
  const x = useSupplyText()
  const access = useSupplyAccess()
  const [dialog, setDialog] = React.useState(null) // message | block | unblock
  const close = (o) => !o && setDialog(null)
  const blocked = Boolean(f.buyingBlocked)
  const toastName = t.has(`toastName.${f.id}`) ? t(`toastName.${f.id}`) : x.short(f)
  const to = (name) => (x.locale === 'ar' ? arTo(name) : name)
  // Reading order (WAVE6_MAP §5): Outline «راسل المنشأة» · Destructive sm «أوقف الشراء» — EN "Message facility · Block
  // buying" left → right; unblock (not drawn) takes the same place as an Outline sm.
  const actions = {
    secondary: { label: t('actions.message'), icon: 'sms', onClick: () => setDialog('message'), disabledReason: access.reason('supply.message') ?? undefined },
    after: blocked
      ? { label: t('actions.unblock'), icon: 'unlock', size: 'sm', onClick: () => setDialog('unblock'), disabledReason: access.reason('supply.blockBuying') ?? undefined }
      : { label: t('actions.block'), icon: 'lock', variant: 'destructive', size: 'sm', onClick: () => setDialog('block'), disabledReason: access.reason('supply.blockBuying') ?? undefined },
  }
  const onBlock = () => {
    if (!blockFacilityBuying({ facilityId: f.id })) return notify.error(te('server'))
    notify.success(t('block.toast', { to: to(toastName) }), { description: t('block.toastBody') })
  }
  const onUnblock = () => {
    if (!unblockFacilityBuying({ facilityId: f.id })) return notify.error(te('server'))
    notify.success(t('unblock.toast', { to: to(toastName) }), { description: t('unblock.toastBody') })
  }
  return (
    <>
      <ActionsRow actions={actions} />
      {blocked && (
        <Alert variant="warning" data-slot="facility-blocked">
          <AlertDescription>{t('blockedAlert', { date: x.hijri(f.buyingBlocked.at) })}</AlertDescription>
        </Alert>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22.5rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <Stats f={f} />
          <OrdersCard f={f} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <DetailsCard f={f} />
          <BranchesCard f={f} />
        </div>
      </div>
      <MessageDialog target="facility" record={f} open={dialog === 'message'} onOpenChange={close} />
      <ConfirmAlert
        open={dialog === 'block'}
        onOpenChange={close}
        destructive
        testId="facility-block-alert"
        title={t('block.title', { to: x.locale === 'ar' ? arTo(x.short(f)) : x.short(f) })}
        description={t('block.description')}
        back={t('block.cancel')}
        confirm={t('block.confirm')}
        onConfirm={onBlock}
      />
      <ConfirmAlert
        open={dialog === 'unblock'}
        onOpenChange={close}
        testId="facility-unblock-alert"
        title={t('unblock.title', { to: x.locale === 'ar' ? arTo(x.short(f)) : x.short(f) })}
        description={t('unblock.description')}
        back={t('unblock.cancel')}
        confirm={t('unblock.confirm')}
        onConfirm={onUnblock}
      />
    </>
  )
}

function Stats({ f }) {
  const t = useTranslations('supply.facilities.profile.stats')
  const x = useSupplyText()
  const top = useStore((st) => (f.topSupplierId ? (st.data.suppliers ?? []).find((s) => s.id === f.topSupplierId) ?? null : null))
  const noof = noofAcceptedPercent(f)
  return (
    <section aria-label={t('label')} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard label={t('purchases')} icon="wallet-money" value={x.money(f.spendThisMonth ?? 0)} caption={t('orders', { count: f.ordersThisMonth ?? 0 })} data-stat="purchases" />
      <StatCard
        label={t('suppliers')}
        icon="box"
        value={f.suppliersUsed == null ? '—' : String(f.suppliersUsed)}
        caption={top ? t('mostly', { name: x.short(top) }) : t('none')}
        data-stat="suppliers"
      />
      <StatCard
        label={t('noof')}
        icon="message-text"
        value={noof == null ? '—' : `${noof}%`}
        caption={noof == null ? t('none') : t('noofCaption', { accepted: f.noofSuggestions.accepted, total: f.noofSuggestions.total })}
        data-stat="noof"
      />
    </section>
  )
}

function OrdersCard({ f }) {
  const t = useTranslations('supply.facilities.profile.orders')
  const ta = useTranslations('supply.actions')
  const x = useSupplyText()
  const orders = useStore(React.useCallback((st) => facilityOrders(st, f.id).slice(0, 5), [f.id]))
  const branchName = (key) => x.pick((f.branchList ?? []).find((b) => b.key === key)?.name) || '—'
  const columns = [
    { key: 'order', header: t('order'), mobile: 'title', cell: (o) => (o.summary ? <TwoLine value={x.pick(o.summary)} caption={<IdMeta id={o.id} rest={x.hijri(o.at, { year: false })} />} /> : <TwoLine value={<Ltr>{o.id}</Ltr>} caption={x.hijri(o.at, { year: false })} />) },
    { key: 'branch', header: t('branch'), width: 150, mobile: 'meta', cell: (o) => branchName(o.branch) },
    { key: 'status', header: t('status'), width: 140, mobile: 'status', cell: (o) => <OrderStatusBadge status={o.status} /> },
    { key: 'amount', header: t('amount'), width: 130, align: 'end', mobile: 'amount', cell: (o) => <span className="type-price whitespace-nowrap">{x.money(o.total)}</span> },
  ]
  return (
    <Card data-slot="facility-orders" className={FLOW_CARD}>
      <FlowCardHead title={t('title')} />
      {orders.length ? (
        <DataTable
          columns={columns}
          rows={orders}
          rowHref={(o) => recordHref('supplyOrders', o)}
          rowLabel={(o) => o.id}
          caption={t('title')}
          actionsHeader={ta('options', { name: '' }).trim()}
          rowActions={(o) => <OrderRowMenu order={o} />}
        />
      ) : (
        <p className="type-body-sm text-muted-foreground">{t('empty')}</p>
      )}
    </Card>
  )
}

function DetailsCard({ f }) {
  const t = useTranslations('supply.facilities')
  const x = useSupplyText()
  const type = [f.type ? t(`types.${f.type}`) : null, t('branches', { n: f.branches ?? 0 })].filter(Boolean).join(' · ')
  const payment = f.payment ? (t.has(`profile.payment.${f.payment.method}.${f.payment.terms}`) ? t(`profile.payment.${f.payment.method}.${f.payment.terms}`) : '—') : null
  const rows = [
    { key: 'id', label: t('profile.details.id'), value: f.id, ltr: true },
    { key: 'type', label: t('profile.details.type'), value: type },
    f.contact && { key: 'contact', label: t('profile.details.contact'), value: [x.pick(f.contact.name), x.pick(f.contact.title)].filter(Boolean).join(' · ') },
    f.contact?.mobile && { key: 'mobile', label: t('profile.details.mobile'), value: f.contact.mobile, ltr: true },
    f.contact?.email && { key: 'email', label: t('profile.details.email'), value: f.contact.email, ltr: true },
    !f.contact && { key: 'city', label: t('profile.details.city'), value: f.city ? x.city(f.city) : x.pick(f.cityText) || '—' },
    f.cr && { key: 'cr', label: t('profile.details.cr'), value: f.cr, ltr: true },
    payment && { key: 'payment', label: t('profile.details.payment'), value: payment },
    f.monthlyLimit != null && { key: 'limit', label: t('profile.details.limit'), amount: f.monthlyLimit },
  ].filter(Boolean)
  return <InfoCard data-slot="facility-details" title={t('profile.details.title')} rows={rows} className="h-auto" />
}

function BranchesCard({ f }) {
  const t = useTranslations('supply.facilities.profile.branchesCard')
  const x = useSupplyText()
  const list = f.branchList ?? []
  if (!list.length) return null
  return (
    <Card data-slot="facility-branches" className={FLOW_CARD}>
      <FlowCardHead title={t('title')} />
      <div className="flex flex-col">
        <SeparatedList>
          {list.map((b) => (
            <div key={b.key} className="flex items-center gap-3 py-2.5">
              <IconTile icon="location" size={32} />
              <span className="type-label-sm text-foreground">{x.pick(b.name)}</span>
            </div>
          ))}
        </SeparatedList>
      </div>
      {f.branches > list.length && <p className="type-caption text-muted-foreground">{t('shown', { shown: list.length, total: f.branches })}</p>}
    </Card>
  )
}
