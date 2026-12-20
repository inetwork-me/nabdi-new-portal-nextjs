'use client'

// Verify code (Figma A 9:5012 / 768 9:5600 · EN 11:7502; states Wrong code 9:9356, Verifying 9:9696; toasts Code sent
// 9:10488, New code 9:10510; WAVE2_MAP §1.2, §2.4, §2.5, §2.7).
// Demo: any 6 digits except 000000. A wrong code → red boxes + «الرمز غلط. باقي لك …»; after 3 wrong codes a new code
// goes out on its own. «رمز جديد بعد 0:45» counts down, then «أرسل رمز جديد». The code is valid 5 minutes.
// Verify → spinner → signIn() → ?next= (same-site path) or the Dashboard. No pending sign-in → back to Sign in.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { notify } from '@/components/nabdi/notify'
import { useStore, useHydrated } from '@/lib/store/use-store'
import {
  verifySignInCode,
  resendSignInCode,
  cancelSignIn,
  resendLeft,
  isCodeShape,
  safeNext,
  withNext,
  PHONE_END,
} from '@/lib/domain/auth'
import { AuthTitle, AuthNote, AuthActions, BackButton, CodeBlock, FAKE_DELAY, useTick, WithSearch } from './auth-parts'

/** The code error line for a verify result (shared with Forgot step 2). */
export function codeErrorText(t, result) {
  if (!result || result.ok) return null
  if (result.reason === 'wrong') return result.resent ? t('errors.resent') : t('errors.wrong', { count: result.triesLeft })
  if (result.reason === 'expired') return t('errors.expired')
  return t('errors.shape')
}

function VerifyForm({ search }) {
  const t = useTranslations('auth.verify')
  const tt = useTranslations('auth.toasts')
  const router = useRouter()
  const hydrated = useHydrated()
  const pending = useStore((s) => s.session.signIn?.pending ?? null)
  const [code, setCode] = React.useState('')
  const [result, setResult] = React.useState(null)
  const [loading, setLoading] = React.useState(false)
  const leaving = React.useRef(false)
  const timer = React.useRef(null)
  const [now, refresh] = useTick(Boolean(pending))
  const secondsLeft = pending ? resendLeft(pending.sentAt, now) : 45

  // Opened without a sign-in in progress (reload after finishing, a bookmark) → Sign in.
  React.useEffect(() => {
    if (hydrated && !pending && !leaving.current) router.replace(withNext('/sign-in', search.next))
  }, [hydrated, pending, router, search.next])
  React.useEffect(() => () => window.clearTimeout(timer.current), [])

  const newCodeToast = () => notify.info(tt('newCode.title'), { description: tt('newCode.body', { end: PHONE_END }) })

  const onSubmit = (e) => {
    e.preventDefault()
    if (loading) return
    if (!isCodeShape(code)) {
      setResult({ ok: false, reason: 'shape' })
      return
    }
    setLoading(true)
    timer.current = window.setTimeout(() => {
      leaving.current = true
      const r = verifySignInCode(code)
      if (r.ok) {
        router.replace(safeNext(search.next))
        return
      }
      leaving.current = false
      setLoading(false)
      setResult(r)
      if (r.resent) {
        newCodeToast()
        refresh()
      }
    }, FAKE_DELAY)
  }

  const resend = () => {
    resendSignInCode('sms+email')
    setResult(null)
    setCode('')
    refresh()
    newCodeToast()
  }
  const sendToEmail = () => {
    resendSignInCode('email')
    setResult(null)
    refresh()
    notify.info(tt('codeSent'), { description: pending?.email })
  }
  const back = () => {
    leaving.current = true
    cancelSignIn()
    router.replace(withNext('/sign-in', search.next))
  }

  const error = codeErrorText(t, result)
  return (
    <>
      <AuthTitle title={t('title')} sub={t('sub', { end: PHONE_END })} />
      <form className="flex flex-col gap-6" onSubmit={onSubmit} noValidate data-tour="verify-form">
        <CodeBlock
          id="verify-code"
          value={code}
          onChange={(v) => {
            setCode(v)
            if (result) setResult(null)
          }}
          error={error}
          invalid={Boolean(error)}
          disabled={loading}
          secondsLeft={secondsLeft}
          onResend={resend}
          link={
            <Button type="button" variant="link" size="sm" onClick={sendToEmail} disabled={loading} data-tour="verify-email-instead">
              {t('emailInstead')}
            </Button>
          }
        />
        <AuthActions>
          <BackButton onClick={back} disabled={loading}>
            {t('back')}
          </BackButton>
          <Button type="submit" loading={loading} data-tour="verify-submit">
            <Icon name="shield-tick" size={16} />
            {t('submit')}
          </Button>
        </AuthActions>
      </form>
      <AuthNote icon="shield-tick">{t('note')}</AuthNote>
    </>
  )
}

export function VerifyPage() {
  return <WithSearch Form={VerifyForm} />
}
