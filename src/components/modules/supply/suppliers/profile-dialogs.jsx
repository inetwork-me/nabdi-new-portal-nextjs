'use client'

// Supplier profile dialogs (WAVE6_MAP §9.4, toast 10.4; reactivate = gap).
//   SuspendSupplierDialog    9.4 Dialog 512 (Destructive): «توقف الخليج للمستلزمات؟» · «منتجاتهم تختفي من الكتالوج،
//                            والطلبات المفتوحة تكمل لين توصل.» · Select «السبب» (drawn value «رخصة المستودع انتهت» is the
//                            default) · Textarea «ملاحظة (اختياري)» (required for «سبب ثاني», the Reject pattern; brief
//                            §6d, review S3) · Info Alert (audit + SMS/email) · إلغاء · «أوقفه» → toast «أوقفنا …».
//   UnsuspendSupplierAlert   not drawn: AlertDialog 440 «ترجّع …؟» · «لا، ارجع» · «رجّعه» → toast (new copy).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { SUSPEND_REASONS, SUSPEND_REASON_TEXT, suspendSupplier, unsuspendSupplier } from '@/lib/domain/supply-suppliers'
import { notify } from '@/components/nabdi/notify'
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
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { ConfirmAlert } from './request-dialogs'
import { useOpenReset, useSupplyText } from './text'

const DRAWN_REASON = 'warehouseLicenceExpired'

export function SuspendSupplierDialog({ supplier, open, onOpenChange }) {
  const t = useTranslations('supply.suppliers.profile.suspend')
  const te = useTranslations('common.errors')
  const locale = useLocale()
  const x = useSupplyText()
  const id = React.useId()
  const [reason, setReason] = React.useState(DRAWN_REASON)
  const [note, setNote] = React.useState('')
  const [tried, setTried] = React.useState(false)
  useOpenReset(open, () => {
    setReason(DRAWN_REASON)
    setNote('')
    setTried(false)
  })
  if (!supplier) return null
  const short = x.short(supplier)
  const errors = { reason: !reason, note: reason === 'other' && !note.trim() }
  const confirm = () => {
    setTried(true)
    if (errors.reason || errors.note) return
    const res = suspendSupplier({ supplierId: supplier.id, reason, note: note.trim() })
    onOpenChange(false)
    if (!res) return notify.error(te('server'))
    notify.success(t('toast', { short }), { description: t('toastBody') })
  }
  const options = SUSPEND_REASONS.map((k) => ({ value: k, label: pick(SUSPEND_REASON_TEXT[k], locale) }))
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="supplier-suspend-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title', { short })}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Field data-invalid={(tried && errors.reason) || undefined}>
            <FieldLabel htmlFor={`${id}-reason`}>{t('reason')}</FieldLabel>
            <ResponsiveSelect id={`${id}-reason`} value={reason || undefined} onValueChange={setReason} options={options} placeholder={t('reasonPlaceholder')} title={t('reason')} invalid={tried && errors.reason} className="w-full" />
            {tried && errors.reason && <FieldError>{t('errors.reason')}</FieldError>}
          </Field>
          <Field data-invalid={(tried && errors.note) || undefined}>
            <FieldLabel htmlFor={`${id}-note`}>{reason === 'other' ? t('noteRequired') : t('note')}</FieldLabel>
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
          <Alert variant="info">
            <AlertDescription>{t('info')}</AlertDescription>
          </Alert>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button variant="destructive" onClick={confirm}>
            {t('confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

export function UnsuspendSupplierAlert({ supplier, open, onOpenChange }) {
  const t = useTranslations('supply.suppliers.profile.unsuspend')
  const te = useTranslations('common.errors')
  const x = useSupplyText()
  if (!supplier) return null
  const short = x.short(supplier)
  return (
    <ConfirmAlert
      open={open}
      onOpenChange={onOpenChange}
      testId="supplier-unsuspend-alert"
      title={t('title', { short })}
      description={t('description')}
      back={t('back')}
      confirm={t('confirm')}
      onConfirm={() => {
        if (!unsuspendSupplier({ supplierId: supplier.id })) return notify.error(te('server'))
        notify.success(t('toast', { short }), { description: t('toastBody') })
      }}
    />
  )
}
