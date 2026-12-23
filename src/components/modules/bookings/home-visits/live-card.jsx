'use client'

// «وين الزيارات الحين» / "Live home visits" card on Bookings › Home visits (B 1078:13685 / EN 1086:15211 card; 768
// 1080:13948; filtered 1081:15365 / 1086:21451; popover 1081:14777 / 1086:20365; states loading 1082:15291 / 1086:22376,
// map error 1082:15395 / 1086:22478, empty 1082:15534 / 1086:22607). Brief §5a, §6c, §6e.
// Head: Title + «يتحدّث كل 30 ثانية من تطبيقات الممارسين» at the start; Success Badge «مباشر» (not on the map error) and
// a DS Select «كل المدن» (the 14 live cities of Settings › Cities; narrows the map and the counts) at the end.
// Filter Chips «الكل · 7» · «في الطريق · 4» · «عند المريض · 2» · «متأخرة · 1» narrow the table (onChipChange); a chip
// other than «الكل» shows «تعرض 1 من 7 · متأخرة بس» and keeps only its pins. The drawn map (VisitMap overview), then
// the legend + the shield-tick privacy line. States: loading (chips at 50 %, Spinner + «نجيب مواقع الزيارات…»), map
// error (Empty «ما قدرنا نحمّل الخريطة» + Outline «جرّب مرة ثانية»), empty («ما فيه زيارات في الطريق الحين», counts 0).
// The auditor (canSeeLive = false): no map, no pins, no popover — head, chips (counts) and an Info alert only.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useStore } from '@/lib/store/use-store'
import { rowCity } from '@/lib/domain/bookings'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { FilterChip } from '@/components/nabdi/filter-chip'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { num, useBookingText } from '../shared'
import { CHIPS, chipCounts, pinLabelKinds, pinsForChip } from './logic'
import { MapLegend, VisitMap } from './visit-map'
import { PinPopover } from './pin-popover'

const ALL = 'all'
const selCities = (s) => s.data.cities ?? []
const selBookings = (s) => s.data.bookings ?? []

function useLiveCities() {
  const cities = useStore(selCities)
  const x = useBookingText()
  return React.useMemo(() => cities.filter((c) => c.live !== false).map((c) => ({ value: c.key, label: x.pick(c.name) })), [cities, x])
}

function useStateDoc() {
  const bookings = useStore(selBookings)
  const users = useStore((s) => s.data.users ?? [])
  const providers = useStore((s) => s.data.providers ?? [])
  return React.useMemo(() => ({ data: { bookings, users, providers } }), [bookings, users, providers])
}

/**
 * rows: the tab's home visits (derived status, tabRows). visibleIds: the ids on the table's current page (their pins
 * get a label). chip / onChipChange: the selected chip. canSeeLive: canSeeLiveLocation(role). state: 'ready' |
 * 'loading' | 'error'. onRetry: «جرّب مرة ثانية».
 */
export function LiveCard({ rows = [], visibleIds = [], chip = ALL, onChipChange, city: cityProp, onCityChange, canSeeLive = true, state = 'ready', onRetry, className }) {
  const t = useTranslations('bookings.list.homeVisits.live')
  const tm = useTranslations('bookings.list.homeVisits.map')
  const x = useBookingText()
  const doc = useStateDoc()
  const cities = useLiveCities()
  const [cityOwn, setCityOwn] = React.useState(ALL)
  const city = cityProp ?? cityOwn // controlled by the list (it narrows the table too) or own state
  const setCity = (c) => (onCityChange ? onCityChange(c) : setCityOwn(c))
  const [selected, setSelected] = React.useState(null)

  const cityRows = React.useMemo(() => (city === ALL ? rows : rows.filter((r) => rowCity(doc, r) === city)), [rows, city, doc])
  const loading = state === 'loading'
  const error = state === 'error'
  const counts = chipCounts(cityRows)
  const empty = !loading && !error && counts.all === 0

  const arrival = React.useCallback(
    (r) => (r.status === 'late' ? tm('pinAria.late', { id: r.id, n: r.lateMinutes ?? 0 }) : r.status === 'atPatient' ? tm('pinAria.atPatient', { id: r.id }) : tm('pinAria.onTheWay', { id: r.id, time: x.time(r.tracking?.etaAt) })),
    [tm, x],
  )
  const byId = React.useMemo(() => new Map(cityRows.map((r) => [r.id, r])), [cityRows])
  const pins = React.useMemo(() => {
    if (!canSeeLive) return []
    const list = pinsForChip(cityRows, chip)
    const kinds = pinLabelKinds(list, visibleIds)
    return list.map((p) => ({
      ...p,
      label: kinds[p.id] === 'late' ? tm('pinLate', { id: p.id }) : kinds[p.id] ? p.id : undefined,
      labelTone: kinds[p.id] === 'late' ? 'warning' : undefined,
      ariaLabel: arrival(byId.get(p.id) ?? p),
    }))
  }, [canSeeLive, cityRows, chip, visibleIds, tm, arrival, byId])
  const selectedPin = pins.find((p) => p.id === selected) ?? null

  const chipLabel = (k) => t(`chips.${k}`, { num: num(counts[k] ?? 0) })
  const caption = chip !== ALL && !loading ? t(`filtered.${chip}`, { n: num(counts[chip] ?? 0), total: num(counts.all) }) : null

  const overlay = loading ? (
    <>
      <Spinner size={24} decorative className="text-primary" />
      <p role="status" className="type-body-sm text-muted-foreground">
        {t('loading')}
      </p>
    </>
  ) : error ? (
    <Empty
      icon="map"
      title={t('error.title')}
      description={t('error.body')}
      className="py-4"
      action={
        <Button variant="outline" size="sm" onClick={onRetry}>
          <Icon name="refresh" size={16} />
          {t('error.action')}
        </Button>
      }
    />
  ) : empty ? (
    <Empty icon="truck-fast" title={t('empty.title')} description={t('empty.body')} className="py-4" />
  ) : null

  return (
    <Card data-slot="home-visits-live" data-tour="home-visits-live" data-state={loading ? 'loading' : error ? 'error' : empty ? 'empty' : 'ready'} className={cn('gap-4', className)}>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="type-title text-card-foreground">{t('title')}</h2>
          <p className="type-body-sm text-muted-foreground">{t('description')}</p>
        </div>
        <div className="flex items-center gap-3 max-sm:w-full">
          {!error && (
            <Badge variant="success" data-slot="live-badge">
              {t('badge')}
            </Badge>
          )}
          <Select value={city} onValueChange={setCity}>
            <SelectTrigger aria-label={t('cityLabel')} className="w-50 max-sm:flex-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t('allCities')}</SelectItem>
              {cities.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
        {caption && (
          <p data-slot="live-filter-result" aria-live="polite" className="me-auto type-caption text-muted-foreground">
            {caption}
          </p>
        )}
        <div role="group" aria-label={t('chipsLabel')} className="-mx-1 flex max-w-full items-center gap-2 overflow-x-auto px-1 py-1">
          {CHIPS.map((k) => (
            <FilterChip
              key={k}
              data-chip={k}
              selected={chip === k}
              disabled={loading}
              onSelectedChange={() => onChipChange?.(k)}
              className={cn(loading && 'opacity-50')}
            >
              {chipLabel(k)}
            </FilterChip>
          ))}
        </div>
      </div>

      {canSeeLive ? (
        <>
          <VisitMap
            data-tour="home-visits-map"
            variant="overview"
            pins={pins}
            selectedId={selected}
            onPinClick={(id) => setSelected((s) => (s === id ? null : id))}
            overlay={overlay}
            legend={false}
            ariaLabel={tm('overviewLabel', { n: pins.length })}
          >
            {selectedPin && (
              <PinPopover visit={byId.get(selectedPin.id)} anchor={selectedPin} open onOpenChange={(o) => !o && setSelected(null)} />
            )}
          </VisitMap>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <MapLegend />
            <p className="flex items-center gap-1.5 type-caption text-muted-foreground">
              <Icon name="shield-tick" size={14} aria-hidden="true" className="shrink-0" />
              {t('privacy')}
            </p>
          </div>
        </>
      ) : (
        <Alert variant="info" data-slot="live-auditor">
          <AlertDescription>{t('auditor')}</AlertDescription>
        </Alert>
      )}
    </Card>
  )
}
