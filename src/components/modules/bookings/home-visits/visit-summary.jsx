'use client'

// «ملخص الزيارة» / "Visit summary" (B 1077:13462 HC-3307, completed): times only, no position is kept (privacy §6e).
// Rows طلع «2 رجب · 11:10 ص» · وصل «12:00 م · متأخر ساعتين» · خلصت «12:35 م» · مدة الزيارة «35 د»; caption «ما نحتفظ
// بموقع الممارس بعد ما تخلص الزيارة.».
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { visitSummary } from '@/lib/domain/home-visits'
import { InfoCard } from '@/components/portal/compositions/flow'
import { dateShown } from './detail-text'
import { useVisitText } from './visit-text'

export function VisitSummaryCard({ rec, className }) {
  const t = useTranslations('bookings.detail.homeVisit.summary')
  const v = useVisitText(rec)
  const s = React.useMemo(() => visitSummary(rec), [rec])
  if (!s) return null
  const [dLeft, dArrived, dDone] = dateShown([s.leftAt, s.arrivedAt, s.doneAt])
  const arrived = v.when(s.arrivedAt, dArrived)
  const rows = [
    s.leftAt && { key: 'left', label: t('left'), value: v.when(s.leftAt, dLeft) },
    s.arrivedAt && { key: 'arrived', label: t('arrived'), value: s.lateByMin ? t('arrivedLate', { time: arrived, late: v.span(s.lateByMin) }) : arrived },
    { key: 'done', label: t('done'), value: v.when(s.doneAt, dDone) },
    s.durationMin != null && { key: 'duration', label: t('duration'), value: t('minutes', { n: s.durationMin }) },
  ].filter(Boolean)
  return (
    <InfoCard data-slot="visit-summary" title={t('title')} rows={rows} className={className ?? 'h-auto'}>
      <p className="type-caption text-muted-foreground">{t('caption')}</p>
    </InfoCard>
  )
}
