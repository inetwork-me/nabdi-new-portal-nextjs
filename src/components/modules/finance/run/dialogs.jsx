'use client'

// Settlement run dialogs (B section 1022:5783; WAVE5_MAP §10.1–10.5, toasts §11.1–11.5):
//   PostWafeqDialog       Dialog 512 (10.1): Input disabled «الشركة في وافق», Date Field «تاريخ القيد» (Hijri, Gregorian
//                         under it), Info alert «6 أسطر، والمدين يساوي الدائن…» → opens PostingDialog.
//   PostingDialog         Dialog 512, no footer (10.2): Progress 1…6 lines, then posts (toast 11.1). With ?fail=wafeq the
//                         first attempt stops at 2 lines and fails (9.1: the page shows the Destructive alert; nothing
//                         posted); «جرّب مرة ثانية» opens this dialog again and posts.
//   ExportBankFileDialog  Dialog 512 (10.3): Input disabled «من حساب», Select «صيغة الملف» (SARIE), Warning alert per held
//                         line, caption with the total → NB-BF-1448-28.xml downloaded + toast 11.2.
//   SendStatementsDialog  Dialog 512 (10.4): «أرسلها عبر» portal ✓ · email ✓ · SMS ☐ · WhatsApp ☐ (never one alone) → 11.3.
//   ApproveTransferDialog AlertDialog 440 (10.5) → toast 11.5 → Transferred.
// Footers: Outline «إلغاء» / «رجوع» + Primary (the DS footer puts the primary rightmost in Arabic, last in English).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { journal, weekTotals } from '@/lib/domain/finance'
import { useStore } from '@/lib/store/use-store'
import { DEFAULT_STATEMENT_CHANNELS, STATEMENT_CHANNELS, approveTransfer, channelsError, exportBankFile, postWafeq, sendStatements } from '@/lib/domain/settlement-run'
import { notify } from '@/components/nabdi/notify'
import { DateField } from '@/components/nabdi/date-field'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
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
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { ProviderChannelRows } from '@/components/modules/providers/shared'
import { IdMeta, useRunText } from './text'
import { downloadBankFile } from './files'

/** Reset a form each time the dialog opens (render-time, no effect). */
function useOpenReset(open, init) {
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
  return { form, setForm, tried, setTried }
}

/* ------------------------------------------------------------------ 10.1 Post to Wafeq */

export function PostWafeqDialog({ settlement: st, totals, open, onOpenChange, onConfirm }) {
  const t = useTranslations('finance.run.dialogs')
  const x = useRunText()
  const uid = React.useId()
  const { form, setForm } = useOpenReset(open, () => ({ date: st.run?.entryDate ?? st.transferOn }))
  const lines = journal(totals).length
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="post-wafeq-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('post.title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            <IdMeta id={st.id} rest={x.range(st.weekStart, st.weekEnd)} />
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor={`${uid}-company`}>{t('post.company')}</FieldLabel>
            <Input id={`${uid}-company`} value={x.pick(st.wafeqCompany)} disabled readOnly />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${uid}-date`}>{t('post.date')}</FieldLabel>
            <DateField id={`${uid}-date`} value={form.date} onChange={(v) => setForm({ date: v })} display="long" />
          </Field>
          <Alert variant="info">
            <AlertDescription>{t('post.info', { n: lines, amount: x.money(totals.payments) })}</AlertDescription>
          </Alert>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            data-testid="post-wafeq-confirm"
            data-tour="dialog-confirm"
            onClick={() => {
              onOpenChange(false)
              onConfirm?.(form.date)
            }}
          >
            {t('post.confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ------------------------------------------------------------------ 10.2 Posting */

const TICK_MS = 260
const FAIL_AT = 2

/** Progress dialog. fail: the ?fail=wafeq flag (only the first attempt fails, the domain decides). entryDate: from 10.1. */
export function PostingDialog({ settlement: st, open, onOpenChange, fail = false, entryDate }) {
  const t = useTranslations('finance.run.dialogs.posting')
  const tt = useTranslations('finance.run.toasts')
  const x = useRunText()
  // 6 journal lines (B 1019:2721); a week with refunds given back has a 7th (finance.js journal).
  const totalLines = useStore((s) => journal(weekTotals(s, st)).length) || 6
  const [n, setN] = React.useState(0)
  // The plan is fixed when the dialog opens: the store changes mid-way (the failed attempt sets failedAt) must not turn
  // a failing attempt into a posting one. `done` keeps the post to one call per opening.
  const [failing, setFailing] = React.useState(false)
  const done = React.useRef(false)
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setN(0)
      setFailing(fail && !st.run?.failedAt)
    }
  }
  const stopAt = failing ? FAIL_AT : totalLines

  React.useEffect(() => {
    if (!open) {
      done.current = false
      return
    }
    if (n < stopAt) {
      const id = setTimeout(() => setN((v) => v + 1), TICK_MS)
      return () => clearTimeout(id)
    }
    if (done.current) return
    const id = setTimeout(() => {
      if (done.current) return
      done.current = true
      const res = postWafeq({ settlementId: st.id, fail, entryDate })
      onOpenChange(false)
      if (!res) return notify.error(tt('error'))
      if (res.ok) notify.success(tt('posted'), { description: `${x.rlm}${res.entry} · ${tt('postedBody', { n: totalLines })}` })
    }, TICK_MS)
    return () => clearTimeout(id)
  }, [open, n, stopAt, st.id, fail, entryDate, onOpenChange, tt, x.rlm, totalLines])

  const caption = n >= totalLines ? 'captionAll' : n >= 2 ? 'captionTwo' : n === 1 ? 'captionOne' : 'caption'
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="posting-dialog" data-lines={n}>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-3 pb-2">
          <Progress value={(n / totalLines) * 100} aria-label={t('progress')} />
          <p className="type-caption text-muted-foreground" aria-live="polite">
            {t(caption, { n, total: totalLines })}
          </p>
        </ResponsiveDialogBody>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ------------------------------------------------------------------ 10.3 Export bank file */

export function ExportBankFileDialog({ settlement: st, totals, heldLines = [], paid = [], open, onOpenChange }) {
  const t = useTranslations('finance.run.dialogs')
  const tr = useTranslations('finance.run')
  const tt = useTranslations('finance.run.toasts')
  const x = useRunText()
  const uid = React.useId()
  const { form, setForm } = useOpenReset(open, () => ({ format: 'sarie' }))
  const last4 = st.bankAccount?.last4 ?? '0091'
  const confirm = () => {
    const res = exportBankFile({ settlementId: st.id, format: form.format })
    onOpenChange(false)
    if (!res) return notify.error(tt('error'))
    downloadBankFile(st, paid, res.name)
    notify.success(tt('bankFile'), { description: `${x.rlm}${res.name} · ${tt('bankFileBody', { count: res.count })}` })
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="bank-file-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('bankFile.title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            <IdMeta id={st.id} rest={t('bankFile.description', { count: totals.paidProviders })} />
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor={`${uid}-from`}>{t('bankFile.from')}</FieldLabel>
            <Input id={`${uid}-from`} value={t('bankFile.fromValue', { bank: tr('bank'), last4 })} disabled readOnly />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${uid}-format`}>{t('bankFile.format')}</FieldLabel>
            <ResponsiveSelect id={`${uid}-format`} value={form.format} onValueChange={(v) => setForm({ format: v })} options={[{ value: 'sarie', label: t('bankFile.formats.sarie') }]} title={t('bankFile.format')} />
          </Field>
          {heldLines.map((l) => (
            <Alert key={l.providerId} variant="warning">
              <AlertDescription>{t('bankFile.held', { name: x.shortName(l.providerId, l.providerName), amount: x.money(l.net) })}</AlertDescription>
            </Alert>
          ))}
          <p className="type-caption text-muted-foreground">{t('bankFile.caption', { amount: x.money(totals.transfer) })}</p>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button data-testid="bank-file-confirm" data-tour="dialog-confirm" onClick={confirm}>
            {t('bankFile.confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ------------------------------------------------------------------ 10.4 Send statements */

/** Channel rows for statements (portal · email · SMS · WhatsApp), shared with the single-statement dialog. */
export function StatementChannels({ legend, value, onChange, error }) {
  const tf = useTranslations('finance')
  const channels = STATEMENT_CHANNELS.map((key) => ({ key, label: tf(`channels.${key}`), reason: null }))
  return <ProviderChannelRows legend={legend} channels={channels} value={value} onChange={onChange} error={error} />
}

export function SendStatementsDialog({ settlement: st, open, onOpenChange }) {
  const t = useTranslations('finance.run.dialogs')
  const tt = useTranslations('finance.run.toasts')
  const x = useRunText()
  const count = st.lines?.length ?? 0
  const { form, setForm, tried, setTried } = useOpenReset(open, () => ({ channels: DEFAULT_STATEMENT_CHANNELS }))
  const error = channelsError(form.channels)
  const confirm = () => {
    setTried(true)
    if (error) return
    const res = sendStatements({ settlementId: st.id, channels: form.channels })
    onOpenChange(false)
    if (!res) return notify.error(tt('error'))
    notify.success(tt('statements', { count: res.count }), { description: tt('statementsBody', { list: x.channelsLong(res.channels) }) })
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="send-statements-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('statements.title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('statements.description', { count })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <StatementChannels legend={t('statements.via')} value={form.channels} onChange={(v) => setForm({ channels: v })} error={tried && error ? t('statements.error') : null} />
          <p className="type-caption text-muted-foreground">{t('statements.caption')}</p>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button data-testid="send-statements-confirm" data-tour="dialog-confirm" onClick={confirm}>
            {t('statements.confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ------------------------------------------------------------------ 10.5 Approve & transfer */

export function ApproveTransferDialog({ settlement: st, totals, heldLines = [], open, onOpenChange }) {
  const t = useTranslations('finance.run.dialogs')
  const tr = useTranslations('finance.run')
  const tt = useTranslations('finance.run.toasts')
  const x = useRunText()
  const amount = x.money(totals.transfer)
  const last4 = st.bankAccount?.last4 ?? '0091'
  const held = heldLines.map((l) => x.shortName(l.providerId, l.providerName))
  const body = [t('approve.from', { bank: tr('bank'), last4 }), held.length ? t('approve.held', { names: x.join(held) }) : null, t('approve.final')].filter(Boolean).join(' ')
  const confirm = () => {
    const res = approveTransfer({ settlementId: st.id })
    if (!res) return notify.error(tt('error'))
    notify.success(tt('transferred', { amount: x.money(res.amount) }), { description: tt('transferredBody', { count: res.count }) })
  }
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="confirm" data-testid="approve-transfer-dialog" onEscapeKeyDown={() => onOpenChange(false)}>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('approve.title', { amount, count: totals.paidProviders })}</AlertDialogTitle>
          <AlertDialogDescription>{body}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('back')}</AlertDialogCancel>
          <AlertDialogAction data-testid="approve-transfer-confirm" data-tour="dialog-confirm" onClick={confirm}>
            {t('approve.confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
