'use client'

// Message provider (B 10.6 AR 1022:6815 / EN 1024:19647; WAVE5_MAP §10.6, §11.6). Dialog 512 (Bottom Sheet below md):
// title «راسل المزود», description = the provider's Finance name («مركز توازن للعلاج الطبيعي»), Textarea «الرسالة»
// (the drawn text for an unconfirmed IBAN, with the live held amount), «أرسلها عبر» بوابة المزود ✓ · البريد ✓ · رسالة
// نصية ☐ (never one channel alone: at least two ticked, the statement dialogs' rule; so never portal-only, brief §6g), footer Outline «إلغاء» + Primary «أرسل الرسالة»
// (primary rightmost in AR, last in EN). Send → store (messageSettlementProvider: write() + logEvent) → toast 11.6
// «أرسلنا رسالتك لمركز توازن · على البوابة والبريد» (the channel words follow the ticked channels).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { arTo } from '@/lib/format'
import { DEFAULT_PROVIDER_CHANNELS, PROVIDER_CHANNELS, messageSettlementProvider, providerMessageError } from '@/lib/domain/finance-tabs'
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
import { useFinanceText } from './text'

/**
 * settlementId, providerId, name ({ar,en} — the line's provider name), kind (exception kind: picks the drawn text),
 * amount (halalas, for the drawn text), open / onOpenChange (controlled), onSent({ channels }).
 */
export function MessageProviderDialog({ settlementId, providerId, name, kind, amount, open, onOpenChange, onSent }) {
  const t = useTranslations('finance.message')
  const x = useFinanceText()
  const uid = React.useId()
  const init = React.useCallback(
    () => ({ body: kind && t.has(`drawn.${kind}`) ? t(`drawn.${kind}`, { amount: x.money(amount ?? 0) }) : '', channels: DEFAULT_PROVIDER_CHANNELS }),
    [kind, amount, t, x],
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
  if (!providerId) return null
  const full = x.pick(name) || providerId
  const short = t.has(`shortName.${providerId}`) ? t(`shortName.${providerId}`) : full
  const channels = PROVIDER_CHANNELS.map((key) => ({ key, label: x.channel(key), reason: null }))
  const error = providerMessageError(form)
  const show = (k) => (tried && error === k ? t(`errors.${k}`) : null)
  const send = () => {
    setTried(true)
    if (error) return
    const res = messageSettlementProvider({ settlementId, providerId, body: form.body, channels: form.channels })
    if (!res) return notify.error(t('error'))
    notify.success(t('toast', { to: x.locale === 'ar' ? arTo(short) : short }), { description: x.via(res.channels) })
    onOpenChange?.(false)
    onSent?.(res)
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="finance-message-provider">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{full}</ResponsiveDialogDescription>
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
          <Button onClick={send} data-tour="dialog-confirm">{t('send')}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
