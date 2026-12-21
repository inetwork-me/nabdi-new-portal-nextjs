'use client'

// Review off-Nabdi report (B 1022:7388 → toast 11.9). Fahad's (FU-30377) is drawn word for word; Munira's (FU-30361) and
// Salman's (FU-30352) are filled from their records with the same parts: Default Alert with the reply to Noof, «القرار»
// Radio rows (charge · contact the patient · dismiss), note Textarea, footer Outline «إلغاء» + Primary «احفظ القرار».
// Charge needs a known provider and session amount; otherwise its row is disabled with the reason. When charge is
// picked a caption spells out commission + VAT and the settlement it comes off (new copy).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { profileOf } from '@/lib/domain/users'
import { chargeOf, decideReport, isChargeable, nextSettlementId, providerNames, reportDecision } from '@/lib/domain/finance-rules'
import { useStore } from '@/lib/store/use-store'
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
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { RadioGroup } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { useRulesText } from './text'

const DRAWN_ID = 'FU-30377'

/** The patient behind a report and their sex (gendered Arabic). */
export function useReportPerson(f) {
  const user = useStore((s) => (f?.userId ? ((s.data.users ?? []).find((u) => u.id === f.userId) ?? null) : null))
  return { user, sex: profileOf(user).sex === 'female' ? 'female' : 'male' }
}

/** Why charge isn't possible → 'noProvider' | 'noAmount' | null. */
export const chargeBlock = (f) => (isChargeable(f) ? null : f?.providerId ? 'noAmount' : 'noProvider')

export function ReviewReportDialog({ report, open, onOpenChange }) {
  const t = useTranslations('finance.rules.review')
  const tt = useTranslations('finance.rules.toastReport')
  const x = useRulesText()
  const uid = React.useId()
  const state = useStore()
  const { user, sex } = useReportPerson(report)
  const block = chargeBlock(report)
  const initial = React.useCallback(() => {
    const prev = reportDecision(report)
    return {
      decision: prev?.decision ?? (block ? 'contactPatient' : 'charge'),
      note: prev?.note ?? (report?.id === DRAWN_ID ? t('drawnNote') : ''),
    }
  }, [report, block, t])
  const [form, setForm] = React.useState(initial)
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setForm(initial())
  }
  if (!report) return null

  const names = providerNames(report.providerName)
  const name = x.pick(user?.name) || report.userId
  const money = chargeOf(report)
  const settlement = nextSettlementId(state, report)
  const day = (iso) => x.hijri(iso, { year: false })
  const close = () => onOpenChange(false)

  const save = () => {
    const res = decideReport({ reportId: report.id, decision: form.decision, note: form.note })
    close()
    if (!res) return notify.error(t('error'))
    const first = String(name).split(' ')[0]
    const description =
      form.decision === 'charge'
        ? tt('charge', { amount: x.money(money.amount), provider: x.pick(names.core) })
        : form.decision === 'contactPatient'
          ? tt('contactPatient', { name: first })
          : tt('dismiss')
    notify.success(tt('title'), { description })
  }

  const hint =
    block === null
      ? report.offNabdi?.firstBookingOn
        ? t('chargeHint_sameProviderOutside', { date: day(report.offNabdi.firstBookingOn) })
        : null
      : t(`chargeHint_${block}`, { sex })

  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !o && close()}>
      <ResponsiveDialogContent size="default" data-testid="report-review-dialog" data-report={report.id}>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description', { name, provider: names ? x.pick(report.providerName) : t('noProvider') })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Alert>
            <AlertDescription className="text-foreground">{t('reply', { sex, reply: x.pick(report.reply), date: day(report.sentAt) })}</AlertDescription>
          </Alert>
          <FieldSet>
            <FieldLegend variant="label">{t('decision')}</FieldLegend>
            <RadioGroup value={form.decision} onValueChange={(v) => setForm((f) => ({ ...f, decision: v }))} className="gap-3">
              <ChoiceRow
                control="radio"
                value="charge"
                id={`${uid}-charge`}
                disabled={Boolean(block)}
                label={block ? t('chargeUnknown') : t('charge', { amount: x.money(money.amount) })}
                description={hint}
                className="min-h-11"
              />
              <ChoiceRow control="radio" value="contactPatient" id={`${uid}-contact`} label={t('contactPatient')} className="min-h-11" />
              <ChoiceRow control="radio" value="dismiss" id={`${uid}-dismiss`} label={t('dismiss')} className="min-h-11" />
            </RadioGroup>
            {form.decision === 'charge' && !block && (
              <p className="type-caption text-muted-foreground" data-testid="report-charge-total">
                {t('chargeTotal', { amount: x.money(money.amount), vat: x.money(money.vat), total: x.money(money.total), settlement })}
              </p>
            )}
          </FieldSet>
          <Field>
            <FieldLabel htmlFor={`${uid}-note`}>{t('note')}</FieldLabel>
            <Textarea
              id={`${uid}-note`}
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              placeholder={t('notePlaceholder')}
              className="min-h-20"
            />
          </Field>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button variant="outline" onClick={close}>
            {t('cancel')}
          </Button>
          <Button onClick={save} data-tour="dialog-confirm">{t('save')}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
