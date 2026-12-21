'use client'

// Commission & hold (A 36:11557 / EN 42:26931): Info alert at the top → Body row (equal heights, 240 / 240): Change log
// (736, start side; Outline sm «سجل التدقيق» → /settings/audit filtered to the charity) + «العمولة والحجز» (360, end
// side) with Outline sm «عدّل الإعدادات» (role charity.commission: finance manager + super; others see it disabled with
// the role tooltip).
// Edit charity settings (A 40:12820) → Confirm (A 40:12952) → toast 10.4 → changeSettings(): every changed setting gets
// a scheduled log row («مجدول»; Wasl: 75,000 from 1 Shaaban 1448 = 2027-01-09) while 50,000 stays in force until that
// date by the demo clock; the same write adds the audit entry (AU-20905 for the drawn values) and an alert.
// The shared SensitiveChange has no switch rows, so this dialog pair is composed here from the same DS parts (Dialog +
// Choice Row switches + Currency inputs + Hijri Date Field + Textarea + Info alert; AlertDialog with «شوف سجل التدقيق»).
import * as React from 'react'
import { useFlowFocusReturn } from '@/lib/focus-return'
import { auditTargetHref } from '@/lib/domain/audit-log'
import { useLocale, useTranslations } from 'next-intl'
import { arTo } from '@/lib/format'
import { DEMO_TODAY, formatGregorian, fromHijri } from '@/lib/dates'
import { formatAmount, sar } from '@/lib/money'
import { changeSettings, profileOf, settingsAt, settingsErrors, settingsLog } from '@/lib/domain/charities'
import { Link } from '@/i18n/navigation'
import { notify } from '@/components/nabdi/notify'
import { ChoiceRow } from '@/components/nabdi/choice-row'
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
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Separator } from '@/components/ui/separator'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { FLOW_CARD, FlowAction, FlowCardHead } from '@/components/portal/compositions/flow'
import { Ltr, useCharityAccess, useCharityText } from '../shared'
import { SettingsCard } from './parts'

/** The drawn sample change (A 40:12820): Wasl, limit 50,000 → 75,000 from 1 Shaaban 1448 (= 2027-01-09). */
const DRAWN = { charityId: 'CHR-0007', limit: '75,000', appliesFrom: fromHijri(1448, 8, 1) }

export function CommissionTab({ charity }) {
  const t = useTranslations('charities.profile.commission')
  const tc = useTranslations('charities')
  const access = useCharityAccess()
  const [editing, setEditing] = React.useState(false)
  const edit = (
    <FlowAction
      action={{
        label: tc('actions.editSettings'),
        icon: 'edit-2',
        variant: 'outline',
        size: 'sm',
        onClick: () => setEditing(true),
        disabledReason: access.reason('commission') ?? undefined,
        tour: 'charity-edit-settings',
      }}
    />
  )
  return (
    <>
      <Alert variant="info">
        <AlertDescription>{t('info')}</AlertDescription>
      </Alert>
      <div className="grid min-w-0 items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <ChangeLogCard charity={charity} />
        <SettingsCard charity={charity} action={edit} className="h-full" />
      </div>
      <EditSettings charity={charity} open={editing} onOpenChange={setEditing} />
    </>
  )
}

/* ------------------------------------------------------------------ change log */

function ChangeLogCard({ charity }) {
  const t = useTranslations('charities.profile.commission')
  const x = useCharityText()
  const rows = settingsLog(charity).map((h) => {
    let change
    let note = t('log.newCases')
    if (h.key === 'caseLimit') {
      change = t(h.to >= h.from ? 'log.limitUp' : 'log.limitDown', { to: x.money(h.to) })
      note = t('log.limitWas', { from: x.money(h.from) })
    } else if (h.key === 'hold') change = t(h.to ? 'log.holdOn' : 'log.holdOff')
    else change = t(h.to ? 'log.commissionOn' : 'log.commissionOff')
    return { key: h.id, change, note, by: x.pick(h.by?.name) || '—', from: x.hijri(h.appliesFrom), scheduled: h.scheduled }
  })
  return (
    <Card data-slot="settings-log" className={`${FLOW_CARD} h-full`}>
      <FlowCardHead
        title={t('log.title')}
        action={<FlowAction action={{ label: t('log.audit'), icon: 'clipboard-text', variant: 'outline', size: 'sm', href: auditTargetHref(charity.id, 'charities') }} />}
      />
      {rows.length ? (
        <div className="overflow-hidden rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('log.change')}</TableHead>
                <TableHead className="w-44 max-md:w-32">{t('log.by')}</TableHead>
                <TableHead className="w-44 max-md:w-32">{t('log.from')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.key} data-scheduled={r.scheduled || undefined}>
                  <TableCell className="whitespace-normal">
                    <div className="flex flex-col py-2">
                      <span className="flex flex-wrap items-center gap-2 type-label-sm text-foreground">
                        {r.change}
                        {r.scheduled && <Badge variant="info">{t('log.scheduled')}</Badge>}
                      </span>
                      <span className="type-caption text-muted-foreground">{r.note}</span>
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-normal type-body-sm">{r.by}</TableCell>
                  <TableCell className="whitespace-normal type-body-sm">{r.from}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <p className="type-body-sm text-muted-foreground">{t('log.empty')}</p>
      )}
    </Card>
  )
}

/* ------------------------------------------------------------------ Edit settings → Confirm */

/** "75,000" / "75000.5" → halalas (NaN when not a number). */
const parseRiyals = (v) => {
  const n = Number(String(v ?? '').replace(/[,\s]/g, ''))
  return String(v ?? '').trim() === '' || !Number.isFinite(n) ? NaN : sar(n)
}
const cleanAmount = (raw) => String(raw ?? '').replace(/[^\d.,]/g, '')

function EditSettings({ charity, open, onOpenChange }) {
  const t = useTranslations('charities.profile.edit')
  const ts = useTranslations('charities.settings')
  const tf = useTranslations('portal.flow.change')
  const tErr = useTranslations('common.errors')
  const locale = useLocale()
  const x = useCharityText()
  const uid = React.useId()
  const current = settingsAt(charity)
  const drawn = charity.id === DRAWN.charityId
  const initial = React.useCallback(
    () => ({
      commission: Boolean(current.commission),
      hold: Boolean(current.hold),
      limit: drawn ? DRAWN.limit : formatAmount(current.caseLimit, { decimals: 'auto' }),
      appliesFrom: drawn ? DRAWN.appliesFrom : '',
      reason: drawn ? t('drawnReason') : '',
    }),
    [current.commission, current.hold, current.caseLimit, drawn, t],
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
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const caseLimit = parseRiyals(form.limit)
  const args = { commission: form.commission, hold: form.hold, caseLimit, appliesFrom: form.appliesFrom, reason: form.reason }
  const problems = settingsErrors(charity, args)
  const show = (k) => tried && problems[k]
  const name = x.name(charity)
  const short = x.pick(profileOf(charity).shortName) || name
  const close = () => onOpenChange(false)

  // What changes, compared with the settings in force on the chosen date (same rule as the store action).
  const before = settingsAt(charity, form.appliesFrom && form.appliesFrom > DEMO_TODAY ? form.appliesFrom : DEMO_TODAY)
  const limitChanged = caseLimit > 0 && caseLimit !== before.caseLimit
  const parts = [
    limitChanged ? t('part.limit', { limit: x.money(caseLimit), from: x.money(before.caseLimit) }) : null,
    form.hold !== Boolean(before.hold) ? t(form.hold ? 'part.holdOn' : 'part.holdOff') : null,
    form.commission !== Boolean(before.commission) ? t(form.commission ? 'part.commissionOn' : 'part.commissionOff') : null,
  ].filter(Boolean)
  const date = form.appliesFrom ? x.hijri(form.appliesFrom) : '—'
  const limitOnly = limitChanged && parts.length === 1
  const body = limitOnly
    ? t('confirmLimit', { date, to: locale === 'ar' ? arTo(short) : short, limit: x.money(caseLimit), from: x.money(before.caseLimit) })
    : t('confirmBody', { date, name: short, changes: parts.join(locale === 'ar' ? '، ' : ', ') })

  const review = () => {
    setTried(true)
    if (!Object.keys(problems).length) setStep('confirm')
  }
  const confirm = () => {
    const res = changeSettings({ charityId: charity.id, ...args, reason: form.reason.trim() })
    close()
    if (!res) return notify.error(tErr('server'))
    const day = x.hijri(form.appliesFrom, { year: false })
    notify.success(t('toast', { name: short }), {
      description: limitChanged ? t('toastLimit', { limit: x.money(caseLimit), date: day }) : t('toastOther', { date: day }),
    })
  }

  return (
    <>
      <ResponsiveDialog open={open && step === 'edit'} onOpenChange={(o) => !o && close()}>
        <ResponsiveDialogContent size="default" data-testid="charity-settings-dialog">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              {name} · <Ltr>{charity.id}</Ltr>
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <ResponsiveDialogBody className="flex flex-col gap-4">
            <div className="flex flex-col gap-3">
              <ChoiceRow
                control="switch"
                id={`${uid}-commission`}
                label={t('commission')}
                description={form.commission ? t('commissionOnDesc') : t('commissionOffDesc')}
                checked={form.commission}
                onCheckedChange={(v) => set('commission')(v === true)}
                className="min-h-11"
              />
              <Separator />
              <ChoiceRow
                control="switch"
                id={`${uid}-hold`}
                label={ts('hold')}
                description={form.hold ? t('holdOnDesc') : t('holdOffDesc')}
                checked={form.hold}
                onCheckedChange={(v) => set('hold')(v === true)}
                className="min-h-11"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor={`${uid}-current`}>{t('currentLimit')}</FieldLabel>
                <CurrencyInput id={`${uid}-current`} value={formatAmount(current.caseLimit, { decimals: 'auto' })} disabled readOnly />
              </Field>
              <Field data-invalid={show('caseLimit') || undefined}>
                <FieldLabel htmlFor={`${uid}-limit`}>{t('newLimit')}</FieldLabel>
                <CurrencyInput id={`${uid}-limit`} value={form.limit} onChange={(e) => set('limit')(cleanAmount(e.target.value))} aria-invalid={show('caseLimit') || undefined} />
                {show('caseLimit') && <FieldError>{t('errors.limit')}</FieldError>}
              </Field>
            </div>
            <Field data-invalid={show('appliesFrom') || undefined}>
              <FieldLabel htmlFor={`${uid}-date`}>{tf('appliesFrom')}</FieldLabel>
              <DateField id={`${uid}-date`} value={form.appliesFrom} onChange={set('appliesFrom')} display="month" calendar="hijri" minDate={DEMO_TODAY} invalid={show('appliesFrom')} className="w-full" />
              {form.appliesFrom && <p className="type-caption text-muted-foreground">{[formatGregorian(form.appliesFrom, locale), t('scope')].join(' · ')}</p>}
              {show('appliesFrom') && <FieldError>{t('errors.date')}</FieldError>}
            </Field>
            <Field data-invalid={show('reason') || undefined}>
              <FieldLabel htmlFor={`${uid}-reason`}>{tf('reason')}</FieldLabel>
              <Textarea id={`${uid}-reason`} value={form.reason} onChange={set('reason')} placeholder={t('reasonPlaceholder')} aria-invalid={show('reason') || undefined} className="min-h-24" />
              {show('reason') && <FieldError>{t('errors.reason')}</FieldError>}
            </Field>
            {show('unchanged') && <FieldError>{t('errors.unchanged')}</FieldError>}
            <Alert variant="info">
              <AlertDescription className="type-label-sm">{t('info')}</AlertDescription>
            </Alert>
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <Button variant="outline" onClick={close}>
              {tf('cancel')}
            </Button>
            <Button onClick={review}>{tf('review')}</Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      <AlertDialog open={open && step === 'confirm'} onOpenChange={(o) => !o && close()}>
        <AlertDialogContent size="confirm" data-testid="charity-settings-confirm" onEscapeKeyDown={() => setStep('edit')}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('confirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{body}</AlertDialogDescription>
            <Button variant="link" size="sm" asChild className="self-start px-0">
              <Link href={auditTargetHref(charity.id, 'charities')}>{tf('auditLink')}</Link>
            </Button>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setStep('edit')}>
              {tf('back')}
            </Button>
            <AlertDialogAction onClick={confirm}>{tf('confirm')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
