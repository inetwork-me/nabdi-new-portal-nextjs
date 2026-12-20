'use client'

// Reviews (A 22:8975 / EN 28:20165): 4 stats (rating · reviews this month · reported reviews · provider replies) →
// reviews table (Rating: initials · booking + comment, Branch, Date, Status badge, Stars «★ 5.0» amber, ⋯) → Info alert
// (privacy). Names are initials only. Row ⋯ (not drawn): View booking (when it is in the demo data) · Copy booking no.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useStore } from '@/lib/store/use-store'
import { profileOf } from '@/lib/domain/providers'
import { notify } from '@/components/nabdi/notify'
import { DataTable } from '@/components/nabdi/data-table'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Ltr, ProviderRowMenu, useProviderText } from '../shared'
import { ProfileStats } from './parts'

const bookingIdsOf = (s) => s.data.bookings

/** The review's booking number (seed keeps the digits: «BK-48211»). */
const bookingRef = (r) => `BK-${r.bookingNo}`

export function ReviewsTab({ provider }) {
  const t = useTranslations('providers.profile.reviews')
  const to = useTranslations('providers.profile.overview')
  const tp = useTranslations('providers.actions')
  const x = useProviderText()
  const prof = profileOf(provider)
  const rs = prof.reviewStats
  const bookings = useStore(bookingIdsOf)
  const known = React.useMemo(() => new Set((bookings ?? []).map((b) => b.id)), [bookings])
  const stats = [
    { key: 'rating', label: t('rating'), icon: 'star-1', value: prof.kpis.rating != null ? prof.kpis.rating.toFixed(1) : '—', caption: prof.kpis.reviews ? to('ratingCaption', { n: prof.kpis.reviews.toLocaleString('en-US') }) : to('noRating') },
    { key: 'month', label: t('month'), icon: 'message-text', value: rs.month, caption: t('monthCaption', { n: rs.fourPlus }) },
    { key: 'reported', label: t('reported'), icon: 'danger', value: rs.reported, caption: rs.reported ? t('reportedCaption') : t('reportedNone') },
    { key: 'replies', label: t('replies'), icon: 'message', value: `${rs.replyRate}%`, caption: t('repliesCaption') },
  ]
  const quote = (r) => {
    const c = x.pick(r.comment)
    if (!r.quoted) return c
    return x.locale === 'ar' ? `«${c}»` : `“${c}”`
  }
  const columns = [
    {
      key: 'rating',
      header: t('cols.rating'),
      mobile: 'title',
      cell: (r) => (
        <div className="flex min-w-0 flex-col py-2">
          <span className="type-label-sm text-foreground">{t('line', { who: x.pick(r.who), id: bookingRef(r) })}</span>
          <span className="type-caption text-muted-foreground">{quote(r)}</span>
        </div>
      ),
    },
    { key: 'branch', header: t('cols.branch'), width: 200, mobile: 'meta', cell: (r) => x.pick(r.branch) },
    { key: 'date', header: t('cols.date'), width: 170, mobile: 'meta', cell: (r) => x.hijri(r.on) },
    { key: 'status', header: t('cols.status'), width: 130, mobile: 'status', cell: (r) => <Badge variant={r.status === 'reported' ? 'warning' : 'success'}>{t(`status.${r.status}`)}</Badge> },
    {
      key: 'stars',
      header: t('cols.stars'),
      width: 120,
      align: 'end',
      mobile: 'amount',
      cell: (r) => (
        <Ltr className="type-price text-warning">
          ★ {r.stars.toFixed(1)}
        </Ltr>
      ),
    },
  ]
  const menu = (r) => (
    <ProviderRowMenu
      label={tp('options', { name: bookingRef(r) })}
      items={[
        known.has(bookingRef(r)) ? { key: 'booking', label: t('viewBooking'), icon: 'eye', href: `/bookings/${encodeURIComponent(bookingRef(r))}` } : null,
        {
          key: 'copy',
          label: t('copyBooking'),
          icon: 'copy',
          onSelect: () => {
            navigator.clipboard?.writeText(bookingRef(r)).catch(() => {})
            notify.success(t('copied'), { description: bookingRef(r) })
          },
        },
      ]}
    />
  )
  return (
    <>
      <ProfileStats stats={stats} label={t('rating')} />
      {prof.reviews.length ? (
        <DataTable columns={columns} rows={prof.reviews} rowActions={menu} actionsHeader={t('cols.rating')} caption={t('cols.rating')} />
      ) : (
        <Card className="items-center py-12 shadow-none">
          <Empty icon="star-1" title={t('empty')} />
        </Card>
      )}
      <Alert variant="info">
        <AlertDescription>{t('privacy')}</AlertDescription>
      </Alert>
    </>
  )
}
