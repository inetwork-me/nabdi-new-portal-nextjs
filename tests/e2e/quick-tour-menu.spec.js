// User menu «جولة سريعة» / "Quick tour" on every page (no trip to Help): one tour = an item that starts it; several =
// a sub-menu with the section's flows + «كل الجولات». Runs against the static build at 1440 and 768.
import { test, expect } from '@playwright/test'

const openMenu = (page) => page.locator('[data-slot="dashboard-header"] [data-tour="user-menu"]').click()

test('ar: Providers → sub-menu lists its 4 flows; picking one starts that tour', async ({ page }) => {
  await page.goto('ar/providers/?reset=1', { waitUntil: 'networkidle' })
  await openMenu(page)
  await page.locator('[data-tour="user-menu-quick-tour"]').hover()
  const sub = page.locator('[data-slot="quick-tour-menu"]')
  await expect(sub.locator('[data-quick-tour]')).toHaveText(['راجع طلب مزود جديد', 'أصدر عقد المزود وفعّله', 'غيّر عمولة مزود', 'راسل مزود أو أوقفه', 'كل الجولات'])
  await sub.locator('[data-quick-tour="provider-request"]').click()
  await expect(page).toHaveURL(/providers\/\?tab=new/)
  await expect(page.getByText('خطوة 1 من').first()).toBeVisible()
})

test('en: Finance (super admin) → one tour = a plain item that starts it', async ({ page }) => {
  await page.goto('en/finance/?reset=1', { waitUntil: 'networkidle' })
  await openMenu(page)
  const item = page.locator('[data-tour="user-menu-quick-tour"]')
  await expect(item).toHaveText('Quick tour')
  await item.click()
  await expect(page.getByText(/Step 1 of/).first()).toBeVisible()
})

test('ar: «كل الجولات» opens the tours Sheet in place', async ({ page }) => {
  await page.goto('ar/settings/cities/?reset=1', { waitUntil: 'networkidle' })
  await openMenu(page)
  await page.locator('[data-tour="user-menu-quick-tour"]').hover()
  await expect(page.locator('[data-slot="quick-tour-menu"] [data-quick-tour]').first()).toHaveText('اضبط إعدادات المنصة')
  await page.locator('[data-slot="quick-tour-menu"] [data-quick-tour="all"]').click()
  await expect(page.getByRole('dialog').filter({ hasText: 'كل الجولات (' })).toBeVisible()
  await expect(page).toHaveURL(/settings\/cities/)
})
