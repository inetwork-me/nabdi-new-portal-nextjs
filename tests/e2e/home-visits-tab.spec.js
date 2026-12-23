// V1.5 Bookings › Home visits tab (CODE_CHAT_MAIN_PORTAL_V1_5 §5a, §6c, §6e; B 1003:3285 / 1080:13712, EN 1086:15211 /
// 1086:16456; filtered 1081:15365 / 1086:21451; popover 1081:14777 / 1086:20365; states 1082:15291–15534 / 1086:22376–
// 22607), AR + EN at 1440 and 768:
//   live card «وين الزيارات الحين»: chips «الكل · 7» · «في الطريق · 4» · «عند المريض · 2» · «متأخرة · 1», 7 pins,
//   legend + privacy line; `?filter=late` preselects «متأخرة» («تعرض 1 من 7 · متأخرة بس», table = HC-3316, 1 pin);
//   pin HC-3316 → popover → «افتح الزيارة» → /bookings/HC-3316; `?map=error` → Empty + «جرّب مرة ثانية»; a city with
//   no live visit → «ما فيه زيارات في الطريق الحين»; arrival lines; single row / card actions; «اعرض 20 زيارة زيادة»;
//   the auditor gets no map, pins or ETA.
// Runs against the static build (serve:pages): below 1024 the list renders cards next to a hidden table → `:visible`.
import { test, expect } from '@playwright/test'

const desktop = () => test.info().project.name === 'desktop'
const card = (page) => page.locator('[data-tour="home-visits-live"]')
const map = (page) => page.locator('[data-tour="home-visits-map"]')
const chip = (page, k) => card(page).locator(`[data-chip="${k}"]`)
const list = (page) => page.locator('[data-slot="bookings-list"]')

const COPY = {
  ar: {
    title: 'وين الزيارات الحين',
    badge: 'مباشر',
    chips: { all: 'الكل · 7', onTheWay: 'في الطريق · 4', atPatient: 'عند المريض · 2', late: 'متأخرة · 1' },
    privacy: 'الموقع يطلع وقت الزيارة بس، من تطبيق الممارس.',
    filtered: 'تعرض 1 من 7 · متأخرة بس',
    eta: /يوصل 4:48\s?م/,
    late: 'متأخرة 20 د',
    arrived: /وصل 12:00\s?م/,
    startsAtVisit: 'التتبّع يبدأ وقت الزيارة',
    header: 'الموعد والوصول',
    popoverTitle: 'HC-3316 · سحب عينات',
    popoverWho: 'فني مختبر · عمر الحازمي',
    popoverWhen: /يوصل 4:50\s?م تقريبًا · على بعد 3.4 كم/,
    open: 'افتح الزيارة',
    pinAria: 'HC-3316، متأخرة 20 دقيقة',
    errorTitle: 'ما قدرنا نحمّل الخريطة',
    retry: 'جرّب مرة ثانية',
    emptyTitle: 'ما فيه زيارات في الطريق الحين',
    dammam: 'الدمام',
    showMore: 'اعرض 20 زيارة زيادة',
    track: 'تتبّع',
    view: 'اعرض التفاصيل',
    openVisit: 'افتح الزيارة',
    auditor: 'دورك مدقق',
  },
  en: {
    title: 'Live home visits',
    badge: 'Live',
    chips: { all: 'All · 7', onTheWay: 'On the way · 4', atPatient: 'At the patient · 2', late: 'Late · 1' },
    privacy: 'Location shows only during the visit, from the practitioner’s app.',
    filtered: 'Showing 1 of 7 · late only',
    eta: /Arrives 4:48\s?pm/i,
    late: '20 min late',
    arrived: /Arrived 12:00\s?pm/i,
    startsAtVisit: 'Tracking starts at visit time',
    header: 'Time & arrival',
    popoverTitle: 'HC-3316 · Sample collection',
    popoverWho: 'Lab technician · Omar Al-Hazmi',
    popoverWhen: /Arrives around 4:50\s?pm · 3.4 km away/i,
    open: 'Open visit',
    pinAria: 'HC-3316, 20 minutes late',
    errorTitle: 'We couldn’t load the map',
    retry: 'Try again',
    emptyTitle: 'No visits on the way right now',
    dammam: 'Dammam',
    showMore: 'Show 20 more visits',
    track: 'Track',
    view: 'View details',
    openVisit: 'Open visit',
    auditor: 'You’re an auditor',
  },
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: live card with counts, 7 pins, legend and privacy line`, async ({ page }) => {
    await page.goto(`${locale}/bookings/?tab=home-visits`, { waitUntil: 'networkidle' })
    await expect(card(page)).toContainText(c.title)
    await expect(card(page).locator('[data-slot="live-badge"]')).toHaveText(c.badge)
    for (const [k, label] of Object.entries(c.chips)) await expect(chip(page, k)).toHaveText(label)
    await expect(chip(page, 'all')).toHaveAttribute('aria-pressed', 'true')
    await expect(map(page).locator('[role="img"]')).toHaveCount(1)
    await expect(map(page).locator('button[data-pin]')).toHaveCount(7)
    await expect(map(page).locator('[data-pin="HC-3316"]')).toHaveAttribute('aria-label', c.pinAria)
    await expect(card(page)).toContainText(c.privacy)
    // The map never mirrors.
    await expect(map(page).locator('[dir="ltr"]').first()).toBeVisible()
  })

  test(`${locale}: arrival lines, single actions and the fixed Show more`, async ({ page }) => {
    await page.goto(`${locale}/bookings/?tab=home-visits`, { waitUntil: 'networkidle' })
    const row = (id) => list(page).locator(`[data-row="${id}"]:visible`).first()
    await expect(row('HC-3318')).toContainText(c.eta)
    await expect(row('HC-3316')).toContainText(c.late)
    await expect(row('HC-3307')).toContainText(c.arrived)
    if (desktop()) {
      await expect(page.locator('th:visible').filter({ hasText: c.header })).toHaveCount(1)
      // One icon action per row, no ⋯ (the first row's is the tour anchor).
      await expect(row('HC-3318').locator('[data-tour="home-visit-track"]')).toHaveAttribute('href', /\/bookings\/HC-3318\/?$/)
      await expect(row('HC-3312').locator('[data-action="track"]')).toHaveAttribute('href', /\/bookings\/HC-3312\/?$/)
      await expect(row('HC-3307').locator('[data-action="view"]')).toHaveAttribute('href', /\/bookings\/HC-3307\/?$/)
      await expect(list(page).locator('[data-slot="data-table"]:visible [aria-haspopup="menu"]')).toHaveCount(0)
    } else {
      await expect(row('HC-3312')).toContainText(c.startsAtVisit)
      await expect(row('HC-3318').locator('[data-slot="home-visit-card-action"]')).toHaveText(c.track)
      await expect(row('HC-3312').locator('[data-slot="home-visit-card-action"]')).toHaveText(c.openVisit)
      await expect(row('HC-3307').locator('[data-slot="home-visit-card-action"]')).toHaveText(c.view)
      // Equal-height cards.
      const [a, b] = await Promise.all(['HC-3318', 'HC-3316'].map((id) => row(id).boundingBox()))
      expect(Math.round(a.height)).toBe(Math.round(b.height))
    }
    await expect(list(page).locator('[data-slot="bookings-show-more"]:visible')).toHaveText(c.showMore)
  })

  test(`${locale}: ?filter=late preselects «متأخرة»; «الكل» brings every row back`, async ({ page }) => {
    await page.goto(`${locale}/bookings/?tab=home-visits&filter=late`, { waitUntil: 'networkidle' })
    await expect(chip(page, 'late')).toHaveAttribute('aria-pressed', 'true')
    await expect(card(page).locator('[data-slot="live-filter-result"]')).toHaveText(c.filtered)
    await expect(map(page).locator('button[data-pin]')).toHaveCount(1)
    await expect(map(page).locator('button[data-pin="HC-3316"]')).toBeVisible()
    await expect(list(page).locator('[data-row]:visible')).toHaveCount(1)
    await expect(list(page).locator('[data-row="HC-3316"]:visible')).toBeVisible()
    await chip(page, 'all').click()
    await expect(card(page).locator('[data-slot="live-filter-result"]')).toHaveCount(0)
    await expect(map(page).locator('button[data-pin]')).toHaveCount(7)
    await expect(list(page).locator('[data-row]:visible')).toHaveCount(4)
    await chip(page, 'atPatient').click()
    await expect(map(page).locator('button[data-pin]')).toHaveCount(2)
  })

  test(`${locale}: pin HC-3316 → popover → «افتح الزيارة» opens the visit`, async ({ page }) => {
    await page.goto(`${locale}/bookings/?tab=home-visits`, { waitUntil: 'networkidle' })
    await map(page).locator('button[data-pin="HC-3316"]').click()
    const pop = page.locator('[data-slot="pin-popover"]:visible')
    await expect(pop).toContainText(c.popoverTitle)
    await expect(pop).toContainText(c.late)
    await expect(pop).toContainText(c.popoverWho)
    await expect(pop).toContainText(c.popoverWhen)
    await page.keyboard.press('Escape')
    await expect(pop).toHaveCount(0)
    await expect(map(page).locator('button[data-pin="HC-3316"]')).toBeFocused()
    await map(page).locator('button[data-pin="HC-3316"]').click()
    await page.locator('[data-slot="pin-popover"]:visible').getByRole('link', { name: c.open }).click()
    await expect(page).toHaveURL(/\/bookings\/HC-3316\/?$/)
  })

  test(`${locale}: map error and empty states`, async ({ page }) => {
    await page.goto(`${locale}/bookings/?tab=home-visits&map=error`, { waitUntil: 'networkidle' })
    await expect(card(page)).toHaveAttribute('data-state', 'error')
    await expect(card(page)).toContainText(c.errorTitle)
    await expect(card(page).locator('[data-slot="live-badge"]')).toHaveCount(0)
    await expect(map(page).locator('button[data-pin]')).toHaveCount(0)
    await card(page).getByRole('button', { name: c.retry }).click()
    await expect(card(page)).toHaveAttribute('data-state', 'ready')
    await expect(map(page).locator('button[data-pin]')).toHaveCount(7)
    // A city without a live visit (Dammam) → empty, counts 0.
    await card(page).getByRole('combobox').click()
    await page.getByRole('option', { name: c.dammam }).click()
    await expect(card(page)).toHaveAttribute('data-state', 'empty')
    await expect(card(page)).toContainText(c.emptyTitle)
    await expect(chip(page, 'all')).toContainText('0')
  })

  test(`${locale}: the auditor sees counts and the list, never the map, pins or ETA`, async ({ page }) => {
    await page.goto(`${locale}/bookings/?tab=home-visits&as=auditor`, { waitUntil: 'networkidle' })
    await expect(chip(page, 'all')).toHaveText(c.chips.all)
    await expect(card(page).locator('[data-slot="live-auditor"]')).toContainText(c.auditor)
    await expect(map(page)).toHaveCount(0)
    await expect(page.locator('button[data-pin]')).toHaveCount(0)
    const hc3318 = list(page).locator('[data-row="HC-3318"]:visible').first()
    await expect(hc3318).not.toContainText(c.eta)
    await expect(list(page).locator('[data-row="HC-3316"]:visible').first()).toContainText(c.late)
  })
}
