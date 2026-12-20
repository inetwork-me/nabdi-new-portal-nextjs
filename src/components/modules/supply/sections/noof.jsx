'use client'

// Noof for Supply `/supply/noof` (B AR 1027:3632 · EN 1036:13403; WAVE6_MAP §2.8, §12.8, §14.11, §15 Noof, §17 #8).
// Actions: Primary «احفظ» with no icon at 1440 (round `tick-circle` below 1024); no Export. Enabled once something
// changed; role supply.noof (others see it disabled with the role tooltip, and the form read-only). Save → write()
// data.supplyNoof + audit entry → toast 10.9 «حفظنا إعدادات نوف · تبدأ من فحص بكرة الصبح» (the start follows the check
// frequency). No confirm (Figma saves directly; the audit entry carries before / after).
// Row (equal height): «مساعد المخزون» (4 Switch Choice Rows with separators; the 4th «نوف ترسل الطلب بدون موافقة» is
// off and locked for every facility: a disabled Switch with a tooltip, never editable by any role) · «حدود نوف»
// (currency input + help, check frequency Select, language Select). Then the full-width Info alert.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { NOOF_FREQUENCIES, NOOF_LANGUAGES, noofChanges, noofValues, saveSupplyNoof, supplyNoofErrors } from '@/lib/domain/supply-sections'
import { notify } from '@/components/nabdi/notify'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { CurrencyInput } from '@/components/nabdi/currency-input'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { FlowCardHead, SeparatedList } from '@/components/portal/compositions/flow'
import { SupplyActions, SupplyLoading, useSupplyAccess } from '../shared'

const selNoof = (s) => s.data.supplyNoof ?? null

/** Halalas → the input string («5000»), and back (NaN when empty / junk). */
const toInput = (h) => (h == null ? '' : String(Number((h / 100).toFixed(2))))
const toHalalas = (s) => {
  const v = String(s ?? '').replace(/[^\d.]/g, '')
  return v === '' ? NaN : Math.round(Number(v) * 100)
}

export function NoofSection() {
  const t = useTranslations('supply.sections.noof')
  const ts = useTranslations('supply')
  const access = useSupplyAccess()
  const hydrated = useHydrated()
  const noof = useStore(selNoof)
  const uid = React.useId()
  const blocked = access.reason('supply.noof')

  const fromStore = React.useCallback(() => {
    const v = noofValues(noof)
    return { ...v, suggestionLimit: toInput(v.suggestionLimit) }
  }, [noof])
  const [form, setForm] = React.useState(fromStore)
  const [tried, setTried] = React.useState(false)
  // Re-sync with the store once it hydrates (and after a save).
  const [seen, setSeen] = React.useState(noof)
  if (seen !== noof) {
    setSeen(noof)
    setForm(fromStore())
    setTried(false)
  }

  const values = { ...form, suggestionLimit: toHalalas(form.suggestionLimit) }
  const errors = supplyNoofErrors(values)
  const dirty = noofChanges(noof, values).length > 0
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))

  const save = () => {
    setTried(true)
    if (Object.keys(errors).length) return
    const res = saveSupplyNoof(values)
    if (!res) return notify.error(t('toast.error'))
    notify.success(t('toast.title'), { description: t(`toast.${res.startsKey}`) })
  }

  const actions = {
    primary: { label: ts('actions.save'), compactIcon: 'tick-circle', onClick: save, disabled: !dirty, disabledReason: blocked ?? undefined },
  }

  const switches = [
    { key: 'refillSuggestions', desc: t('assistant.refill.desc') },
    { key: 'expiryWarning', desc: t('assistant.expiry.desc', { days: noof?.expiryWarning?.days ?? 90 }) },
    { key: 'priceCompare', desc: t('assistant.compare.desc', { n: noof?.priceCompare?.offers ?? 3 }) },
  ]
  const TITLE = { refillSuggestions: 'refill', expiryWarning: 'expiry', priceCompare: 'compare' }
  const showLimit = tried && errors.suggestionLimit

  return (
    <>
      <SupplyActions actions={actions} />
      {!hydrated ? (
        <SupplyLoading stats={0} />
      ) : (
        <>
          <div className="grid items-stretch gap-6 lg:grid-cols-2">
            <Card data-slot="supply-noof-assistant" className="h-full gap-2 shadow-none">
              <FlowCardHead title={t('assistant.title')} />
              <div className="flex flex-col">
                <SeparatedList>
                  {switches.map((s) => (
                    <ChoiceRow
                      key={s.key}
                      control="switch"
                      data-setting={s.key}
                      label={t(`assistant.${TITLE[s.key]}.title`)}
                      description={s.desc}
                      checked={form[s.key]}
                      onCheckedChange={(on) => set(s.key)(on === true)}
                      disabled={Boolean(blocked)}
                      className="py-3"
                    />
                  ))}
                  <LockedRow key="autoSend" />
                </SeparatedList>
              </div>
            </Card>
            <Card data-slot="supply-noof-limits" className="h-full gap-4 shadow-none">
              <FlowCardHead title={t('limits.title')} />
              <Field data-invalid={showLimit ? true : undefined}>
                <FieldLabel htmlFor={`${uid}-limit`}>{t('limits.limit')}</FieldLabel>
                <CurrencyInput
                  id={`${uid}-limit`}
                  value={form.suggestionLimit}
                  onChange={set('suggestionLimit')}
                  disabled={Boolean(blocked)}
                  aria-invalid={showLimit ? true : undefined}
                  aria-describedby={`${uid}-limit-help`}
                />
                <FieldDescription id={`${uid}-limit-help`} className="type-caption">
                  {t('limits.limitHelp')}
                </FieldDescription>
                {showLimit && <FieldError>{t('limits.errors.limit')}</FieldError>}
              </Field>
              <Field>
                <FieldLabel htmlFor={`${uid}-freq`}>{t('limits.frequency')}</FieldLabel>
                <Select value={form.frequency} onValueChange={set('frequency')} disabled={Boolean(blocked)}>
                  <SelectTrigger id={`${uid}-freq`} className="w-full max-lg:h-11" data-testid="supply-noof-frequency">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {NOOF_FREQUENCIES.map((k) => (
                      <SelectItem key={k} value={k}>
                        {t(`limits.frequencies.${k}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor={`${uid}-lang`}>{t('limits.language')}</FieldLabel>
                <Select value={form.language} onValueChange={set('language')} disabled={Boolean(blocked)}>
                  <SelectTrigger id={`${uid}-lang`} className="w-full max-lg:h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {NOOF_LANGUAGES.map((k) => (
                      <SelectItem key={k} value={k}>
                        {t(`limits.languages.${k}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </Card>
          </div>
          <Alert variant="info">
            <AlertDescription>{t('alert')}</AlertDescription>
          </Alert>
        </>
      )}
    </>
  )
}

/**
 * «نوف ترسل الطلب بدون موافقة»: off and locked for every facility (no role can switch it on). The Choice Row layout
 * with a disabled Switch; the tooltip sits on a focusable wrapper (a disabled Switch gets no pointer or focus events).
 */
function LockedRow() {
  const t = useTranslations('supply.sections.noof.assistant.autoSend')
  const id = React.useId()
  return (
    <div data-slot="choice-row" data-setting="autoSend" data-disabled className="flex min-h-[42px] w-full items-start gap-3 py-3">
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <label htmlFor={id} className="cursor-not-allowed type-label-sm text-foreground opacity-50">
          {t('title')}
        </label>
        <span id={`${id}-desc`} className="type-body-sm text-muted-foreground opacity-50">
          {t('desc')}
        </span>
      </span>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            tabIndex={0}
            role="group"
            aria-label={`${t('title')}. ${t('locked')}`}
            data-disabled-reason={t('locked')}
            data-testid="supply-noof-autosend"
            className="flex h-(--lh-label-sm) items-center rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 max-md:min-h-11"
          >
            <Switch id={id} checked={false} disabled aria-describedby={`${id}-desc`} tabIndex={-1} />
          </span>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-64">
          {t('locked')}
        </TooltipContent>
      </Tooltip>
    </div>
  )
}
