'use client'

// Change Nabdi's Supply commission (B 9.6 AR 1032:6193 / EN 1036:21120 → 9.7 1032:6288 / 1036:21182 → toast 10.6
// 1032:6810 / 1036:21447; WAVE6_MAP §9.6–9.7, §12.4, §14.7, §17 #1). Dialog 512: «العمولة الجديدة» (DS Input Group ·
// Percent, help «بين ‪2%‬ و ‪8%‬»), «تبدأ من» (system Date Field + shared Hijri Date Picker, minimum today + 7 days, caption
// «تنطبق على الطلبات الجديدة بس», Gregorian twin), + the Wave 5 reason Select and note (not drawn, §14.7), the Warning
// alert «الطلبات اللي قبل 1 شعبان تبقى على ‪4%‬…», the «شوف سجل التدقيق» link, footer Outline «إلغاء» + Primary «كمّل».
// Confirm (AlertDialog 440): «متأكد تغيّر العمولة؟», «… ونبلغ المزوّدين الـ 46 قبلها بأسبوع» (46 = approvedSuppliersCount)
// + the audit link (Wave 5 decision #5), «لا، ارجع» + «إيه، غيّرها». changeSupplyCommission() schedules it (rules
// .scheduled + .history) and writes the audit entry → toast «العمولة الجديدة تبدأ 1 شعبان · انحفظت في سجل التدقيق».
import * as React from 'react'
import { useFlowFocusReturn } from '@/lib/focus-return'
import { useLocale, useTranslations } from 'next-intl'
import { formatGregorian, fromHijri } from '@/lib/dates'
import { useStore } from '@/lib/store/use-store'
import { CHANGE_REASONS, minAppliesFrom } from '@/lib/domain/finance-rules'
import { approvedSuppliersCount, supplyRate } from '@/lib/domain/supply'
import { DRAWN_SUPPLY_RATE, SUPPLY_COMMISSION_TARGET, changeSupplyCommission, supplyCommissionErrors, supplyReasonText, upcomingSupplyRate } from '@/lib/domain/supply-sections'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { notify } from '@/components/nabdi/notify'
import { DateField } from '@/components/nabdi/date-field'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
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
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { pct, useSupplyText } from '../shared'
import { auditTargetHref } from '@/lib/domain/audit-log'

/** The drawn start date: 1 Sha'ban 1448. */
const DRAWN_FROM = fromHijri(1448, 8, 1)

/** Digits and one decimal dot only. */
function cleanDecimal(raw) {
  const d = String(raw ?? '').replace(/[^\d.]/g, '')
  const i = d.indexOf('.')
  return i < 0 ? d : d.slice(0, i + 1) + d.slice(i + 1).replace(/\./g, '')
}

/** DS Input Group · Percent («‪3.5%‬»: the % right after the digits, an LTR island at the start side). */
function PercentInput({ id, value, onChange, invalid, describedBy }) {
  const locale = useLocale()
  return (
    <InputGroup dir="ltr" className={cn('cursor-text gap-0', locale === 'ar' ? 'justify-end' : 'justify-start')} onClick={(e) => e.currentTarget.querySelector('input')?.focus()}>
      <InputGroupInput
        id={id}
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(cleanDecimal(e.target.value))}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        style={{ width: `${Math.max(1, String(value ?? '').length)}ch` }}
        className="flex-none tabular-nums"
      />
      <InputGroupAddon align="inline-end" className="ps-0 text-foreground">
        %
      </InputGroupAddon>
    </InputGroup>
  )
}

const toRate = (s) => (String(s).trim() === '' ? NaN : Number((Number(s) / 100).toFixed(6)))
const pctNumber = (rate) => String(Math.round(Number(rate) * 10000) / 100)

export function CommissionChangeFlow({ open, onOpenChange }) {
  const t = useTranslations('supply.sections.commissions.change')
  const locale = useLocale()
  const x = useSupplyText()
  const uid = React.useId()
  const state = useStore()
  const current = supplyRate(state)
  const pending = Boolean(upcomingSupplyRate(state))
  const suppliers = approvedSuppliersCount(state)
  const minDate = minAppliesFrom()

  const initial = React.useCallback(
    () => ({ rate: pending ? pctNumber(current) : pctNumber(DRAWN_SUPPLY_RATE), appliesFrom: DRAWN_FROM >= minDate ? DRAWN_FROM : '', reason: '', note: '' }),
    [pending, current, minDate],
  )
  const [step, setStep] = React.useState('edit')
  useFlowFocusReturn(open) // edit → confirm: focus goes back to the opener when the flow closes (WAVE10 m6)
  const [form, setForm] = React.useState(initial)
  const [tried, setTried] = React.useState(false)
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setStep('edit')
      setForm(initial())
      setTried(false)
    }
  }

  const args = { rate: toRate(form.rate), appliesFrom: form.appliesFrom, reason: form.reason }
  const errors = supplyCommissionErrors(state, args)
  const show = (k) => tried && errors[k]
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const close = () => onOpenChange(false)
  const review = () => {
    setTried(true)
    if (!Object.keys(errors).length) setStep('confirm')
  }
  const confirm = () => {
    const res = changeSupplyCommission({ ...args, note: form.note.trim() })
    close()
    if (!res) return notify.error(t('toast.error'))
    notify.success(t('toast.title', { day: x.day(res.appliesFrom) }), { description: t('toast.body') })
  }

  const date = form.appliesFrom ? x.hijri(form.appliesFrom) : '—'
  const newRate = Number.isFinite(args.rate) ? x.pctText(args.rate) : '—'
  const ltr = (s) => (x.locale === 'ar' ? `‪${s}‬` : s)

  return (
    <>
      <ResponsiveDialog open={open && step === 'edit'} onOpenChange={(o) => !o && close()}>
        <ResponsiveDialogContent size="default" data-testid="supply-commission-edit">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>{t('description', { rate: x.pctText(current) })}</ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <ResponsiveDialogBody className="flex flex-col gap-4">
            <Field data-invalid={show('rate') ? true : undefined}>
              <FieldLabel htmlFor={`${uid}-rate`}>{t('rate')}</FieldLabel>
              <PercentInput id={`${uid}-rate`} value={form.rate} onChange={set('rate')} invalid={Boolean(show('rate'))} describedBy={`${uid}-rate-help`} />
              <FieldDescription id={`${uid}-rate-help`} className="type-caption">
                {t('rateHelp', { min: ltr(pct(0.02)), max: ltr(pct(0.08)) })}
              </FieldDescription>
              {show('rate') && <FieldError>{t('errors.rate', { min: ltr(pct(0.02)), max: ltr(pct(0.08)) })}</FieldError>}
            </Field>
            <Field data-invalid={show('appliesFrom') ? true : undefined}>
              <FieldLabel htmlFor={`${uid}-date`}>{t('appliesFrom')}</FieldLabel>
              <DateField id={`${uid}-date`} value={form.appliesFrom} onChange={set('appliesFrom')} display="month" calendar="hijri" minDate={minDate} invalid={Boolean(show('appliesFrom'))} className="w-full" />
              <p className="type-caption text-muted-foreground">
                {t('scope')}
                {form.appliesFrom && <> · {formatGregorian(form.appliesFrom, locale)}</>}
              </p>
              {show('appliesFrom') && <FieldError>{t('errors.appliesFrom', { date: x.day(minDate) })}</FieldError>}
            </Field>
            <Field data-invalid={show('reason') ? true : undefined}>
              <FieldLabel htmlFor={`${uid}-reason`}>{t('reason')}</FieldLabel>
              <Select value={form.reason} onValueChange={set('reason')}>
                <SelectTrigger id={`${uid}-reason`} className="w-full" aria-invalid={show('reason') ? true : undefined} data-testid="supply-commission-reason">
                  <SelectValue placeholder={t('reasonPlaceholder')} />
                </SelectTrigger>
                <SelectContent>
                  {CHANGE_REASONS.map((k) => (
                    <SelectItem key={k} value={k}>
                      {x.pick(supplyReasonText(k))}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {show('reason') && <FieldError>{t('errors.reason')}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor={`${uid}-note`}>{t('note')}</FieldLabel>
              <Textarea id={`${uid}-note`} value={form.note} onChange={set('note')} placeholder={t('notePlaceholder')} className="min-h-20" />
            </Field>
            {show('unchanged') && <FieldError>{t('errors.unchanged', { rate: x.pctText(current) })}</FieldError>}
            <Alert variant="warning">
              <AlertDescription className="type-label-sm">{t('alert', { date: form.appliesFrom ? x.day(form.appliesFrom) : '—', rate: x.pctText(current) })}</AlertDescription>
            </Alert>
            <Button variant="link" size="sm" asChild className="self-start px-0 max-lg:h-11">
              <Link href={auditTargetHref(SUPPLY_COMMISSION_TARGET, 'supply')}>{t('audit')}</Link>
            </Button>
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <Button variant="outline" onClick={close}>
              {t('cancel')}
            </Button>
            <Button onClick={review}>{t('continue')}</Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      <AlertDialog open={open && step === 'confirm'} onOpenChange={(o) => !o && close()}>
        <AlertDialogContent size="confirm" data-testid="supply-commission-confirm" onEscapeKeyDown={() => setStep('edit')}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('confirm.title')}</AlertDialogTitle>
            <AlertDialogDescription>{t('confirm.body', { rate: newRate, date, n: suppliers, num: x.num(suppliers) })}</AlertDialogDescription>
            <Button variant="link" size="sm" asChild className="self-start px-0">
              <Link href={auditTargetHref(SUPPLY_COMMISSION_TARGET, 'supply')}>{t('audit')}</Link>
            </Button>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setStep('edit')}>
              {t('confirm.back')}
            </Button>
            <AlertDialogAction onClick={confirm}>{t('confirm.confirm')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
