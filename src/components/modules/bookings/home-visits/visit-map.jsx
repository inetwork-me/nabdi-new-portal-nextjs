'use client'

// Drawn map placeholder (CODE_CHAT V1.5 §6c; B 1078:13750 tab «وين الزيارات الحين» 1070×320, 768 1080:13961 608×320,
// route 1075:12871 686×300 on HC-3318). No map SDK, no network: muted canvas, card-colour roads (same layout on every
// map, in %), city pills (overview), pins, the patient's district area (dashed ellipse, never a house pin) and a dashed
// route (route). A map is geographic, so the canvas never mirrors: dir="ltr", x / y are 0–1 from the physical top-left.
//
// <VisitMap variant="overview" pins={[{ id, x, y, status, gpsLost, label?, labelTone?, ariaLabel? }]}
//   selectedId onPinClick={(id) => …} overlay={node} label="…aria" />            — tab card: pins are buttons
// <VisitMap variant="route" position={{ x, y }} district={{ x, y, rx, ry } | { x, y, w, h }} label="منى الغامدي"
//   districtLabel="حي العزيزية، مكة" faded pinStatus="late" legend={false} ariaLabel="…" />        — visit detail (label = practitioner)
//   district: x / y = the area's centre; rx / ry radii or w / h full size (fractions of the box).
//   faded: GPS lost → the practitioner pin and the route at 45 %. The pin label goes left of the pin when it would
//   leave the map (measured).
// The drawn layer is role="img" with the aria-label; pins sit above it as real buttons (a role="img" box can't hold
// buttons). children render inside the box (e.g. the pin popover anchor). Status colours: onTheWay primary · late
// warning · atPatient success. No gold.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { labelFlips } from './logic'

// Roads (B 1078:13750): verticals at 193 / 504 / 793 of 1070, horizontals at 96 / 218 of 320, one short vertical at 643.
const ROADS = [
  { left: '18.04%', top: 0, width: 10, height: '100%' },
  { left: '47.1%', top: 0, width: 14, height: '100%' },
  { left: '74.1%', top: 0, width: 10, height: '100%' },
  { left: 0, top: '30%', width: '100%', height: 14 },
  { left: 0, top: '68.1%', width: '100%', height: 10 },
  { left: '60.1%', top: '30%', width: 10, height: '38.1%' },
]
// City pills (overview only), top-left corner in %.
const CITIES = [
  { key: 'jeddah', left: '11.2%', top: '78.1%' },
  { key: 'makkah', left: '30.8%', top: '81.9%' },
  { key: 'madinah', left: '52.3%', top: '12.5%' },
  { key: 'riyadh', left: '80.4%', top: '86.3%' },
]

export const PIN_TONE = {
  onTheWay: { bg: 'bg-primary', dot: 'bg-primary', icon: 'car' },
  late: { bg: 'bg-warning', dot: 'bg-warning', icon: 'danger' },
  atPatient: { bg: 'bg-success', dot: 'bg-success', icon: 'location-tick' },
}
export const LEGEND = ['onTheWay', 'atPatient', 'late']

const pct = (v) => `${(Number(v) || 0) * 100}%`
const LABEL = 'whitespace-nowrap rounded-full bg-card px-2 py-0.5 type-label-xs shadow-sm'

function useBoxWidth(ref) {
  const [w, setW] = React.useState(0)
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    setW(el.clientWidth)
    if (typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return w
}

/** A pin: 32 circle (2 px card ring, shadow), 16 icon, optional label after it (or before it near the right edge). */
function Pin({ pin, boxWidth, onClick, selected, faded, tour }) {
  const tone = PIN_TONE[pin.status] ?? PIN_TONE.onTheWay
  const labelRef = React.useRef(null)
  const [labelWidth, setLabelWidth] = React.useState(0)
  React.useLayoutEffect(() => {
    setLabelWidth(labelRef.current?.offsetWidth ?? 0)
  }, [pin.label, boxWidth])
  const flip = labelFlips({ x: pin.x, boxWidth, labelWidth })
  const dim = faded || pin.gpsLost
  const circle = (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-8 items-center justify-center rounded-full border-2 border-card text-primary-foreground shadow-sm',
        tone.bg,
        dim && 'opacity-45',
        onClick && 'group-focus-visible:ring-[3px] group-focus-visible:ring-ring/50',
      )}
    >
      <Icon name={tone.icon} size={16} />
    </span>
  )
  const label = pin.label ? (
    <span
      ref={labelRef}
      aria-hidden="true"
      dir="auto"
      className={cn(
        LABEL,
        'absolute top-1/2 -translate-y-1/2',
        flip ? 'right-[calc(100%+6px)]' : 'left-[calc(100%+6px)]',
        pin.labelTone === 'warning' ? 'text-warning-soft-foreground' : 'text-foreground',
      )}
    >
      {pin.label}
    </span>
  ) : null
  const style = { left: pct(pin.x), top: pct(pin.y) }
  if (!onClick) {
    return (
      <span data-pin={pin.id} data-status={pin.status} className="absolute -translate-x-1/2 -translate-y-1/2" style={style}>
        <span className="relative block">
          {circle}
          {label}
        </span>
      </span>
    )
  }
  return (
    <button
      type="button"
      data-pin={pin.id}
      data-status={pin.status}
      data-tour={tour}
      aria-label={pin.ariaLabel ?? pin.id}
      aria-haspopup="dialog"
      aria-expanded={selected}
      onClick={() => onClick(pin.id)}
      className={cn(
        'group absolute z-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full outline-none',
        // 44 px target below 1024 (the circle is 32).
        "max-lg:after:absolute max-lg:after:-inset-1.5 max-lg:after:content-['']",
        selected && 'z-20',
      )}
      style={style}
    >
      <span className="relative block">
        {circle}
        {label}
      </span>
    </button>
  )
}

/** Legend: dot 8 + Caption per status (text, not colour only). */
export function MapLegend({ className }) {
  const t = useTranslations('bookings.list.homeVisits.legend')
  return (
    <ul data-slot="visit-map-legend" className={cn('flex flex-wrap items-center gap-x-4 gap-y-1', className)}>
      {LEGEND.map((k) => (
        <li key={k} className="flex items-center gap-1.5 type-caption text-muted-foreground">
          <span aria-hidden="true" className={cn('size-2 rounded-full', PIN_TONE[k].dot)} />
          {t(k)}
        </li>
      ))}
    </ul>
  )
}

export function VisitMap({
  variant = 'overview',
  pins = [],
  selectedId = null,
  onPinClick,
  district,
  districtLabel,
  position,
  faded = false,
  label,
  pinStatus = 'onTheWay',
  ariaLabel,
  legend,
  overlay,
  pinTour,
  className,
  children,
  ...props
}) {
  const t = useTranslations('bookings.list.homeVisits.map')
  const locale = useLocale()
  const boxRef = React.useRef(null)
  const boxWidth = useBoxWidth(boxRef)
  const route = variant === 'route'
  const showLegend = legend ?? !route

  const area = district
    ? {
        cx: district.x,
        cy: district.y,
        rx: district.rx ?? (district.w ?? 0) / 2,
        ry: district.ry ?? (district.h ?? 0) / 2,
      }
    : null
  const practitioner = route && position ? { id: 'practitioner', x: position.x, y: position.y, status: pinStatus, label, labelTone: pinStatus === 'late' ? 'warning' : undefined } : null
  const aria = ariaLabel ?? (route ? t('routeLabel') : t('overviewLabel', { n: pins.length }))

  return (
    <div data-slot="visit-map" data-variant={variant} className={cn('flex flex-col gap-4', className)} {...props}>
      <div
        ref={boxRef}
        dir="ltr"
        className={cn('relative w-full overflow-hidden rounded-lg bg-muted', route ? 'h-[300px] max-sm:h-60' : 'h-80 max-sm:h-64')}
      >
        <div role="img" aria-label={aria} className="absolute inset-0">
          {ROADS.map((r, i) => (
            <span key={i} aria-hidden="true" className="absolute bg-card" style={r} />
          ))}
          {!route &&
            CITIES.map((c) => (
              <span key={c.key} aria-hidden="true" dir="auto" className={cn(LABEL, 'absolute bg-background text-muted-foreground')} style={{ left: c.left, top: c.top }}>
                {t(`cities.${c.key}`)}
              </span>
            ))}
          {area && (
            <span
              aria-hidden="true"
              data-slot="visit-map-district"
              className="absolute rounded-[50%] border-2 border-dashed border-primary bg-primary/10"
              style={{ left: pct(area.cx - area.rx), top: pct(area.cy - area.ry), width: pct(area.rx * 2), height: pct(area.ry * 2) }}
            />
          )}
          {area && practitioner && (
            <svg aria-hidden="true" className={cn('absolute inset-0 size-full', faded && 'opacity-45')} viewBox="0 0 100 100" preserveAspectRatio="none">
              <line
                data-slot="visit-map-route"
                x1={practitioner.x * 100}
                y1={practitioner.y * 100}
                x2={area.cx * 100}
                y2={area.cy * 100}
                className="stroke-primary"
                strokeWidth="2"
                strokeDasharray="6 5"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          )}
          {area && districtLabel && (
            <span
              aria-hidden="true"
              dir="auto"
              className={cn(LABEL, 'absolute flex -translate-x-1/2 -translate-y-2/3 items-center gap-1 text-primary')}
              style={{ left: pct(area.cx), top: pct(area.cy + area.ry) }}
            >
              <Icon name="location" size={12} />
              {districtLabel}
            </span>
          )}
        </div>

        {!overlay && practitioner && <Pin pin={practitioner} boxWidth={boxWidth} faded={faded} />}
        {!overlay &&
          pins.map((p, i) => (
            <Pin key={p.id} pin={p} boxWidth={boxWidth} selected={selectedId === p.id} onClick={onPinClick} tour={i === 0 ? pinTour : undefined} />
          ))}
        {overlay && (
          <div data-slot="visit-map-state" dir={locale === 'ar' ? 'rtl' : 'ltr'} className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-muted/70 px-4 text-center">
            {overlay}
          </div>
        )}
        {children}
      </div>
      {showLegend && <MapLegend />}
    </div>
  )
}
