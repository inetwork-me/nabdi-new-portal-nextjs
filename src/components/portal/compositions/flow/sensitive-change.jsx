'use client'

// Sensitive-change dialog pair (brief §6b; WAVE0_MAP §14, DS gap 14). One component for commission, points, refund
// ceilings, charity terms, Supply commission, zone fees, invoice prefix, the matrices, Noof rules and roles.
// 1. Edit dialog (A 25:11532 / EN 28:25993, width 512): title + description; optional item Select («البند»); row
//    current (disabled) | new; «يطبّق من» Date Field (shared Hijri Date Picker) with the Gregorian date + scope caption
//    under it («9 يناير 2027 · على المدفوعات الجديدة بس»); optional reason Select; reason / note Textarea («السبب»);
//    Info alert; footer Outline «إلغاء» + Primary «راجع التغيير» (primary rightmost).
// 2. Confirm Alert Dialog (A 25:11656 / EN 28:26080, width 440): title, description (old → new, «يطبّق على … الجديدة
//    بس»), Button Link sm «شوف سجل التدقيق» ALWAYS under the description (file C 1011:4004 / 1019:3747; A and B
//    confirms lack it, the brief requires it), footer Outline «رجوع» (back to the edit dialog) + Primary «أكّد التغيير».
// The caller shows the toast and writes the audit entry in onConfirm (brief §6b steps 3–4).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { formatGregorian } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { useFlowFocusReturn } from '@/lib/focus-return'
import { Link } from '@/i18n/navigation'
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
import { Field, FieldLabel } from '@/components/ui/field'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { CurrencyInput } from '@/components/nabdi/currency-input'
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

/** Digits and one decimal dot only ("1.2.3" → "1.23"). */
function cleanDecimal(raw) {
  const d = String(raw ?? '').replace(/[^\d.]/g, '')
  const i = d.indexOf('.')
  return i < 0 ? d : d.slice(0, i + 1) + d.slice(i + 1).replace(/\./g, '')
}

/**
 * Value box. unit '%' → DS Input Group · Percent (A 25:11532 / EN 28:25993): «9%» with the % right after the number,
 * at the start side (right in AR, left in EN). The row is an LTR island so the % always follows the digits; the input
 * is sized to its value and a click anywhere in the box focuses it. unit 'ر.س' / 'SAR' → DS Currency input.
 * Any other unit → plain Input Group with the unit as an end addon.
 */
function ValueInput({ id, value, onChange, unit, disabled, invalid, label }) {
  const locale = useLocale()
  const inputProps = {
    id,
    inputMode: 'decimal',
    autoComplete: 'off',
    value: value ?? '',
    onChange: (e) => onChange?.(cleanDecimal(e.target.value)),
    disabled,
    'aria-invalid': invalid || undefined,
    'aria-label': label,
  }
  if (unit === '%') {
    const width = `${Math.max(1, String(value ?? '').length)}ch` // the group owns the padding; the input is exactly its digits wide
    return (
      <InputGroup
        dir="ltr"
        className={cn('cursor-text gap-0', locale === 'ar' ? 'justify-end' : 'justify-start')}
        onClick={(e) => e.currentTarget.querySelector('input')?.focus()}
      >
        <InputGroupInput {...inputProps} style={{ width }} className="flex-none tabular-nums" />
        <InputGroupAddon align="inline-end" className="ps-0 text-foreground">
          %
        </InputGroupAddon>
      </InputGroup>
    )
  }
  if (unit === 'ر.س' || unit === 'SAR') return <CurrencyInput {...inputProps} />
  return (
    <InputGroup>
      <InputGroupInput {...inputProps} className="tabular-nums" />
      {unit && <InputGroupAddon align="inline-end">{unit}</InputGroupAddon>}
    </InputGroup>
  )
}

/**
 * SensitiveChange.
 * open / onOpenChange: the flow (edit → confirm). onConfirm({ item, value, appliesFrom, reason, note }) after «أكّد التغيير».
 * edit: { title, description, info (Info alert text, or (state) → text so it follows the item / date),
 *   scopeCaption («على المدفوعات الجديدة بس» / "new payments only") }.
 * item: optional { label («البند»), options: [{ value, label }], value } — the Select above the values.
 * values: { currentLabel, newLabel, current (value, or (state) → value for the chosen item), initial,
 *   unit ('%' | 'ر.س' | 'SAR' | null), valid?: (value) → boolean (range check, e.g. 0 < % ≤ 100) }.
 * appliesFrom: initial ISO date (default: none). minDate: earliest ISO date allowed.
 * reason: { label (default «السبب»), placeholder, initial (text), options?, initialOption } — options adds a reason Select above the note.
 * note: { label, placeholder } — only used with reason.options (the Textarea then carries the note).
 * confirm: { title, description(state) → string | string } — the description gets { value, appliesFrom } to say old → new.
 * auditHref: target of «شوف سجل التدقيق» (always shown).
 */
export function SensitiveChange({
  open,
  onOpenChange,
  onConfirm,
  edit = {},
  item,
  values = {},
  appliesFrom: initialDate,
  minDate,
  reason = {},
  note = {},
  confirm = {},
  auditHref = '/settings/audit',
  mode,
}) {
  const t = useTranslations('portal.flow.change')
  const locale = useLocale()
  const uid = React.useId()
  const [step, setStep] = React.useState('edit')
  const [itemValue, setItemValue] = React.useState(item?.value ?? '')
  const [value, setValue] = React.useState(values.initial ?? '')
  const [date, setDate] = React.useState(initialDate ?? '')
  const [reasonValue, setReasonValue] = React.useState(reason.initialOption ?? '')
  const [text, setText] = React.useState(reason.initial ?? '')
  const [tried, setTried] = React.useState(false)
  // Edit → confirm are two overlays: focus goes back to the control that opened the flow when it closes (WAVE10 m6).
  useFlowFocusReturn(open)

  // Reset to the first step (and the initial values) whenever the flow opens.
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setStep('edit')
      setItemValue(item?.value ?? '')
      setValue(values.initial ?? '')
      setDate(initialDate ?? '')
      setReasonValue(reason.initialOption ?? '')
      setText(reason.initial ?? '')
      setTried(false)
    }
  }

  const hasReasonSelect = Array.isArray(reason.options) && reason.options.length > 0
  const state = { item: itemValue, value, appliesFrom: date, reason: hasReasonSelect ? reasonValue : text, note: hasReasonSelect ? text : '' }
  const current = typeof values.current === 'function' ? values.current(state) : values.current
  const info = typeof edit.info === 'function' ? edit.info(state) : edit.info
  const missing = {
    value: value === '' || String(value) === String(current) || (values.valid ? !values.valid(value) : false),
    date: !date,
    reason: hasReasonSelect ? !reasonValue : !text.trim(),
  }
  const invalid = Object.values(missing).some(Boolean)
  const description = typeof confirm.description === 'function' ? confirm.description(state) : confirm.description

  const review = () => {
    setTried(true)
    if (!invalid) setStep('confirm')
  }
  const close = () => onOpenChange?.(false)

  return (
    <>
      <ResponsiveDialog open={open && step === 'edit'} onOpenChange={(o) => !o && close()} mode={mode}>
        <ResponsiveDialogContent size="default">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>{edit.title}</ResponsiveDialogTitle>
            {edit.description && <ResponsiveDialogDescription>{edit.description}</ResponsiveDialogDescription>}
          </ResponsiveDialogHeader>
          <ResponsiveDialogBody>
            {item && (
              <Field>
                <FieldLabel htmlFor={`${uid}-item`}>{item.label}</FieldLabel>
                <Select value={itemValue} onValueChange={setItemValue}>
                  <SelectTrigger id={`${uid}-item`} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {item.options.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor={`${uid}-current`}>{values.currentLabel}</FieldLabel>
                <ValueInput id={`${uid}-current`} value={current} unit={values.unit} disabled />
              </Field>
              <Field data-tour="commission-new-rate">
                <FieldLabel htmlFor={`${uid}-new`}>{values.newLabel}</FieldLabel>
                <ValueInput id={`${uid}-new`} value={value} onChange={setValue} unit={values.unit} invalid={tried && missing.value} />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor={`${uid}-date`}>{t('appliesFrom')}</FieldLabel>
              <DateField id={`${uid}-date`} value={date} onChange={setDate} display="month" calendar="hijri" minDate={minDate} invalid={tried && missing.date} className="w-full" />
              {date && (
                <p className="type-caption text-muted-foreground">
                  {[formatGregorian(date, locale), edit.scopeCaption].filter(Boolean).join(' · ')}
                </p>
              )}
            </Field>
            {hasReasonSelect && (
              <Field>
                <FieldLabel htmlFor={`${uid}-reason`}>{reason.label ?? t('reason')}</FieldLabel>
                <Select value={reasonValue} onValueChange={setReasonValue}>
                  <SelectTrigger id={`${uid}-reason`} className="w-full" aria-invalid={(tried && missing.reason) || undefined}>
                    <SelectValue placeholder={reason.placeholder} />
                  </SelectTrigger>
                  <SelectContent>
                    {reason.options.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
            <Field>
              <FieldLabel htmlFor={`${uid}-text`}>{hasReasonSelect ? note.label : (reason.label ?? t('reason'))}</FieldLabel>
              <Textarea
                id={`${uid}-text`}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={hasReasonSelect ? note.placeholder : reason.placeholder}
                aria-invalid={(!hasReasonSelect && tried && missing.reason) || undefined}
                className="min-h-24"
              />
            </Field>
            {info && (
              <Alert variant="info">
                <AlertDescription className="type-label-sm">{info}</AlertDescription>
              </Alert>
            )}
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <Button variant="outline" onClick={close}>
              {t('cancel')}
            </Button>
            <Button onClick={review} data-tour="change-continue">
              {t('review')}
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      <AlertDialog open={open && step === 'confirm'} onOpenChange={(o) => !o && close()}>
        <AlertDialogContent size="confirm" onEscapeKeyDown={() => setStep('edit')}>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm.title}</AlertDialogTitle>
            {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
            <Button variant="link" size="sm" asChild className="self-start px-0">
              <Link href={auditHref}>{t('auditLink')}</Link>
            </Button>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setStep('edit')}>
              {t('back')}
            </Button>
            <AlertDialogAction
              onClick={() => {
                onConfirm?.(state)
                close()
              }}
            >
              {t('confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
