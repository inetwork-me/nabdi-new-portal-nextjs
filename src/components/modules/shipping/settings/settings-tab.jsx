'use client'

// Shipping › Settings `?tab=settings` (AR C 1017:2085 · EN 1023:5975; Save 1019:3805 / 1023:9066 → toast 1019:4005;
// WAVE8_MAP §2.4, §9.6, §12.3, §14.3, §15). Actions: Primary «احفظ الإعدادات» tick-circle — disabled until something
// changed; role shipping.settings (others: disabled with the tooltip, controls read-only).
// Main 736: «آخر وقت للطلب» (Select cut-off 12:00 م…4:00 م half hours + hint «بعده ينتقل الطلب لليوم الثاني» · Select
// delivery days) · «البوليصة» (2 Switch Choice Rows + Separator) · «اختيار شركة الشحن» (3 Radio Choice Rows). Side 360:
// «الربط مع OTO» (integrations row oto) · «آخر تغيير» (the newest settings audit entry, stretched; «شوف سجل التدقيق»).
// Save → Alert 440 «تحفظ إعدادات الشحن؟» with the sentence from the diff («آخر وقت لنفس اليوم يصير 2:00 م. يطبّق على
// الطلبات من بكرة 9 رجب…») → «احفظ» → write + audit → toast «انحفظت الإعدادات · تطبّق من بكرة». One column below 1024.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { recordHref } from '@/lib/domain/record-href'
import {
  CARRIER_RULES,
  CUTOFF_OPTIONS,
  DELIVERY_DAYS,
  SETTINGS_KEYS,
  clockLabel,
  lastSettingsChange,
  otoIntegration,
  saveShippingSettings,
  settingsAppliesFrom,
  settingsDiff,
  settingsSentence,
} from '@/lib/domain/shipping'
import { notify } from '@/components/nabdi/notify'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { InfoCard } from '@/components/portal/compositions/flow'
import { GroupCard } from '@/components/portal/compositions/shared/form-group'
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
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { RadioGroup } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { ShipError, ShipLoading, useShipAccess, useShipText } from '../shared'
import { ShippingTabsRow } from '../shell/tabs-row'
import { auditLogHref } from '@/lib/domain/audit-log'

const RULE_HINT = { cheapest: 'cheapestHint', fastest: 'fastestHint', fixed: 'fixedHint' }

export function SettingsTab({ forced } = {}) {
  const t = useTranslations('shipping.list.settings')
  const ts = useTranslations('shipping.list.save')
  const tp = useTranslations('pages.shipping.actions')
  const router = useRouter()
  const hydrated = useHydrated()
  const access = useShipAccess()
  const x = useShipText()
  const rootRef = React.useRef(null)
  const stored = useStore((s) => s.data.shippingSettings)
  const [edits, setEdits] = React.useState({})
  const [confirming, setConfirming] = React.useState(false)
  const form = React.useMemo(() => ({ ...(stored ?? {}), ...edits }), [stored, edits])
  const diff = React.useMemo(() => settingsDiff(stored, Object.fromEntries(SETTINGS_KEYS.map((k) => [k, form[k]]))), [stored, form])
  const canEdit = access.allowed('shipping.settings')
  const set = (k) => (v) => setEdits((e) => ({ ...e, [k]: v }))

  const actions = {
    primary: {
      label: tp('saveSettings'),
      icon: 'tick-circle',
      onClick: () => setConfirming(true),
      disabled: !diff.length,
      disabledReason: access.reason('shipping.settings') ?? undefined,
    },
  }
  const save = () => {
    const res = saveShippingSettings({ next: Object.fromEntries(SETTINGS_KEYS.map((k) => [k, form[k]])) })
    setConfirming(false)
    if (!res) return notify.error(ts('error'))
    setEdits({})
    notify.success(ts('toast'), { description: ts('toastBody') })
  }

  let body
  if (forced === 'loading' || !hydrated || !stored) body = <ShipLoading />
  else if (forced === 'error') body = <ShipError onRetry={() => router.replace('/shipping?tab=settings')} />
  else
    body = (
      <div className="grid min-w-0 items-stretch gap-6 max-lg:gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
          {!canEdit && <p className="type-caption text-muted-foreground">{t('readOnly')}</p>}
          <SettingsForm form={form} set={set} disabled={!canEdit} />
        </div>
        <div className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
          <OtoCard />
          <LastChangeCard />
        </div>
      </div>
    )

  return (
    <div ref={rootRef} tabIndex={-1} data-slot="shipping-settings" data-dirty={diff.length > 0 || undefined} className="flex min-w-0 flex-col gap-6 outline-none max-lg:gap-4">
      <ShippingTabsRow tab="settings" actions={actions} />
      {body}
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent
          size="confirm"
          data-testid="shipping-settings-confirm"
          onEscapeKeyDown={() => setConfirming(false)}
          // After a save the Save button turns disabled: don't hand focus back to it.
          onCloseAutoFocus={(e) => {
            if (!diff.length) {
              e.preventDefault()
              rootRef.current?.focus()
            }
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>{ts('title')}</AlertDialogTitle>
            <AlertDialogDescription>{ts('body', { change: x.pick(settingsSentence(diff)), date: x.day(settingsAppliesFrom()) })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setConfirming(false)}>
              {ts('back')}
            </Button>
            <AlertDialogAction onClick={save}>{ts('confirm')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function SettingsForm({ form, set, disabled }) {
  const t = useTranslations('shipping.list.settings')
  const tr = useTranslations('shipping')
  const x = useShipText()
  const uid = React.useId()
  return (
    <>
      <GroupCard title={t('cutoffCard')} className="shadow-none" data-tour="shipping-cutoff">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor={`${uid}-cutoff`}>{t('cutoff')}</FieldLabel>
            <Select value={form.sameDayCutoff} onValueChange={set('sameDayCutoff')} disabled={disabled}>
              <SelectTrigger id={`${uid}-cutoff`} className="w-full" aria-describedby={`${uid}-cutoff-hint`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CUTOFF_OPTIONS.map((c) => (
                  <SelectItem key={c} value={c}>
                    {x.pick(clockLabel(c))}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldDescription id={`${uid}-cutoff-hint`}>{t('cutoffHint')}</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor={`${uid}-days`}>{t('days')}</FieldLabel>
            <Select value={form.deliveryDays} onValueChange={set('deliveryDays')} disabled={disabled}>
              <SelectTrigger id={`${uid}-days`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DELIVERY_DAYS.map((d) => (
                  <SelectItem key={d} value={d}>
                    {tr(`deliveryDays.${d}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
      </GroupCard>
      <GroupCard title={t('waybillCard')} className="shadow-none">
        <ChoiceRow control="switch" label={t('autoWaybill')} description={t('autoWaybillHint')} checked={Boolean(form.autoWaybill)} onCheckedChange={set('autoWaybill')} disabled={disabled} />
        <Separator />
        <ChoiceRow control="switch" label={t('trackingLink')} description={t('trackingLinkHint')} checked={Boolean(form.trackingLink)} onCheckedChange={set('trackingLink')} disabled={disabled} />
      </GroupCard>
      <GroupCard title={t('carrierCard')} titleId={`${uid}-carrier`} className="shadow-none">
        <RadioGroup value={form.carrierRule} onValueChange={set('carrierRule')} disabled={disabled} aria-labelledby={`${uid}-carrier`} className="gap-4">
          {CARRIER_RULES.map((r) => (
            <ChoiceRow key={r} control="radio" value={r} label={tr(`carrierRule.${r}`)} description={t(RULE_HINT[r])} disabled={disabled} />
          ))}
        </RadioGroup>
      </GroupCard>
    </>
  )
}

function OtoCard() {
  const t = useTranslations('shipping.list.settings')
  const x = useShipText()
  const oto = useStore(otoIntegration)
  const st = useStore((s) => s.data.shippingSettings)
  const rows = [
    { key: 'status', label: t('status'), value: oto?.status === 'connected' ? t('connected') : t('disconnected') },
    { key: 'carriers', label: t('carriers'), value: t('carriersValue', { num: x.num(st?.carriers) }) },
    { key: 'sync', label: t('lastSync'), value: oto?.lastEventAt ? x.when(oto.lastEventAt).replace(/^(\S+) /, '$1 · ') : '—' },
    { key: 'account', label: t('account'), value: st?.account ?? '—', ltr: true },
  ]
  return <InfoCard title={t('otoCard')} rows={rows} className="h-auto" data-slot="shipping-oto" />
}

function LastChangeCard() {
  const t = useTranslations('shipping.list.settings')
  const ta = useTranslations('shipping.actions')
  const x = useShipText()
  const entry = useStore(lastSettingsChange)
  const rows = entry
    ? [
        { key: 'change', label: t('change'), value: x.pick(entry.change) },
        { key: 'by', label: t('by'), value: x.pick(entry.by?.name) },
        { key: 'from', label: t('appliesFrom'), value: x.hijri(entry.appliesFrom) },
      ]
    : []
  const link = (
    <Button variant="link" size="sm" asChild className="px-0 max-lg:h-11">
      <Link href={entry ? recordHref('audit', entry) : auditLogHref('shipping-settings')}>{ta('viewAudit')}</Link>
    </Button>
  )
  return <InfoCard title={t('lastChangeCard')} action={link} rows={rows} className="h-auto flex-1" data-slot="shipping-last-change" />
}
