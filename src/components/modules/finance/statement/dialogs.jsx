'use client'

// Send statement (B 10.12 AR 1022:7528 / EN 1024:20016; WAVE5_MAP §10.12, toast §11.10). Dialog 512 (Bottom Sheet below
// md): title «أرسل كشف طيبة», description «‏ST-1448-28 · 181,951.25 ر.س» (live net), «أرسله عبر» بوابة المزود ✓ · البريد ✓
// · رسالة نصية ☐ · واتساب ☐ (never one channel alone), caption «البريد يروح لمسؤول المالية في المستشفى المسجّل في العقد.»
// (hospitals; other providers «عند المزود»), footer Outline «إلغاء» + Primary «أرسل الكشف» → toast «أرسلنا كشف طيبة · على
// البوابة والبريد». Before Wafeq posting the statement is still a draft: a caption says so (new copy).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { DEFAULT_STATEMENT_CHANNELS, channelsError, sendStatement } from '@/lib/domain/settlement-run'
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
import { StatementChannels } from '../run/dialogs'
import { IdMeta, useRunText } from '../run/text'

export function SendStatementDialog({ st, line, provider, short, open, onOpenChange }) {
  const t = useTranslations('finance.statement')
  const x = useRunText()
  const [channels, setChannels] = React.useState(DEFAULT_STATEMENT_CHANNELS)
  const [tried, setTried] = React.useState(false)
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setChannels(DEFAULT_STATEMENT_CHANNELS)
      setTried(false)
    }
  }
  const error = channelsError(channels)
  const name = x.pick(short)
  const send = () => {
    setTried(true)
    if (error) return
    const res = sendStatement({ settlementId: st.id, providerId: line.providerId, channels })
    onOpenChange(false)
    if (!res) return notify.error(t('toasts.error'))
    notify.success(t('toasts.sent', { name }), { description: x.via(res.channels) })
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="send-statement-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('dialog.title', { name })}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            <IdMeta id={st.id} rest={x.money(line.net)} />
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <StatementChannels legend={t('dialog.via')} value={channels} onChange={setChannels} error={tried && error ? t('dialog.error') : null} />
          <p className="type-caption text-muted-foreground">{t(provider?.type === 'hospital' ? 'dialog.captionHospital' : 'dialog.captionOther')}</p>
          {!st.run?.snapshot && st.status !== 'transferred' && <p className="type-caption text-muted-foreground">{t('dialog.draft')}</p>}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('dialog.cancel')}</Button>
          </ResponsiveDialogClose>
          <Button data-testid="send-statement-confirm" onClick={send}>
            {t('dialog.confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
