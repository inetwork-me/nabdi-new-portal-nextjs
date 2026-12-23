'use client'

// «التتبع المباشر» / "Live tracking" (B 1077:13112 HC-3318 · 1077:13312 HC-3316 late · 1089:17952 GPS lost · 1077:13412
// HC-3312 scheduled). Shown from «طلع» to «وصل» only (showsPosition, privacy §6e), never to the auditor
// (canSeeLiveLocation; the page leaves it out).
//   live: head badge Success «مباشر» · map 300 (VisitMap, builder A) · chips «يوصل 4:48 م تقريبًا» (clock) ·
//     «على بعد 4.6 كم» (location) [+ warning «متأخرة 20 د» (timer-1) when late] · meta «آخر تحديث قبل 30 ثانية · من
//     تطبيق الممارس» (refresh).
//   GPS lost (?demo=gpsLost): head badge Warning «الموقع منقطع» · Warning Alert «ما وصلنا موقع الممارس من 6 دقائق.» +
//     Outline sm «راسل المزوّد» · pin and route faded · chips «آخر تقدير 4:48 م» · «كانت على بعد 4.6 كم».
//   scheduled: no badge · roads only under a white/85 veil · clock tile 48 + «التتبع يبدأ لما يطلع الممارس · الموعد …».
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { DEMO_NOW } from '@/lib/clock'
import { secondsSinceUpdate } from '@/lib/domain/home-visits'
import { cn } from '@/lib/utils'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Icon } from '@/components/icons'
import { FLOW_CARD, FlowAction, FlowCardHead } from '@/components/portal/compositions/flow'
import { riyadhDay } from './detail-text'
import { VisitMap } from './visit-map'
import { useVisitText } from './visit-text'

const CHIP = {
  primary: 'bg-primary-soft text-primary',
  warning: 'bg-warning-soft text-warning-soft-foreground',
}

function Chip({ icon, tone = 'primary', children, ...props }) {
  return (
    <span className={cn('inline-flex h-7 items-center gap-1.5 rounded-full px-3 type-label-xs', CHIP[tone])} {...props}>
      <Icon name={icon} size={14} />
      {children}
    </span>
  )
}

/**
 * rec: the live record (with ?demo applied). gpsLost: isGpsLost(rec). onMessageProvider / messageReason: the alert's
 * Outline «راسل المزوّد» (GPS lost).
 */
export function LiveLocationCard({ rec, gpsLost = false, onMessageProvider, messageReason, now = DEMO_NOW, className }) {
  const t = useTranslations('bookings.detail.homeVisit.live')
  const ta = useTranslations('bookings.detail.homeVisit.actions')
  const tb = useTranslations('bookings.detail.homeVisit.badge')
  const v = useVisitText(rec)
  const { x } = v
  const tr = rec.tracking ?? {}
  const scheduled = rec.status === 'scheduled'
  const late = rec.status === 'late'
  const district = x.pick(tr.district)
  const districtLabel = district ? t('district', { district }) : undefined
  const lastFix = tr.position?.updatedAt
  const seconds = secondsSinceUpdate(rec, now)

  let badge = null
  if (!scheduled) badge = gpsLost ? { label: tb('gpsLost'), variant: 'warning' } : { label: tb('live'), variant: 'success' }

  const label = gpsLost ? t('lost.pin', { name: v.pName, time: x.time(lastFix) }) : late ? t('pinLate', { name: v.pName }) : t('pin', { name: v.pName })

  // Figma: AR «يوصل … · على بعد … · متأخرة 20 د», EN "20 min late · Arrives … · … km away".
  const lateChip = late && !gpsLost && (
    <Chip icon="timer-1" tone="warning" data-chip="late">
      {t('late', { n: rec.lateMinutes ?? 0 })}
    </Chip>
  )

  return (
    <Card data-slot="visit-live" data-tour="visit-live" data-state={scheduled ? 'waiting' : gpsLost ? 'gpsLost' : late ? 'late' : 'live'} className={cn(FLOW_CARD, className)}>
      <FlowCardHead title={t('title')} action={badge && <Badge variant={badge.variant}>{badge.label}</Badge>} />
      {gpsLost && (
        <Alert
          variant="warning"
          data-slot="visit-gps-lost"
          action={
            <FlowAction
              className="max-lg:h-11"
              action={{ label: ta('messageProvider'), icon: 'message-text', variant: 'outline', size: 'sm', onClick: onMessageProvider, disabledReason: messageReason ?? undefined }}
            />
          }
        >
          <AlertTitle>{t('lost.title', { n: Math.floor((seconds ?? 0) / 60) })}</AlertTitle>
          <AlertDescription>{t('lost.desc', { time: x.time(lastFix), psex: v.psex })}</AlertDescription>
        </Alert>
      )}
      <div className="relative overflow-hidden rounded-lg">
        <VisitMap
          variant="route"
          district={tr.districtArea ?? undefined}
          districtLabel={districtLabel}
          position={scheduled || !tr.position ? null : { x: tr.position.x, y: tr.position.y }}
          faded={gpsLost}
          pinStatus={late ? 'late' : 'onTheWay'}
          label={scheduled ? undefined : label}
          ariaLabel={t('mapLabel', { name: v.pName })}
        />
        {scheduled && (
          <div data-slot="visit-live-waiting" className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-card/85 p-6 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
              <Icon name="clock" size={24} />
            </span>
            <p className="type-label text-foreground">{t('waiting.title', { when: `${x.hijri(riyadhDay(rec.at), { year: false })} ${x.time(rec.at)}` })}</p>
            <p className="type-body-sm text-muted-foreground">{t('waiting.desc', { name: v.pFirst, psex: v.psex })}</p>
          </div>
        )}
      </div>
      {!scheduled && (
        <div data-slot="visit-live-info" className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {x.locale !== 'ar' && lateChip}
            {tr.etaAt && (
              <Chip icon="clock" data-chip="eta">
                {gpsLost ? t('lost.eta', { time: x.time(tr.etaAt) }) : t('eta', { time: x.time(tr.etaAt) })}
              </Chip>
            )}
            {tr.distanceKm != null && (
              <Chip icon="location" data-chip="distance">
                {gpsLost ? t('lost.distance', { km: v.km(tr.distanceKm), psex: v.psex }) : t('distance', { km: v.km(tr.distanceKm) })}
              </Chip>
            )}
            {x.locale === 'ar' && lateChip}
          </div>
          {seconds != null && (
            <span data-slot="visit-live-updated" className="inline-flex items-center gap-1.5 type-caption text-muted-foreground">
              <Icon name="refresh" size={14} />
              {t('updated', { ago: v.ago(seconds) })}
            </span>
          )}
        </div>
      )}
    </Card>
  )
}
