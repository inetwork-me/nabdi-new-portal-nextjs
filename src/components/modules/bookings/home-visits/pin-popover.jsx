'use client'

// Pin popover (B 1081:14777 / EN 1086:20365; brief §6c). Composed from DS parts (the DS Popover is a share-link
// pattern): card 300 wide, rounded-lg, p-4, gap-3. Title «‏HC-3316 · سحب عينات» (Title) + status Badge («متأخرة 20 د»
// warning · «في الطريق» info · «عند المريض» success); Caption meta rows with 14 icons: hospital provider · user
// «فني مختبر · عمر الحازمي» · clock «يوصل 4:50 م تقريبًا · على بعد 3.4 كم» (at the patient: «وصل 3:58 م»); Outline sm
// full-width «افتح الزيارة» → /bookings/<id>. ≥ 768 a Popover anchored on the pin; below it a Bottom Sheet.
// Only roles that see live locations get pins, so this never renders for the auditor.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useIsDesktop } from '@/hooks/use-media-query'
import { recordPageHref } from '@/lib/domain/bookings'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { Ltr, useBookingText } from '../shared'
import { useArrival } from './arrival'

const km = (n) => Number(n ?? 0).toLocaleString('en-US', { maximumFractionDigits: 1 })

function Meta({ icon, children }) {
  return (
    <li className="flex items-center gap-1.5 type-caption text-muted-foreground">
      <Icon name={icon} size={14} aria-hidden="true" className="shrink-0" />
      <span className="min-w-0">{children}</span>
    </li>
  )
}

/** The popover's texts for one visit (also used by the Bottom Sheet). */
export function usePinVisit(visit) {
  const t = useTranslations('bookings.list.homeVisits.popover')
  const x = useBookingText()
  const arrival = useArrival()
  if (!visit) return null
  const tr = visit.tracking ?? {}
  const a = arrival(visit)
  const badge =
    visit.status === 'late'
      ? { variant: 'warning', text: a.text }
      : { variant: visit.status === 'atPatient' ? 'success' : 'info', text: x.status(visit) }
  const when =
    visit.status === 'atPatient'
      ? a.text
      : [tr.etaAt && t('eta', { time: x.time(tr.etaAt) }), tr.distanceKm != null && t('distance', { km: km(tr.distanceKm) })].filter(Boolean).join(' · ')
  return {
    id: visit.id,
    service: x.pick(visit.service),
    badge,
    provider: x.pick(visit.providerName),
    practitioner: tr.practitioner ? t('practitioner', { role: x.pick(tr.practitioner.role), name: x.pick(tr.practitioner.name) }) : null,
    when,
    href: recordPageHref(visit),
  }
}

function Body({ v, onOpen, sheet = false }) {
  const t = useTranslations('bookings.list.homeVisits.popover')
  return (
    <div data-slot="pin-popover" data-visit={v.id} className="flex flex-col gap-3">
      {!sheet && (
        <div className="flex items-start justify-between gap-2">
          <p className="type-title text-foreground">
            <Ltr>{v.id}</Ltr> · {v.service}
          </p>
          <Badge variant={v.badge.variant} className="mt-1.5">
            {v.badge.text}
          </Badge>
        </div>
      )}
      {sheet && (
        <Badge variant={v.badge.variant} className="w-fit">
          {v.badge.text}
        </Badge>
      )}
      <ul className="flex flex-col gap-3">
        <Meta icon="hospital">{v.provider}</Meta>
        {v.practitioner && <Meta icon="user">{v.practitioner}</Meta>}
        {v.when && <Meta icon="clock">{v.when}</Meta>}
      </ul>
      <Button asChild variant="outline" size={sheet ? 'xl' : 'sm'} className="w-full">
        <Link href={v.href} onClick={onOpen} data-tour="home-visit-popover-open">
          {t('open')}
        </Link>
      </Button>
    </div>
  )
}

/**
 * <PinPopover visit={rec} anchor={{ x, y }} open onOpenChange /> — render inside <VisitMap> (children): the anchor is a
 * 32 px box over the pin (x / y 0–1 of the map box). Closing gives the focus back to the pin button.
 */
export function PinPopover({ visit, anchor, open, onOpenChange }) {
  const desktop = useIsDesktop()
  const v = usePinVisit(visit)
  const close = () => onOpenChange?.(false)
  const refocus = (e) => {
    e?.preventDefault?.()
    if (!visit) return
    const pin = document.querySelector(`[data-pin="${visit.id}"]`)
    pin?.focus?.()
  }
  if (!v) return null
  if (!desktop) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent data-testid="pin-sheet">
          <DrawerHeader>
            <DrawerTitle>
              <Ltr>{v.id}</Ltr> · {v.service}
            </DrawerTitle>
            <DrawerDescription className="sr-only">{v.provider}</DrawerDescription>
          </DrawerHeader>
          <div className="px-4 pb-2">
            <Body v={v} onOpen={close} sheet />
          </div>
        </DrawerContent>
      </Drawer>
    )
  }
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverAnchor asChild>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute size-8 -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${(anchor?.x ?? 0) * 100}%`, top: `${(anchor?.y ?? 0) * 100}%` }}
        />
      </PopoverAnchor>
      <PopoverContent
        side="top"
        align="center"
        sideOffset={8}
        collisionPadding={16}
        aria-label={`${v.id} · ${v.service}`}
        onCloseAutoFocus={refocus}
        onInteractOutside={(e) => {
          // A click on the same pin toggles it (the pin's own click closes it).
          if (e.target?.closest?.(`[data-pin="${visit.id}"]`)) e.preventDefault()
        }}
        className={cn('w-75 rounded-lg p-4 shadow-lg')}
      >
        <Body v={v} onOpen={close} />
      </PopoverContent>
    </Popover>
  )
}
