import { beforeEach, describe, expect, it } from 'vitest'

// A minimal browser for the store (same as store.test.js).
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, write, __resetForTests } = await import('@/lib/store/store')
const { DEMO_NOW } = await import('@/lib/clock')
const A = await import('@/lib/domain/auth')

const T0 = Date.parse(DEMO_NOW)
const MIN = 60000
const signedOut = () => write((s) => void (s.session.signedIn = false))

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
  signedOut()
})

describe('sign in', () => {
  it('any email + an 8+ password starts the two-step sign-in and remembers the email', () => {
    const r = A.attemptSignIn({ email: 'x@nabdiapp.com', password: 'anything8', remember: true }, T0)
    expect(r).toEqual({ ok: true })
    const s = getState()
    expect(s.session.signedIn).toBe(false)
    expect(s.session.signIn.pending).toMatchObject({ email: 'x@nabdiapp.com', sentAt: T0 })
    expect(s.prefs.rememberedEmail).toBe('x@nabdiapp.com')
    A.attemptSignIn({ email: 'x@nabdiapp.com', password: 'anything8', remember: false }, T0)
    expect(getState().prefs.rememberedEmail).toBe(null)
  })

  it('`wrong` and short passwords fail with tries left, the 5th miss locks for 15 minutes', () => {
    expect(A.attemptSignIn({ email: 'a@b.co', password: 'wrong' }, T0)).toEqual({ ok: false, reason: 'wrong', triesLeft: 4 })
    expect(A.attemptSignIn({ email: 'a@b.co', password: 'short' }, T0)).toMatchObject({ triesLeft: 3 })
    expect(A.attemptSignIn({ email: 'a@b.co', password: 'wrong' }, T0)).toMatchObject({ triesLeft: 2 })
    expect(A.attemptSignIn({ email: 'a@b.co', password: 'wrong' }, T0)).toMatchObject({ triesLeft: 1 })
    const locked = A.attemptSignIn({ email: 'a@b.co', password: 'wrong' }, T0)
    expect(locked).toEqual({ ok: false, reason: 'locked', msLeft: 15 * MIN })
    expect(getState().session.signIn.lockedUntil).toBe(T0 + 15 * MIN)
    // Even the right password is refused while locked.
    expect(A.attemptSignIn({ email: 'a@b.co', password: 'goodpassword' }, T0 + 1 * MIN)).toMatchObject({ reason: 'locked' })
    expect(A.lockMinutes(A.lockLeft(getState().session.signIn, T0 + 1 * MIN))).toBe(14)
  })

  it('the lock lifts after 15 minutes', () => {
    for (let i = 0; i < 5; i++) A.attemptSignIn({ email: 'a@b.co', password: 'wrong' }, T0)
    expect(A.lockLeft(getState().session.signIn, T0 + 15 * MIN - 1)).toBeGreaterThan(0)
    expect(A.lockLeft(getState().session.signIn, T0 + 15 * MIN)).toBe(0)
    expect(A.attemptSignIn({ email: 'a@b.co', password: 'goodpassword' }, T0 + 15 * MIN)).toEqual({ ok: true })
    expect(getState().session.signIn.lockedUntil).toBe(null)
    // A fresh count after the lock.
    expect(A.attemptSignIn({ email: 'a@b.co', password: 'wrong' }, T0 + 16 * MIN)).toMatchObject({ triesLeft: 4 })
  })
})

describe('verify code', () => {
  beforeEach(() => A.attemptSignIn({ email: 'a@b.co', password: 'goodpassword' }, T0))

  it('000000 is wrong (2 tries left), 3 wrong codes send a new one; any other code signs in', () => {
    expect(A.verifySignInCode('000000', T0)).toEqual({ ok: false, reason: 'wrong', triesLeft: 2, resent: false })
    expect(A.verifySignInCode('000000', T0)).toMatchObject({ triesLeft: 1 })
    expect(A.verifySignInCode('000000', T0 + 1000)).toMatchObject({ resent: true })
    expect(getState().session.signIn.pending.sentAt).toBe(T0 + 1000)
    expect(A.verifySignInCode('12345', T0)).toMatchObject({ reason: 'shape' })
    expect(A.verifySignInCode('482916', T0 + 2000)).toEqual({ ok: true })
    const s = getState()
    expect(s.session.signedIn).toBe(true)
    expect(s.session.signIn.pending).toBe(null)
  })

  it('a code is valid 5 minutes; resend after 0:45', () => {
    expect(A.resendLeft(T0, T0)).toBe(45)
    expect(A.resendLeft(T0, T0 + 44_500)).toBe(1)
    expect(A.resendLeft(T0, T0 + 45_000)).toBe(0)
    expect(A.mmss(45)).toBe('0:45')
    expect(A.verifySignInCode('482916', T0 + 5 * MIN + 1)).toMatchObject({ reason: 'expired' })
    A.resendSignInCode('email', T0 + 5 * MIN + 1)
    expect(A.verifySignInCode('482916', T0 + 5 * MIN + 2)).toEqual({ ok: true })
  })
})

describe('forgot password', () => {
  it('password rules', () => {
    expect(A.passwordRules('short1!')).toEqual({ length: false, numberSymbol: true, notRecent: true })
    expect(A.passwordRules('longpasswordnoother')).toMatchObject({ length: true, numberSymbol: false })
    expect(A.passwordRules('longpassword12')).toMatchObject({ numberSymbol: false })
    expect(A.passwordRules('Nabdi@2026Admin')).toEqual({ length: true, numberSymbol: true, notRecent: false })
    expect(A.passwordOk('Fresh#Pass2027')).toBe(true)
  })

  it('email → code → new password clears the reset and the lock', () => {
    for (let i = 0; i < 5; i++) A.attemptSignIn({ email: 'a@b.co', password: 'wrong' }, T0)
    A.requestReset('a@b.co', T0)
    expect(A.setNewPassword('Fresh#Pass2027', 'Fresh#Pass2027')).toEqual({ ok: false, reason: 'none' }) // not verified yet
    expect(A.verifyResetCode('000000', T0)).toMatchObject({ reason: 'wrong', triesLeft: 2 })
    expect(A.verifyResetCode('482916', T0)).toEqual({ ok: true })
    expect(A.setNewPassword('Fresh#Pass2027', 'Fresh#Pass2028')).toEqual({ ok: false, reason: 'match' })
    expect(A.setNewPassword('Nabdi@2026Admin', 'Nabdi@2026Admin')).toEqual({ ok: false, reason: 'rules' })
    expect(A.setNewPassword('Fresh#Pass2027', 'Fresh#Pass2027')).toEqual({ ok: true })
    const s = getState()
    expect(s.session.reset).toBe(null)
    expect(s.session.signIn.lockedUntil).toBe(null)
    expect(s.log[0].type).toBe('passwordChanged')
  })
})

describe('safeNext / withNext', () => {
  it.each([
    [null, '/'],
    ['', '/'],
    ['/providers', '/providers'],
    ['/users?tab=x', '/users?tab=x'],
    ['/ar/providers/PR-0142', '/providers/PR-0142'],
    ['/en', '/'],
    ['/en?x=1', '/?x=1'],
    ['//evil.com', '/'],
    ['/\\evil.com', '/'],
    ['https://evil.com/x', '/'],
    ['javascript:alert(1)', '/'],
    ['/sign-in', '/'],
    ['/ar/sign-in/verify', '/'],
    ['/forgot-password?next=/x', '/'],
  ])('safeNext(%s) → %s', (input, out) => expect(A.safeNext(input)).toBe(out))

  it('withNext keeps a real next only', () => {
    expect(A.withNext('/sign-in', '/users')).toBe('/sign-in?next=%2Fusers')
    expect(A.withNext('/sign-in', '/')).toBe('/sign-in')
    expect(A.withNext('/sign-in', null, { changed: '1' })).toBe('/sign-in?changed=1')
  })
})
