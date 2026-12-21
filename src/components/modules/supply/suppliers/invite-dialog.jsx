'use client'

// Invite supplier (B 1032:6544 / EN 1036:21298; WAVE6_MAP §9.10, toast 10.10). Dialog 512 (Bottom Sheet below md):
// «ادعُ مزوّد» · «نرسل له رابط التسجيل بالرسائل النصية والإيميل.» · Input «اسم المنشأة» · DS Phone input «الجوال» ·
// Input «الإيميل» · إلغاء · «أرسل الدعوة» (primary rightmost in AR, last in EN — the DS footer orders them).
// The example is the renamed fictional «شركة الإمداد الأولى للتوريد» / procurement@alimdad-supply.sa (lead decision 9),
// prefilled like the drawn frame. The link always goes by SMS AND email (never one channel), so all three fields are
// required; the error copy is new (not drawn). Send → inviteSupplier (role supplier.invite, log + audit) → toast.
// useSupplierInvite(): the page-top action spec + the dialog element, for the Supply shell (builder A) to place.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { inviteErrors, inviteSupplier } from '@/lib/domain/supply-suppliers'
import { notify } from '@/components/nabdi/notify'
import { PhoneInput } from '@/components/nabdi/phone-input'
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
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { useOpenReset } from './text'
import { useSupplyAccess } from '../shared/access'

const ERROR_KEY = { name: { required: 'name' }, mobile: { required: 'mobileRequired', invalid: 'mobileInvalid' }, email: { required: 'emailRequired', invalid: 'emailInvalid' } }

export function InviteSupplierDialog({ open, onOpenChange }) {
  const t = useTranslations('supply.suppliers.invite')
  const tErr = useTranslations('common.errors')
  const uid = React.useId()
  const drawn = React.useCallback(() => ({ ...t.raw('drawn') }), [t])
  const [form, setForm] = React.useState(drawn)
  const [tried, setTried] = React.useState(false)
  useOpenReset(open, () => {
    setForm(drawn())
    setTried(false)
  })
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }))
  const errors = inviteErrors(form)
  const show = (k) => (tried && errors[k] ? t(`errors.${ERROR_KEY[k][errors[k]]}`) : null)
  const send = () => {
    setTried(true)
    if (Object.keys(errors).length) return
    const res = inviteSupplier({ name: form.name, mobile: form.mobile, email: form.email })
    if (!res) return notify.error(tErr('forbidden'))
    notify.success(t('toast'), { description: t('toastBody') })
    onOpenChange(false)
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="invite-supplier-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Field data-invalid={Boolean(show('name')) || undefined}>
            <FieldLabel htmlFor={`${uid}-name`}>{t('name')}</FieldLabel>
            <Input id={`${uid}-name`} value={form.name} onChange={set('name')} autoComplete="organization" aria-invalid={Boolean(show('name')) || undefined} />
            {show('name') && <FieldError>{show('name')}</FieldError>}
          </Field>
          <Field data-invalid={Boolean(show('mobile')) || undefined}>
            <FieldLabel htmlFor={`${uid}-mobile`}>{t('mobile')}</FieldLabel>
            <PhoneInput id={`${uid}-mobile`} value={form.mobile} onChange={set('mobile')} aria-label={t('mobile')} aria-invalid={Boolean(show('mobile')) || undefined} />
            {show('mobile') && <FieldError>{show('mobile')}</FieldError>}
          </Field>
          <Field data-invalid={Boolean(show('email')) || undefined}>
            <FieldLabel htmlFor={`${uid}-email`}>{t('email')}</FieldLabel>
            <Input
              id={`${uid}-email`}
              dir="ltr"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={form.email}
              onChange={set('email')}
              aria-invalid={Boolean(show('email')) || undefined}
              className="text-start rtl:text-end"
            />
            {show('email') && <FieldError>{show('email')}</FieldError>}
          </Field>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button onClick={send} data-tour="dialog-confirm">{t('send')}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/**
 * For the Supply shell's page top (builder A): → { action, dialog }. action = the Primary «ادعُ مزوّد» spec for
 * <ActionsRow> (icon `send-2` at 1440 and on the round 768 button; disabled with the role tooltip for finance /
 * finance manager / auditor). dialog = the element to render once on the page.
 */
export function useSupplierInvite() {
  const t = useTranslations('supply.suppliers.invite')
  const access = useSupplyAccess()
  const [open, setOpen] = React.useState(false)
  const action = { label: t('action'), icon: 'send-2', compactIcon: 'send-2', onClick: () => setOpen(true), disabledReason: access.reason('supplier.invite') ?? undefined }
  return { action, open, setOpen, dialog: <InviteSupplierDialog open={open} onOpenChange={setOpen} /> }
}
