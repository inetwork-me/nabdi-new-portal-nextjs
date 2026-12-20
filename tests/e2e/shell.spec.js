// Wave 1 shell checks (brief §5d, §6h, §6i): role view + demo badge, role guard, session expiry, header search, ?reset=1.
// Runs against the static build (serve:pages on 3601, playwright.config.mjs).
import { test, expect } from '@playwright/test'

const STORAGE_KEY = 'nabdi-admin:v1'
const nav = (page, module) => page.locator(`[data-shell-nav] [data-module="${module}"]`)
const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })

test.beforeEach(async ({ page }) => {
  // A clean demo for every test (and no role view left over).
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

test('?as=support hides Finance and Settings and shows the demo badge; switching back clears it', async ({ page }) => {
  await page.goto('ar/?as=support', { waitUntil: 'networkidle' })
  await expect(nav(page, 'users').first()).toBeAttached()
  await expect(nav(page, 'finance')).toHaveCount(0)
  await expect(nav(page, 'settings')).toHaveCount(0)
  await expect(page.locator('[data-slot="demo-badge"]:visible').first()).toContainText('عرض تجريبي · الدعم')

  // User menu (header avatar) → «شوف البوابة كـ…» → Reem's own role.
  await page.locator('header [data-tour="user-menu"]').click()
  await page.locator('[data-tour="user-menu-view-as"]').click()
  await page.locator('[data-slot="role-switch-menu"] [data-role="super"]').click()

  await expect(page.locator('[data-slot="demo-badge"]')).toHaveCount(0)
  await expect(nav(page, 'finance').first()).toBeAttached()
  await expect(nav(page, 'settings').first()).toBeAttached()
  await expect(toast(page, 'رجعت لحسابك')).toBeVisible()
})

test('?as=marketing on Providers lands on the Dashboard with a toast', async ({ page }) => {
  await page.goto('ar/providers/?as=marketing', { waitUntil: 'networkidle' })
  await expect(page).toHaveURL(/\/ar\/?$/)
  await expect(toast(page, 'مو ضمن صلاحيات التسويق')).toBeVisible()
  await expect(nav(page, 'providers')).toHaveCount(0)
})

test('?idle=1 shows the session expired dialog; «ادخل من جديد» goes to Sign in with next', async ({ page }) => {
  await page.goto('ar/users/?idle=1', { waitUntil: 'networkidle' })
  const dialog = page.locator('[data-slot="session-expired"]')
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('انتهت جلستك')
  await expect(dialog.getByRole('button', { name: 'اطلع' })).toBeVisible()
  await dialog.getByRole('button', { name: 'ادخل من جديد' }).click()
  await expect(page).toHaveURL(/\/ar\/sign-in\/?\?next=%2Fusers/)
})

test('⌘K search «PR-0142» shows the provider', async ({ page }) => {
  await page.goto('ar/', { waitUntil: 'networkidle' })
  await page.keyboard.press('ControlOrMeta+k')
  const input = page.locator('[cmdk-input]')
  await expect(input).toBeVisible()
  await input.fill('PR-0142')
  const item = page.locator('[cmdk-group][data-group="providers"] [cmdk-item]').first()
  await expect(item).toContainText('PR-0142')
  await item.click()
  await expect(page).toHaveURL(/\/ar\/providers\/(requests\/)?PR-0142\/?$/)
})

test('?reset=1 reseeds the demo (a stored change disappears)', async ({ page }) => {
  await page.goto('ar/', { waitUntil: 'networkidle' })
  await page.evaluate((key) => {
    const doc = JSON.parse(localStorage.getItem(key))
    doc.log.unshift({ type: 'e2e-probe' })
    localStorage.setItem(key, JSON.stringify(doc))
  }, STORAGE_KEY)
  await page.reload({ waitUntil: 'networkidle' })
  const before = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).log.some((e) => e.type === 'e2e-probe'), STORAGE_KEY)
  expect(before).toBe(true)

  await page.goto('ar/?reset=1', { waitUntil: 'networkidle' })
  await expect(page).not.toHaveURL(/reset=1/)
  const after = await page.evaluate((key) => JSON.parse(localStorage.getItem(key))?.log?.some((e) => e.type === 'e2e-probe') ?? false, STORAGE_KEY)
  expect(after).toBe(false)
})

// Wave 1 review additions (Done-when: sidebar routes, reload keeps changes, signed-out deep link).
test('every sidebar item routes in the static build', async ({ page }) => {
  test.setTimeout(90000)
  await page.goto('ar/', { waitUntil: 'networkidle' })
  const modules = await page.locator('[data-shell-nav] [data-module]').evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute('data-module')))])
  expect(modules.length).toBeGreaterThan(10)
  for (const m of modules) {
    const item = page.locator(`[data-shell-nav] [data-module="${m}"]:visible`).first()
    await item.click()
    await expect(page.locator(`[data-shell-nav] [data-module="${m}"]:visible`).first()).toHaveAttribute('aria-current', 'page')
  }
})

test('a role chosen in the user menu survives a reload', async ({ page }) => {
  await page.goto('ar/', { waitUntil: 'networkidle' })
  await page.locator('header [data-tour="user-menu"]').click()
  await page.locator('[data-tour="user-menu-view-as"]').click()
  await page.locator('[data-slot="role-switch-menu"] [data-role="auditor"]').click()
  await expect(page.locator('[data-slot="demo-badge"]:visible').first()).toContainText('مدقق')
  await page.reload({ waitUntil: 'networkidle' })
  await expect(page.locator('[data-slot="demo-badge"]:visible').first()).toContainText('مدقق')
})

test('a signed-out deep link goes to Sign in and comes back after it', async ({ page }) => {
  await page.goto('ar/', { waitUntil: 'networkidle' })
  await page.evaluate((key) => {
    const doc = JSON.parse(localStorage.getItem(key))
    doc.session.signedIn = false
    localStorage.setItem(key, JSON.stringify(doc))
  }, STORAGE_KEY)
  await page.goto('ar/bookings/?tab=tickets', { waitUntil: 'networkidle' })
  await expect(page).toHaveURL(/\/ar\/sign-in\/?\?next=%2Fbookings/)
  await page.getByRole('button', { name: 'كمّل', exact: true }).click()
  await page.locator('input#verify-code').fill('482916')
  await page.getByRole('button', { name: 'تحقق وادخل', exact: true }).click()
  await expect(page).toHaveURL(/\/ar\/bookings\/?\?tab=tickets$/, { timeout: 15000 })
})
