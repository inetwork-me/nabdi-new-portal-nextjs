'use client'

// Supplier request dialogs (B overlays 1032:5397; WAVE6_MAP §9.1–§9.3). DS AlertDialog / Dialog only; footers in reading
// order [secondary, primary] (the DS footers put the primary rightmost in Arabic, last in English). Outline, never ghost.
//   ApproveSupplierAlert  9.1 AlertDialog 440: «تعتمد مؤسسة سنا للمستلزمات الطبية؟» + the rate in force, «لا، ارجع» · «اعتمده».
//   ReturnSupplierDialog  9.2 Dialog 512: Select «وش الناقص» (drawn: رخصة المستودع; other options new) + Textarea
//                         «ملاحظتك للمزوّد» (the drawn note prefilled when the uploaded licence is the one returned) · إلغاء · «رجّعه».
//   RejectSupplierDialog  9.3 (drawn as AlertDialog 440 Destructive with no field; §14.8 «نبلغهم بالسبب» → a reason Select
//                         + optional note are added, so it is a Dialog 512 / Bottom Sheet) · إلغاء · «ارفض» (Destructive).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { REJECT_REASONS, REJECT_REASON_TEXT, RETURN_MISSING, RETURN_MISSING_TEXT } from '@/lib/domain/supply-suppliers'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { useOpenReset } from './text'

/** Confirm alert (approve 9.1, block buying 9.5, unsuspend / unblock gaps). destructive: the Destructive tone (block). */
export function ConfirmAlert({ open, onOpenChange, title, description, back, confirm, onConfirm, destructive = false, testId }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="confirm" tone={destructive ? 'destructive' : 'default'} data-testid={testId} onEscapeKeyDown={() => onOpenChange(false)}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{back}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>{confirm}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/**
 * Return for changes 9.2. defaultMissing: the first open document (or the one picked from a row). drawnNote: prefill
 * when the returned document is the uploaded warehouse licence (the drawn case). onSubmit({ missing, note }).
 */
export function ReturnSupplierDialog({ open, onOpenChange, defaultMissing, prefillFor = [], onSubmit }) {
  const t = useTranslations('supply.suppliers.request.return')
  const locale = useLocale()
  const id = React.useId()
  const sample = React.useCallback((m) => (prefillFor.includes(m) ? t('drawnNote') : ''), [prefillFor, t])
  const [missing, setMissing] = React.useState(defaultMissing ?? '')
  const [note, setNote] = React.useState(() => sample(defaultMissing))
  const [tried, setTried] = React.useState(false)
  useOpenReset(open, () => {
    setMissing(defaultMissing ?? '')
    setNote(sample(defaultMissing))
    setTried(false)
  })
  const change = (m) => {
    if (!note.trim() || note === sample(missing)) setNote(sample(m))
    setMissing(m)
  }
  const errors = { missing: !missing, note: !note.trim() }
  const submit = () => {
    setTried(true)
    if (!errors.missing && !errors.note) onSubmit({ missing, note: note.trim() })
  }
  const options = RETURN_MISSING.map((k) => ({ value: k, label: pick(RETURN_MISSING_TEXT[k], locale) }))
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="supplier-return-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Field data-invalid={(tried && errors.missing) || undefined}>
            <FieldLabel htmlFor={`${id}-missing`}>{t('missing')}</FieldLabel>
            <ResponsiveSelect
              id={`${id}-missing`}
              value={missing || undefined}
              onValueChange={change}
              options={options}
              placeholder={t('missingPlaceholder')}
              title={t('missing')}
              invalid={tried && errors.missing}
              className="w-full"
            />
            {tried && errors.missing && <FieldError>{t('errors.missing')}</FieldError>}
          </Field>
          <Field data-invalid={(tried && errors.note) || undefined}>
            <FieldLabel htmlFor={`${id}-note`}>{t('note')}</FieldLabel>
            <Textarea
              id={`${id}-note`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('notePlaceholder')}
              aria-invalid={(tried && errors.note) || undefined}
              className="min-h-24"
            />
            {tried && errors.note && <FieldError>{t('errors.note')}</FieldError>}
          </Field>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button onClick={submit}>{t('submit')}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/** Reject 9.3 (+ reason). title: the drawn «ترفض طلب مؤسسة سنا؟» / "Reject Sana Medical Supplies?". onSubmit({ reason, note }). */
export function RejectSupplierDialog({ open, onOpenChange, title, onSubmit }) {
  const t = useTranslations('supply.suppliers.request.reject')
  const locale = useLocale()
  const id = React.useId()
  const [reason, setReason] = React.useState('')
  const [note, setNote] = React.useState('')
  const [tried, setTried] = React.useState(false)
  useOpenReset(open, () => {
    setReason('')
    setNote('')
    setTried(false)
  })
  const errors = { reason: !reason, note: reason === 'other' && !note.trim() }
  const submit = () => {
    setTried(true)
    if (!errors.reason && !errors.note) onSubmit({ reason, note: note.trim() })
  }
  const options = REJECT_REASONS.map((k) => ({ value: k, label: pick(REJECT_REASON_TEXT[k], locale) }))
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="supplier-reject-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Field data-invalid={(tried && errors.reason) || undefined}>
            <FieldLabel htmlFor={`${id}-reason`}>{t('reason')}</FieldLabel>
            <ResponsiveSelect
              id={`${id}-reason`}
              value={reason || undefined}
              onValueChange={setReason}
              options={options}
              placeholder={t('reasonPlaceholder')}
              title={t('reason')}
              invalid={tried && errors.reason}
              className="w-full"
            />
            {tried && errors.reason && <FieldError>{t('errors.reason')}</FieldError>}
          </Field>
          <Field data-invalid={(tried && errors.note) || undefined}>
            <FieldLabel htmlFor={`${id}-note`}>{t('note')}</FieldLabel>
            <Textarea
              id={`${id}-note`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('notePlaceholder')}
              aria-invalid={(tried && errors.note) || undefined}
              className="min-h-20"
            />
            {tried && errors.note && <FieldError>{t('errors.note')}</FieldError>}
          </Field>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button variant="destructive" onClick={submit}>
            {t('submit')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
