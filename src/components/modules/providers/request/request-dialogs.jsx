'use client'

// Provider request dialogs (WAVE2_MAP §7; file A page 2:3, section 24:11108). DS Dialog / Alert Dialog only; footers in
// reading order [secondary, primary] (primary rightmost in Arabic, last in English — the DS footers order them).
//   DocumentDialog   Document view 24:11925 (Dialog 720): preview, info rows, Outline «ارجعه بملاحظة» + «مطابق».
//                    Read-only (contract issued, viewer without the role on a closed request, contract viewer): one
//                    Outline «سكّر». Role-only buttons stay visible, disabled with the role tooltip.
//   ReturnDialog     gap (no dialog drawn for «ارجعه بملاحظة»): Dialog 512 with the note Textarea.
//   ReminderDialog   WhatsApp reminder 24:11757 (Dialog 512): prefilled Textarea + «أرسل نفس الرسالة بالبريد كمان».
//   RejectDialog     Reject request 24:12034 (Dialog 512, destructive): reason Select + note Textarea.
//   IssueContractDialog  Issue contract 24:12148 (Dialog 720): two Form / Group cards (terms, signing).
//   ConfirmAlert     Activate provider 25:11314 (AlertDialog 440) and the approve-signature confirm (gap, same pattern).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Separator } from '@/components/ui/separator'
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
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { InfoRows } from '@/components/portal/compositions/flow/info-rows'
import { FlowAction } from '@/components/portal/compositions/flow/role-gate'
import { GroupCard } from '@/components/portal/compositions/shared/form-group'
import { REJECT_REASONS, STARTS, TEMPLATES, TEMPLATE_KEYS, TERMS, isAboveTemplate, toPercent } from '@/lib/domain/provider-requests'

/** Reset a dialog's form each time it opens (same pattern as SensitiveChange). */
function useOnOpen(open, reset) {
  const [was, setWas] = React.useState(open)
  if (open !== was) {
    setWas(open)
    if (open) reset()
  }
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Document view. rows: [{ key, label, value, ltr }]. mode 'review' (Return + Verified) | 'readonly' (Close).
 * denyReason: role tooltip on Return and Verified. pages: preview caption.
 */
export function DocumentDialog({ open, onOpenChange, title, description, rows, pages = 1, mode = 'review', denyReason, onReturn, onVerify }) {
  const t = useTranslations('portal.flow.viewer')
  const tr = useTranslations('providers.request.viewer')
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
            <span className="type-body-sm">{t('preview', { page: 1, pages })}</span>
          </div>
          <InfoRows rows={rows} />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          {mode === 'review' ? (
            <>
              <FlowAction action={{ key: 'return', label: t('returnWithNote'), variant: 'outline', onClick: onReturn, disabledReason: denyReason }} />
              <FlowAction action={{ key: 'verify', label: t('verified'), onClick: onVerify, disabledReason: denyReason, tour: 'doc-verify' }} />
            </>
          ) : (
            <ResponsiveDialogClose asChild>
              <Button variant="outline">{tr('close')}</Button>
            </ResponsiveDialogClose>
          )}
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/** «ارجعه بملاحظة» (gap): onSubmit(note). */
export function ReturnDialog({ open, onOpenChange, docName, providerName, applicantName, onSubmit }) {
  const t = useTranslations('providers.request.returnDialog')
  const id = React.useId()
  const [note, setNote] = React.useState('')
  const [tried, setTried] = React.useState(false)
  useOnOpen(open, () => {
    setNote('')
    setTried(false)
  })
  const invalid = !note.trim()
  const submit = () => {
    setTried(true)
    if (!invalid) onSubmit(note.trim())
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent data-slot="request-return-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description', { doc: docName, provider: providerName })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <Field data-invalid={(tried && invalid) || undefined}>
            <FieldLabel htmlFor={`${id}-note`}>{t('note')}</FieldLabel>
            <Textarea id={`${id}-note`} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('placeholder')} aria-invalid={(tried && invalid) || undefined} rows={4} />
            {tried && invalid ? <FieldError>{t('error')}</FieldError> : <FieldDescription>{t('hint', { name: applicantName })}</FieldDescription>}
          </Field>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('back')}</Button>
          </ResponsiveDialogClose>
          <Button onClick={submit}>{t('submit')}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/** WhatsApp reminder 24:11757. to: { name, mobile }. initialText: the prefilled message. onSubmit({ text, channels }). */
export function ReminderDialog({ open, onOpenChange, to, initialText, onSubmit }) {
  const t = useTranslations('providers.request.reminder')
  const id = React.useId()
  const [text, setText] = React.useState(initialText ?? '')
  const [email, setEmail] = React.useState(true)
  const [tried, setTried] = React.useState(false)
  useOnOpen(open, () => {
    setText(initialText ?? '')
    setEmail(true)
    setTried(false)
  })
  const invalid = !text.trim()
  const submit = () => {
    setTried(true)
    if (!invalid) onSubmit({ text: text.trim(), channels: email ? ['whatsapp', 'email'] : ['whatsapp'] })
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent data-slot="request-reminder-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {t('to', { name: to?.name ?? '' })} · <bdi dir="ltr">{to?.mobile}</bdi>
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <Field data-invalid={(tried && invalid) || undefined}>
            <FieldLabel htmlFor={`${id}-text`}>{t('message')}</FieldLabel>
            <Textarea id={`${id}-text`} value={text} onChange={(e) => setText(e.target.value)} rows={5} aria-invalid={(tried && invalid) || undefined} />
            {tried && invalid && <FieldError>{t('error')}</FieldError>}
          </Field>
          <ChoiceRow id={`${id}-email`} label={t('alsoEmail')} checked={email} onCheckedChange={(v) => setEmail(Boolean(v))} />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button onClick={submit} data-tour="dialog-confirm">{t('send')}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/** Reject request 24:12034. noteFor(reason) → prefilled note. onSubmit({ reason, note }). */
export function RejectDialog({ open, onOpenChange, providerName, initialReason, noteFor, onSubmit }) {
  const t = useTranslations('providers.request.reject')
  const id = React.useId()
  const [reason, setReason] = React.useState(initialReason ?? '')
  const [note, setNote] = React.useState('')
  const [tried, setTried] = React.useState(false)
  useOnOpen(open, () => {
    setReason(initialReason ?? '')
    setNote(initialReason ? (noteFor?.(initialReason) ?? '') : '')
    setTried(false)
  })
  const changeReason = (r) => {
    // Swap the sample note only while the admin hasn't written their own.
    if (!note.trim() || note === noteFor?.(reason)) setNote(noteFor?.(r) ?? '')
    setReason(r)
  }
  const missing = { reason: !reason, note: !note.trim() }
  const submit = () => {
    setTried(true)
    if (!missing.reason && !missing.note) onSubmit({ reason, note: note.trim() })
  }
  const options = REJECT_REASONS.map((r) => ({ value: r, label: t(`reasons.${r}`) }))
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent data-slot="request-reject-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title', { provider: providerName })}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <Field data-invalid={(tried && missing.reason) || undefined}>
            <FieldLabel htmlFor={`${id}-reason`}>{t('reason')}</FieldLabel>
            <ResponsiveSelect id={`${id}-reason`} value={reason || undefined} onValueChange={changeReason} options={options} placeholder={t('reasonPlaceholder')} title={t('reason')} invalid={tried && missing.reason} className="w-full" />
            {tried && missing.reason && <FieldError>{t('errorReason')}</FieldError>}
          </Field>
          <Field data-invalid={(tried && missing.note) || undefined}>
            <FieldLabel htmlFor={`${id}-note`}>{t('note')}</FieldLabel>
            <Textarea id={`${id}-note`} value={note} onChange={(e) => setNote(e.target.value)} rows={4} aria-invalid={(tried && missing.note) || undefined} />
            {tried && missing.note && <FieldError>{t('errorNote')}</FieldError>}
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

/** DS Input Group · Percent (A 25:11532): «5%», the % right after the digits, LTR island. */
function PercentInput({ id, value, onChange, invalid, describedBy }) {
  const locale = useLocale()
  return (
    <InputGroup dir="ltr" className={cn('cursor-text gap-0', locale === 'ar' ? 'justify-end' : 'justify-start')} onClick={(e) => e.currentTarget.querySelector('input')?.focus()}>
      <InputGroupInput
        id={id}
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={(e) => {
          const d = e.target.value.replace(/[^\d.]/g, '')
          const i = d.indexOf('.')
          onChange(i < 0 ? d : d.slice(0, i + 1) + d.slice(i + 1).replace(/\./g, ''))
        }}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        style={{ width: `${Math.max(1, value.length)}ch` }}
        className="flex-none tabular-nums"
      />
      <InputGroupAddon align="inline-end" className="ps-0 text-foreground">
        %
      </InputGroupAddon>
    </InputGroup>
  )
}

/**
 * Issue contract 24:12148. defaults: { template, signatory {ar,en}, email }. canAbove: may send above the template
 * (provider.commission). onSubmit(terms) with { template, percent, starts, term, signatory, signatoryName, email, nafath, stamped }.
 */
export function IssueContractDialog({ open, onOpenChange, providerName, providerId, defaults = {}, canAbove, onSubmit }) {
  const t = useTranslations('providers.request')
  const locale = useLocale()
  const id = React.useId()
  const initial = React.useCallback(
    () => ({
      template: defaults.template,
      percent: toPercent(TEMPLATES[defaults.template]?.rate ?? 0.1),
      starts: STARTS[0],
      term: TERMS[0],
      signatory: defaults.signatory?.[locale] ?? '',
      email: defaults.email ?? '',
      nafath: true,
      stamped: true,
    }),
    [defaults.template, defaults.signatory, defaults.email, locale],
  )
  const [f, setF] = React.useState(initial)
  const [tried, setTried] = React.useState(false)
  useOnOpen(open, () => {
    setF(initial())
    setTried(false)
  })
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }))
  const changeTemplate = (tpl) => setF((s) => ({ ...s, template: tpl, percent: toPercent(TEMPLATES[tpl].rate) }))

  const tpl = TEMPLATES[f.template] ?? TEMPLATES.medicalComplexes
  const pctNum = Number(f.percent)
  const missing = {
    percent: !(pctNum > 0 && pctNum <= 100),
    signatory: !f.signatory.trim(),
    email: !EMAIL.test(f.email.trim()),
    signing: !f.nafath && !f.stamped,
  }
  const above = !missing.percent && isAboveTemplate(f.template, f.percent)
  const blocked = above && !canAbove
  const submit = () => {
    setTried(true)
    if (Object.values(missing).some(Boolean) || blocked) return
    const unchanged = defaults.signatory && f.signatory.trim() === defaults.signatory[locale]
    onSubmit({ ...f, signatory: f.signatory.trim(), signatoryName: unchanged ? defaults.signatory : undefined, email: f.email.trim() })
  }
  const err = (k) => tried && missing[k]
  const opt = (keys, ns) => keys.map((k) => ({ value: k, label: t(`${ns}.${k}`) }))

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="lg" data-slot="request-issue-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('issue.title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {providerName} · <bdi dir="ltr">{providerId}</bdi>
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <GroupCard title={t('issue.terms')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor={`${id}-tpl`}>{t('issue.template')}</FieldLabel>
                <ResponsiveSelect id={`${id}-tpl`} value={f.template} onValueChange={changeTemplate} options={opt(TEMPLATE_KEYS, 'templates')} title={t('issue.template')} className="w-full" />
              </Field>
              <Field data-invalid={err('percent') || undefined} data-tour="contract-commission">
                <FieldLabel htmlFor={`${id}-pct`}>{t(`commission.items.${tpl.item}`)}</FieldLabel>
                <PercentInput id={`${id}-pct`} value={f.percent} onChange={set('percent')} invalid={err('percent') || above} describedBy={`${id}-pct-hint`} />
                {err('percent') ? (
                  <FieldError id={`${id}-pct-hint`}>{t('issue.errorCommission')}</FieldError>
                ) : (
                  <FieldDescription id={`${id}-pct-hint`} className={above ? 'text-warning-soft-foreground' : undefined}>
                    {above ? t('issue.above', { pct: toPercent(tpl.rate) }) : t(`templateHint.${f.template}`)}
                  </FieldDescription>
                )}
              </Field>
            </div>
            <Separator />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor={`${id}-starts`}>{t('issue.starts')}</FieldLabel>
                <ResponsiveSelect id={`${id}-starts`} value={f.starts} onValueChange={set('starts')} options={opt(STARTS, 'contract.startsValue')} title={t('issue.starts')} className="w-full" />
              </Field>
              <Field>
                <FieldLabel htmlFor={`${id}-term`}>{t('issue.term')}</FieldLabel>
                <ResponsiveSelect id={`${id}-term`} value={f.term} onValueChange={set('term')} options={opt(TERMS, 'contract.termValue')} title={t('issue.term')} className="w-full" />
              </Field>
            </div>
          </GroupCard>
          <GroupCard title={t('issue.signing')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={err('signatory') || undefined}>
                <FieldLabel htmlFor={`${id}-sig`}>{t('issue.signatory')}</FieldLabel>
                <Input id={`${id}-sig`} value={f.signatory} onChange={(e) => set('signatory')(e.target.value)} autoComplete="off" aria-invalid={err('signatory') || undefined} />
                {err('signatory') && <FieldError>{t('issue.errorSignatory')}</FieldError>}
              </Field>
              <Field data-invalid={err('email') || undefined}>
                <FieldLabel htmlFor={`${id}-email`}>{t('issue.email')}</FieldLabel>
                <Input id={`${id}-email`} type="email" dir="ltr" value={f.email} onChange={(e) => set('email')(e.target.value)} autoComplete="off" aria-invalid={err('email') || undefined} className="text-start" />
                {err('email') && <FieldError>{t('issue.errorEmail')}</FieldError>}
              </Field>
            </div>
            <Separator />
            <ChoiceRow id={`${id}-nafath`} label={t('issue.nafath')} checked={f.nafath} onCheckedChange={(v) => set('nafath')(Boolean(v))} />
            <Separator />
            <ChoiceRow id={`${id}-stamp`} label={t('issue.stamped')} checked={f.stamped} onCheckedChange={(v) => set('stamped')(Boolean(v))} />
            {err('signing') && <FieldError>{t('issue.errorSigning')}</FieldError>}
          </GroupCard>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('issue.cancel')}</Button>
          </ResponsiveDialogClose>
          <FlowAction action={{ label: t('issue.send'), onClick: submit, disabledReason: blocked ? t('deny.commission') : undefined, tour: 'dialog-confirm' }} />
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/** Alert Dialog 440 (Activate provider 25:11314; approve signature & stamp uses the same pattern). */
export function ConfirmAlert({ open, onOpenChange, title, description, back, confirm, onConfirm, slot }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent data-slot={slot} onEscapeKeyDown={() => onOpenChange(false)}>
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
