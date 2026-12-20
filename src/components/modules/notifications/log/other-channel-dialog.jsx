'use client'

// «أرسل بقناة ثانية» (WAVE7_MAP §6, §17.11; not drawn — the Send-to-user block, DS Dialog / Bottom Sheet below md):
// channel rows SMS · WhatsApp · Email · Nabdi app with the recipient's masked contacts; WhatsApp disabled «الرقم ما عنده
// واتساب» on error 131026; the last of SMS / WhatsApp is locked (never app-only). Default: every available row but
// Email (Send-to-user default) → SMS + app. Footer Outline «إلغاء» + Primary «أرسلها» (primary rightmost in AR).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { useStore } from '@/lib/store/use-store'
import { patientContacts } from '@/lib/domain/bookings'
import { channelsBy, otherChannelBlocked, resentToastChannels, resendError, resendMessage } from '@/lib/domain/notifications'
import { notify } from '@/components/nabdi/notify'
import { Button } from '@/components/ui/button'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { ChannelChoices, defaultUserChannels, useUserChannels } from '@/components/portal/compositions/ops'
import { useNotifyText } from '../shared'

/** The resent toast «انرسلت بالنصية · ‏MS-7731955 · خالد المطيري», then the Send log (C 1010:4882). */
export function useResentToast() {
  const t = useTranslations('notifications.detail.message')
  const x = useNotifyText()
  const router = useRouter()
  return (res) => {
    if (!res) return notify.error(t('error'))
    notify.success(t('toast', { channels: x.pick(channelsBy(resentToastChannels(res.channels))) }), { description: `${x.locale === 'ar' ? '‏' : ''}${res.ids[0]} · ${x.pick(res.recipient)}` })
    router.push('/notifications?tab=log')
  }
}

export function OtherChannelDialog({ message, open, onOpenChange }) {
  const t = useTranslations('notifications.detail.other')
  const x = useNotifyText()
  const done = useResentToast()
  const user = useStore((s) => (message?.userId ? ((s.data.users ?? []).find((u) => u.id === message.userId) ?? null) : null))
  const contacts = React.useMemo(() => {
    const c = patientContacts(user) ?? { mobile: message?.contact }
    return otherChannelBlocked(message, 'whatsapp') ? { ...c, whatsapp: false } : c
  }, [user, message])
  const base = useUserChannels(contacts)
  const rows = React.useMemo(() => base.map((r) => (r.key === 'whatsapp' && otherChannelBlocked(message, 'whatsapp') ? { ...r, disabledReason: t('noWhatsapp') } : r)), [base, message, t])
  const [value, setValue] = React.useState(() => defaultUserChannels(rows))
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setValue(defaultUserChannels(rows))
  }
  if (!message) return null
  const sendTo = value.filter((k) => rows.some((r) => r.key === k && !r.disabledReason))
  const error = resendError(message, sendTo)
  const send = () => {
    if (error) return
    const res = resendMessage({ messageId: message.id, channels: sendTo })
    onOpenChange(false)
    done(res)
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent
        size="default"
        data-testid="other-channel"
        // The SMS box turns disabled (locked) right after opening; a disabled box holding focus swallows Escape.
        // Start focus on the dialog itself — Tab moves into the controls, Escape closes.
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          e.currentTarget?.focus?.()
        }}
      >
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('body', { name: x.pick(message.recipient) })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <ChannelChoices channels={rows} value={sendTo} onChange={setValue} />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('cancel')}
          </Button>
          <Button onClick={send} disabled={Boolean(error)}>
            {t('send')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
