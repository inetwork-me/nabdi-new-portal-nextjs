// V1.5 home visit tracking: the entry points (CODE_CHAT_MAIN_PORTAL_V1_5 §5d, file A) and tour 27 (§6f), AR + EN.
//   Dashboard «زيارة منزلية متأخرة» «تابعها» → Bookings › Home visits filtered to late (A 89:12739 / EN 91:12727).
//   My alerts AL-119 «افتح الزيارة» → HC-3316, marked read (A 50:8479 / EN 91:22602).
//   Munira's profile › Bookings & orders: HC-3318 gets the `gps` «تتبّع» icon action → HC-3318; BK-47702 keeps ⋯
//   (A 89:38686 / EN 91:39061).
//   Settings › Roles: the auditor's «تتبّع الزيارات المنزلية» cell reads «عرض*» and the legend carries the footnote
//   (A 46:5438 / EN 91:22622).
//   Tour 27 «تتبّع زيارة منزلية» sits in support's quick-tour sub-menu on Bookings and starts there; marketing and the
//   auditor never get it.
// Runs against the static build (serve:pages) at 1440 and 768: `:visible` filters only.
import { test, expect } from '@playwright/test'

const stored = async (page) => JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))

const COPY = {
  ar: {
    todoTitle: 'زيارة منزلية متأخرة',
    track: 'تابعها',
    openVisit: 'افتح الزيارة',
    profileMeta: 'HC-3318 · في الطريق، توصل 4:48 م',
    profileDate: 'اليوم · 4:45 م',
    trackLabel: 'تتبّع HC-3318',
    trackTip: 'تتبّع',
    area: 'تتبّع الزيارات المنزلية',
    auditorCell: 'عرض*',
    footnote: '* بدون الموقع المباشر، خط السير والملخص بس.',
    tourTitle: 'تتبّع زيارة منزلية',
  },
  en: {
    todoTitle: 'Late home visit',
    track: 'Track it',
    openVisit: 'Open visit',
    profileMeta: 'HC-3318 · on the way, arrives 4:48 pm',
    profileDate: 'Today · 4:45 pm',
    trackLabel: 'Track HC-3318',
    trackTip: 'Track',
    area: 'Home visit tracking',
    auditorCell: 'View*',
    footnote: '* No live location, only the timeline and summary.',
    tourTitle: 'Track a home visit',
  },
}

const openMenu = (page) => page.locator('[data-slot="dashboard-header"] [data-tour="user-menu"]').click()

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: Dashboard todo «${c.track}» → Home visits filtered to late`, async ({ page }) => {
    await page.goto(`${locale}/`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="module-page"][data-module="dashboard"]')).toHaveAttribute('data-state', 'ready')
    const row = page.locator('[data-slot="attention-row"][data-row="homeVisits"]')
    await expect(row).toContainText(c.todoTitle)
    // Right after the complaints row, before Noof (Figma order).
    await expect(page.locator('[data-slot="attention-row"]').nth(2)).toHaveAttribute('data-row', 'homeVisits')
    const link = page.locator('[data-tour="attention-homeVisits"]')
    await expect(link).toHaveText(c.track)
    await link.click()
    await expect(page).toHaveURL(/\/bookings\/?\?tab=home-visits&filter=late/)
  })

  test(`${locale}: the todo hides with Bookings — marketing gets no row`, async ({ page }) => {
    await page.goto(`${locale}/?as=marketing`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="module-page"][data-module="dashboard"]')).toHaveAttribute('data-state', 'ready')
    await expect(page.locator('[data-slot="attention-row"][data-row="homeVisits"]')).toHaveCount(0)
  })

  test(`${locale}: My alerts AL-119 «${c.openVisit}» → HC-3316 and marks it read`, async ({ page }) => {
    await page.goto(`${locale}/alerts/`, { waitUntil: 'networkidle' })
    const action = page.locator('[data-alert-action="AL-119"]:visible')
    await expect(action).toHaveText(c.openVisit)
    await action.click()
    await expect(page).toHaveURL(/\/bookings\/HC-3316\/?$/)
    const s = await stored(page)
    expect(s.data.alerts.find((a) => a.id === 'AL-119').readBy).toContain('AD-01')
  })

  test(`${locale}: Munira's profile › Bookings & orders — HC-3318 «${c.trackTip}» → its detail; other rows keep ⋯`, async ({ page }) => {
    await page.goto(`${locale}/users/U-21118/?tab=orders`, { waitUntil: 'networkidle' })
    const root = page.locator('[data-slot="user-orders"]:visible').first()
    const live = root.locator('[data-row="HC-3318"]:visible').first()
    await expect(live).toContainText(c.profileMeta)
    await expect(live).toContainText(c.profileDate)
    const track = root.locator('[data-track="HC-3318"]:visible').first()
    await expect(track).toHaveAttribute('aria-label', c.trackLabel)
    await track.hover()
    await expect(page.getByRole('tooltip').filter({ hasText: c.trackTip }).first()).toBeVisible()
    // A completed booking keeps the ⋯ menu, no Track.
    await expect(root.locator('[data-row="BK-47702"]:visible [data-track]')).toHaveCount(0)
    await track.click()
    await expect(page).toHaveURL(/\/bookings\/HC-3318\/?$/)
  })

  test(`${locale}: Roles matrix — the auditor's «${c.area}» cell has the asterisk and the legend its footnote`, async ({ page }) => {
    for (const as of ['me', 'auditor']) {
      await page.goto(`${locale}/settings/roles/?as=${as}`, { waitUntil: 'networkidle' })
      const matrix = page.locator('[data-slot="roles-matrix"]:visible').first()
      const row = matrix.locator('tr').filter({ has: page.locator('th', { hasText: c.area }) })
      await expect(row).toHaveCount(1)
      const marked = matrix.locator('[data-note="*"]')
      await expect(marked).toHaveCount(1)
      await expect(row.locator('[data-note="*"]')).toContainText(c.auditorCell)
      // The auditor column is the last one.
      await expect(row.locator('td').last().locator('[data-note="*"]')).toHaveCount(1)
      await expect(matrix.locator('[data-slot="roles-matrix-legend"]')).toContainText(c.footnote)
    }
  })

  test(`${locale}: tour 27 «${c.tourTitle}» — in support's Bookings quick tour and it starts on the live card`, async ({ page }) => {
    await page.goto(`${locale}/bookings/?tab=home-visits&as=support`, { waitUntil: 'networkidle' })
    await openMenu(page)
    await page.locator('[data-tour="user-menu-quick-tour"]').hover()
    const item = page.locator('[data-slot="quick-tour-menu"] [data-quick-tour="home-visit"]')
    await expect(item).toHaveText(c.tourTitle)
    await item.click()
    await expect(page.locator('[data-tour-step="home-visit:live"]')).toBeVisible({ timeout: 20000 })
    await expect(page).toHaveURL(/\/bookings\/?\?tab=home-visits/)
  })

  test(`${locale}: no tour 27 for marketing or the auditor`, async ({ page }) => {
    for (const as of ['marketing', 'auditor']) {
      await page.goto(`${locale}/help/?as=${as}`, { waitUntil: 'networkidle' })
      const help = page.locator('[data-tour="help-tour"]')
      await expect(help.locator('[data-tour-row="home-visit"]')).toHaveCount(0)
      await help.getByTestId('help-all-tours').click()
      await expect(page.getByRole('dialog').locator('[data-tour-row]').first()).toBeVisible()
      await expect(page.getByRole('dialog').locator('[data-tour-row="home-visit"]')).toHaveCount(0)
      await page.keyboard.press('Escape')
    }
    // The auditor opens Bookings (view) but its quick tour has no tour 27.
    await page.goto(`${locale}/bookings/?tab=home-visits&as=auditor`, { waitUntil: 'networkidle' })
    await openMenu(page)
    await expect(page.locator('[data-quick-tour="home-visit"]')).toHaveCount(0)
  })
}
