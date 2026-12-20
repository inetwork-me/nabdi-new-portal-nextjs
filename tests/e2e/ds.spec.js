// Wave 0 checks on /ds (review B1, S13): no sideways scroll, locked checkboxes keep their ticked state.
import { test, expect } from '@playwright/test'

for (const locale of ['ar', 'en']) {
  test.describe(`/${locale}/ds`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${locale}/ds/`, { waitUntil: 'networkidle' })
    })

    test('no horizontal overflow', async ({ page }) => {
      const { sw, w } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: document.documentElement.clientWidth }))
      expect(sw).toBeLessThanOrEqual(w)
    })

    test('every checked checkbox reads checked', async ({ page }) => {
      // A tooltip trigger on the Checkbox itself overwrote data-state="checked" with the tooltip's state.
      const boxes = page.locator('#ops-notifications [data-slot="checkbox"][aria-checked="true"]')
      const n = await boxes.count()
      expect(n).toBeGreaterThan(0)
      for (let i = 0; i < n; i++) await expect(boxes.nth(i)).toHaveAttribute('data-state', 'checked')
    })
  })
}
