'use client'

// Admin team dialogs (A 51:9049 overlays; WAVE9_MAP §9.1–9.4, §10, §15, lead decisions 4, 6, 8):
// - Invite admin (Dialog 512, 51:9381 / 53:20383): «الاسم» · «الإيميل» + «الجوال» (Phone Input Group) · «الدور» Select +
//   the role's hint · Alert Info two-step; footer «إلغاء» · Primary «أرسل الدعوة» → AD-11 + audit → toast «انرسلت الدعوة ·
//   سلطان الدوسري · الدعم». Opens with the drawn sample filled in (Sultan Al-Dosari, Support).
// - Change role (Dialog 512, 51:9533) → Confirm role (Alert 440, 51:9711, «شوف سجل التدقيق») → signed out + audit → toast
//   «تغيّر الدور · سارة العنزي · المالية» (stays on the admin page). The drawn sample (Sara → Finance + reason) is filled
//   in for Sara only.
// - Pause admin (Dialog 512, destructive, 51:9805): «السبب» Select + «ملاحظة للفريق» Textarea → Destructive «أوقف الحساب»
//   → tickets to the team lead + audit → toast «انوقف الحساب · سارة العنزي طلعت من كل الأجهزة» → Admin team.
// - Restore / Cancel invite (Alert 440, §15 gaps) → toast + audit.
// Every Alert closes on Escape (onEscapeKeyDown, the DS AlertDialog blocks it). Bottom Sheets below md.
import * as React from 'react'
import { useFlowFocusReturn } from '@/lib/focus-return'
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { useStore } from '@/lib/store/use-store'
import { ROLES } from '@/lib/domain/roles'
import { useCurrentUser } from '@/lib/domain/session'
import {
  DRAWN_INVITE,
  PAUSE_REASONS,
  ROLE_HINTS,
  adminById,
  cancelInvite,
  changeAdminRole,
  inviteAdmin,
  inviteErrors,
  pauseAdmin,
  pauseErrors,
  pauseTicketOwner,
  resendInvite,
  resumeAdmin,
  roleChangeErrors,
  sendPasswordLink,
  signOutEverywhere,
} from '@/lib/domain/settings-team'
import { notify } from '@/components/nabdi/notify'
import { PhoneInput } from '@/components/nabdi/phone-input'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useTeamText } from './text'
import { auditLogHref } from '@/lib/domain/audit-log'

const RLM = '‏'
/** Re-initialise a dialog's form each time it opens (pattern of the Wave 8 dialogs). */
function useOpenReset(open, reset) {
  const [was, setWas] = React.useState(open)
  if (open !== was) {
    setWas(open)
    if (open) reset()
  }
}

/* ------------------------------------------------------------------ Invite admin */

const drawnInvite = (locale) => ({ name: DRAWN_INVITE.name[locale] ?? DRAWN_INVITE.name.ar, email: DRAWN_INVITE.email, mobile: DRAWN_INVITE.mobile, role: DRAWN_INVITE.role })

export function InviteDialog({ open, onOpenChange }) {
  const t = useTranslations('settings.team.invite')
  const x = useTeamText()
  const uid = React.useId()
  const state = useStore()
  const [form, setForm] = React.useState(() => drawnInvite(x.locale))
  const [tried, setTried] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  useOpenReset(open, () => {
    setForm(drawnInvite(x.locale))
    setTried(false)
    setBusy(false)
  })
  const errors = inviteErrors(state, form)
  const show = (k) => tried && errors[k]
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const close = () => onOpenChange(false)
  const send = () => {
    setTried(true)
    if (Object.keys(errors).length) return
    setBusy(true)
    const res = inviteAdmin(form)
    close()
    if (!res) return notify.error(t('error'))
    notify.success(t('toast'), { description: t('toastBody', { name: x.pick(res.name), role: x.role(res.role) }) })
  }
  const emailError = errors.email === 'duplicate' ? t('errors.emailDuplicate') : t('errors.emailFormat')
  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !o && close()}>
      <ResponsiveDialogContent size="default" data-testid="invite-admin">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('sub')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Field data-invalid={show('name') ? true : undefined}>
            <FieldLabel htmlFor={`${uid}-name`}>{t('name')}</FieldLabel>
            <Input id={`${uid}-name`} value={form.name} onChange={set('name')} autoComplete="off" aria-invalid={show('name') ? true : undefined} />
            {show('name') && <FieldError>{t('errors.name')}</FieldError>}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={show('email') ? true : undefined}>
              <FieldLabel htmlFor={`${uid}-email`}>{t('email')}</FieldLabel>
              <Input id={`${uid}-email`} type="email" dir="ltr" className="text-start" value={form.email} onChange={set('email')} autoComplete="off" aria-invalid={show('email') ? true : undefined} />
              {show('email') && <FieldError>{emailError}</FieldError>}
            </Field>
            <Field data-invalid={show('mobile') ? true : undefined}>
              <FieldLabel htmlFor={`${uid}-mobile`}>{t('mobile')}</FieldLabel>
              <PhoneInput id={`${uid}-mobile`} value={form.mobile} onChange={set('mobile')} aria-label={t('mobile')} aria-invalid={show('mobile') ? true : undefined} />
              {show('mobile') && <FieldError>{t('errors.mobile')}</FieldError>}
            </Field>
          </div>
          <Field data-invalid={show('role') ? true : undefined}>
            <FieldLabel htmlFor={`${uid}-role`}>{t('role')}</FieldLabel>
            <ResponsiveSelect
              id={`${uid}-role`}
              value={form.role}
              onValueChange={set('role')}
              title={t('role')}
              placeholder={t('rolePlaceholder')}
              invalid={Boolean(show('role'))}
              options={ROLES.map((r) => ({ value: r, label: x.role(r) }))}
              className="w-full"
            />
            {show('role') ? <FieldError>{t('errors.role')}</FieldError> : form.role && <FieldDescription>{x.pick(ROLE_HINTS[form.role])}</FieldDescription>}
          </Field>
          <Alert variant="info">
            <AlertDescription>{t('twoStep')}</AlertDescription>
          </Alert>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button variant="outline" onClick={close}>
            {t('cancel')}
          </Button>
          <Button data-tour="dialog-confirm" onClick={send} loading={busy}>
            {t('send')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ------------------------------------------------------------------ Change role → Confirm role */

const DRAWN_ROLE = { adminId: 'AD-07', from: 'support', to: 'finance', reason: { ar: 'انتقلت لفريق المالية من بداية شعبان.', en: 'She is moving to the finance team from the start of Shaaban.' } }

export function ChangeRoleFlow({ admin, open, onOpenChange }) {
  const t = useTranslations('settings.team.role')
  const x = useTeamText()
  const uid = React.useId()
  const state = useStore()
  const acting = useCurrentUser()?.id ?? null
  const initial = React.useCallback(() => {
    if (admin?.id === DRAWN_ROLE.adminId && admin.role === DRAWN_ROLE.from) return { role: DRAWN_ROLE.to, reason: DRAWN_ROLE.reason[x.locale] }
    return { role: '', reason: '' }
  }, [admin, x.locale])
  const [step, setStep] = React.useState('edit')
  useFlowFocusReturn(open) // edit → confirm: focus goes back to the opener when the flow closes (WAVE10 m6)
  const [form, setForm] = React.useState(initial)
  const [tried, setTried] = React.useState(false)
  useOpenReset(open, () => {
    setStep('edit')
    setForm(initial())
    setTried(false)
  })
  if (!admin) return null
  const errors = roleChangeErrors(state, acting, { adminId: admin.id, role: form.role, reason: form.reason })
  const show = (k) => tried && errors[k]
  const close = () => onOpenChange(false)
  const review = () => {
    setTried(true)
    if (!errors.role && !errors.reason) setStep('confirm')
  }
  const confirm = () => {
    const res = changeAdminRole({ adminId: admin.id, role: form.role, reason: form.reason })
    close()
    if (!res) return notify.error(t('error'))
    notify.success(t('toast'), { description: t('toastBody', { name: x.name(admin), role: x.role(res.to) }) })
  }
  const she = x.she(admin)
  const id = `${x.locale === 'ar' ? RLM : ''}${admin.id}`
  return (
    <>
      <ResponsiveDialog open={open && step === 'edit'} onOpenChange={(o) => !o && close()}>
        <ResponsiveDialogContent size="default" data-testid="change-role">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>{t('title', { name: x.name(admin) })}</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>{t('sub', { id })}</ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <ResponsiveDialogBody className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor={`${uid}-current`}>{t('current')}</FieldLabel>
                <Input id={`${uid}-current`} value={x.role(admin.role)} disabled readOnly />
              </Field>
              <Field data-invalid={show('role') ? true : undefined}>
                <FieldLabel htmlFor={`${uid}-next`}>{t('next')}</FieldLabel>
                <ResponsiveSelect
                  id={`${uid}-next`}
                  value={form.role || undefined}
                  onValueChange={(v) => setForm((f) => ({ ...f, role: v }))}
                  title={t('next')}
                  placeholder={t('errors.role')}
                  invalid={Boolean(show('role'))}
                  options={ROLES.filter((r) => r !== admin.role).map((r) => ({ value: r, label: x.role(r) }))}
                  className="w-full"
                />
                {show('role') && <FieldError>{t(errors.role === 'same' ? 'errors.same' : 'errors.role')}</FieldError>}
              </Field>
            </div>
            <Field data-invalid={show('reason') ? true : undefined}>
              <FieldLabel htmlFor={`${uid}-reason`}>{t('reason')}</FieldLabel>
              <Textarea id={`${uid}-reason`} value={form.reason} placeholder={t('reasonPlaceholder')} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} aria-invalid={show('reason') ? true : undefined} />
              {show('reason') && <FieldError>{t('errors.reason')}</FieldError>}
            </Field>
            <p className="type-caption text-muted-foreground">{t('caption', { she })}</p>
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <Button variant="outline" onClick={close}>
              {t('cancel')}
            </Button>
            <Button onClick={review}>{t('continue')}</Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      <AlertDialog open={open && step === 'confirm'} onOpenChange={(o) => !o && close()}>
        <AlertDialogContent size="confirm" data-testid="confirm-role" onEscapeKeyDown={() => setStep('edit')}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('confirmTitle', { name: x.first(admin) })}</AlertDialogTitle>
            <AlertDialogDescription>{t('confirmBody', { she, from: x.role(admin.role), to: form.role ? x.role(form.role) : '' })}</AlertDialogDescription>
            <Button variant="link" size="sm" asChild className="self-start px-0">
              <Link href={auditLogHref(admin.id)}>{t('audit')}</Link>
            </Button>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setStep('edit')}>
              {t('back')}
            </Button>
            <AlertDialogAction onClick={confirm}>{t('confirm')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

/* ------------------------------------------------------------------ Pause admin (destructive) */

const DRAWN_PAUSE = { adminId: 'AD-07', reason: 'leave', note: { ar: 'إجازة لين 1 رمضان. نرجّع الحساب لما ترجع.', en: 'On leave until 1 Ramadan. We will restore the account when she is back.' } }

export function PauseDialog({ admin, open, onOpenChange, onDone }) {
  const t = useTranslations('settings.team.pause')
  const x = useTeamText()
  const uid = React.useId()
  const state = useStore()
  const acting = useCurrentUser()?.id ?? null
  const initial = React.useCallback(() => (admin?.id === DRAWN_PAUSE.adminId ? { reason: DRAWN_PAUSE.reason, note: DRAWN_PAUSE.note[x.locale] } : { reason: '', note: '' }), [admin, x.locale])
  const [form, setForm] = React.useState(initial)
  const [tried, setTried] = React.useState(false)
  useOpenReset(open, () => {
    setForm(initial())
    setTried(false)
  })
  if (!admin) return null
  const errors = pauseErrors(state, acting, { adminId: admin.id, reason: form.reason })
  const show = (k) => tried && errors[k]
  const close = () => onOpenChange(false)
  const she = x.she(admin)
  const toLead = pauseTicketOwner(state, admin.id, null) != null
  const confirm = () => {
    setTried(true)
    if (errors.reason) return
    const res = pauseAdmin({ adminId: admin.id, reason: form.reason, note: form.note })
    close()
    if (!res) return notify.error(t('error'))
    notify.success(t('toast'), { description: t('toastBody', { she, name: x.name(admin) }) })
    onDone?.(res)
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !o && close()}>
      <ResponsiveDialogContent size="default" data-testid="pause-admin">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title', { name: x.name(admin) })}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t(toLead ? 'sub' : 'subToYou', { she })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Field data-invalid={show('reason') ? true : undefined}>
            <FieldLabel htmlFor={`${uid}-reason`}>{t('reason')}</FieldLabel>
            <ResponsiveSelect
              id={`${uid}-reason`}
              value={form.reason || undefined}
              onValueChange={(v) => setForm((f) => ({ ...f, reason: v }))}
              title={t('reason')}
              placeholder={t('reasonPlaceholder')}
              invalid={Boolean(show('reason'))}
              options={Object.entries(PAUSE_REASONS).map(([k, v]) => ({ value: k, label: x.pick(v) }))}
              className="w-full"
            />
            {show('reason') && <FieldError>{t('errors.reason')}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor={`${uid}-note`}>{t('note')}</FieldLabel>
            <Textarea id={`${uid}-note`} value={form.note} placeholder={t('notePlaceholder')} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} />
          </Field>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button variant="outline" onClick={close}>
            {t('cancel')}
          </Button>
          <Button variant="destructive" onClick={confirm}>
            {t('confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ------------------------------------------------------------------ Restore · Cancel invite (Alert 440, §15) */

function SimpleAlert({ open, onOpenChange, testid, title, body, back, confirm, destructive, onConfirm }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="confirm" tone={destructive ? 'destructive' : 'default'} data-testid={testid} onEscapeKeyDown={() => onOpenChange(false)}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{body}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {back}
          </Button>
          <AlertDialogAction onClick={onConfirm}>{confirm}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function ResumeAlert({ admin, open, onOpenChange }) {
  const t = useTranslations('settings.team.resume')
  const x = useTeamText()
  if (!admin) return null
  const confirm = () => {
    const res = resumeAdmin({ adminId: admin.id })
    onOpenChange(false)
    if (!res) return notify.error(t('error'))
    notify.success(t('toast'), { description: x.name(admin) })
  }
  return <SimpleAlert open={open} onOpenChange={onOpenChange} testid="resume-admin" title={t('title', { name: x.name(admin) })} body={t('body', { she: x.she(admin) })} back={t('back')} confirm={t('confirm')} onConfirm={confirm} />
}

export function CancelInviteAlert({ admin, open, onOpenChange, onDone }) {
  const t = useTranslations('settings.team.cancelInvite')
  const x = useTeamText()
  if (!admin) return null
  const confirm = () => {
    const name = x.name(admin)
    const res = cancelInvite({ adminId: admin.id })
    onOpenChange(false)
    if (!res) return notify.error(t('error'))
    notify.success(t('toast'), { description: name })
    onDone?.(res)
  }
  return <SimpleAlert open={open} onOpenChange={onOpenChange} testid="cancel-invite" destructive title={t('title', { name: x.name(admin) })} body={t('body', { she: x.she(admin) })} back={t('back')} confirm={t('confirm')} onConfirm={confirm} />
}

/* ------------------------------------------------------------------ one hook for the list and the admin page */

/**
 * → { open(kind, adminId), resend(admin), password(admin), signOut(admin), dialogs }. kind: 'invite' | 'role' | 'pause' |
 * 'resume' | 'cancel'. afterPause / afterCancel: 'team' → back to the Admin team list (Figma: Paused toast → Admin team).
 */
export function useAdminActions({ afterPause, afterCancel } = {}) {
  const tInvite = useTranslations('settings.team.invite')
  const tPass = useTranslations('settings.team.password')
  const tSess = useTranslations('settings.team.sessions')
  const x = useTeamText()
  const router = useRouter()
  const [dlg, setDlg] = React.useState({ kind: null, id: null })
  const admin = useStore((s) => (dlg.id ? adminById(s, dlg.id) : null))
  // Keep the last admin while a dialog animates out (the record may change or leave the list on confirm).
  const [last, setLast] = React.useState(null)
  if (admin && admin !== last) setLast(admin)
  const shown = admin ?? last
  const open = React.useCallback((kind, adminId = null) => setDlg({ kind, id: adminId }), [])
  const onOpenChange = (o) => !o && setDlg((d) => ({ ...d, kind: null }))
  const is = (k) => dlg.kind === k

  const resend = (a) => {
    const res = resendInvite({ adminId: a.id })
    if (!res) return notify.error(tInvite('error'))
    notify.success(tInvite('toast'), { description: tInvite('toastBody', { name: x.name(a), role: x.role(a.role) }) })
  }
  const password = (a) => {
    const res = sendPasswordLink({ adminId: a.id })
    if (!res) return notify.error(tPass('error'))
    notify.success(tPass('toast'), { description: tPass('toastBody', { name: x.name(a) }) })
  }
  const signOut = (a) => {
    const res = signOutEverywhere({ adminId: a.id })
    if (!res) return notify.error(tSess('error'))
    notify.success(tSess('toast', { she: x.she(a) }), { description: tSess('toastBody', { name: x.name(a), n: res.devices }) })
  }
  const dialogs = (
    <>
      <InviteDialog open={is('invite')} onOpenChange={onOpenChange} />
      <ChangeRoleFlow admin={shown} open={is('role')} onOpenChange={onOpenChange} />
      <PauseDialog admin={shown} open={is('pause')} onOpenChange={onOpenChange} onDone={() => afterPause === 'team' && router.push('/settings/team')} />
      <ResumeAlert admin={shown} open={is('resume')} onOpenChange={onOpenChange} />
      <CancelInviteAlert admin={shown} open={is('cancel')} onOpenChange={onOpenChange} onDone={() => afterCancel === 'team' && router.push('/settings/team')} />
    </>
  )
  return { open, resend, password, signOut, dialogs }
}
