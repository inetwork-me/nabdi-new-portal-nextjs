'use client'

// «الممارس والمركبة» / "Practitioner & vehicle" (B 1077:13112 side card): initials avatar 40 (primary-soft) · name ·
// «ممرضة · مستشفى طيبة · الرعاية المنزلية»; the vehicle line «سيارة رعاية منزلية · HC-04» + «طلعت فيها 4:18 م» (or
// «جاهزة للموعد» before leaving) with the plate on the other side; full-width Outline «راسل المزوّد» and the caption
// «ما فيه اتصال مباشر بالممارس. نتواصل عن طريق المزوّد.». The auditor keeps plate and vehicle; the button is disabled.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { DEMO_TODAY } from '@/lib/dates'
import { eventAt } from '@/lib/domain/home-visits'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Card } from '@/components/ui/card'
import { IconTile } from '@/components/portal/icon-tile'
import { FLOW_CARD, FlowAction, FlowCardHead } from '@/components/portal/compositions/flow'
import { Ltr } from '../shared'
import { riyadhDay } from './detail-text'
import { Plate } from './plate'
import { useVisitText } from './visit-text'

/** onMessageProvider(): opens the dialog. messageReason: the role tooltip when the role can't message the provider. */
export function PractitionerCard({ rec, onMessageProvider, messageReason, className }) {
  const t = useTranslations('bookings.detail.homeVisit.practitioner')
  const tv = useTranslations('bookings.detail.homeVisit.actions')
  const v = useVisitText(rec)
  const { x, p } = v
  const vehicle = rec.tracking?.vehicle
  if (!p) return null
  const left = eventAt(rec, 'left')
  // «طلعت فيها 4:18 م» today, «طلعت فيها 2 رجب · 11:10 ص» on another day (date when it differs from the window's day).
  const withDate = Boolean(left) && riyadhDay(left) !== DEMO_TODAY
  const vehicleMeta = left ? t('leftIn', { psex: v.psex, when: withDate ? x.at(left) : x.time(left) }) : t('ready')

  return (
    <Card data-slot="visit-practitioner" data-tour="visit-practitioner" className={cn(FLOW_CARD, className)}>
      <FlowCardHead title={t('title')} />
      <div className="flex items-center gap-3">
        <Avatar className="size-10">
          <AvatarFallback className="bg-primary-soft text-primary type-label-sm">{x.pick(p.initials)}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="type-label text-foreground">{v.pName}</span>
          <span className="type-body-sm text-muted-foreground">{t('meta', { role: x.pick(p.role), provider: x.pick(rec.providerName) })}</span>
        </div>
      </div>
      {vehicle && (
        <div data-slot="visit-vehicle" className="flex items-center gap-3">
          <IconTile icon="car" tone="secondary" />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="type-label-sm text-foreground">
              {x.pick(vehicle.type)} · <span className="whitespace-nowrap"><Ltr>{vehicle.id}</Ltr></span>
            </span>
            <span className="type-body-sm text-muted-foreground">{vehicleMeta}</span>
          </div>
          <Plate plate={vehicle.plate} />
        </div>
      )}
      <div className="flex flex-col [&>*]:w-full">
        <FlowAction
        className="w-full max-lg:h-11"
        action={{
          label: tv('messageProvider'),
          icon: 'message-text',
          variant: 'outline',
          onClick: onMessageProvider,
          disabledReason: messageReason ?? undefined,
          tour: 'visit-message-provider',
        }}
        />
      </div>
      <p className="type-caption text-muted-foreground">{t('caption')}</p>
    </Card>
  )
}
