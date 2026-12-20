'use client'

// Test send — Dialog 512 (AR C 1010:4472 · EN 1015:17314; WAVE7_MAP §9.5, §12.7, §15): «أرسل تجربة» — «توصل الرسالة لك
// بس، ببيانات تجريبية.» Channel Select (واتساب · رسالة نصية · الإيميل · التطبيق; WhatsApp disabled with the reason
// while WhatsApp hasn't approved the template) + the admin's own contact, read-only (mobile «رقمك المسجّل في نبضي» —
// the store's number, not Figma's «1180»; email for Email; a caption for the app). Footer Outline «إلغاء» + Primary «أرسل
// التجربة» → toast «وصلتك التجربة · شيّك جوالك» (email: «شيّك إيميلك»); the test lands in the Send log.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useCurrentUser } from '@/lib/domain/session'
import { TEST_CHANNELS, sendTest, testChannelBlocked } from '@/lib/domain/notifications'
import { notify } from '@/components/nabdi/notify'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { useNotifyText } from '../shared'

/** template: the editor draft { id, name {ar,en} | string, whatsapp } + text { ar, en } (sample-filled). */
export function TestSendDialog({ template, text, open, onOpenChange }) {
  const t = useTranslations('notifications.detail.test')
  const x = useNotifyText()
  const me = useCurrentUser()
  const uid = React.useId()
  const status = template?.whatsapp?.status ?? null
  const first = TEST_CHANNELS.find((c) => !testChannelBlocked(c, status)) ?? 'sms'
  const [channel, setChannel] = React.useState(first)
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setChannel(first)
  }
  const send = () => {
    const res = sendTest({ templateId: template?.id ?? null, name: template?.name, channel, text, whatsappStatus: status })
    onOpenChange(false)
    if (!res) return notify.error(t('error'))
    notify.success(t('toast'), { description: channel === 'email' ? t('toastEmail') : t('toastPhone') })
  }
  const contact = channel === 'email' ? me?.email : me?.mobile
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="test-send">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('body')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor={`${uid}-channel`}>{t('channel')}</FieldLabel>
            <Select value={channel} onValueChange={setChannel}>
              <SelectTrigger id={`${uid}-channel`} className="w-full" data-testid="test-channel">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TEST_CHANNELS.map((c) => {
                  const blocked = testChannelBlocked(c, status)
                  return (
                    <SelectItem key={c} value={c} disabled={blocked}>
                      {blocked ? `${x.channel(c)} · ${t('waPending')}` : x.channel(c)}
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
          </Field>
          {channel === 'app' ? (
            <p className="type-caption text-muted-foreground">{t('appHint')}</p>
          ) : (
            <Field>
              <FieldLabel htmlFor={`${uid}-contact`}>{channel === 'email' ? t('email') : t('mobile')}</FieldLabel>
              <Input id={`${uid}-contact`} dir="ltr" readOnly value={contact ?? ''} aria-describedby={`${uid}-hint`} className={x.locale === 'ar' ? 'text-right' : 'text-left'} />
              <FieldDescription id={`${uid}-hint`}>{channel === 'email' ? t('emailHint') : t('mobileHint')}</FieldDescription>
            </Field>
          )}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('cancel')}
          </Button>
          <Button onClick={send}>{t('send')}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
