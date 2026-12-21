'use client'

// Zones & fees `?tab=zones` (AR C 1017:1619 · EN 1023:5150; WAVE8_MAP §2.3, §9.3–9.5, §15, §17.6–17.7).
// Actions: Primary «منطقة جديدة» add → New zone (role zone.new). Alert Info «تغيير الرسوم يطبّق على الطلبات الجديدة
// بس…». Table ≥ 1024 (reading order): المنطقة («‏ZN-01 · الطلب قبل 2:00 م») · نفس اليوم · اليوم الثاني · الوضع ·
// الطلبات هالشهر · ⋯ «عدّل الرسوم». Fees are what the patient pays (VAT-inclusive halalas); a scheduled change shows
// under the current fee «22 ر.س من 15 رجب». Row / ⋯ → Edit zone (role zone.edit; otherwise the menu row is disabled with
// the reason and the row opens nothing). Below 1024 cards (tile location; fees + orders lines).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { clockLabel, zoneFeesOn } from '@/lib/domain/shipping'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { RowMenuTrigger } from '@/components/portal/row-menu-trigger'
import { IconTile } from '@/components/portal/icon-tile'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { CardLine, Ltr, ShipError, ShipLoading, ZoneBadge, useShipAccess, useShipText } from '../shared'
import { ShippingTabsRow } from '../shell/tabs-row'
import { MenuReason } from '../list/shipments-tab'
import { EditZoneFlow, NewZoneDialog } from './zone-dialogs'

export function ZonesTab({ forced } = {}) {
  const t = useTranslations('shipping.list')
  const tp = useTranslations('pages.shipping.actions')
  const router = useRouter()
  const hydrated = useHydrated()
  const access = useShipAccess()
  const zones = useStore((s) => s.data.zones)
  const [editing, setEditing] = React.useState(null)
  const [adding, setAdding] = React.useState(false)
  const editingZone = (zones ?? []).find((z) => z.id === editing) ?? null
  const actions = { primary: { label: tp('newZone'), icon: 'add', onClick: () => setAdding(true), disabledReason: access.reason('zone.new') ?? undefined } }
  const edit = access.allowed('zone.edit') ? (z) => setEditing(z.id) : null

  let body
  if (forced === 'loading' || !hydrated) body = <ShipLoading />
  else if (forced === 'error') body = <ShipError onRetry={() => router.replace('/shipping?tab=zones')} />
  else
    body = (
      <>
        <Alert variant="info" className="max-lg:hidden">
          <AlertDescription>{t('zones.alert')}</AlertDescription>
        </Alert>
        <ZonesTable rows={zones ?? []} onEdit={edit} />
        <ZoneCards rows={zones ?? []} onEdit={edit} />
      </>
    )

  return (
    <div data-slot="shipping-zones" className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
      <ShippingTabsRow tab="zones" actions={actions} />
      {body}
      <EditZoneFlow zone={editingZone} open={Boolean(editingZone)} onOpenChange={(v) => !v && setEditing(null)} />
      <NewZoneDialog open={adding} onOpenChange={setAdding} />
    </div>
  )
}

function useZoneText() {
  const t = useTranslations('shipping.list.zones')
  const x = useShipText()
  return {
    meta: (z) => (z.nextDayOnly || !z.cutoff ? t('nextDayOnly') : t('cutoff', { time: x.pick(clockLabel(z.cutoff)) })),
    /** Current fee + «22 ر.س من 15 رجب» when a change is scheduled. */
    fee: (z, k) => {
      const now = zoneFeesOn(z)
      const p = z.pendingFees
      const pending = p && k in p ? t('pending', { fee: x.money(p[k]), date: x.day(p.from) }) : null
      return { value: now?.[k] == null ? t('noFee') : x.money(now[k]), pending }
    },
  }
}

function FeeCell({ z, k }) {
  const zt = useZoneText()
  const f = zt.fee(z, k)
  return <TwoLine value={<span className="whitespace-nowrap">{f.value}</span>} caption={f.pending ?? undefined} />
}

function ZoneMenu({ z, onEdit, tour }) {
  const t = useTranslations('shipping.list.menu')
  const ts = useTranslations('shipping.actions')
  const access = useShipAccess()
  const label = ts('options', { name: z.id })
  const reason = access.reason('zone.edit')
  const items = [{ key: 'edit', icon: 'edit-2', label: reason ? <MenuReason label={t('editFees')} reason={reason} /> : t('editFees'), disabled: Boolean(reason), onSelect: () => onEdit?.(z) }]
  return <ResponsiveMenu title={label} trigger={<RowMenuTrigger label={label} data-testid={`menu-${z.id}`} data-tour={tour} />} items={items} />
}

function ZonesTable({ rows, onEdit }) {
  const t = useTranslations('shipping.list')
  const x = useShipText()
  const zt = useZoneText()
  const columns = [
    {
      key: 'zone',
      header: t('cols.zoneName'),
      cell: (z) => (
        <TwoLine
          value={x.pick(z.name)}
          caption={
            <>
              <Ltr>{z.id}</Ltr>
              {` · ${zt.meta(z)}`}
            </>
          }
        />
      ),
    },
    { key: 'sameDay', header: t('cols.sameDay'), width: 160, cell: (z) => <FeeCell z={z} k="sameDay" /> },
    { key: 'nextDay', header: t('cols.nextDay'), width: 160, cell: (z) => <FeeCell z={z} k="nextDay" /> },
    { key: 'status', header: t('cols.status'), width: 130, cell: (z) => <ZoneBadge zone={z} /> },
    { key: 'orders', header: t('cols.orders'), width: 150, cell: (z) => <span className="tabular-nums">{x.num(z.ordersThisMonth)}</span> },
  ]
  return (
    <DataTable
      className="max-lg:hidden"
      columns={columns}
      rows={rows}
      onRowClick={onEdit ?? undefined}
      rowLabel={(z) => `${x.pick(z.name)} · ${z.id}`}
      rowActions={(z) => <ZoneMenu z={z} onEdit={onEdit} tour={z === rows[0] ? 'zone-edit' : undefined} />}
      actionsHeader={t('cols.actions')}
      caption={t('caption.zones')}
    />
  )
}

/** Below 1024: one card per zone (not drawn; the Wave 6/7 768 card pattern). */
function ZoneCards({ rows, onEdit }) {
  const t = useTranslations('shipping.list')
  const x = useShipText()
  const zt = useZoneText()
  return (
    <ul className="flex flex-col gap-4 lg:hidden" aria-label={t('caption.zones')}>
      {rows.map((z) => {
        const same = zt.fee(z, 'sameDay')
        const next = zt.fee(z, 'nextDay')
        return (
          <li key={z.id} data-row={z.id}>
            <Card className="relative h-full gap-4 p-4 shadow-none md:p-5">
              <div className="flex items-start gap-3">
                <IconTile icon="location" />
                <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                  <span className="type-label text-foreground">{x.pick(z.name)}</span>
                  <span className="type-caption text-muted-foreground">
                    <Ltr>{z.id}</Ltr>
                    {` · ${zt.meta(z)}`}
                  </span>
                </div>
                <ZoneBadge zone={z} />
                <ZoneMenu z={z} onEdit={onEdit} tour={z === rows[0] ? 'zone-edit' : undefined} />
              </div>
              <Separator />
              <ul className="flex flex-col gap-3 type-body-sm text-foreground">
                <CardLine icon="wallet-money">
                  {t('zones.feesLine', { sameDay: same.value, nextDay: next.value })}
                  {(same.pending || next.pending) && <span className="block type-caption text-muted-foreground">{[same.pending, next.pending].filter(Boolean).join(' · ')}</span>}
                </CardLine>
                <CardLine icon="box">{t('zones.ordersLine', { num: x.num(z.ordersThisMonth) })}</CardLine>
              </ul>
            </Card>
          </li>
        )
      })}
    </ul>
  )
}
