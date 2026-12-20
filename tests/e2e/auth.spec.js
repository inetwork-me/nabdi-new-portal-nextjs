// Wave 2 Auth (brief §6h, WAVE2_MAP §1–§2): sign in → code → ?next=, wrong password → locked, wrong code,
// forgot password → Password changed. AR and EN. Runs against the static build (serve:pages 3601).
import { test, expect } from '@playwright/test'

const COPY = {
  ar: {
    submit: 'كمّل',
    verify: 'تحقق وادخل',
    forgot: 'نسيت كلمة المرور؟',
    sendCode: 'أرسل الرمز',
    check: 'تحقق',
    save: 'احفظ كلمة المرور',
    wrong2: 'باقي لك محاولتين',
    locked: 'قفلنا الدخول 15 دقيقة بعد 5 محاولات غلط',
    wrongCode: 'الرمز غلط. باقي لك محاولتين، وبعدها نرسل رمز جديد.',
    changed: 'غيّرنا كلمة المرور. ادخل بالكلمة الجديدة.',
  },
  en: {
    submit: 'Continue',
    verify: 'Verify and sign in',
    forgot: 'Forgot password?',
    sendCode: 'Send code',
    check: 'Verify',
    save: 'Save password',
    wrong2: 'You have 2 tries left',
    locked: 'Sign-in is locked for 15 minutes after 5 wrong tries',
    wrongCode: 'That code is wrong. You have 2 tries left, then we send a new code.',
    changed: 'Your password is changed. Sign in with the new one.',
  },
}

const alert = (page) => page.locator('[data-tour="sign-in-alert"]')
const submit = (page, name) => page.getByRole('button', { name, exact: true })

/** Signed out, clean demo, on Sign in (with an optional ?next=). */
async function openSignIn(page, locale, next) {
  await page.goto(`${locale}/sign-in/?reset=1${next ? `&next=${encodeURIComponent(next)}` : ''}`, { waitUntil: 'networkidle' })
  // ?reset=1 reseeds signed in; sign out through the store so the flow is the real one.
  await page.evaluate(() => {
    const key = 'nabdi-admin:v1'
    const doc = JSON.parse(localStorage.getItem(key))
    doc.session.signedIn = false
    localStorage.setItem(key, JSON.stringify(doc))
  })
  await page.reload({ waitUntil: 'networkidle' })
}

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test.describe(`auth · ${locale}`, () => {
    test('sign in → code → lands on ?next=', async ({ page }) => {
      await openSignIn(page, locale, '/users')
      await expect(page.locator('h1')).toBeVisible()
      await submit(page, c.submit).click()
      await expect(page).toHaveURL(new RegExp(`/${locale}/sign-in/verify/?\\?next=%2Fusers`))
      await page.locator('input#verify-code').fill('482916')
      await submit(page, c.verify).click()
      await expect(page).toHaveURL(new RegExp(`/${locale}/users/?$`))
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem('nabdi-admin:v1')).session.signedIn)).toBe(true)
    })

    test('wrong password shows tries left, the 5th locks sign-in', async ({ page }) => {
      await openSignIn(page, locale)
      const password = page.locator('#sign-in-password')
      await password.fill('wrong')
      for (let i = 1; i <= 3; i++) {
        await submit(page, c.submit).click()
        await expect(alert(page)).toHaveAttribute('data-state', 'wrong')
      }
      await expect(alert(page)).toContainText(c.wrong2)
      await expect(password).toHaveAttribute('aria-invalid', 'true')
      await submit(page, c.submit).click()
      await expect(alert(page)).toHaveAttribute('data-state', 'wrong')
      await submit(page, c.submit).click()
      await expect(alert(page)).toHaveAttribute('data-state', 'locked')
      await expect(alert(page)).toContainText(c.locked)
      await expect(password).toBeDisabled()
      await expect(page.locator('#sign-in-email')).toBeDisabled()
      await expect(submit(page, c.submit)).toBeDisabled()
      await expect(page.getByRole('link', { name: c.forgot })).toBeEnabled()
    })

    test('wrong code shows the red boxes and the tries left', async ({ page }) => {
      await openSignIn(page, locale)
      await submit(page, c.submit).click()
      await expect(page).toHaveURL(new RegExp(`/${locale}/sign-in/verify/?$`))
      const otp = page.locator('input#verify-code')
      await otp.fill('000000')
      await submit(page, c.verify).click()
      await expect(page.locator('#verify-code-error')).toHaveText(c.wrongCode)
      await expect(otp).toHaveAttribute('aria-invalid', 'true')
      await expect(page).toHaveURL(new RegExp(`/${locale}/sign-in/verify/?$`))
    })

    test('forgot password: email → code → new password → Password changed', async ({ page }) => {
      await openSignIn(page, locale)
      await page.getByRole('link', { name: c.forgot }).click()
      await expect(page).toHaveURL(new RegExp(`/${locale}/forgot-password/?$`))
      await submit(page, c.sendCode).click()
      const otp = page.locator('input#forgot-code')
      await expect(otp).toBeVisible()
      await otp.fill('482916')
      await submit(page, c.check).click()
      const pw = page.locator('#forgot-new')
      await expect(pw).toBeVisible()
      await pw.fill('Nabdi@2026Admin') // one of the last 5
      await expect(page.locator('#forgot-rules [data-met="false"]')).toHaveCount(1)
      await pw.fill('Fresh#Pass2027')
      await expect(page.locator('#forgot-rules [data-met="true"]')).toHaveCount(3)
      await page.locator('#forgot-confirm').fill('Fresh#Pass2027')
      await submit(page, c.save).click()
      await expect(page).toHaveURL(new RegExp(`/${locale}/sign-in/?\\?changed=1`))
      await expect(alert(page)).toHaveText(c.changed)
    })
  })
}

test('session expired → «ادخل من جديد» → sign in → back on the page', async ({ page }) => {
  await page.goto('ar/users/?reset=1&idle=1', { waitUntil: 'networkidle' })
  await page.locator('[data-slot="session-expired"]').getByRole('button', { name: 'ادخل من جديد' }).click()
  await expect(page).toHaveURL(/\/ar\/sign-in\/?\?next=%2Fusers/)
  await submit(page, 'كمّل').click()
  await page.locator('input#verify-code').fill('482916')
  await submit(page, 'تحقق وادخل').click()
  await expect(page).toHaveURL(/\/ar\/users\/?$/)
})
