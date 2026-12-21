'use client'

// Settings › Cities & specialties `/settings/cities` (AR A 47:5583 · EN 53:12234; Add city 51:10025 / 53:20666 → toast
// 51:10574; WAVE9_MAP §2.4, §9.7, §10, §12.5, §15, lead decisions 8 + 10). Actions: Primary «أضف مدينة» `add`
// (city.edit = super; others disabled «المشرف العام بس يغيّر إعدادات المنصة»).
// Card «المدن» + Badge «14 مدينة شغّالة»: Choice Row Switch per city («64 مزود · توصيل نفس اليوم», Hail «طلبين انضمام ·
// ما فتحت للمرضى للحين» off) + Separators; first 6 live + every closed one, caption «و8 مدن ثانية · 186 مزود في كل
// المدن», «اعرض كل المدن» expands. A switch → Alert «تقفل {city} للمرضى؟» (Destructive «اقفلها») / «تفتح {city} للمرضى؟»
// (Primary «افتحها») → write + audit city.toggle → toast. Alert Info (new bookings only). Card «التخصصات» + Badge «33
// تخصص»: 6 rows (name · «42 مزود»), caption + «اعرض الكل» (read-only; the Nabdi specialty list).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { SPECIALTIES, SPECIALTIES_SHOWN, citySummary, toggleCity } from '@/lib/domain/settings-platform'
import { notify } from '@/components/nabdi/notify'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { FlowCardHead, InfoRows } from '@/components/portal/compositions/flow'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { LoadingCard } from '@/components/modules/placeholder/placeholder-parts'
import { SettingsFrame } from '@/components/modules/settings/team'
import { useSettingsAccess, useSettingsText } from '../audit'
import { AddCityDialog } from './add-city-dialog'
import { auditLogHref } from '@/lib/domain/audit-log'

const selCities = (s) => s.data.cities

export function CitiesSection({ section = 'cities', sections = [] } = {}) {
  const tp = useTranslations('pages.settings.actions')
  const hydrated = useHydrated()
  const access = useSettingsAccess()
  const [adding, setAdding] = React.useState(false)
  const actions = { primary: { label: tp('addCity'), icon: 'add', onClick: () => setAdding(true), disabledReason: access.reason('city.edit') } }
  return (
    <SettingsFrame section={section} sections={sections} actions={actions}>
      {!hydrated ? (
        <LoadingCard />
      ) : (
        <>
          <CitiesCard canEdit={access.allowed('city.edit')} reason={access.reason('city.edit')} />
          <CitiesAlert />
          <SpecialtiesCard />
        </>
      )}
      <AddCityDialog open={adding} onOpenChange={setAdding} />
    </SettingsFrame>
  )
}

function CitiesAlert() {
  const t = useTranslations('settings.platform.cities')
  return (
    <Alert variant="info" data-slot="cities-alert">
      <AlertDescription>{t('alert')}</AlertDescription>
    </Alert>
  )
}

function cityLine(c, t, x) {
  if (c.live) return [t('providers', { n: x.num(c.providers) }), c.sameDayDelivery ? t('sameDay') : null].filter(Boolean).join(' · ')
  const first = c.joinRequests ? t('joinRequests', { n: c.joinRequests }) : c.providers ? t('providers', { n: x.num(c.providers) }) : t('noProviders')
  return `${first} · ${c.providers ? t('closed') : t('notOpenYet')}`
}

function CitiesCard({ canEdit, reason }) {
  const t = useTranslations('settings.platform.cities')
  const tl = useTranslations('settings.platform')
  const x = useSettingsText()
  const cities = useStore(selCities)
  const summary = React.useMemo(() => citySummary({ data: { cities } }), [cities])
  const [all, setAll] = React.useState(false)
  const [pending, setPending] = React.useState(null) // { city, live }
  const list = all ? (cities ?? []) : summary.shown

  const confirm = () => {
    const { city, live } = pending
    const res = toggleCity({ key: city.key, live })
    setPending(null)
    if (!res) return notify.error(tl('saveError'))
    const k = live ? 'open' : 'close'
    notify.success(t(`${k}.toast`, { city: x.pick(city.name) }), { description: t(`${k}.toastBody`) })
  }
  const k = pending?.live ? 'open' : 'close'

  return (
    <Card data-slot="cities-card" className="gap-2 shadow-none">
      <FlowCardHead
        title={t('title')}
        action={
          <Badge variant="secondary" data-testid="cities-live">
            {t('live', { n: summary.live })}
          </Badge>
        }
      />
      {!canEdit && reason && (
        <p className="type-caption text-muted-foreground" data-slot="cities-read-only">
          {reason}
        </p>
      )}
      <ul className="flex flex-col">
        {list.map((c, i) => (
          <li key={c.key} data-city={c.key} data-live={c.live || undefined}>
            {i > 0 && <Separator />}
            <ChoiceRow
              control="switch"
              className="py-2.5"
              label={x.pick(c.name)}
              description={cityLine(c, t, x)}
              checked={Boolean(c.live)}
              disabled={!canEdit}
              controlProps={{ 'aria-label': t('switchLabel', { city: x.pick(c.name) }), 'data-tour': i === 0 ? 'city-switch' : undefined }}
              onCheckedChange={(v) => setPending({ city: c, live: Boolean(v) })}
            />
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="type-caption text-muted-foreground" data-testid="cities-more">
          {t('more', { more: all ? 0 : summary.more, providers: x.num(summary.providers) })}
        </p>
        {summary.more > 0 && (
          <Button variant="link" size="sm" className="px-0 max-lg:h-11" aria-expanded={all} onClick={() => setAll((v) => !v)}>
            {all ? t('showFewer') : t('showAll')}
          </Button>
        )}
      </div>

      <AlertDialog open={Boolean(pending)} onOpenChange={(o) => !o && setPending(null)}>
        <AlertDialogContent size="confirm" tone={pending?.live ? 'default' : 'destructive'} data-testid="city-toggle-confirm" onEscapeKeyDown={() => setPending(null)}>
          <AlertDialogHeader>
            <AlertDialogTitle>{pending ? t(`${k}.title`, { city: x.pick(pending.city.name) }) : ''}</AlertDialogTitle>
            <AlertDialogDescription>{t(`${k}.body`)}</AlertDialogDescription>
            <Button variant="link" size="sm" asChild className="self-start px-0">
              <Link href={auditLogHref(pending?.city?.key)}>{tl('auditLink')}</Link>
            </Button>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setPending(null)}>
              {t('back')}
            </Button>
            <AlertDialogAction variant={pending?.live ? 'default' : 'destructive'} onClick={confirm}>
              {t(`${k}.confirm`)}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}

function SpecialtiesCard() {
  const t = useTranslations('settings.platform.specialties')
  const x = useSettingsText()
  const [all, setAll] = React.useState(false)
  const list = all ? SPECIALTIES : SPECIALTIES.slice(0, SPECIALTIES_SHOWN)
  const more = SPECIALTIES.length - SPECIALTIES_SHOWN
  const rows = list.map((s) => ({ key: s.code, label: x.pick(s.name), value: t('providers', { n: x.num(s.providers) }) }))
  return (
    <Card data-slot="specialties-card" data-tour="specialties" className="gap-2 shadow-none">
      <FlowCardHead title={t('title')} action={<Badge variant="secondary">{t('count', { n: SPECIALTIES.length })}</Badge>} />
      <InfoRows rows={rows} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="type-caption text-muted-foreground">{all ? t('caption') : `${t('caption')} ${t('more', { more })}`}</p>
        <Button variant="link" size="sm" className="px-0 max-lg:h-11" aria-expanded={all} onClick={() => setAll((v) => !v)}>
          {all ? t('showFewer') : t('showAll')}
        </Button>
      </div>
    </Card>
  )
}
