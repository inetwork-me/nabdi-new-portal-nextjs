'use client'

// Contact support — Dialog 512 (A 51:10249 / EN 53:20763; WAVE9_MAP §9.9, §10 «support», §15). «الموضوع» Select (5
// subjects, drawn «مشكلة في الربط»), «اكتب المشكلة» Textarea, «وين نرد عليك» Choice Row checkboxes ✓ «واتساب» · ✓
// «الإيميل» (an admin, not a patient: no app channel). Footer Outline «إلغاء» · Primary «أرسل» → NB-S-0412 → toast
// «وصلت رسالتك · NB-S-0412 · نرد خلال ساعة» (no audit). Bottom Sheet below md; Escape closes.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { SUPPORT_CHANNELS, SUPPORT_SUBJECTS, contactSupport, supportErrors } from '@/lib/domain/help'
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
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

const RLM = '‏'
const EMPTY = { subject: '', text: '', channels: ['whatsapp', 'email'] }

export function ContactSupportDialog({ open, onOpenChange }) {
  const t = useTranslations('help.contact')
  const locale = useLocale()
  const uid = React.useId()
  const [form, setForm] = React.useState(EMPTY)
  const [tried, setTried] = React.useState(false)
  const [wasOpen, setWasOpen] = React.useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setForm(EMPTY)
      setTried(false)
    }
  }
  const errors = supportErrors(form)
  const show = (k) => tried && errors[k]
  const toggle = (c, on) =>
    setForm((f) => ({
      ...f,
      channels: on ? [...new Set([...f.channels, c])] : f.channels.filter((x) => x !== c),
    }))
  const send = () => {
    setTried(true)
    if (Object.keys(errors).length) return
    const res = contactSupport(form)
    if (!res) return notify.error(t('error'))
    onOpenChange(false)
    notify.success(t('toast'), {
      description: t('toastBody', {
        id: `${locale === 'ar' ? RLM : ''}${res.id}`,
      }),
    })
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="help-contact">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('sub')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Field data-invalid={show('subject') ? true : undefined}>
            <FieldLabel htmlFor={`${uid}-subject`}>{t('subject')}</FieldLabel>
            <Select value={form.subject} onValueChange={(v) => setForm((f) => ({ ...f, subject: v }))}>
              <SelectTrigger id={`${uid}-subject`} className="w-full" aria-invalid={show('subject') ? true : undefined}>
                <SelectValue placeholder={t('subjectPlaceholder')} />
              </SelectTrigger>
              <SelectContent>
                {SUPPORT_SUBJECTS.map((s) => (
                  <SelectItem key={s.key} value={s.key}>
                    {pick(s.label, locale)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {show('subject') && <FieldError>{t('subjectError')}</FieldError>}
          </Field>
          <Field data-invalid={show('text') ? true : undefined}>
            <FieldLabel htmlFor={`${uid}-text`}>{t('text')}</FieldLabel>
            <Textarea
              id={`${uid}-text`}
              dir="auto"
              value={form.text}
              onChange={(e) => setForm((f) => ({ ...f, text: e.target.value }))}
              className="min-h-28"
              aria-invalid={show('text') ? true : undefined}
            />
            {show('text') && <FieldError>{t('textError')}</FieldError>}
          </Field>
          <fieldset className="flex flex-col" aria-invalid={show('channels') ? true : undefined}>
            <legend className="mb-3 type-label-sm text-foreground">{t('replyTo')}</legend>
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              {SUPPORT_CHANNELS.map((c) => (
                <ChoiceRow
                  key={c}
                  control="checkbox"
                  label={t(c)}
                  checked={form.channels.includes(c)}
                  onCheckedChange={(on) => toggle(c, Boolean(on))}
                  controlProps={{ 'data-testid': `reply-${c}` }}
                />
              ))}
            </div>
            {show('channels') && <FieldError>{t('replyError')}</FieldError>}
          </fieldset>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('cancel')}
          </Button>
          <Button data-tour="dialog-confirm" onClick={send}>{t('send')}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
