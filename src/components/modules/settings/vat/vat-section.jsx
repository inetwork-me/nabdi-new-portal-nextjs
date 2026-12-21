'use client'

// Settings › VAT & invoices `/settings/vat` (AR A 47:6040 · EN 53:12969; Save invoices Alert 440 51:9935 / 53:20633 →
// toast 51:10552; WAVE9_MAP §2.5, §9.6, §10, §12.4, §14.6, §15, lead decision 3). Actions: Primary «احفظ التغييرات»
// tick-circle — disabled until something changed; invoice.edit = super (others disabled with «المشرف العام بس يغيّر
// إعدادات المنصة», controls read-only).
// Card «بيانات الضريبة»: «الاسم النظامي» · «السجل التجاري» / «الرقم الضريبي» · «نسبة الضريبة» (+ «تنطبق على العمولة
// ورسوم الدفع والتوصيل») — read-only (Disabled, caption «تتغيّر من السجل التجاري والزكاة بس»; Figma draws them Filled).
// Card «الفواتير»: «بداية رقم الفاتورة» Input (NB-INV- + up to 8) · «فاتورة العمولة» Select; Separator; Switch «أرسل
// الفاتورة للمزود»; Separator; Switch «الفوترة الإلكترونية (المرحلة الثانية)» — «مربوطة مع فاتورة · آخر إرسال اليوم 9:00
// ص». Card «آخر تغيير» + «شوف سجل التدقيق» (→ the entry): التغيير · بواسطة · يطبّق من.
// Save → Alert «تحفظ إعدادات الفواتير؟» + the diff sentence (a prefix change applies from the next Hijri month start,
// 1 Shaaban 1448 (9 Jan 2027), as pendingPrefix) + «شوف سجل التدقيق» → «احفظ» → write + audit → toast «انحفظت إعدادات
// الفواتير · من 1 شعبان 1448».
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { recordHref } from '@/lib/domain/record-href'
import { INVOICE_CYCLES, invoiceDiff, invoiceSentence, lastInvoiceChange, nextHijriMonthStart, prefixError, saveInvoiceSettings } from '@/lib/domain/settings-platform'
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
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { LoadingCard } from '@/components/modules/placeholder/placeholder-parts'
import { SettingsFrame } from '@/components/modules/settings/team'
import { useSettingsAccess, useSettingsText } from '../audit'
import { auditLogHref } from '@/lib/domain/audit-log'

const selSettings = (s) => s.data.invoiceSettings
const eOn = (st) => Boolean(st?.eInvoicing?.connected ?? st?.eInvoicing)
/** The form's starting values: the scheduled prefix when one is pending (the page shows what will apply). */
const formOf = (st) => ({ prefix: st?.pendingPrefix?.value ?? st?.prefix ?? '', invoiceCycle: st?.invoiceCycle ?? 'weekly', sendToProvider: Boolean(st?.sendToProvider), eInvoicing: eOn(st) })

export function VatSection({ section = 'vat', sections = [] } = {}) {
  const t = useTranslations('settings.platform.vat')
  const tl = useTranslations('settings.platform')
  const tp = useTranslations('pages.settings.actions')
  const hydrated = useHydrated()
  const access = useSettingsAccess()
  const x = useSettingsText()
  const rootRef = React.useRef(null)
  const stored = useStore(selSettings)
  const [edits, setEdits] = React.useState({})
  const [confirming, setConfirming] = React.useState(false)
  const form = React.useMemo(() => ({ ...formOf(stored), ...edits }), [stored, edits])
  const badPrefix = Boolean(prefixError(form.prefix))
  const diff = React.useMemo(() => (stored && !badPrefix ? invoiceDiff(stored, form) : []), [stored, form, badPrefix])
  const canEdit = access.allowed('invoice.edit')
  const set = (k) => (v) => setEdits((e) => ({ ...e, [k]: v?.target ? v.target.value : v }))

  const actions = {
    primary: { label: tp('saveChanges'), icon: 'tick-circle', onClick: () => setConfirming(true), disabled: !diff.length, disabledReason: access.reason('invoice.edit') },
  }
  const save = () => {
    const res = saveInvoiceSettings({ form })
    setConfirming(false)
    if (!res) return notify.error(tl('saveError'))
    setEdits({})
    const later = res.diff.some((d) => d.key === 'prefix')
    notify.success(t('save.toast'), { description: later ? t('save.from', { date: x.hijri(res.appliesFrom) }) : t('save.now') })
  }

  return (
    <SettingsFrame section={section} sections={sections} actions={actions}>
      <div ref={rootRef} tabIndex={-1} data-slot="vat-settings" data-dirty={diff.length > 0 || undefined} className="flex min-w-0 flex-col gap-6 outline-none max-lg:gap-4">
        {!hydrated || !stored ? (
          <LoadingCard />
        ) : (
          <>
            <DetailsCard st={stored} />
            <InvoicesCard st={stored} form={form} set={set} disabled={!canEdit} reason={access.reason('invoice.edit')} badPrefix={badPrefix} />
            <LastChangeCard />
          </>
        )}
      </div>
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent
          size="confirm"
          // Turning e-invoicing (phase 2, required by law) off is the risky change → Destructive confirm.
          tone={diff.some((d) => d.key === 'eInvoicing') && !form.eInvoicing ? 'destructive' : 'default'}
          data-testid="vat-save-confirm"
          onEscapeKeyDown={() => setConfirming(false)}
          onCloseAutoFocus={(e) => {
            if (!diff.length) {
              e.preventDefault()
              rootRef.current?.focus()
            }
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>{t('save.title')}</AlertDialogTitle>
            <AlertDialogDescription>{x.pick(invoiceSentence(diff))}</AlertDialogDescription>
            <Button variant="link" size="sm" asChild className="self-start px-0">
              <Link href={auditLogHref('invoice-settings')}>{tl('auditLink')}</Link>
            </Button>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setConfirming(false)}>
              {t('save.back')}
            </Button>
            <AlertDialogAction onClick={save}>{t('save.confirm')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SettingsFrame>
  )
}

/** A read-only field: DS Input, Disabled (CR / VAT number change only through the CR and ZATCA records). */
function ReadOnlyField({ id, label, value, ltr, describedBy }) {
  return (
    <Field data-disabled>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} value={value} readOnly disabled dir={ltr ? 'ltr' : undefined} className={ltr ? 'text-end tabular-nums rtl:text-end' : undefined} aria-describedby={describedBy} />
    </Field>
  )
}

function DetailsCard({ st }) {
  const t = useTranslations('settings.platform.vat')
  const x = useSettingsText()
  const uid = React.useId()
  const rate = `${Math.round((st.vatRate ?? 0) * 100)}%`
  return (
    <GroupCard title={t('detailsCard')} className="shadow-none" data-slot="vat-details">
      <div className="grid gap-4 sm:grid-cols-2">
        <ReadOnlyField id={`${uid}-legal`} label={t('legalName')} value={x.pick(st.legalName)} describedBy={`${uid}-ro`} />
        <ReadOnlyField id={`${uid}-cr`} label={t('cr')} value={st.cr} ltr describedBy={`${uid}-ro`} />
        <ReadOnlyField id={`${uid}-vat`} label={t('vatNumber')} value={st.vatNumber} ltr describedBy={`${uid}-ro`} />
        <Field data-disabled>
          <FieldLabel htmlFor={`${uid}-rate`}>{t('vatRate')}</FieldLabel>
          <Select value={rate} disabled>
            <SelectTrigger id={`${uid}-rate`} className="w-full" aria-describedby={`${uid}-rate-hint ${uid}-ro`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={rate}>{rate}</SelectItem>
            </SelectContent>
          </Select>
          <FieldDescription id={`${uid}-rate-hint`}>{t('vatRateHint')}</FieldDescription>
        </Field>
      </div>
      <p id={`${uid}-ro`} className="type-caption text-muted-foreground" data-slot="vat-read-only">
        {t('readOnly')}
      </p>
    </GroupCard>
  )
}

function InvoicesCard({ st, form, set, disabled, reason, badPrefix }) {
  const t = useTranslations('settings.platform.vat')
  const x = useSettingsText()
  const uid = React.useId()
  const pending = st.pendingPrefix
  const changedPrefix = !badPrefix && form.prefix.trim() !== (pending?.value ?? st.prefix)
  let hint = null
  if (changedPrefix && form.prefix.trim() !== st.prefix) hint = t('prefixNext', { date: x.hijri(nextHijriMonthStart()) })
  else if (pending && form.prefix.trim() === pending.value) hint = t('prefixPending', { date: x.hijri(pending.from), current: st.prefix })
  const eWhen = st.eInvoicing?.lastSentAt ? x.when(st.eInvoicing.lastSentAt) : ''
  return (
    <GroupCard title={t('invoicesCard')} className="shadow-none" data-slot="vat-invoices">
      {disabled && reason && <p className="type-caption text-muted-foreground">{reason}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field data-invalid={badPrefix ? true : undefined}>
          <FieldLabel htmlFor={`${uid}-prefix`}>{t('prefix')}</FieldLabel>
          <Input
            id={`${uid}-prefix`}
            data-tour="vat-prefix"
            value={form.prefix}
            onChange={set('prefix')}
            disabled={disabled}
            dir="ltr"
            autoComplete="off"
            spellCheck={false}
            className="rtl:text-end"
            aria-invalid={badPrefix ? true : undefined}
            aria-describedby={`${uid}-prefix-hint`}
          />
          {badPrefix ? <FieldError id={`${uid}-prefix-hint`}>{t('prefixError')}</FieldError> : hint && <FieldDescription id={`${uid}-prefix-hint`}>{hint}</FieldDescription>}
        </Field>
        <Field>
          <FieldLabel htmlFor={`${uid}-cycle`}>{t('cycle')}</FieldLabel>
          <Select value={form.invoiceCycle} onValueChange={set('invoiceCycle')} disabled={disabled}>
            <SelectTrigger id={`${uid}-cycle`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {INVOICE_CYCLES.map((c) => (
                <SelectItem key={c.key} value={c.key}>
                  {x.pick(c.label)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Separator />
      <ChoiceRow control="switch" label={t('sendToProvider')} description={t('sendToProviderHint')} checked={form.sendToProvider} onCheckedChange={(v) => set('sendToProvider')(Boolean(v))} disabled={disabled} />
      <Separator />
      <ChoiceRow
        control="switch"
        label={t('eInvoicing')}
        description={form.eInvoicing ? t('eInvoicingOn', { when: x.locale === 'en' ? eWhen.replace(/^Today/, 'today') : eWhen }) : t('eInvoicingOff')}
        checked={form.eInvoicing}
        onCheckedChange={(v) => set('eInvoicing')(Boolean(v))}
        disabled={disabled}
      />
    </GroupCard>
  )
}

function LastChangeCard() {
  const t = useTranslations('settings.platform.vat')
  const tl = useTranslations('settings.platform')
  const x = useSettingsText()
  const entry = useStore(lastInvoiceChange)
  const rows = entry
    ? [
        { key: 'change', label: t('change'), value: x.pick(entry.change) },
        { key: 'by', label: t('by'), value: x.pick(entry.by?.name) },
        { key: 'from', label: t('appliesFrom'), value: x.hijri(entry.appliesFrom) },
      ]
    : []
  const link = (
    <Button variant="link" size="sm" asChild className="px-0 max-lg:h-11">
      <Link href={entry ? recordHref('audit', entry) : auditLogHref('invoice-settings')}>{tl('auditLink')}</Link>
    </Button>
  )
  return <InfoCard title={t('lastChange')} action={link} rows={rows} className="h-auto" data-slot="vat-last-change" />
}
