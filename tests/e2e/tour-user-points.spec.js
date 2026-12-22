// User tour · points (user 2026-12-22): «العدد» (input) lights up Next once the points are typed; «السبب والمراجعة» rings
// «راجع التعديل» and moves on when the confirm opens. Pressing «راجع التعديل» straight from «العدد» works too.
import { test, expect } from '@playwright/test'
for (const mode of ['next', 'direct']) for (const loc of ['ar', 'en'])
test(`${loc}: user tour · points step ${mode === 'next' ? '(type → Next → «راجع التعديل»)' : '(type → «راجع التعديل» at once)'} reaches the confirm step`, async ({ page }) => {
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)))
  await page.goto(`${loc}/?reset=1&as=me`, { waitUntil: 'networkidle' })
  await page.goto(`${loc}/users/U-20417/?tab=points`, { waitUntil: 'networkidle' })
  await page.goto(`${loc}/help/`, { waitUntil: 'networkidle' })
  await page.locator('[data-tour="help-tour"]').getByTestId('help-all-tours').click()
  await page.locator('[role=dialog] [data-testid="tour-start-user"]').click()
  const step = () => page.locator('[data-tour-step]').first().getAttribute('data-tour-step')
  await page.locator('[data-tour="users-search"]:visible').fill(loc === 'ar' ? 'نورة' : 'Noura')
  await page.waitForTimeout(600); await page.locator('[data-row]:visible', { hasText: loc === 'ar' ? 'نورة' : 'Noura' }).first().click()
  await expect.poll(step).toBe('user:points')
  await page.locator('[data-tour="tab-points"]:visible').click()
  await expect.poll(step).toBe('user:adjust')
  await page.locator('[data-tour="user-adjust-points"]:visible').click()
  await expect.poll(step).toBe('user:amount')
  const card = page.locator('[data-tour-card]')
  await page.locator('[data-tour="points-amount"]').fill('200')
  const nextBtn = card.getByRole('button', { name: loc === 'ar' ? 'التالي' : 'Next', exact: true })
  await expect(nextBtn).toBeEnabled()
  if (mode === 'next') {
    await nextBtn.click()
    await expect.poll(step).toBe('user:review')
    await page.waitForTimeout(1200)
    await expect(page.locator('[data-tour-card]')).toContainText(loc === 'ar' ? 'راجع التعديل' : 'Review change')
  }
  await page.locator('[data-tour="points-review"]').click()
  await expect.poll(step).toBe('user:confirmPoints')
  expect(errs).toEqual([])
})
