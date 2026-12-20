// Auth simulation, browser only (brief §6h; Figma A 2:2 + «Auth · States» 9:8225, WAVE2_MAP §1–§2).
// No server: every step writes the store through write().
//   Sign in   any email + password, except the demo password `wrong` or any password shorter than 8 → Wrong password
//             («باقي لك …»). 5 misses in a row → locked 15 minutes (fields disabled, the forgot link stays live).
//             A good password → a pending two-step sign-in (session.signIn.pending) → /sign-in/verify.
//   Verify    6 digits (Input OTP); any code except `000000`. 3 wrong codes → a new code is sent on its own
//             («وبعدها نرسل رمز جديد», 9:9356). Resend after 0:45; a code is valid 5 minutes. Good code → signIn().
//   Forgot    email → code (same rules) → new password (12+ characters, a number and a symbol, not one of the last 5)
//             → Sign in with the Password changed alert. Saving clears the lock (and, in a real system, other devices).
// Time: the demo calendar is fixed (DEMO_NOW), but a lock or a countdown has to run, so these use real elapsed ms.
// Every function takes `nowMs` so tests can move the clock.
import { write, logEvent } from '@/lib/store/store'
import { signIn as markSignedIn } from '@/lib/store/actions'

export const MAX_PASSWORD_TRIES = 5
export const LOCK_MINUTES = 15
export const MIN_PASSWORD = 8
/** The demo password that always fails (any password shorter than MIN_PASSWORD fails too). */
export const WRONG_PASSWORD = 'wrong'
export const WRONG_CODE = '000000'
/** Wrong codes allowed before a new code is sent on its own (Figma: the first miss reads «باقي لك محاولتين»). */
export const CODE_TRIES = 3
export const RESEND_SECONDS = 45
export const CODE_VALID_MINUTES = 5
export const CODE_LENGTH = 6
/** As drawn on every auth frame (Figma wins over the seed's reem.h@nabdi.sa). */
export const DEMO_EMAIL = 'reem.alharbi@nabdiapp.com'
/** Filled on the Sign in frame («••••••••••••», 12 dots). Any 8+ characters work. */
export const DEMO_PASSWORD = 'Nabdi#Admin7'
export const PHONE_END = '412'
export const NEW_PASSWORD_MIN = 12
/** Mock history for «مو وحدة من آخر 5 كلمات مرور». */
export const LAST5 = ['Nabdi@2026Admin', 'Nabdi@2025Admin', 'Reem#Console24', 'Admin!Nabdi2024', 'Harbi$Portal23']

export const authNow = () => Date.now()
const MIN = 60 * 1000

/* ---------------- paths ---------------- */

const AUTH_PATHS = /^\/(sign-in|forgot-password)(\/|$|\?)/

/** ?next= → a locale-less in-app path (query kept), or '/'. Only same-site paths ("/x", never "//x", "/\x" or a URL). */
export function safeNext(next) {
  if (!next || typeof next !== 'string' || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '/'
  if (/[\u0000-\u001f]/.test(next)) return '/'
  let path = next.replace(/^\/(ar|en)(?=\/|$|\?)/, '')
  if (path === '' || path.startsWith('?')) path = `/${path}`
  // Never bounce back into the auth pages.
  if (AUTH_PATHS.test(path)) return '/'
  return path
}

/** Keep ?next= across the auth pages: '/sign-in' + next → '/sign-in?next=…' (only when there is a real next). */
export function withNext(href, next, extra = {}) {
  const n = safeNext(next)
  const q = new URLSearchParams(extra)
  if (n !== '/') q.set('next', n)
  const s = q.toString()
  return s ? `${href}?${s}` : href
}

/* ---------------- sign in ---------------- */

const blankSignIn = () => ({ failed: 0, lockedUntil: null, pending: null })

/** ms left on the sign-in lock (0 = not locked). `signIn` = session.signIn. */
export const lockLeft = (signIn, nowMs = authNow()) => Math.max(0, (signIn?.lockedUntil ?? 0) - nowMs)
/** Whole minutes left, as the Locked alert reads them («جرّب بعد 14 دقيقة»): at least 1 while locked. */
export const lockMinutes = (msLeft) => (msLeft > 0 ? Math.max(1, Math.ceil(msLeft / MIN)) : 0)

export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v ?? '').trim())
export const isWrongPassword = (p) => {
  const v = String(p ?? '')
  return v === WRONG_PASSWORD || v.length < MIN_PASSWORD
}

/**
 * Try email + password. → { ok: true } | { ok: false, reason: 'wrong', triesLeft } | { ok: false, reason: 'locked', msLeft }.
 * ok → a pending two-step sign-in (code sent by SMS). remember: keep the email in prefs (false clears it).
 */
export function attemptSignIn({ email, password, remember = true }, nowMs = authNow()) {
  let result
  write((s) => {
    const si = (s.session.signIn = { ...blankSignIn(), ...s.session.signIn })
    const left = lockLeft(si, nowMs)
    if (left > 0) {
      result = { ok: false, reason: 'locked', msLeft: left }
      return
    }
    if (si.lockedUntil) si.lockedUntil = null // an old lock ran out
    if (isWrongPassword(password)) {
      si.failed += 1
      if (si.failed >= MAX_PASSWORD_TRIES) {
        si.failed = 0
        si.lockedUntil = nowMs + LOCK_MINUTES * MIN
        si.pending = null
        logEvent(s, { type: 'signInLocked', email: String(email ?? '').trim() })
        result = { ok: false, reason: 'locked', msLeft: LOCK_MINUTES * MIN }
      } else result = { ok: false, reason: 'wrong', triesLeft: MAX_PASSWORD_TRIES - si.failed }
      return
    }
    si.failed = 0
    si.pending = { email: String(email).trim(), sentAt: nowMs, channel: 'sms', codeTries: 0 }
    s.prefs.rememberedEmail = remember ? String(email).trim() : null
    logEvent(s, { type: 'signInCodeSent', channel: 'sms' })
    result = { ok: true }
  })
  return result
}

/* ---------------- codes (shared by Verify and Forgot step 2) ---------------- */

/** Seconds until a new code may be asked for (0 = the resend link shows). */
export const resendLeft = (sentAt, nowMs = authNow()) =>
  sentAt == null ? 0 : Math.max(0, RESEND_SECONDS - Math.floor((nowMs - sentAt) / 1000))
export const codeExpired = (sentAt, nowMs = authNow()) => sentAt != null && nowMs - sentAt > CODE_VALID_MINUTES * MIN
export const isCodeShape = (code) => new RegExp(`^\\d{${CODE_LENGTH}}$`).test(String(code ?? ''))
/** "0:45" */
export const mmss = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`

/**
 * Check a code against a { sentAt, codeTries } record (mutated).
 * → { ok: true } | { ok: false, reason: 'shape' | 'expired' } | { ok: false, reason: 'wrong', triesLeft, resent }
 */
function checkCode(rec, code, nowMs) {
  if (!isCodeShape(code)) return { ok: false, reason: 'shape' }
  if (codeExpired(rec.sentAt, nowMs)) return { ok: false, reason: 'expired' }
  if (code === WRONG_CODE) {
    rec.codeTries = (rec.codeTries ?? 0) + 1
    const triesLeft = CODE_TRIES - rec.codeTries
    if (triesLeft <= 0) {
      // Out of tries → a new code goes out on its own and the count starts again.
      rec.codeTries = 0
      rec.sentAt = nowMs
      return { ok: false, reason: 'wrong', triesLeft: 0, resent: true }
    }
    return { ok: false, reason: 'wrong', triesLeft, resent: false }
  }
  return { ok: true }
}

/** Verify the sign-in code. ok → signed in (the pending sign-in is cleared). */
export function verifySignInCode(code, nowMs = authNow()) {
  let result = { ok: false, reason: 'none' }
  write((s) => {
    const p = s.session.signIn?.pending
    if (!p) return
    result = checkCode(p, code, nowMs)
    if (result.resent) logEvent(s, { type: 'signInCodeSent', channel: 'sms+email', auto: true })
    if (result.ok) {
      s.session.signIn.pending = null
      s.session.asRole = null
    }
  })
  if (result.ok) markSignedIn()
  return result
}

/** Resend the sign-in code: channel 'sms+email' (timer ran out) or 'email' («أرسله على الإيميل بدالها»). */
export function resendSignInCode(channel = 'sms+email', nowMs = authNow()) {
  write((s) => {
    const p = s.session.signIn?.pending
    if (!p) return
    p.sentAt = nowMs
    p.codeTries = 0
    p.channel = channel
    logEvent(s, { type: 'signInCodeSent', channel })
  })
}

/** Back from Verify: drop the pending sign-in. */
export const cancelSignIn = () => write((s) => void (s.session.signIn && (s.session.signIn.pending = null)))

/* ---------------- forgot password ---------------- */

export function requestReset(email, nowMs = authNow()) {
  write((s) => {
    s.session.reset = { email: String(email).trim(), sentAt: nowMs, codeTries: 0, verified: false }
    logEvent(s, { type: 'resetCodeSent', channel: 'sms+email' })
  })
}

export function verifyResetCode(code, nowMs = authNow()) {
  let result = { ok: false, reason: 'none' }
  write((s) => {
    const r = s.session.reset
    if (!r) return
    result = checkCode(r, code, nowMs)
    if (result.resent) logEvent(s, { type: 'resetCodeSent', channel: 'sms+email', auto: true })
    if (result.ok) r.verified = true
  })
  return result
}

export function resendResetCode(nowMs = authNow()) {
  write((s) => {
    if (!s.session.reset) return
    s.session.reset.sentAt = nowMs
    s.session.reset.codeTries = 0
    logEvent(s, { type: 'resetCodeSent', channel: 'sms+email' })
  })
}

/** Back from step 2/3 to an earlier step. */
export const unverifyReset = () => write((s) => void (s.session.reset && (s.session.reset.verified = false)))

/** The three rules drawn on Forgot step 3 (9:6797 / 9:6801 / 9:6805). */
export const PASSWORD_RULES = {
  length: (p) => String(p ?? '').length >= NEW_PASSWORD_MIN,
  numberSymbol: (p) => /[0-9]/.test(p ?? '') && /[^A-Za-z0-9\s؀-ۿ]/.test(p ?? ''),
  notRecent: (p) => Boolean(p) && !LAST5.includes(p),
}
export const RULE_KEYS = Object.keys(PASSWORD_RULES)
/** → { length: bool, numberSymbol: bool, notRecent: bool } */
export const passwordRules = (p) => Object.fromEntries(RULE_KEYS.map((k) => [k, PASSWORD_RULES[k](p)]))
export const passwordOk = (p) => RULE_KEYS.every((k) => PASSWORD_RULES[k](p))

/**
 * Save the new password. → { ok: true } | { ok: false, reason: 'rules' | 'match' | 'none' }.
 * Clears the reset and the sign-in lock; other devices are signed out (logged for the demo).
 */
export function setNewPassword(password, confirm) {
  if (!passwordOk(password)) return { ok: false, reason: 'rules' }
  if (password !== confirm) return { ok: false, reason: 'match' }
  let ok = false
  write((s) => {
    if (!s.session.reset?.verified) return
    ok = true
    s.session.reset = null
    s.session.signIn = blankSignIn()
    logEvent(s, { type: 'passwordChanged', otherDevicesSignedOut: true })
  })
  return ok ? { ok: true } : { ok: false, reason: 'none' }
}
