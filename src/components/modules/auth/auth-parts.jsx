'use client'

// Shared auth parts (WAVE2_MAP §1.0 "Common parts"): title block, muted note, the two-button action row
// (Outline back + Default primary, equal width; primary rightmost in AR, last in EN), the code block (Input OTP + error
// + timer/link row) and a ticking clock for countdowns.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { Icon } from '@/components/icons'
import { Link } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { OtpField } from '@/components/nabdi/otp-field'
import { primaryRightmost } from '@/lib/reading-order'
import { authNow, mmss, CODE_LENGTH } from '@/lib/domain/auth'

/** Fake network time for the spinners (Signing in, Verifying, Send code, Save). */
export const FAKE_DELAY = 1500 // Figma Signing in → Verify: AFTER_TIMEOUT 1.5 s

/** Title (Heading 2) + subtitle (Body, muted). The page's h1. */
export function AuthTitle({ title, sub, children }) {
  return (
    <div className="flex flex-col gap-2">
      {children}
      <h1 className="type-h2 text-foreground">{title}</h1>
      {sub ? <p className="type-body text-muted-foreground">{sub}</p> : null}
    </div>
  )
}

/** Note: muted box, radius-lg, 16 icon + Body sm muted. */
export function AuthNote({ icon = 'info-circle', children }) {
  return (
    <p className="flex items-start gap-2 rounded-lg bg-muted px-4 py-3 type-body-sm text-muted-foreground">
      <Icon name={icon} size={16} className="mt-0.5" />
      <span>{children}</span>
    </p>
  )
}

/**
 * Outline back button: label + the back arrow at the end (as drawn: AR → points right, EN ← points left).
 * href → a Link (same look).
 */
export function BackButton({ href, children, className, ...props }) {
  const body = (
    <>
      {children}
      <Icon name="arrow-left" size={16} />
    </>
  )
  if (href)
    return (
      <Button variant="outline" className={className} asChild {...props}>
        <Link href={href}>{body}</Link>
      </Button>
    )
  return (
    <Button type="button" variant="outline" className={className} {...props}>
      {body}
    </Button>
  )
}

/** Two equal buttons. Children in English reading order [secondary, primary]. */
export function AuthActions({ children }) {
  const locale = useLocale()
  return <div className="flex items-center gap-3 *:min-w-0 *:flex-1">{primaryRightmost(children, locale)}</div>
}

/** Date.now() that ticks every second while `active`. */
export function useTick(active) {
  const [now, setNow] = React.useState(() => authNow())
  React.useEffect(() => {
    if (!active) return undefined
    const id = window.setInterval(() => setNow(authNow()), 1000)
    return () => window.clearInterval(id)
  }, [active])
  return [now, () => setNow(authNow())]
}

/**
 * Input OTP centred + code error (caption, destructive, centred) + the row: timer (start) and a link (end).
 * When the timer ends, the timer turns into the «أرسل رمز جديد» link (gap: not drawn).
 */
export function CodeBlock({ id, value, onChange, onComplete, error, invalid, disabled, secondsLeft, onResend, resendWhenDone = true, link }) {
  const t = useTranslations('auth.verify')
  const errorId = `${id}-error`
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-center gap-3">
        <OtpField
          id={id}
          length={CODE_LENGTH}
          value={value}
          onChange={onChange}
          onComplete={onComplete}
          invalid={invalid}
          disabled={disabled}
          autoFocus
          aria-label={t('codeLabel')}
          aria-describedby={error ? errorId : undefined}
          data-tour={`${id}-otp`}
        />
        {error ? (
          <p id={errorId} role="alert" className="text-center type-caption text-destructive">
            {error}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        {secondsLeft > 0 ? (
          <p className="flex items-center gap-1.5 type-caption text-muted-foreground" data-slot="code-timer">
            <Icon name="timer-1" size={16} />
            <span className="tabular-nums">{t('resendIn', { time: mmss(secondsLeft) })}</span>
          </p>
        ) : resendWhenDone ? (
          <Button type="button" variant="link" size="sm" onClick={onResend} disabled={disabled} data-tour={`${id}-resend`}>
            <Icon name="timer-1" size={16} />
            {t('resend')}
          </Button>
        ) : null}
        <span className="ms-auto">{link}</span>
      </div>
    </div>
  )
}

const NO_SEARCH = { next: null, changed: false }

function SearchReader({ Form }) {
  const sp = useSearchParams()
  return <Form search={{ next: sp.get('next'), changed: sp.get('changed') === '1' }} />
}

/**
 * Static export: useSearchParams needs a Suspense boundary. The fallback renders the same form without the query
 * (prerendered HTML keeps the whole form), then the real one takes over with ?next= / ?changed=1.
 */
export function WithSearch({ Form }) {
  return (
    <React.Suspense fallback={<Form search={NO_SEARCH} />}>
      <SearchReader Form={Form} />
    </React.Suspense>
  )
}
