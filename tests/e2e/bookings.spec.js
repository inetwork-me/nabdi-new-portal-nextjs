// Bookings & orders lists + booking / order pages (WAVE4_MAP §1, §2, §3, §4, §8.1, §9.8–9.9, §10): four list tabs AR/EN
// (URL + table/cards), No results for «BK-49930» (no stat cards), open BK-48172 (header, alert, RF-0908 link, patient
// link) and OR-11846 (missing Cetaphil, OTO, linked ticket NB-T-2304 with «باقي 3 ساعات»), Message patient → toast
// «أرسلنا رسالتك لعبدالرحمن» / "Message sent to Noura", roles without booking rights see the actions disabled with the
// role tooltip (?as=finance on BK-48172, ?as=auditor on OR-11846). Runs against the static build (serve:pages on 3601,
// playwright.config.mjs). Below 1024 the list renders cards next to a hidden table, so row links use :visible.
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const tabsRow = (page) => page.getByRole('tablist').first()
const desktop = () => test.info().project.name === 'desktop'
const primary = (page) => page.locator('[data-tour="page-primary"]:visible').first()
const secondary = (page) => page.locator('[data-tour="page-secondary"]:visible').first()

const COPY = {
  ar: {
    tabs: ['الحجوزات', 'الزيارات المنزلية', 'طلبات الصيدلية', 'الشكاوى والتذاكر'],
    counts: ['1,284 حجز اليوم', '86 زيارة هالأسبوع', '312 طلب هالأسبوع', '23 تذكرة مفتوحة'],
    search: 'دوّر برقم الحجز أو اسم المريض',
    noResults: 'ما لقينا حجز بهالبحث',
    noResultsCount: 'ما فيه نتائج للبحث',
    clear: 'امسح البحث',
    slaInfo: 'كل تذكرة لها مسؤول واحد ووقت رد',
    bkTitle: 'كشف عظام · عبدالرحمن الزهراني',
    bkBadge: 'ألغاه المزود',
    bkAlert: 'المزود ألغى الموعد، فرجّعنا المبلغ كامل تلقائي.',
    orTitle: 'طلب صيدلية · نورة العتيبي',
    orAlert: 'نورة بلّغت إن الكريم المرطب ما وصل. فيه تذكرة مفتوحة عند الدعم.',
    missing: 'كريم مرطب سيتافيل · ما وصل',
    ticketMeta: 'سارة العنزي · باقي 3 ساعات',
    received: 'استلمته نورة',
    message: 'راسل المريض',
    send: 'أرسل الرسالة',
    bkToast: 'أرسلنا رسالتك لعبدالرحمن',
    channels: 'برسالة نصية وواتساب والتطبيق',
    // One role tooltip (WAVE10 §3.3e + review M1, role-tooltips.js): who can + the action, super admin last, the auditor too.
    denyMessage: 'التشغيل والدعم والمشرف العام بس يراسلون المرضى عن الحجوزات',
    denyTicket: 'التشغيل والدعم والمشرف العام بس يفتحون تذاكر',
  },
  en: {
    tabs: ['Bookings', 'Home visits', 'Pharmacy orders', 'Complaints & tickets'],
    counts: ['1,284 bookings today', '86 visits this week', '312 orders this week', '23 open tickets'],
    search: 'Search by booking no. or patient',
    noResults: 'No booking matches this search',
    noResultsCount: 'No results for this search',
    clear: 'Clear search',
    slaInfo: 'Every ticket has one owner and a response time',
    bkTitle: 'Orthopaedic visit · Abdulrahman Al-Zahrani',
    bkBadge: 'Cancelled by provider',
    bkAlert: 'The provider cancelled, so we refunded the full amount automatically.',
    orTitle: 'Pharmacy order · Noura Al-Otaibi',
    orAlert: 'Noura reported the moisturising cream didn’t arrive. There is an open ticket with support.',
    missing: 'Cetaphil moisturising cream · missing',
    ticketMeta: 'Sara Al-Anazi · 3 hours left',
    received: 'received by Noura',
    message: 'Message patient',
    send: 'Send message',
    bkToast: 'Message sent to Abdulrahman',
    channels: 'By SMS, WhatsApp and the app',
    denyMessage: 'Only operations, support and the super admin can message patients about bookings',
    denyTicket: 'Only operations, support and the super admin can open tickets',
  },
}

const KEYS = ['bookings', 'home-visits', 'pharmacy', 'tickets']

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: the four list tabs switch with the URL and show their rows`, async ({ page }) => {
    await page.goto(`${locale}/bookings/?tab=bookings`, { waitUntil: 'networkidle' })
    for (const [i, key] of KEYS.entries()) {
      await tabsRow(page).getByRole('tab', { name: new RegExp(`^${c.tabs[i]}$`) }).click()
      await expect(page).toHaveURL(new RegExp(`tab=${key}`))
      if (desktop()) await expect(page.getByTestId('bookings-count').filter({ visible: true }).first()).toHaveText(c.counts[i])
      await expect(page.locator('[data-slot="stat-card"]')).toHaveCount(4)
    }
    // Tickets: most urgent first, the SLA alert under the table (1440 only).
    const first = page.locator('[data-slot="bookings-list"] a[href*="/bookings/tickets/"]:visible').first()
    await expect(first).toHaveAttribute('href', /NB-T-2309/)
    if (desktop()) await expect(page.locator('[data-slot="tickets-sla-info"]')).toContainText(c.slaInfo)
    // Home visits (V1.5): the HC-3307 row still opens its refund; its single action (`eye` row icon ≥ 1024 / «اعرض
    // التفاصيل» card button below) opens the visit itself. No ⋯ on home-visit rows.
    await page.goto(`${locale}/bookings/?tab=home-visits`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="bookings-list"] a[href*="/bookings/refunds/RF-0912"]:visible').first()).toBeVisible()
    const view = page.locator('[data-action="view"][href*="/bookings/HC-3307"]:visible').first()
    await expect(view).toBeVisible()
    await expect(page.locator('[data-slot="home-visit-action"][data-action="track"][href*="/bookings/HC-3318"]:visible, [data-slot="home-visit-card-action"][data-action="track"][href*="/bookings/HC-3318"]:visible').first()).toBeVisible()
  })

  test(`${locale}: searching BK-49930 shows No results without stat cards`, async ({ page }) => {
    await page.goto(`${locale}/bookings/?tab=bookings`, { waitUntil: 'networkidle' })
    await page.getByPlaceholder(c.search).filter({ visible: true }).first().fill('BK-49930')
    const empty = page.locator('[data-slot="bookings-no-results"]')
    await expect(empty).toBeVisible()
    await expect(empty).toContainText(c.noResults)
    if (desktop()) await expect(page.getByTestId('bookings-count').filter({ visible: true }).first()).toHaveText(c.noResultsCount)
    await expect(page.locator('[data-slot="stat-card"]')).toHaveCount(0)
    await empty.getByRole('button', { name: c.clear }).filter({ visible: true }).first().click()
    await expect(page.locator('[data-slot="stat-card"]')).toHaveCount(4)
  })

  test(`${locale}: open BK-48172 from the list`, async ({ page }) => {
    await page.goto(`${locale}/bookings/?tab=bookings`, { waitUntil: 'networkidle' })
    await page.locator('[data-slot="bookings-list"] a[href*="/bookings/BK-48172"]:visible').first().click()
    await expect(page).toHaveURL(/\/bookings\/BK-48172/)
    const header = page.locator('[data-slot="record-header"]')
    await expect(header).toContainText(c.bkTitle)
    await expect(header).toContainText(c.bkBadge)
    await expect(page.locator('[data-slot="booking-alert"]')).toContainText(c.bkAlert)
    await expect(page.locator('[data-slot="payment-card"] a[href*="/bookings/refunds/RF-0908"]')).toBeVisible()
    await expect(page.locator('[data-slot="person-card"] a[href*="/users/U-19866"]')).toBeVisible()
    await expect(page.locator('[data-slot="record-activity"] li')).toHaveCount(5)
  })

  test(`${locale}: open OR-11846 — missing item, shipping, linked ticket`, async ({ page }) => {
    await page.goto(`${locale}/bookings/?tab=pharmacy`, { waitUntil: 'networkidle' })
    await page.locator('[data-slot="bookings-list"] a[href*="/bookings/orders/OR-11846"]:visible').first().click()
    await expect(page).toHaveURL(/\/bookings\/orders\/OR-11846/)
    await expect(page.locator('[data-slot="record-header"]')).toContainText(c.orTitle)
    await expect(page.locator('[data-slot="order-alert"]')).toHaveText(c.orAlert)
    await expect(page.locator('[data-slot="order-items"]')).toContainText(c.missing)
    await expect(page.locator('[data-slot="order-shipping"]')).toContainText('OTO-77120458')
    await expect(page.locator('[data-slot="order-shipping"]')).toContainText(c.received)
    const ticket = page.locator('[data-slot="linked-ticket"]')
    await expect(ticket).toContainText(c.ticketMeta)
    await expect(ticket.locator('a[href*="/bookings/tickets/NB-T-2304"]')).toBeVisible()
    await expect(page.locator('[data-slot="payment-card"] a[href*="/bookings/refunds/RF-0915"]')).toBeVisible()
  })
}

test('ar: Export writes an audit entry with the file name and row count (no names in the file)', async ({ page }) => {
  await page.goto('ar/bookings/?tab=pharmacy', { waitUntil: 'networkidle' })
  const download = page.waitForEvent('download')
  const exp = page.locator('[data-tour="page-export"]:visible, [data-tour="page-more"]:visible').first()
  if (desktop()) await exp.click()
  else {
    await exp.click()
    await page.getByRole('menuitem', { name: 'صدّر' }).filter({ visible: true }).first().click()
  }
  const file = (await download).suggestedFilename()
  const state = JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))
  const entry = state.data.audit.find((a) => a.action === 'bookings.export')
  expect(entry).toMatchObject({ area: 'bookings', file, tab: 'pharmacy' })
  expect(entry.change.ar).toBe('صدّر ملف طلبات الصيدلية')
  expect(entry.rows).toBeGreaterThan(0)
})

test('ar: Message patient on BK-48172 → toast with the ticked channels', async ({ page }) => {
  test.skip(!desktop(), 'the Outline button folds into ⋯ below 1024')
  const c = COPY.ar
  await page.goto('ar/bookings/BK-48172/', { waitUntil: 'networkidle' })
  await secondary(page).click()
  const dialog = page.getByTestId('message-patient-dialog')
  await expect(dialog).toContainText(c.message)
  await expect(dialog.getByRole('textbox')).toHaveValue(/هلا عبدالرحمن/)
  await dialog.getByRole('button', { name: c.send }).click()
  await expect(toast(page, c.bkToast)).toBeVisible()
  await expect(toast(page, c.channels)).toBeVisible()
})

test('en: Message patient on OR-11846 → "Message sent to Noura"; empty message is refused', async ({ page }) => {
  test.skip(!desktop(), 'the Outline button folds into ⋯ below 1024')
  await page.goto('en/bookings/orders/OR-11846/', { waitUntil: 'networkidle' })
  await secondary(page).click()
  const dialog = page.getByTestId('message-patient-dialog')
  await expect(dialog.getByRole('textbox')).toHaveValue(/Hi Noura/)
  await dialog.getByRole('textbox').fill('')
  await dialog.getByRole('button', { name: 'Send message' }).click()
  await expect(dialog).toContainText('Write the message first.')
  await dialog.getByRole('textbox').fill('Hi Noura, your refund is on its way.')
  await dialog.getByRole('button', { name: 'Send message' }).click()
  await expect(toast(page, 'Message sent to Noura')).toBeVisible()
  await expect(toast(page, 'By SMS, WhatsApp and the app')).toBeVisible()
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]
  test(`${locale}: ?as=finance sees Message patient and Open ticket disabled on BK-48172`, async ({ page }) => {
    await page.goto(`${locale}/bookings/BK-48172/?as=finance`, { waitUntil: 'networkidle' })
    await expect(primary(page)).toHaveAttribute('aria-disabled', 'true')
    await expect(primary(page)).toHaveAttribute('data-disabled-reason', c.denyTicket)
    if (desktop()) await expect(secondary(page)).toHaveAttribute('data-disabled-reason', c.denyMessage)
  })

  test(`${locale}: ?as=auditor acts on nothing on OR-11846 and the list`, async ({ page }) => {
    await page.goto(`${locale}/bookings/orders/OR-11846/?as=auditor`, { waitUntil: 'networkidle' })
    await expect(primary(page)).toHaveAttribute('aria-disabled', 'true')
    if (desktop()) await expect(secondary(page)).toHaveAttribute('data-disabled-reason', c.denyMessage)
    await page.goto(`${locale}/bookings/?tab=bookings&as=auditor`, { waitUntil: 'networkidle' })
    await expect(primary(page)).toHaveAttribute('data-disabled-reason', c.denyTicket)
  })
}
