'use client'

// Forgot password = one route, three steps (Figma A 9:5799 / 9:6126 / 9:6474 + 768 + EN twins; WAVE2_MAP §1.3–1.5).
// The step comes from the store (session.reset), so a reload stays on it:
//   no reset → 1 Email · reset sent → 2 Code · reset verified → 3 New password.
// Step 3 rules are live-checked (12+ characters, a number and a symbol, not one of the last 5). Save → Sign in with the
// Password changed alert (?changed=1, ?next= kept).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { PasswordInput } from '@/components/nabdi/password-input'
import { notify } from '@/components/nabdi/notify'
import { useStore, useHydrated } from '@/lib/store/use-store'
import { write } from '@/lib/store/store'
import { cn } from '@/lib/utils'
import {
  requestReset,
  verifyResetCode,
  resendResetCode,
  unverifyReset,
  resendLeft,
  isCodeShape,
  passwordRules,
  passwordOk,
  setNewPassword,
  withNext,
  RULE_KEYS,
  DEMO_EMAIL,
  PHONE_END,
} from '@/lib/domain/auth'
import { AuthTitle, AuthNote, AuthActions, BackButton, CodeBlock, FAKE_DELAY, useTick, WithSearch } from './auth-parts'
import { EmailInput, emailError } from './sign-in-form'
import { codeErrorText } from './verify-form'

const STEP_KEYS = ['email', 'code', 'new']
const cancelReset = () => write((s) => void (s.session.reset = null))

/** The 3-step stepper as drawn («Register steps» 9:6089): 28 markers + label beside, 2 px connectors that flex. */
function ResetSteps({ current }) {
  const t = useTranslations('auth.forgot.steps')
  return (
    <ol aria-label={t('label')} className="flex items-center gap-2" data-slot="reset-steps">
      {STEP_KEYS.map((key, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'upcoming'
        return (
          <React.Fragment key={key}>
            <li aria-current={state === 'current' ? 'step' : undefined} className="flex shrink-0 items-center gap-2" data-state={state}>
              <span
                aria-hidden="true"
                className={cn(
                  'flex size-7 items-center justify-center rounded-full type-label-xs tabular-nums',
                  state === 'upcoming' ? 'border border-border bg-card text-muted-foreground' : 'bg-primary text-primary-foreground',
                )}
              >
                {state === 'done' ? <Icon name="tick-circle" size={16} /> : i + 1}
              </span>
              <span className={state === 'current' ? 'type-label-sm text-foreground' : 'type-body-sm text-muted-foreground'}>
                {t(key)}
                {state !== 'upcoming' ? <span className="sr-only"> ({t(state === 'done' ? 'done' : 'current')})</span> : null}
              </span>
            </li>
            {i < STEP_KEYS.length - 1 ? (
              <li role="presentation" aria-hidden="true" className={cn('h-0.5 min-w-4 flex-1 rounded-full', i < current ? 'bg-primary' : 'bg-border')} />
            ) : null}
          </React.Fragment>
        )
      })}
    </ol>
  )
}

/* ---------------- 1 · Email ---------------- */

function EmailStep({ email, setEmail, next }) {
  const t = useTranslations('auth.forgot.email')
  const te = useTranslations('auth.signIn.errors')
  const [error, setError] = React.useState(null)
  const [loading, setLoading] = React.useState(false)
  const timer = React.useRef(null)
  React.useEffect(() => () => window.clearTimeout(timer.current), [])

  const onSubmit = (e) => {
    e.preventDefault()
    if (loading) return
    const err = emailError(email)
    setError(err)
    if (err) {
      document.getElementById('forgot-email')?.focus()
      return
    }
    setLoading(true)
    timer.current = window.setTimeout(() => requestReset(email), FAKE_DELAY)
  }
  return (
    <>
      <ResetSteps current={0} />
      <AuthTitle title={t('title')} sub={t('sub')} />
      <form className="flex flex-col gap-6" onSubmit={onSubmit} noValidate data-tour="forgot-email-form">
        <Field data-invalid={error ? true : undefined}>
          <FieldLabel htmlFor="forgot-email">{t('label')}</FieldLabel>
          <EmailInput
            id="forgot-email"
            name="email"
            value={email}
            invalid={Boolean(error)}
            describedBy={error ? 'forgot-email-error' : undefined}
            onChange={(e) => {
              setEmail(e.target.value)
              if (error) setError(null)
            }}
          />
          {error ? <FieldError id="forgot-email-error">{te(error)}</FieldError> : null}
        </Field>
        <AuthActions>
          <BackButton href={withNext('/sign-in', next)}>{t('back')}</BackButton>
          <Button type="submit" loading={loading} data-tour="forgot-send">
            {t('submit')}
          </Button>
        </AuthActions>
      </form>
    </>
  )
}

/* ---------------- 2 · Code ---------------- */

function CodeStep({ reset }) {
  const t = useTranslations('auth.forgot.code')
  const tv = useTranslations('auth.verify')
  const tt = useTranslations('auth.toasts')
  const [code, setCode] = React.useState('')
  const [result, setResult] = React.useState(null)
  const [loading, setLoading] = React.useState(false)
  const timer = React.useRef(null)
  const [now, refresh] = useTick(true)
  React.useEffect(() => () => window.clearTimeout(timer.current), [])

  const newCodeToast = () => notify.info(tt('newCode.title'), { description: tt('newCode.body', { end: PHONE_END }) })
  const resend = () => {
    resendResetCode()
    setResult(null)
    setCode('')
    refresh()
    newCodeToast()
  }
  const onSubmit = (e) => {
    e.preventDefault()
    if (loading) return
    if (!isCodeShape(code)) {
      setResult({ ok: false, reason: 'shape' })
      return
    }
    setLoading(true)
    timer.current = window.setTimeout(() => {
      const r = verifyResetCode(code)
      if (r.ok) return // the store moves the flow to step 3
      setLoading(false)
      setResult(r)
      if (r.resent) {
        newCodeToast()
        refresh()
      }
    }, FAKE_DELAY)
  }
  const error = codeErrorText(tv, result)
  return (
    <>
      <ResetSteps current={1} />
      <AuthTitle title={t('title')} sub={t('sub', { end: PHONE_END })} />
      <form className="flex flex-col gap-6" onSubmit={onSubmit} noValidate data-tour="forgot-code-form">
        <CodeBlock
          id="forgot-code"
          value={code}
          onChange={(v) => {
            setCode(v)
            if (result) setResult(null)
          }}
          error={error}
          invalid={Boolean(error)}
          disabled={loading}
          secondsLeft={resendLeft(reset.sentAt, now)}
          resendWhenDone={false}
          link={
            <Button type="button" variant="link" size="sm" onClick={resend} disabled={loading} data-tour="forgot-not-received">
              {t('notReceived')}
            </Button>
          }
        />
        <AuthActions>
          <BackButton onClick={cancelReset} disabled={loading}>
            {t('back')}
          </BackButton>
          <Button type="submit" loading={loading} data-tour="forgot-verify">
            {t('submit')}
          </Button>
        </AuthActions>
      </form>
    </>
  )
}

/* ---------------- 3 · New password ---------------- */

function RuleRow({ ok, failed, children }) {
  const t = useTranslations('auth.forgot.password')
  return (
    <li className={cn('flex items-center gap-2 type-body-sm', ok ? 'text-foreground' : failed ? 'text-destructive' : 'text-muted-foreground')} data-met={ok}>
      <Icon name={!ok && failed ? 'close-circle' : 'tick-circle'} size={16} className={ok ? 'text-success' : undefined} />
      <span>
        {children}
        <span className="sr-only"> ({t(ok ? 'met' : 'unmet')})</span>
      </span>
    </li>
  )
}

function PasswordStep({ next }) {
  const t = useTranslations('auth.forgot.password')
  const router = useRouter()
  const [password, setPassword] = React.useState('')
  const [confirm, setConfirm] = React.useState('')
  const [tried, setTried] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const timer = React.useRef(null)
  React.useEffect(() => () => window.clearTimeout(timer.current), [])

  const rules = passwordRules(password)
  const rulesOk = passwordOk(password)
  const passwordErr = tried && !rulesOk ? 'rules' : null
  const confirmErr = tried && rulesOk ? (!confirm ? 'confirmRequired' : confirm !== password ? 'match' : null) : null

  const onSubmit = (e) => {
    e.preventDefault()
    if (loading) return
    setTried(true)
    if (!rulesOk || !confirm || confirm !== password) {
      document.getElementById(!rulesOk ? 'forgot-new' : 'forgot-confirm')?.focus()
      return
    }
    setLoading(true)
    timer.current = window.setTimeout(() => {
      const r = setNewPassword(password, confirm)
      if (r.ok) router.replace(withNext('/sign-in', next, { changed: '1' }))
      else setLoading(false)
    }, FAKE_DELAY)
  }
  return (
    <>
      <ResetSteps current={2} />
      <AuthTitle title={t('title')} sub={t('sub')} />
      <form className="flex flex-col gap-6" onSubmit={onSubmit} noValidate data-tour="forgot-password-form">
        <div className="flex flex-col gap-4">
          <Field data-invalid={passwordErr ? true : undefined}>
            <FieldLabel htmlFor="forgot-new">{t('label')}</FieldLabel>
            <PasswordInput
              id="forgot-new"
              name="new-password"
              autoComplete="new-password"
              value={password}
              aria-invalid={passwordErr ? true : undefined}
              aria-describedby={cn('forgot-rules', passwordErr && 'forgot-new-error')}
              onChange={(e) => setPassword(e.target.value)}
            />
            {passwordErr ? <FieldError id="forgot-new-error">{t(`errors.${passwordErr}`)}</FieldError> : null}
          </Field>
          <Field data-invalid={confirmErr ? true : undefined}>
            <FieldLabel htmlFor="forgot-confirm">{t('confirm')}</FieldLabel>
            <PasswordInput
              id="forgot-confirm"
              name="confirm-password"
              autoComplete="new-password"
              value={confirm}
              aria-invalid={confirmErr ? true : undefined}
              aria-describedby={confirmErr ? 'forgot-confirm-error' : undefined}
              onChange={(e) => setConfirm(e.target.value)}
            />
            {confirmErr ? <FieldError id="forgot-confirm-error">{t(`errors.${confirmErr}`)}</FieldError> : null}
          </Field>
          <ul id="forgot-rules" aria-label={t('rulesLabel')} aria-live="polite" className="flex flex-col gap-2" data-tour="forgot-rules">
            {RULE_KEYS.map((k) => (
              <RuleRow key={k} ok={rules[k]} failed={tried}>
                {t(`rules.${k}`)}
              </RuleRow>
            ))}
          </ul>
        </div>
        <AuthActions>
          <BackButton onClick={unverifyReset} disabled={loading}>
            {t('back')}
          </BackButton>
          <Button type="submit" loading={loading} data-tour="forgot-save">
            {t('submit')}
          </Button>
        </AuthActions>
      </form>
      <AuthNote>{t('note')}</AuthNote>
    </>
  )
}

/* ---------------- flow ---------------- */

function ForgotFlow({ search }) {
  const hydrated = useHydrated()
  const reset = useStore((s) => s.session.reset ?? null)
  const remembered = useStore((s) => s.prefs.rememberedEmail ?? null)
  // Untouched → the email of the reset in progress, else the remembered one, else the drawn demo email.
  const [typed, setEmail] = React.useState(null)
  const email = typed ?? (hydrated ? (reset?.email ?? remembered ?? DEMO_EMAIL) : DEMO_EMAIL)

  const step = !hydrated || !reset ? 0 : reset.verified ? 2 : 1
  if (step === 2) return <PasswordStep next={search.next} />
  if (step === 1) return <CodeStep reset={reset} />
  return <EmailStep email={email} setEmail={setEmail} next={search.next} />
}

export function ForgotPage() {
  return <WithSearch Form={ForgotFlow} />
}
