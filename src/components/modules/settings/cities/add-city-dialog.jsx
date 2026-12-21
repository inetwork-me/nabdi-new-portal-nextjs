'use client'

// Add city — Dialog 512 (AR A 51:10025 · EN 53:20666; WAVE9_MAP §9.7, §10, §15): «أضف مدينة» / «تقدر تقبل المزودين فيها
// قبل لا تفتحها للمرضى». Pair (reading order) «المدينة» Select (catalogue cities of the region not added yet; default
// «الطائف») · «المنطقة» Select (regions that still have a city; default «منطقة مكة المكرمة»). Choice Row Switch off
// «افتحها للمرضى من الحين» — «لو قفلتها، ما تظهر في التطبيق». Footer Outline «إلغاء» + Primary «أضف المدينة» →
// write + audit city.add → toast «انضافت الطائف · مقفلة للمرضى للحين». Bottom Sheet below md; Escape closes.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useStore } from '@/lib/store/use-store'
import { REGIONS, addCity, addCityOptions, addCityRegions } from '@/lib/domain/settings-platform'
import { notify } from '@/components/nabdi/notify'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useSettingsText } from '../audit'

const selCities = (s) => s.data.cities
const DEFAULT_REGION = 'makkah'

function initialForm(state) {
  const regions = addCityRegions(state)
  const region = regions.includes(DEFAULT_REGION) ? DEFAULT_REGION : (regions[0] ?? '')
  return { region, city: addCityOptions(state, region)[0]?.key ?? '', live: false }
}

export function AddCityDialog({ open, onOpenChange }) {
  const t = useTranslations('settings.platform.cities.add')
  const tl = useTranslations('settings.platform')
  const x = useSettingsText()
  const uid = React.useId()
  const cities = useStore(selCities)
  const state = React.useMemo(() => ({ data: { cities } }), [cities])
  const [form, setForm] = React.useState(() => initialForm(state))
  const [tried, setTried] = React.useState(false)
  const [wasOpen, setWasOpen] = React.useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setForm(initialForm(state))
      setTried(false)
    }
  }
  const regions = addCityRegions(state)
  const options = form.region ? addCityOptions(state, form.region) : []
  const cityMissing = !options.some((c) => c.key === form.city)
  const close = () => onOpenChange(false)
  const setRegion = (region) => setForm((f) => ({ ...f, region, city: addCityOptions(state, region)[0]?.key ?? '' }))
  const submit = () => {
    setTried(true)
    if (cityMissing) return
    const res = addCity({ key: form.city, region: form.region, live: form.live })
    close()
    if (!res) return notify.error(tl('saveError'))
    notify.success(t('toast', { city: x.pick(res.name) }), { description: res.live ? t('toastOpen') : t('toastClosed') })
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !o && close()}>
      <ResponsiveDialogContent size="default" data-testid="add-city">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('sub')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          {regions.length === 0 ? (
            <p className="type-body-sm text-muted-foreground">{t('none')}</p>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field data-invalid={tried && cityMissing ? true : undefined}>
                  <FieldLabel htmlFor={`${uid}-city`}>{t('city')}</FieldLabel>
                  <Select value={form.city} onValueChange={(city) => setForm((f) => ({ ...f, city }))}>
                    <SelectTrigger id={`${uid}-city`} className="w-full" aria-invalid={tried && cityMissing ? true : undefined}>
                      <SelectValue placeholder={t('cityPlaceholder')} />
                    </SelectTrigger>
                    <SelectContent>
                      {options.map((c) => (
                        <SelectItem key={c.key} value={c.key}>
                          {x.pick(c.name)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {tried && cityMissing && <FieldError>{t('cityError')}</FieldError>}
                </Field>
                <Field>
                  <FieldLabel htmlFor={`${uid}-region`}>{t('region')}</FieldLabel>
                  <Select value={form.region} onValueChange={setRegion}>
                    <SelectTrigger id={`${uid}-region`} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {regions.map((r) => (
                        <SelectItem key={r} value={r}>
                          {x.pick(REGIONS[r])}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </div>
              <ChoiceRow control="switch" label={t('openNow')} description={t('openNowHint')} checked={form.live} onCheckedChange={(v) => setForm((f) => ({ ...f, live: Boolean(v) }))} />
            </>
          )}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button variant="outline" onClick={close}>
            {t('cancel')}
          </Button>
          <Button data-tour="dialog-confirm" onClick={submit} disabled={regions.length === 0}>
            {t('confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
