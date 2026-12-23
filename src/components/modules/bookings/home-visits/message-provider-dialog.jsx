'use client'

// «راسل المزوّد» / "Message the provider" (B 1077:13662 · EN 1086:17662): Dialog 512 (Bottom Sheet below md), the
// description «مختبرات دقة الطبية · ‪HC-3316‬», «السبب» multi-select Filter Chips «متأخرة» · «المريض يسأل» · «ما يتحرك»
// (drawn presets: HC-3316 late + patient asking, HC-3318 patient asking), Textarea «الرسالة» (drawn text per visit),
// the hint «تروح لمنسّق المزوّد، وتنحفظ في سجل الزيارة.», footer Outline «إلغاء» + Primary «أرسل للمزوّد».
// Send → messageProvider (store + visit log) → toast «وصلت رسالتك لمختبرات دقة» · «حفظناها في سجل الزيارة».
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { arTo } from '@/lib/format'
import { PROVIDER_REASONS, messageProvider, providerMessageError } from '@/lib/domain/home-visits'
import { notify } from '@/components/nabdi/notify'
import { FilterChip } from '@/components/nabdi/filter-chip'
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
import { Textarea } from '@/components/ui/textarea'
import { Ltr } from '../shared'
import { presetReasons } from './detail-text'
import { useVisitText } from './visit-text'

export function MessageProviderDialog({ rec, open, onOpenChange, onSent }) {
  const t = useTranslations('bookings.detail.homeVisit.messageProvider')
  const v = useVisitText(rec)
  const { x } = v
  const uid = React.useId()
  const init = React.useCallback(
    () => ({ reasons: presetReasons(rec), text: rec && t.has(`drawn.${rec.id}`) ? t(`drawn.${rec.id}`) : '' }),
    [rec, t],
  )
  const [form, setForm] = React.useState(init)
  const [tried, setTried] = React.useState(false)
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setForm(init())
      setTried(false)
    }
  }
  if (!rec) return null
  const error = providerMessageError({ text: form.text })
  const show = tried && error ? t(`errors.${error}`) : null
  const toggle = (key, on) => setForm((f) => ({ ...f, reasons: on ? PROVIDER_REASONS.filter((k) => k === key || f.reasons.includes(k)) : f.reasons.filter((k) => k !== key) }))
  const send = () => {
    setTried(true)
    if (error) return
    const res = messageProvider({ visitId: rec.id, reasons: form.reasons, text: form.text })
    if (!res) return
    const short = v.providerShort()
    notify.success(t('toast', { to: x.locale === 'ar' ? arTo(short) : short }), { description: t('toastDesc') })
    onOpenChange?.(false)
    onSent?.(res)
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="message-provider-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {x.pick(rec.providerName)} · <Ltr>{rec.id}</Ltr>
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <fieldset data-slot="provider-reasons" className="flex flex-col gap-3">
            <legend className="mb-3 type-label-sm text-foreground">{t('reason')}</legend>
            <div className="flex flex-wrap gap-2">
              {PROVIDER_REASONS.map((k) => (
                <FilterChip key={k} data-reason={k} selected={form.reasons.includes(k)} onSelectedChange={(on) => toggle(k, on)}>
                  {t(`reasons.${k}`)}
                </FilterChip>
              ))}
            </div>
          </fieldset>
          <Field data-invalid={Boolean(show) || undefined}>
            <FieldLabel htmlFor={`${uid}-text`}>{t('body')}</FieldLabel>
            <Textarea
              id={`${uid}-text`}
              value={form.text}
              onChange={(e) => setForm((f) => ({ ...f, text: e.target.value }))}
              placeholder={t('placeholder')}
              aria-invalid={Boolean(show) || undefined}
              className="min-h-28"
            />
            {show && <FieldError>{show}</FieldError>}
          </Field>
          <p className="type-caption text-muted-foreground">{t('hint')}</p>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button onClick={send} data-tour="dialog-confirm">
            {t('send')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
