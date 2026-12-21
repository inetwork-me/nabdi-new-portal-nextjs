'use client'

// Edit points (B 1022:6987) → Confirm points (1022:7100) → toast 11.7, and Edit commissions (1022:7182) → Confirm
// commission (1022:7306) → toast 11.8. Figma's fields are kept (multi-field, so the single-value SensitiveChange can't
// host them; this pair is composed from the same DS parts, like Wave 3's charity settings): Input Group · Percent,
// Currency input, Select, «يطبّق من» Date Field (shared Hijri Date Picker, minimum today + 7 days) with the Gregorian
// date under it, plus the brief §6b reason Select + note (not drawn), Info alert / caption, footer Outline «إلغاء» +
// Primary «كمّل». Confirm: AlertDialog 440, title lists every changed field, «شوف سجل التدقيق» link, «رجوع» +
// «اعتمد التغيير». changeRules() schedules the change, prepends the history rows and writes the audit entry.
import * as React from 'react'
import { useFlowFocusReturn } from '@/lib/focus-return'
import { useLocale, useTranslations } from 'next-intl'
import { formatGregorian } from '@/lib/dates'
import { useStore } from '@/lib/store/use-store'
import {
  CHANGE_REASONS,
  CHANGE_REASON_TEXT,
  DRAWN_APPLIES_FROM,
  RULE_LIMITS,
  changeRules,
  changesOf,
  arHalalas,
  confirmTitle,
  halalasText,
  minAppliesFrom,
  pendingChanges,
  pointsImpact,
  rulesAt,
  rulesErrors,
} from '@/lib/domain/finance-rules'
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
import { pctNumber, useRulesText } from './text'
import { auditLogHref } from '@/lib/domain/audit-log'

/** Digits and one decimal dot only. */
function cleanDecimal(raw) {
  const d = String(raw ?? '').replace(/[^\d.]/g, '')
  const i = d.indexOf('.')
  return i < 0 ? d : d.slice(0, i + 1) + d.slice(i + 1).replace(/\./g, '')
}

/**
 * DS Input Group · halalas («5 هللات», B 1022:6987 / EN 1024:19722 patched 2026-12-21): whole halalas, the unit word right
 * after the digits at the start side (like the Percent field).
 */
function HalalasInput({ id, value, onChange, invalid, describedBy }) {
  const locale = useLocale()
  const n = Number(value)
  // the unit word only («هللات» / «هللة» / "halalas"); the dual «هللتين» has no number, so 2 keeps «هللة» after the digit
  const unit = locale === 'ar' ? arHalalas(Number.isFinite(n) && value !== '' ? n : 5) : halalasText(Number.isFinite(n) && value !== '' ? n : 5, locale).replace(/^\S+ /, '')
  return (
    <InputGroup className="cursor-text justify-start gap-0" onClick={(e) => e.currentTarget.querySelector('input')?.focus()}>
      <InputGroupInput
        id={id}
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(String(e.target.value ?? '').replace(/\D/g, ''))}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        style={{ width: `${Math.max(1, String(value ?? '').length)}ch` }}
        className="flex-none tabular-nums"
      />
      <InputGroupAddon align="inline-end" className="ps-1 text-foreground">
        {unit}
      </InputGroupAddon>
    </InputGroup>
  )
}

/** DS Input Group · Percent («‪3%‬»: the % right after the digits, an LTR island at the start side). */
function PercentInput({ id, value, onChange, invalid, describedBy }) {
  const locale = useLocale()
  return (
    <InputGroup
      dir="ltr"
      className={cn('cursor-text gap-0', locale === 'ar' ? 'justify-end' : 'justify-start')}
      onClick={(e) => e.currentTarget.querySelector('input')?.focus()}
    >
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

/** Form strings → domain values (rates as fractions, whole halalas, months). Empty / junk → NaN (range error). */
const toRate = (s) => (String(s).trim() === '' ? NaN : Number((Number(s) / 100).toFixed(6)))
const toHalalas = (s) => (String(s).trim() === '' ? NaN : Number(s))
const toMonths = (s) => (String(s).trim() === '' ? NaN : Number(s))

/** The drawn sample values (B 1022:6987 earn 3% → lead example 2.5% so the drawn «≈ 8,200» holds; 1022:7182 add-on 6%). */
const DRAWN = { points: { earnRate: '2.5' }, commissions: { addOn: '6' } }

const GROUPS = {
  points: {
    ns: 'editPoints',
    fields: [
      { key: 'earnRate', kind: 'rate', label: 'earn' },
      { key: 'pointValueHalalas', kind: 'halalas', label: 'pointValue' },
      { key: 'validityMonths', kind: 'months', label: 'validity', option: 'validityOption', wide: true },
    ],
  },
  commissions: {
    ns: 'editCommissions',
    fields: [
      { key: 'centre', kind: 'rate', label: 'centre' },
      { key: 'pharmacy', kind: 'rate', label: 'pharmacy' },
      { key: 'firstBooking', kind: 'rate', label: 'firstBooking' },
      { key: 'addOn', kind: 'rate', label: 'addOn' },
      { key: 'referralMonths', kind: 'months', label: 'referral', option: 'referralOption', wide: true },
    ],
  },
}

const asString = (kind, v) => (kind === 'rate' ? pctNumber(v) : kind === 'halalas' ? String(v) : String(v))
const toValue = (kind, s) => (kind === 'rate' ? toRate(s) : kind === 'halalas' ? toHalalas(s) : toMonths(s))

/**
 * RuleChangeFlow: group 'points' | 'commissions'. open / onOpenChange drive edit → confirm. drawn: prefill the Figma
 * sample (first open of the demo).
 */
export function RuleChangeFlow({ group, open, onOpenChange }) {
  const cfg = GROUPS[group]
  const t = useTranslations('finance.rules')
  const tg = useTranslations(`finance.rules.${cfg.ns}`)
  const locale = useLocale()
  const x = useRulesText()
  const uid = React.useId()
  const state = useStore()
  const current = React.useMemo(() => rulesAt(state)[group], [state, group])
  const pending = React.useMemo(() => pendingChanges(state).some((s) => s.group === group), [state, group])
  const minDate = minAppliesFrom()

  const initial = React.useCallback(() => {
    const values = Object.fromEntries(cfg.fields.map((f) => [f.key, asString(f.kind, current?.[f.key])]))
    // The Figma sample only until a change of this group is scheduled.
    if (!pending) Object.assign(values, DRAWN[group])
    return { values, appliesFrom: DRAWN_APPLIES_FROM >= minDate ? DRAWN_APPLIES_FROM : '', reason: '', note: '' }
  }, [cfg.fields, current, group, minDate, pending])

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

  const values = Object.fromEntries(cfg.fields.map((f) => [f.key, toValue(f.kind, form.values[f.key])]))
  const args = { group, values, appliesFrom: form.appliesFrom, reason: form.reason, note: form.note }
  const errors = rulesErrors(state, args)
  const changes = changesOf(state, group, values, form.appliesFrom)
  const show = (k) => tried && errors[k]
  const setValue = (k) => (v) => setForm((f) => ({ ...f, values: { ...f.values, [k]: v } }))
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const close = () => onOpenChange(false)

  const review = () => {
    setTried(true)
    if (!Object.keys(errors).length) setStep('confirm')
  }
  const confirm = () => {
    const res = changeRules({ ...args, note: form.note.trim() })
    close()
    if (!res) return notify.error(t('toast.error'))
    notify.success(t(`toast.${group}`), { description: t('toast.body', { date: x.hijri(form.appliesFrom, { year: false }) }) })
  }

  // Edit points impact (computed, lead decision §17 #2): Δ earn × this week's payments, nearest 100 SAR.
  let info = null
  if (group === 'points') {
    const impact = Number.isFinite(values.earnRate) ? pointsImpact(state, { from: current.earnRate, to: values.earnRate }) : 0
    info = impact > 0 ? tg('impactUp', { sar: x.money(impact) }) : impact < 0 ? tg('impactDown', { sar: x.money(-impact) }) : tg('impactNone')
  }

  const fieldMessage = (f) => {
    if (!show(f.key)) return null
    if (f.kind === 'rate') return t('form.errors.rate', { max: `${pctNumber(RULE_LIMITS[`${group}.${f.key}`].max)}%` })
    return t(`form.errors.${f.kind}`)
  }
  const nowHint = (f) => {
    const v = toValue(f.kind, form.values[f.key])
    if (!Number.isFinite(v) || v === current?.[f.key] || f.kind === 'months') return null
    const shown = f.kind === 'rate' ? x.pct(current[f.key]) : halalasText(current[f.key], x.locale)
    return t('form.now', { value: shown })
  }

  const renderField = (f) => {
    const id = `${uid}-${f.key}`
    const hint = nowHint(f)
    const hintId = hint ? `${id}-hint` : undefined
    let control
    if (f.kind === 'rate') control = <PercentInput id={id} value={form.values[f.key]} onChange={setValue(f.key)} invalid={Boolean(show(f.key))} describedBy={hintId} />
    else if (f.kind === 'halalas')
      control = <HalalasInput id={id} value={form.values[f.key]} onChange={setValue(f.key)} invalid={Boolean(show(f.key))} describedBy={hintId} />
    else
      control = (
        <Select value={form.values[f.key]} onValueChange={setValue(f.key)}>
          <SelectTrigger id={id} className="w-full" aria-invalid={show(f.key) ? true : undefined}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RULE_LIMITS[`${group}.${f.key}`].options.map((n) => (
              <SelectItem key={n} value={String(n)}>
                {tg(f.option, { months: x.months(n) })}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )
    return (
      <Field key={f.key} data-invalid={show(f.key) ? true : undefined} className={cn(f.wide && 'col-span-2')}>
        <FieldLabel htmlFor={id}>{tg(f.label)}</FieldLabel>
        {control}
        {hint && (
          <FieldDescription id={hintId} className="type-caption">
            {x.locale === 'ar' ? hint.replace(/(\d[\d.,]*%)/, '‪$1‬') : hint}
          </FieldDescription>
        )}
        {fieldMessage(f) && <FieldError>{fieldMessage(f)}</FieldError>}
      </Field>
    )
  }

  const title = confirmTitle(changes)
  const date = form.appliesFrom ? x.hijri(form.appliesFrom, { weekday: true }) : '—'

  return (
    <>
      <ResponsiveDialog open={open && step === 'edit'} onOpenChange={(o) => !o && close()}>
        <ResponsiveDialogContent size="default" data-testid={`rules-edit-${group}`}>
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>{tg('title')}</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>{tg('description')}</ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <ResponsiveDialogBody className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">{cfg.fields.map(renderField)}</div>
            <Field data-invalid={show('appliesFrom') ? true : undefined}>
              <FieldLabel htmlFor={`${uid}-date`}>{t('form.appliesFrom')}</FieldLabel>
              <DateField
                id={`${uid}-date`}
                value={form.appliesFrom}
                onChange={set('appliesFrom')}
                display="month"
                calendar="hijri"
                minDate={minDate}
                invalid={Boolean(show('appliesFrom'))}
                className="w-full"
              />
              {form.appliesFrom && <p className="type-caption text-muted-foreground">{formatGregorian(form.appliesFrom, locale)}</p>}
              {show('appliesFrom') && <FieldError>{t('form.errors.appliesFrom', { date: x.hijri(minDate, { year: false }) })}</FieldError>}
            </Field>
            <Field data-invalid={show('reason') ? true : undefined}>
              <FieldLabel htmlFor={`${uid}-reason`}>{t('form.reason')}</FieldLabel>
              <Select value={form.reason} onValueChange={set('reason')}>
                <SelectTrigger id={`${uid}-reason`} className="w-full" aria-invalid={show('reason') ? true : undefined} data-testid="rules-reason">
                  <SelectValue placeholder={t('form.reasonPlaceholder')} />
                </SelectTrigger>
                <SelectContent>
                  {CHANGE_REASONS.map((k) => (
                    <SelectItem key={k} value={k}>
                      {x.pick(CHANGE_REASON_TEXT[k])}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {show('reason') && <FieldError>{t('form.errors.reason')}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor={`${uid}-note`}>{t('form.note')}</FieldLabel>
              <Textarea id={`${uid}-note`} value={form.note} onChange={set('note')} placeholder={t('form.notePlaceholder')} className="min-h-20" />
            </Field>
            {show('unchanged') && <FieldError>{t('form.errors.unchanged')}</FieldError>}
            {info && (
              <Alert variant="info">
                <AlertDescription className="type-label-sm" data-testid="rules-impact">
                  {info}
                </AlertDescription>
              </Alert>
            )}
            {group === 'commissions' && <p className="type-caption text-muted-foreground">{tg('caption')}</p>}
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <Button variant="outline" onClick={close}>
              {t('form.cancel')}
            </Button>
            <Button onClick={review} data-tour="change-continue">{t('form.continue')}</Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      <AlertDialog open={open && step === 'confirm'} onOpenChange={(o) => !o && close()}>
        <AlertDialogContent size="confirm" data-testid="rules-confirm" onEscapeKeyDown={() => setStep('edit')}>
          <AlertDialogHeader>
            <AlertDialogTitle>{x.pick(title)}</AlertDialogTitle>
            <AlertDialogDescription>{t(`confirm.${group}`, { date, gregorian: x.gregorian(form.appliesFrom) })}</AlertDialogDescription>
            <Button variant="link" size="sm" asChild className="self-start px-0">
              <Link href={auditLogHref(group)}>{t('confirm.audit')}</Link>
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
