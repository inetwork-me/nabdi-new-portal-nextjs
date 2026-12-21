'use client'

// Reports dialogs (file B overlays 1041:2206; WAVE9_MAP §9.11–9.12, §15 "Reports").
// - Choose period (Dialog 400, B 1041:2942 / EN 1042:7081): «اختر الفترة» — «التاريخ الهجري أول، والميلادي تحته.»;
//   stacked «من» / «إلى» = the system Date Field (Hijri, «1 محرم 1448») + the Gregorian line under it; max = today;
//   «تاريخ النهاية قبل البداية» (gap). Footer «إلغاء» · Primary «اعرض التقرير» → `?period=custom&from=…&to=…`.
// - Export report (Dialog 512, B 1041:2606 / EN 1042:6973): «التقرير» Select (the 6 ready-made reports), «من» + «إلى»
//   pair (default = the tab's period), «الصيغة» Radio (PDF · Excel), Checkbox «أرسل نسخة لإيميلي» ✓, Alert Info «التصدير
//   ينحفظ في سجل التدقيق باسمك.». Footer «إلغاء» · Primary «صدّر» → file + audit + toast. A period before launch can't
//   export (gap line). Both are Bottom Sheets below md and close on Escape.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { DEMO_TODAY, formatGregorian } from '@/lib/dates'
import { READY_REPORTS, REPORT_FORMATS, isBeforeLaunch, periodError, reportPeriod } from '@/lib/domain/reports'
import { ChoiceRow } from '@/components/nabdi/choice-row'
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
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { RadioGroup } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useReportExport } from './export'
import { useReportText } from './text'

/** One «من» / «إلى» Date Field with the Gregorian line under it (Figma: Hijri first, Gregorian below). */
function DateWithTwin({ id, label, value, onChange, invalid, minDate, maxDate = DEMO_TODAY, tour }) {
  const x = useReportText()
  return (
    <Field data-invalid={invalid ? true : undefined} data-tour={tour}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <DateField
        id={id}
        value={value}
        onChange={onChange}
        calendar="hijri"
        display="month"
        today={DEMO_TODAY}
        minDate={minDate}
        maxDate={maxDate}
        invalid={invalid}
        className="w-full"
        aria-describedby={`${id}-g`}
      />
      <FieldDescription id={`${id}-g`}>{value ? formatGregorian(value, x.locale, { month: 'long' }) : ''}</FieldDescription>
    </Field>
  )
}

/* ------------------------------------------------------------------ Choose period */

/** initial: { from, to } (the current custom range, else the drawn sample 1 Muharram – 30 Safar 1448,
 * B 1041:2942 as patched 2026-12-21; «اعرض التقرير» opens its results like the 1448 frame 1040:1046). */
export function ChoosePeriodDialog({ open, onOpenChange, initial }) {
  const t = useTranslations('reports.choose')
  const router = useRouter()
  const uid = React.useId()
  const start = React.useCallback(() => {
    const p = reportPeriod('custom', initial ?? {})
    return { from: p.from, to: p.to }
  }, [initial])
  const [form, setForm] = React.useState(start)
  const [tried, setTried] = React.useState(false)
  const [wasOpen, setWasOpen] = React.useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setForm(start())
      setTried(false)
    }
  }
  const error = periodError(form)
  const show = () => {
    setTried(true)
    if (error) return
    onOpenChange(false)
    router.push(`/reports?period=custom&from=${form.from}&to=${form.to}`)
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="sm" data-testid="reports-choose">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('sub')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <DateWithTwin id={`${uid}-from`} tour="period-from" label={t('from')} value={form.from} onChange={(v) => setForm((f) => ({ ...f, from: v }))} invalid={tried && Boolean(error)} />
          <DateWithTwin id={`${uid}-to`} tour="period-to" label={t('to')} value={form.to} onChange={(v) => setForm((f) => ({ ...f, to: v }))} invalid={tried && Boolean(error)} />
          {tried && error && <FieldError>{t(`errors.${error}`)}</FieldError>}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('cancel')}
          </Button>
          <Button data-tour="dialog-confirm" onClick={show}>{t('show')}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ------------------------------------------------------------------ Export */

/** period: the tab's period (the dates' defaults). */
export function ExportDialog({ open, onOpenChange, period }) {
  const t = useTranslations('reports.export')
  const tc = useTranslations('reports.choose.errors')
  const x = useReportText()
  const uid = React.useId()
  const run = useReportExport()
  const start = React.useCallback(
    () => ({
      report: 'revenue',
      from: period.from,
      to: period.to,
      format: 'pdf',
      emailCopy: true,
    }),
    [period],
  )
  const [form, setForm] = React.useState(start)
  const [tried, setTried] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [wasOpen, setWasOpen] = React.useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setForm(start())
      setTried(false)
    }
  }
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }))
  const dateError = periodError(form)
  const chosen = dateError ? null : { ...reportPeriod('custom', form), key: matchKey(period, form) }
  const error = dateError ? tc(dateError) : isBeforeLaunch(chosen) ? t('beforeLaunch') : null
  const confirm = async () => {
    setTried(true)
    if (error) return
    setBusy(true)
    const file = await run({
      reportKey: form.report,
      period: chosen,
      format: form.format,
      emailCopy: form.emailCopy,
      origin: 'dialog',
    })
    setBusy(false)
    if (file) onOpenChange(false)
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="reports-export">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('sub')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor={`${uid}-report`}>{t('report')}</FieldLabel>
            <Select value={form.report} onValueChange={set('report')}>
              <SelectTrigger id={`${uid}-report`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {READY_REPORTS.map((r) => (
                  <SelectItem key={r.key} value={r.key}>
                    {x.pick(r.title)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <DateWithTwin id={`${uid}-from`} label={t('from')} value={form.from} onChange={set('from')} invalid={tried && Boolean(error)} />
            <DateWithTwin id={`${uid}-to`} label={t('to')} value={form.to} onChange={set('to')} invalid={tried && Boolean(error)} />
          </div>
          {tried && error && <FieldError>{error}</FieldError>}
          <fieldset className="flex flex-col">
            <legend className="mb-3 type-label-sm text-foreground">{t('format')}</legend>
            <RadioGroup value={form.format} onValueChange={set('format')} data-tour="export-format" className="gap-3">
              {REPORT_FORMATS.map((f) => (
                <ChoiceRow key={f} control="radio" value={f} label={t(f)} controlProps={{ 'data-testid': `format-${f}` }} />
              ))}
            </RadioGroup>
          </fieldset>
          <ChoiceRow control="checkbox" label={t('emailCopy')} checked={form.emailCopy} onCheckedChange={(on) => set('emailCopy')(Boolean(on))} controlProps={{ 'data-testid': 'email-copy' }} />
          <Alert variant="info">
            <AlertDescription>{t('note')}</AlertDescription>
          </Alert>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('cancel')}
          </Button>
          <Button data-tour="dialog-confirm" onClick={confirm} loading={busy}>
            {t('confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/** The dialog's dates still equal the tab's period → keep its key (1448 / 1447), else custom. */
const matchKey = (period, { from, to }) => (period.from === from && period.to === to ? period.key : 'custom')
