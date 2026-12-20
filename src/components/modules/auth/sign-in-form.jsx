'use client'

// Sign in (Figma A 9:4375 / 768 9:5402 · EN 11:7273; states Signing in 9:8226, Wrong password 9:8575, Locked 9:8996,
// Password changed 9:10042; WAVE2_MAP §1.1, §2.1–2.3, §2.6).
// Demo (src/lib/domain/auth.js): any email + password, except `wrong` or a password shorter than 8 → Wrong password with
// the tries left; 5 misses → locked 15 minutes (fields disabled, the forgot link stays live). «خلّ الإيميل محفوظ…»
// keeps the email in prefs. Continue → spinner ~1 s → Verify code (?next= carried along).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { PasswordInput } from '@/components/nabdi/password-input'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { useStore, useHydrated } from '@/lib/store/use-store'
import { write } from '@/lib/store/store'
import { attemptSignIn, lockLeft, lockMinutes, isEmail, withNext, DEMO_EMAIL, DEMO_PASSWORD } from '@/lib/domain/auth'
import { AuthTitle, AuthNote, FAKE_DELAY, useTick, WithSearch } from './auth-parts'

/** Work email: DS Input Group with the `sms` icon; the address stays LTR inside Arabic. */
export function EmailInput({ id, invalid, describedBy, ...props }) {
  return (
    <InputGroup>
      <InputGroupAddon>
        <Icon name="sms" />
      </InputGroupAddon>
      <InputGroupInput
        id={id}
        type="email"
        inputMode="email"
        autoComplete="username"
        dir="ltr"
        className="text-start rtl:text-end"
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        {...props}
      />
    </InputGroup>
  )
}

/** Field check for the email (no error look is drawn: DS Field errors). → error key | null */
export const emailError = (v) => (!String(v ?? '').trim() ? 'emailRequired' : !isEmail(v) ? 'emailInvalid' : null)

const clearForgotReset = () => write((s) => void (s.session.reset = null))

function SignInForm({ search }) {
  const t = useTranslations('auth.signIn')
  const router = useRouter()
  const hydrated = useHydrated()
  const lockedUntil = useStore((s) => s.session.signIn?.lockedUntil ?? null)
  const remembered = useStore((s) => s.prefs.rememberedEmail ?? null)

  // Untouched → the remembered email (prefs, once the browser document is in), else the drawn demo email.
  const [typed, setEmail] = React.useState(null)
  const email = typed ?? (hydrated && remembered ? remembered : DEMO_EMAIL)
  const [password, setPassword] = React.useState(DEMO_PASSWORD) // drawn filled (12 dots)
  const [remember, setRemember] = React.useState(true) // drawn checked
  const [loading, setLoading] = React.useState(false)
  const [wrong, setWrong] = React.useState(null) // tries left after a wrong password
  const [errors, setErrors] = React.useState({}) // { email?: key, password?: key }
  const passwordRef = React.useRef(null)
  const timer = React.useRef(null)

  React.useEffect(() => () => window.clearTimeout(timer.current), [])

  const lockedNow = hydrated && lockedUntil != null
  const [now] = useTick(lockedNow)
  const msLeft = lockedNow ? lockLeft({ lockedUntil }, now) : 0
  const locked = msLeft > 0

  const onSubmit = (e) => {
    e.preventDefault()
    if (loading || locked) return
    const next = {}
    const ee = emailError(email)
    if (ee) next.email = ee
    if (!password) next.password = 'passwordRequired'
    setErrors(next)
    if (next.email || next.password) {
      document.getElementById(next.email ? 'sign-in-email' : 'sign-in-password')?.focus()
      return
    }
    setLoading(true)
    timer.current = window.setTimeout(() => {
      const result = attemptSignIn({ email, password, remember })
      if (result.ok) {
        router.push(withNext('/sign-in/verify', search.next))
        return
      }
      setLoading(false)
      if (result.reason === 'wrong') {
        setWrong(result.triesLeft)
        window.requestAnimationFrame(() => passwordRef.current?.focus())
      } else setWrong(null)
    }, FAKE_DELAY)
  }

  // One form alert under the title: Locked (warning) › Wrong password (destructive) › Password changed (success).
  let alert = null
  if (locked) alert = { variant: 'warning', text: t('locked', { minutes: lockMinutes(msLeft) }), slot: 'locked' }
  else if (wrong != null) alert = { variant: 'destructive', text: t('wrong', { count: wrong }), slot: 'wrong' }
  else if (search.changed) alert = { variant: 'success', text: t('changed'), slot: 'changed' }

  const invalidPassword = wrong != null && !locked
  return (
    <>
      <AuthTitle title={t('title')} sub={t('sub')} />
      {alert ? (
        <Alert variant={alert.variant} live={alert.slot !== 'changed'} data-state={alert.slot} data-tour="sign-in-alert">
          <AlertTitle>{alert.text}</AlertTitle>
        </Alert>
      ) : null}
      <form className="flex flex-col gap-6" onSubmit={onSubmit} noValidate data-tour="sign-in-form">
        <div className="flex flex-col gap-4">
          <Field data-disabled={locked || undefined} data-invalid={errors.email ? true : undefined}>
            <FieldLabel htmlFor="sign-in-email">{t('email')}</FieldLabel>
            <EmailInput
              id="sign-in-email"
              name="email"
              value={email}
              disabled={locked}
              invalid={Boolean(errors.email)}
              describedBy={errors.email ? 'sign-in-email-error' : undefined}
              onChange={(e) => {
                setEmail(e.target.value)
                if (errors.email) setErrors((x) => ({ ...x, email: undefined }))
              }}
            />
            {errors.email ? <FieldError id="sign-in-email-error">{t(`errors.${errors.email}`)}</FieldError> : null}
          </Field>
          <Field data-disabled={locked || undefined} data-invalid={errors.password || invalidPassword ? true : undefined}>
            <FieldLabel htmlFor="sign-in-password">{t('password')}</FieldLabel>
            <PasswordInput
              id="sign-in-password"
              name="password"
              ref={passwordRef}
              value={password}
              disabled={locked}
              aria-invalid={errors.password || invalidPassword ? true : undefined}
              aria-describedby={errors.password ? 'sign-in-password-error' : undefined}
              onChange={(e) => {
                setPassword(e.target.value)
                if (errors.password) setErrors((x) => ({ ...x, password: undefined }))
              }}
            />
            {errors.password ? <FieldError id="sign-in-password-error">{t(`errors.${errors.password}`)}</FieldError> : null}
          </Field>
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <ChoiceRow
              id="sign-in-remember"
              label={t('remember')}
              checked={remember}
              disabled={locked}
              onCheckedChange={(v) => setRemember(v === true)}
              className="w-auto items-center max-lg:min-h-11 lg:min-h-0"
            />
            <Button variant="link" size="sm" asChild data-tour="sign-in-forgot">
              <Link href={withNext('/forgot-password', search.next)} onClick={clearForgotReset}>
                {t('forgot')}
              </Link>
            </Button>
          </div>
        </div>
        <Button type="submit" className="w-full" loading={loading} disabled={locked} data-tour="sign-in-submit">
          {t('submit')}
        </Button>
      </form>
      <AuthNote>{t('note')}</AuthNote>
    </>
  )
}

export function SignInPage() {
  return <WithSearch Form={SignInForm} />
}
