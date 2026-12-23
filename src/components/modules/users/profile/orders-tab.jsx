'use client'

// Bookings & orders tab (A 31:6926, table 31:7099; WAVE3_MAP §2.4): the user's records from the store (data.bookings by
// userId), newest first, the 5 newest (no Show more and no filters, as drawn). Columns: booking or order (title + «‏BK-…
// · حجز عبر نبضي» meta) · provider · date · status · amount · ⋯. Rows open the record page (Bookings module). Info
// Alert under the table.
// V1.5 (A 89:38686 / EN 91:39061, Munira): a live home visit (on the way / late / at the patient) gets the icon action
// `gps` «تتبّع» (Tooltip) → its detail instead of ⋯, the meta line «‏HC-3318 · في الطريق، توصل 4:48 م» and the date
// «اليوم · 4:45 م». Only for roles whose «تتبّع الزيارات المنزلية» cell isn't «—»; the auditor gets no ETA.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { DEMO_TODAY } from '@/lib/clock'
import { riyadhDay } from '@/lib/domain/dashboard'
import { bookingHref, recordPageHref } from '@/lib/domain/bookings'
import { LIVE_STATUSES, canSeeLiveLocation, isGpsLost, liveRecord } from '@/lib/domain/home-visits'
import { accessLevel } from '@/lib/domain/roles'
import { useAccess } from '@/lib/domain/session'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { shallowEqual, useStore } from '@/lib/store/use-store'
import { userOrders } from '@/lib/domain/users'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { ProviderRowMenu } from '@/components/modules/providers/shared'
import { Ltr, useUserText } from '../shared'
import { ORDER_TONE, useRecordText } from './parts'

const hrefOf = (r) => bookingHref(r)

export function OrdersTab({ user }) {
  const t = useTranslations('users.profile.orders')
  const x = useUserText()
  const rows = useStore((s) => userOrders(s, user.id), shallowEqual)
  const text = useRecordText(user)
  const { role, matrix } = useAccess()
  const tracks = accessLevel(role, 'homeVisitTracking', matrix) !== 'none'
  const live = canSeeLiveLocation(role, matrix)
  // Home visits carry their derived status (home-visits.js); other kinds pass through.
  const view = React.useMemo(() => rows.map((r) => liveRecord(r)), [rows])
  const isLive = (r) => r.kind === 'homeVisit' && LIVE_STATUSES.includes(r.status)
  /** «في الطريق، توصل 4:48 م» · «متأخرة 20 د» · «عند المريض» · «الموقع منقطع» (no ETA for the auditor). */
  const liveNote = (r) => {
    if (live && isGpsLost(r)) return t('live.gpsLost')
    if (r.status === 'late') return t('live.late', { min: r.lateMinutes ?? 0 })
    if (r.status === 'atPatient') return t('live.atPatient')
    return live && r.tracking?.etaAt ? t('live.eta', { time: x.time(r.tracking.etaAt) }) : t('live.onTheWay')
  }
  const columns = [
    {
      key: 'item',
      header: t('cols.item'),
      mobile: 'title',
      cell: (r) => {
        const { title, meta } = text(r)
        if (!isLive(r)) return <TwoLine value={title} caption={meta} />
        return (
          <TwoLine
            value={title}
            caption={
              <>
                <Ltr>{r.id}</Ltr>
                {` · ${liveNote(r)}`}
              </>
            }
          />
        )
      },
    },
    { key: 'provider', header: t('cols.provider'), width: 220, mobile: 'meta', cell: (r) => x.pick(r.providerName) },
    { key: 'date', header: t('cols.date'), width: 190, cell: (r) => (isLive(r) && riyadhDay(r.at) === DEMO_TODAY ? t('today', { time: x.time(r.at) }) : x.hijri(r.at?.slice(0, 10))) },
    { key: 'status', header: t('cols.status'), width: 130, mobile: 'status', cell: (r) => <Badge variant={ORDER_TONE[r.status] ?? 'secondary'}>{t.has(`status.${r.status}`) ? t(`status.${r.status}`) : r.status}</Badge> },
    { key: 'amount', header: t('cols.amount'), width: 120, align: 'end', mobile: 'amount', cell: (r) => <span className="whitespace-nowrap tabular-nums">{x.money(r.amount ?? 0)}</span> },
  ]
  const menu = (r) => {
    if (tracks && isLive(r)) {
      const label = t('trackLabel', { id: r.id })
      return (
        <SimpleTooltip label={t('track')}>
          <Button variant="ghost" size="icon-sm" asChild className="max-lg:size-11">
            <Link href={recordPageHref(r)} aria-label={label} data-slot="order-track" data-track={r.id}>
              <Icon name="gps" size={16} aria-hidden="true" />
            </Link>
          </Button>
        </SimpleTooltip>
      )
    }
    return <ProviderRowMenu label={t('options', { id: r.id })} items={[{ key: 'view', label: t('view'), icon: 'eye', href: hrefOf(r) }]} />
  }
  return (
    <div data-slot="user-orders" className="flex flex-col gap-4">
      <DataTable
        columns={columns}
        rows={view}
        rowHref={hrefOf}
        rowLabel={(r) => `${text(r).title} ${r.id}`}
        actionsHeader={t('cols.actions')}
        rowActions={menu}
        caption={t('title')}
        empty={
          <Card className="items-center justify-center py-10 shadow-none">
            <p className="type-body-sm text-muted-foreground">{t('empty')}</p>
          </Card>
        }
      />
      <Alert variant="info">
        <AlertDescription>{t('info')}</AlertDescription>
      </Alert>
    </div>
  )
}
