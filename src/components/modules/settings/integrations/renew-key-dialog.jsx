'use client'

// Renew key — Dialog 512 (AR A 51:10145 · EN 53:20724; WAVE9_MAP §9.8, §10, §15): «جدّد مفتاح تمارا» / «المفتاح الحالي
// ينتهي بعد 12 يوم». «المفتاح الجديد» DS Input (masked) + hint «ينحفظ مشفّر وما يظهر كامل مرة ثانية»; caption «نختبر
// الاتصال قبل الحفظ. لو فشل، يبقى المفتاح القديم شغّال.» Footer Outline «إلغاء» + Primary «اختبر واحفظ» → write + audit
// integration.key → toast «تجدّد المفتاح · تمارا · الاتصال شغّال». Validation: empty «اكتب المفتاح الجديد», under 16
// characters «المفتاح قصير، لازم 16 حرف على الأقل». Bottom Sheet below md; Escape closes.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useStore } from '@/lib/store/use-store'
import { integrationByKey, integrationShortName, keyDaysLeft, keyError, keyExpiringSoon, renewKey } from '@/lib/domain/settings-platform'
import { notify } from '@/components/nabdi/notify'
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
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { useSettingsAccess, useSettingsText } from '../audit'

export function RenewKeyDialog({ integrationKey, open, onOpenChange }) {
  const t = useTranslations('settings.platform.integrations.renewDialog')
  const tl = useTranslations('settings.platform')
  const x = useSettingsText()
  const access = useSettingsAccess()
  const uid = React.useId()
  const integration = useStore((s) => (integrationKey ? integrationByKey(s, integrationKey) : null))
  const [value, setValue] = React.useState('')
  const [tried, setTried] = React.useState(false)
  const [wasOpen, setWasOpen] = React.useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setValue('')
      setTried(false)
    }
  }
  const i = integration
  if (!i) return null
  const name = x.pick(integrationShortName(i))
  const empty = !value.trim()
  const bad = Boolean(keyError(value))
  const showError = tried && bad
  const allowed = access.allowed('integration.key')
  let sub
  if (!i.keyExpiresOn) sub = t('subEnds', { last4: i.keyLast4 ?? '••••' })
  else if (keyExpiringSoon(i)) sub = t('subDays', { n: keyDaysLeft(i) })
  else sub = t('subUntil', { date: x.hijri(i.keyExpiresOn) })
  const close = () => onOpenChange(false)
  const submit = () => {
    setTried(true)
    if (bad) return
    const res = renewKey({ key: i.key, value })
    close()
    if (!res) return notify.error(tl('saveError'))
    notify.success(t('toast'), { description: t('toastBody', { name: x.pick(res.name) }) })
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !o && close()}>
      <ResponsiveDialogContent size="default" data-testid="renew-key">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title', { name })}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{sub}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          {!allowed && <p className="type-caption text-muted-foreground">{access.reason('integration.key')}</p>}
          <Field data-invalid={showError ? true : undefined}>
            <FieldLabel htmlFor={`${uid}-key`}>{t('key')}</FieldLabel>
            <Input
              id={`${uid}-key`}
              type="password"
              dir="ltr"
              autoComplete="off"
              spellCheck={false}
              className="rtl:text-end"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={`••••••••••••${i.keyLast4 ?? ''}`}
              disabled={!allowed}
              aria-invalid={showError ? true : undefined}
              aria-describedby={`${uid}-hint`}
            />
            {showError ? <FieldError id={`${uid}-hint`}>{empty ? t('keyError') : t('keyShort')}</FieldError> : <FieldDescription id={`${uid}-hint`}>{t('keyHint')}</FieldDescription>}
          </Field>
          <p className="type-caption text-muted-foreground">{t('caption')}</p>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button variant="outline" onClick={close}>
            {t('cancel')}
          </Button>
          <Button data-tour="dialog-confirm" onClick={submit} disabled={!allowed}>
            {t('confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
