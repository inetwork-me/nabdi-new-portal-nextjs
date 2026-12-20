'use client'

// Message a supplier or a facility («راسل المزوّد» / «راسل المنشأة», B 1028:4388 / 1028:4828 / 1030:4756; not drawn as a
// dialog — Wave 5 Message provider 10.6 reused): Dialog 512 (Bottom Sheet below md), title, the record's name, Textarea
// «الرسالة», «أرسلها عبر» بوابة التوريد ✓ · الإيميل ✓ · رسالة نصية ☐ (never one channel alone: at least two ticked, the
// Wave 5 channelsError rule), footer Outline «إلغاء» + Primary «أرسل الرسالة» (primary rightmost in AR, last in EN).
// Send → messageSupply (write() + log) → toast «أرسلنا رسالتك للخليج للمستلزمات · على البوابة والإيميل».
// The caller gates the opening button with useSupplyAccess().reason('supply.message'); the domain guards it again.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { DEFAULT_SUPPLY_CHANNELS, SUPPLY_CHANNELS, messageSupply, supplyMessageError } from '@/lib/domain/supply-sections'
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
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { ProviderChannelRows } from '@/components/modules/providers/shared'
import { useSupplyText } from './text'

/**
 * target: 'supplier' | 'facility'. record: the supplier / facility ({ id, name, shortName }). about: optional record id
 * (order / dispute) logged with the message. title: optional title override (e.g. «اطلب صور زيادة»). defaultBody:
 * optional prefilled text. open / onOpenChange (controlled), onSent({ channels }).
 */
export function MessageDialog({ target = 'supplier', record, about = null, title, defaultBody = '', open, onOpenChange, onSent }) {
  const t = useTranslations('supply.message')
  const x = useSupplyText()
  const uid = React.useId()
  const init = React.useCallback(() => ({ body: defaultBody ?? '', channels: DEFAULT_SUPPLY_CHANNELS }), [defaultBody])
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
  if (!record) return null
  const channels = SUPPLY_CHANNELS.map((key) => ({ key, label: x.channel(key), reason: null }))
  const error = supplyMessageError(form)
  const show = (k) => (tried && error === k ? t(`errors.${k}`) : null)
  const send = () => {
    setTried(true)
    if (error) return
    const res = messageSupply({ target, id: record.id, body: form.body, channels: form.channels, about })
    if (!res) return notify.error(t('error'))
    notify.success(t('toast', { to: x.to(x.short(record)) }), { description: x.via(res.channels) })
    onOpenChange?.(false)
    onSent?.(res)
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="supply-message-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{title ?? t(target === 'facility' ? 'titleFacility' : 'titleSupplier')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{x.name(record)}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Field data-invalid={Boolean(show('body')) || undefined}>
            <FieldLabel htmlFor={`${uid}-body`}>{t('body')}</FieldLabel>
            <Textarea
              id={`${uid}-body`}
              value={form.body}
              onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
              placeholder={t('placeholder')}
              aria-invalid={Boolean(show('body')) || undefined}
              className="min-h-28"
            />
            {show('body') && <FieldError>{show('body')}</FieldError>}
          </Field>
          <ProviderChannelRows legend={t('channels')} channels={channels} value={form.channels} onChange={(v) => setForm((f) => ({ ...f, channels: v }))} error={show('channels')} />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button onClick={send}>{t('send')}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
