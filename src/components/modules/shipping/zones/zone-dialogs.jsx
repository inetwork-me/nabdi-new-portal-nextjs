'use client'

// Zone dialogs (C 1019:2818; WAVE8_MAP §9.3–9.5, §10, §12.2, §15, lead decisions 6–7, 12):
// - Edit zone (Dialog 512, AR 1019:3328 / EN 1023:8893): «عدّل رسوم الرياض» / «ZN-01 · تطبق على الطلبات الجديدة بس»;
//   «نفس اليوم (ر.س)» + «اليوم الثاني (ر.س)» Inputs (hint «الحالي 25» when changed, «ما تغيّر» when not), «يطبّق من»
//   system Date Field (Hijri, month display, min tomorrow) + «يوافق 24 ديسمبر 2026»; no reason / note (Figma, §14.5);
//   footer Outline «إلغاء» + Primary «كمّل» (disabled until a fee changed) → Confirm fees.
// - Confirm fees (Alert 440, AR 1019:3747 / EN 1023:9033): «تغيّر رسوم الرياض؟» + the diff sentence + «شوف سجل
//   التدقيق», Outline «رجوع» + Primary «غيّر الرسوم» → pendingFees + audit (AU-20931 for the drawn change) → toast
//   «تغيّرت رسوم الرياض · من 15 رجب 1448».
// - New zone (Dialog 512, AR 1019:3586 / EN 1023:8956): name Input, cities Multi-select (cities not in a zone), same day
//   (empty = none) + next day Inputs, «يبدأ من» Date Field → ZN-05 → toast «انضافت منطقة القصيم · ZN-05 · تبدأ 15 رجب».
// Fees are typed in riyals (whole or .50), stored in halalas, VAT-inclusive. Bottom Sheets below md.
import * as React from 'react'
import { useFlowFocusReturn } from '@/lib/focus-return'
import { useLocale, useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { addDays, DEMO_TODAY } from '@/lib/dates'
import { formatAmount } from '@/lib/money'
import { useStore } from '@/lib/store/use-store'
import {
  DRAWN_FEE_CHANGE,
  FEE_KEYS,
  addZone,
  changeZoneFees,
  feeChangeSentence,
  feeSplit,
  minFeeDate,
  newZoneErrors,
  parseFee,
  zoneCityOptions,
  zoneFeeDiff,
  zoneFeeErrors,
  zoneFeesOn,
} from '@/lib/domain/shipping'
import { notify } from '@/components/nabdi/notify'
import { DateField } from '@/components/nabdi/date-field'
import { MultiSelect } from '@/components/nabdi/multi-select'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { useShipText } from '../shared'
import { auditLogHref } from '@/lib/domain/audit-log'

const RLM = '‏'
const riyals = (h) => (h == null ? '' : formatAmount(h, { decimals: 'auto' }).replace(/,/g, ''))
/** The drawn default date: 15 Rajab 1448 (today + 7). */
const DEFAULT_FROM = addDays(DEMO_TODAY, 7)

/* ------------------------------------------------------------------ Edit zone → Confirm fees */

export function EditZoneFlow({ zone, open, onOpenChange }) {
  const t = useTranslations('shipping.detail.editZone')
  const tc = useTranslations('shipping.detail.confirmFees')
  const x = useShipText()
  const uid = React.useId()
  const initial = React.useCallback(() => {
    if (!zone) return { sameDay: '', nextDay: '', appliesFrom: DEFAULT_FROM }
    const now = zoneFeesOn(zone)
    const p = zone.pendingFees
    if (zone.id === DRAWN_FEE_CHANGE.zoneId && !p) return { sameDay: riyals(DRAWN_FEE_CHANGE.to), nextDay: riyals(now.nextDay), appliesFrom: DRAWN_FEE_CHANGE.appliesFrom }
    return {
      sameDay: riyals(p && 'sameDay' in p ? p.sameDay : now.sameDay),
      nextDay: riyals(p && 'nextDay' in p ? p.nextDay : now.nextDay),
      appliesFrom: p?.from ?? DEFAULT_FROM,
    }
  }, [zone])
  const [step, setStep] = React.useState('edit')
  useFlowFocusReturn(open) // edit → confirm: focus goes back to the opener when the flow closes (WAVE10 m6)
  const [form, setForm] = React.useState(initial)
  const [tried, setTried] = React.useState(false)
  const [wasOpen, setWasOpen] = React.useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setStep('edit')
      setForm(initial())
      setTried(false)
    }
  }
  if (!zone) return null
  const now = zoneFeesOn(zone)
  const noSameDay = zone.nextDayOnly
  const args = { sameDay: noSameDay ? null : parseFee(form.sameDay), nextDay: parseFee(form.nextDay), appliesFrom: form.appliesFrom }
  const errors = zoneFeeErrors(zone, args)
  const show = (k) => tried && errors[k]
  const diff = errors.sameDay || errors.nextDay ? [] : zoneFeeDiff(zone, args)
  const changed = (k) => diff.some((d) => d.key === k)
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const close = () => onOpenChange(false)
  const review = () => {
    setTried(true)
    if (!Object.keys(errors).length) setStep('confirm')
  }
  const confirm = () => {
    const res = changeZoneFees({ zoneId: zone.id, ...args })
    close()
    if (!res) return notify.error(tc('error'))
    notify.success(tc('toast', { zone: x.pick(zone.name) }), { description: tc('toastBody', { date: x.hijri(res.appliesFrom) }) })
  }
  const hint = (k) => (changed(k) ? t('now', { fee: now[k] == null ? '—' : riyals(now[k]) }) : t('unchanged'))
  const fee = (k) => (
    <Field data-invalid={show(k) ? true : undefined}>
      <FieldLabel htmlFor={`${uid}-${k}`}>{t(k)}</FieldLabel>
      <Input
        id={`${uid}-${k}`}
        inputMode="decimal"
        autoComplete="off"
        className="tabular-nums"
        value={k === 'sameDay' && noSameDay ? '' : form[k]}
        placeholder="—"
        disabled={k === 'sameDay' && noSameDay}
        onChange={set(k)}
        aria-invalid={show(k) ? true : undefined}
        aria-describedby={`${uid}-${k}-hint`}
      />
      {show(k) ? (
        <FieldError>{t('feeError')}</FieldError>
      ) : (
        <FieldDescription id={`${uid}-${k}-hint`}>{k === 'sameDay' && noSameDay ? t('noSameDay') : hint(k)}</FieldDescription>
      )}
    </Field>
  )
  const sentence = x.pick(feeChangeSentence(diff))
  // VAT-inclusive split of the typed fees (§12.2, lead decision 6): «نفس اليوم 19.13 + 2.87 ضريبة».
  const vatParts = FEE_KEYS.filter((k) => Number.isFinite(args[k]) && args[k] != null).map((k) => {
    const s = feeSplit(args[k])
    return t('vatPart', { key: k, net: formatAmount(s.net), vat: formatAmount(s.vat) })
  })

  return (
    <>
      <ResponsiveDialog open={open && step === 'edit'} onOpenChange={(o) => !o && close()}>
        <ResponsiveDialogContent size="default" data-testid="zone-edit">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>{t('title', { zone: x.pick(zone.name) })}</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>{t('sub', { id: `${x.locale === 'ar' ? RLM : ''}${zone.id}` })}</ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <ResponsiveDialogBody className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <div className="grid gap-4 sm:grid-cols-2">
                {fee('sameDay')}
                {fee('nextDay')}
              </div>
              {vatParts.length > 0 && (
                <p data-slot="zone-vat-split" className="type-caption text-muted-foreground">
                  {t('vat', { parts: vatParts.join(' · ') })}
                </p>
              )}
            </div>
            <Field data-invalid={show('appliesFrom') ? true : undefined}>
              <FieldLabel htmlFor={`${uid}-date`}>{t('appliesFrom')}</FieldLabel>
              <DateField id={`${uid}-date`} value={form.appliesFrom} onChange={set('appliesFrom')} display="month" calendar="hijri" minDate={minFeeDate()} invalid={Boolean(show('appliesFrom'))} className="w-full" />
              {show('appliesFrom') ? <FieldError>{t('dateError')}</FieldError> : form.appliesFrom && <FieldDescription>{t('gregorian', { date: x.gregorian(form.appliesFrom) })}</FieldDescription>}
            </Field>
            {show('unchanged') && <FieldError>{t('unchangedError')}</FieldError>}
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <Button variant="outline" onClick={close}>
              {t('cancel')}
            </Button>
            <Button onClick={review} disabled={Boolean(errors.unchanged)}>
              {t('continue')}
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      <AlertDialog open={open && step === 'confirm'} onOpenChange={(o) => !o && close()}>
        <AlertDialogContent size="confirm" data-testid="zone-confirm" onEscapeKeyDown={() => setStep('edit')}>
          <AlertDialogHeader>
            <AlertDialogTitle>{tc('title', { zone: x.pick(zone.name) })}</AlertDialogTitle>
            <AlertDialogDescription>{tc('body', { change: sentence, date: x.hijri(form.appliesFrom), gregorian: x.gregorian(form.appliesFrom) })}</AlertDialogDescription>
            <Button variant="link" size="sm" asChild className="self-start px-0">
              <Link href={auditLogHref(zone?.id)}>{tc('audit')}</Link>
            </Button>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setStep('edit')}>
              {tc('back')}
            </Button>
            <AlertDialogAction onClick={confirm}>{tc('confirm')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

/* ------------------------------------------------------------------ New zone */

const EMPTY_ZONE = () => ({ name: '', cities: [], sameDay: '', nextDay: '', startsAt: DEFAULT_FROM })

export function NewZoneDialog({ open, onOpenChange }) {
  const t = useTranslations('shipping.detail.newZone')
  const tcity = useTranslations('shipping.detail.cities')
  const td = useTranslations('data')
  const locale = useLocale()
  const x = useShipText()
  const uid = React.useId()
  const state = useStore()
  const [form, setForm] = React.useState(EMPTY_ZONE)
  const [tried, setTried] = React.useState(false)
  const [wasOpen, setWasOpen] = React.useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setForm(EMPTY_ZONE())
      setTried(false)
    }
  }
  const options = zoneCityOptions(state).map((c) => ({ value: c, label: td(`city.${c}`) }))
  const args = { name: form.name, cities: form.cities, sameDay: parseFee(form.sameDay), nextDay: parseFee(form.nextDay), startsAt: form.startsAt }
  const errors = newZoneErrors(state, args)
  const show = (k) => tried && errors[k]
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const close = () => onOpenChange(false)
  const save = () => {
    setTried(true)
    if (Object.keys(errors).length) return
    const res = addZone(args)
    close()
    if (!res) return notify.error(t('error'))
    notify.success(t('toast', { name: x.pick(res.name) }), { description: t('toastBody', { id: `${locale === 'ar' ? RLM : ''}${res.id}`, date: x.day(res.startsAt) }) })
  }
  const feeField = (k, hintKey) => (
    <Field data-invalid={show(k) ? true : undefined}>
      <FieldLabel htmlFor={`${uid}-${k}`}>{t(k)}</FieldLabel>
      <Input id={`${uid}-${k}`} inputMode="decimal" autoComplete="off" className="tabular-nums" value={form[k]} placeholder="—" onChange={set(k)} aria-invalid={show(k) ? true : undefined} />
      {show(k) ? <FieldError>{t('feeError')}</FieldError> : hintKey && <FieldDescription>{t(hintKey)}</FieldDescription>}
    </Field>
  )
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="zone-new">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('sub')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Field data-invalid={show('name') ? true : undefined}>
            <FieldLabel htmlFor={`${uid}-name`}>{t('name')}</FieldLabel>
            <Input id={`${uid}-name`} value={form.name} onChange={set('name')} placeholder={t('namePlaceholder')} aria-invalid={show('name') ? true : undefined} />
            {show('name') && <FieldError>{t('nameError')}</FieldError>}
          </Field>
          <Field data-invalid={show('cities') ? true : undefined}>
            <FieldLabel id={`${uid}-cities-label`}>{t('cities')}</FieldLabel>
            <MultiSelect
              aria-labelledby={`${uid}-cities-label`}
              options={options}
              value={form.cities}
              onChange={set('cities')}
              invalid={Boolean(show('cities'))}
              disabled={!options.length}
              labels={{ placeholder: options.length ? t('citiesPlaceholder') : t('noCities'), search: tcity('search'), empty: tcity('empty'), title: t('cities') }}
              className="w-full"
            />
            {show('cities') && <FieldError>{t('citiesError')}</FieldError>}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            {feeField('sameDay', 'sameDayHint')}
            {feeField('nextDay')}
          </div>
          <Field data-invalid={show('startsAt') ? true : undefined}>
            <FieldLabel htmlFor={`${uid}-date`}>{t('startsAt')}</FieldLabel>
            <DateField id={`${uid}-date`} value={form.startsAt} onChange={set('startsAt')} display="month" calendar="hijri" minDate={minFeeDate()} invalid={Boolean(show('startsAt'))} className="w-full" />
            {show('startsAt') && <FieldError>{t('dateError')}</FieldError>}
          </Field>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button variant="outline" onClick={close}>
            {t('cancel')}
          </Button>
          <Button onClick={save}>{t('confirm')}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
