'use client'

// Shared parts of the user profile tabs: record titles / meta lines of the Bookings & orders rows (A 31:7099), the
// status tones, «اليوم 10:40 ص» / «6 رجب» short times, and the row-list card (icon tile 40 + title + description +
// Soft badge, separators: Family 31:6603, Complaints 32:7951).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { DEMO_TODAY } from '@/lib/dates'
import { profileOf } from '@/lib/domain/users'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { IconTile } from '@/components/portal/icon-tile'
import { FLOW_CARD, FlowCardHead, SeparatedList } from '@/components/portal/compositions/flow'
import { Ltr, useUserText } from '../shared'

/** Booking / order status → DS Badge variant (Soft). Drawn: مؤكد Primary · وصل ناقص Warning · مكتمل Success · ملغي Secondary. */
export const ORDER_TONE = {
  confirmed: 'primary',
  scheduled: 'info',
  attended: 'success',
  completed: 'success',
  onTheWay: 'info',
  late: 'warning',
  noShow: 'warning',
  providerCancelled: 'secondary',
  cancelled: 'secondary',
  shipping: 'info',
  delivered: 'success',
  incomplete: 'warning',
}

const riyadhDay = (iso) => new Date(Date.parse(iso) + 3 * 3600000).toISOString().slice(0, 10)

/** «اليوم 10:40 ص» on the demo day, else «6 رجب» (no year), as the activity and stat lines write it. */
export function useShortWhen() {
  const x = useUserText()
  const tl = useTranslations('users.list')
  return React.useCallback((iso) => (!iso ? '—' : riyadhDay(iso) === DEMO_TODAY ? tl('today', { time: x.time(iso) }) : x.hijri(riyadhDay(iso), { year: false })), [x, tl])
}

/** Title + meta of a booking / home visit / pharmacy order row (A 31:7099). */
export function useRecordText(user) {
  const t = useTranslations('users.profile.orders')
  const x = useUserText()
  const p = profileOf(user)
  return React.useCallback(
    (r) => {
      const service = x.pick(r.service)
      let title
      if (r.kind === 'pharmacy') title = t('pharmacy', { n: r.items ?? 1 })
      else if (r.kind === 'homeVisit') title = t('homeVisit', { service })
      else title = /visit|cleaning|check/i.test(r.service?.en ?? '') ? service : t('visit', { service })
      const rel = r.forFamily ?? p.forFamily?.[r.id] ?? null
      let note
      if (r.refunded && (r.status === 'cancelled' || r.status === 'providerCancelled')) note = t('meta.refunded')
      else if (rel) {
        const member = p.family?.find((f) => f.relation === rel)
        const first = x.pick(member?.name).split(' ')[0] ?? ''
        note = t('meta.forFamily', { rel, sex: x.sex(user), name: first }).trim()
      } else if (r.kind === 'pharmacy') note = t('meta.delivery')
      else note = t('meta.booked')
      return { title, meta: (
        <>
          <Ltr>{r.id}</Ltr>
          {` · ${note}`}
        </>
      ) }
    },
    [t, x, p, user],
  )
}

/** rows: [{ key, icon, title, desc, badge: { label, variant } }]. empty: text when there are no rows. */
export function RowListCard({ title, action, rows, empty, className, ...props }) {
  return (
    <Card className={cn(FLOW_CARD, className)} {...props}>
      <FlowCardHead title={title} action={action} />
      {rows.length ? (
        <div className="flex flex-col">
          <SeparatedList>
            {rows.map((r) => (
              <div key={r.key} data-row={r.key} className="flex items-center gap-3 py-3">
                <IconTile icon={r.icon} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="type-label text-foreground">{r.title}</span>
                  {r.desc && <span className="type-body-sm text-muted-foreground">{r.desc}</span>}
                </div>
                {r.badge && <Badge variant={r.badge.variant}>{r.badge.label}</Badge>}
              </div>
            ))}
          </SeparatedList>
        </div>
      ) : (
        <p className="type-body-sm text-muted-foreground">{empty}</p>
      )}
    </Card>
  )
}
