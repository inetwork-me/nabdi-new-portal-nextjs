'use client'

// Charity request dialogs (WAVE3_MAP §9; file A page 2:4, section 40:12219). DS Dialog / Alert Dialog only; footers in
// reading order [secondary, primary] (primary rightmost in Arabic, last in English — the DS footers order them).
//   ApproveAlert    Approve charity 40:12622 (AlertDialog 440): title, body = lead + the settings sentence (follows the
//                   switches; the drawn one is commission off · hold on), رجوع · «اعتمد الجمعية».
//   RejectDialog    Reject request 40:12704 (Dialog 512, destructive): reason Select + note Textarea + the channels hint
//                   (channels in copy only, as drawn), رجوع · «ارفض الطلب» (Destructive).
//   DocumentViewer  «شوف» (gap: not drawn for charities): the Providers viewer pattern (24:11925), view only — preview,
//                   info rows, one Outline «سكّر». No verify / return for charity documents (not drawn).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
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
import { InfoRows } from '@/components/portal/compositions/flow/info-rows'
import { REJECT_REASONS, REJECT_REASON_KEYS } from '@/lib/domain/charity-requests'

/** Reset a dialog's form each time it opens (same pattern as the provider request dialogs). */
function useOnOpen(open, reset) {
  const [was, setWas] = React.useState(open)
  if (open !== was) {
    setWas(open)
    if (open) reset()
  }
}

/** Approve charity 40:12622. */
export function ApproveAlert({ open, onOpenChange, title, description, back, confirm, onConfirm }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="confirm" data-slot="request-approve-alert" onEscapeKeyDown={() => onOpenChange(false)}>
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
 * Reject request 40:12704. charityName: the short name («جمعية بلسم» / "Balsam"). The drawn sample note follows the
 * drawn reason (licence expired) while the admin hasn't written their own. onSubmit({ reason, note }).
 */
export function RejectDialog({ open, onOpenChange, charityName, onSubmit }) {
  const t = useTranslations('charities.request.reject')
  const locale = useLocale()
  const id = React.useId()
  const [reason, setReason] = React.useState('')
  const [note, setNote] = React.useState('')
  const [tried, setTried] = React.useState(false)
  const sample = (r) => (r === 'licenceExpired' ? t('sampleNote') : '')
  useOnOpen(open, () => {
    setReason('')
    setNote('')
    setTried(false)
  })
  const changeReason = (r) => {
    if (!note.trim() || note === sample(reason)) setNote(sample(r))
    setReason(r)
  }
  const missing = { reason: !reason, note: !note.trim() }
  const submit = () => {
    setTried(true)
    if (!missing.reason && !missing.note) onSubmit({ reason, note: note.trim() })
  }
  const options = REJECT_REASON_KEYS.map((r) => ({ value: r, label: pick(REJECT_REASONS[r], locale) }))
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent data-slot="request-reject-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title', { charity: charityName })}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <Field data-invalid={(tried && missing.reason) || undefined}>
            <FieldLabel htmlFor={`${id}-reason`}>{t('reason')}</FieldLabel>
            <ResponsiveSelect
              id={`${id}-reason`}
              value={reason || undefined}
              onValueChange={changeReason}
              options={options}
              placeholder={t('reasonPlaceholder')}
              title={t('reason')}
              invalid={tried && missing.reason}
              className="w-full"
            />
            {tried && missing.reason && <FieldError>{t('errorReason')}</FieldError>}
          </Field>
          <Field data-invalid={(tried && missing.note) || undefined}>
            <FieldLabel htmlFor={`${id}-note`}>{t('note')}</FieldLabel>
            <Textarea
              id={`${id}-note`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('notePlaceholder')}
              rows={4}
              aria-invalid={(tried && missing.note) || undefined}
            />
            {tried && missing.note ? <FieldError>{t('errorNote')}</FieldError> : <FieldDescription>{t('hint')}</FieldDescription>}
          </Field>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('back')}</Button>
          </ResponsiveDialogClose>
          <Button variant="destructive" onClick={submit}>
            {t('submit')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/** Read-only document view. rows: [{ key, label, value, ltr }]. */
export function DocumentViewer({ open, onOpenChange, title, description, rows }) {
  const tv = useTranslations('portal.flow.viewer')
  const t = useTranslations('charities.request.viewer')
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="lg" data-slot="request-document-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
          {description && <ResponsiveDialogDescription>{description}</ResponsiveDialogDescription>}
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <div data-slot="document-preview" className="flex h-75 flex-col items-center justify-center gap-2 rounded-lg bg-muted text-muted-foreground max-md:h-56">
            <Icon name="document-text" size={40} aria-hidden="true" />
            <span className="type-body-sm">{tv('preview', { page: 1, pages: 1 })}</span>
          </div>
          <InfoRows rows={rows} />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('close')}</Button>
          </ResponsiveDialogClose>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
