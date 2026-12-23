// My alerts (WAVE9_MAP §4.1–4.2, §10 «read», §12.7, §15; lead decision 5), AR + EN, 1440 + 768:
// All: Today (5, V1.5 AL-119 late home visit first) / Yesterday (2 seeded) cards, «جديد» on the 5 unread, sources ·
// times; Mark all read → toast with the count actually marked (5) → Unread tab Empty «قريت كل التنبيهات»; Needs action keeps its 7 rows
// (live, not cleared by reading); an action marks the alert read and goes to the item (AL-117 → Noof handed over);
// AL-112 resend → Invite toast «تركي العتيبي · إدارة التوريد»; switches save at once («انحفظ»); ?as=support hides the
// shipping alert but shows AL-119. Runs against the static build (serve:pages) at 1440 and 768: `:visible` filters only.
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const stored = async (page) => JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))

const COPY = {
  ar: {
    tabs: ['الكل', 'غير مقروءة', 'تحتاج إجراء'],
    today: 'اليوم',
    yesterday: 'أمس',
    newBadge: 'جديد',
    shippingText: '3 شحنات متأخرة، وحدة منها يوم كامل',
    shippingMeta: 'الشحن والتوصيل · 9:30 ص',
    markAll: 'علّم الكل مقروء',
    readToast: 'كلها مقروءة',
    readCount: '5 تنبيهات',
    visitText: 'زيارة HC-3316 متأخرة 20 دقيقة',
    visitMeta: 'الحجوزات والطلبات · 4:30 م',
    openVisit: 'افتح الزيارة',
    unreadEmpty: 'قريت كل التنبيهات',
    viewAll: 'شوف كل التنبيهات',
    actionEmpty: 'ما عليك شي الحين',
    resend: 'أرسلها مرة ثانية',
    inviteToast: 'انرسلت الدعوة',
    invitee: 'تركي العتيبي · إدارة التوريد',
    prefs: 'وش يوصلني',
    saved: 'انحفظ',
    last7: ['46', '11', '9'],
  },
  en: {
    tabs: ['All', 'Unread', 'Needs action'],
    today: 'Today',
    yesterday: 'Yesterday',
    newBadge: 'New',
    shippingText: '3 shipments are late, one by a full day',
    shippingMeta: 'Shipping & delivery · 9:30 am',
    markAll: 'Mark all as read',
    readToast: 'All marked as read',
    readCount: '5 alerts',
    visitText: 'Visit HC-3316 is 20 minutes late',
    visitMeta: 'Bookings & orders · 4:30 pm',
    openVisit: 'Open visit',
    unreadEmpty: 'You’ve read every alert',
    viewAll: 'View all alerts',
    actionEmpty: 'Nothing needs you right now',
    resend: 'Resend',
    inviteToast: 'Invite sent',
    invitee: 'Turki Al-Otaibi · Supply admin',
    prefs: 'What reaches me',
    saved: 'Saved',
    last7: ['46', '11', '9'],
  },
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: all — tabs, Today / Yesterday, new badges, side cards`, async ({ page }) => {
    await page.goto(`${locale}/alerts/`, { waitUntil: 'networkidle' })
    const root = page.locator('[data-slot="alerts-page"]:visible').first()
    for (const label of c.tabs) await expect(root.getByRole('tab', { name: label, exact: true })).toBeVisible()
    await expect(root.locator('[data-group="today"] [data-alert]')).toHaveCount(5)
    // V1.5 (A 50:8479 / EN 91:22602): AL-119 heads «اليوم» with a truck-fast tile, «جديد» and Outline «افتح الزيارة».
    await expect(root.locator('[data-group="today"] [data-alert]').first()).toHaveAttribute('data-alert', 'AL-119')
    const visit = root.locator('[data-alert="AL-119"]')
    await expect(visit).toContainText(c.visitText)
    await expect(visit).toContainText(c.visitMeta)
    await expect(visit).toContainText(c.newBadge)
    await expect(visit.locator('[data-alert-action="AL-119"]')).toHaveText(c.openVisit)
    await expect(root.locator('[data-group="yesterday"] [data-alert]')).toHaveCount(2)
    const ship = root.locator('[data-alert="AL-118"]')
    await expect(ship).toContainText(c.shippingText)
    await expect(ship).toContainText(c.shippingMeta)
    await expect(ship).toContainText(c.newBadge)
    await expect(root.locator('[data-read="false"]')).toHaveCount(5)
    await expect(root.locator('[data-slot="alert-prefs"]')).toContainText(c.prefs)
    const last7 = root.locator('[data-slot="alerts-last7"]')
    for (const n of c.last7) await expect(last7).toContainText(n)
  })

  test(`${locale}: mark all read → toast «5» → Unread Empty → All; Needs action keeps 7`, async ({ page }) => {
    await page.goto(`${locale}/alerts/`, { waitUntil: 'networkidle' })
    await page.locator('[data-tour="page-secondary"]:visible').first().click()
    await expect(toast(page, c.readToast)).toContainText(c.readCount)
    await expect(page.locator('[data-slot="alerts-page"] [data-read="false"]')).toHaveCount(0)
    await page.goto(`${locale}/alerts/?tab=unread`, { waitUntil: 'networkidle' })
    const empty = page.locator('[data-slot="alerts-empty"]:visible')
    await expect(empty).toContainText(c.unreadEmpty)
    await empty.getByRole('link', { name: c.viewAll }).click()
    await expect(page).toHaveURL(/\/alerts\/?\?tab=all/)
    await page.goto(`${locale}/alerts/?tab=action`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="alerts-page"] [data-alert]:visible')).toHaveCount(7)
    const s = await stored(page)
    expect(s.data.alerts.filter((a) => !a.read && !(a.readBy ?? []).includes('AD-01'))).toHaveLength(0)
  })

  test(`${locale}: an action marks read and opens the item (AL-117 → Noof handed over)`, async ({ page }) => {
    await page.goto(`${locale}/alerts/`, { waitUntil: 'networkidle' })
    await page.locator('[data-alert-action="AL-117"]:visible').click()
    await expect(page).toHaveURL(/\/noof\/?\?tab=handed-over/)
    const s = await stored(page)
    expect(s.data.alerts.find((a) => a.id === 'AL-117').readBy).toContain('AD-01')
  })

  test(`${locale}: AL-112 resend → Invite toast with the real invitee`, async ({ page }) => {
    await page.goto(`${locale}/alerts/`, { waitUntil: 'networkidle' })
    await page.locator('[data-alert="AL-112"]:visible').getByRole('button', { name: c.resend }).click()
    await expect(toast(page, c.inviteToast)).toContainText(c.invitee)
  })

  test(`${locale}: delivery switch saves at once`, async ({ page }) => {
    await page.goto(`${locale}/alerts/`, { waitUntil: 'networkidle' })
    await page.locator('[data-testid="pref-dailyEmail"]:visible').click()
    await expect(toast(page, c.saved)).toBeVisible()
    const s = await stored(page)
    expect(s.data.alertPrefs['AD-01'].dailyEmail).toBe(false)
  })

  test(`${locale}: ?as=support hides the shipping alert but gets AL-119; Needs action empty when nothing is left (as=marketing)`, async ({ page }) => {
    await page.goto(`${locale}/alerts/?as=support`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="alerts-page"]:visible')).toBeVisible()
    await expect(page.locator('[data-alert="AL-118"]:visible')).toHaveCount(0)
    await expect(page.locator('[data-alert="AL-119"]:visible')).toHaveCount(1)
    await page.goto(`${locale}/alerts/?tab=action&as=marketing`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="alerts-empty"]:visible')).toContainText(c.actionEmpty)
  })

  test(`${locale}: the header bell dot follows My alerts — role-filtered and read per admin`, async ({ page }) => {
    const dot = () => page.locator('[data-tour="alerts-bell"]:visible span.bg-destructive')
    await page.goto(`${locale}/alerts/`, { waitUntil: 'networkidle' })
    await expect(dot()).toHaveCount(1)
    await page.goto(`${locale}/alerts/?as=marketing`, { waitUntil: 'networkidle' })
    await expect(dot()).toHaveCount(0) // marketing sees no alerts → no dot
    await page.goto(`${locale}/alerts/?as=me`, { waitUntil: 'networkidle' })
    await page.locator('[data-tour="page-secondary"]:visible').first().click() // «علّم الكل مقروء» as Reem
    await expect(dot()).toHaveCount(0)
    await page.goto(`${locale}/alerts/?tab=unread&as=financeManager`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="alerts-page"] [data-read="false"]:visible').first()).toBeVisible() // Hind's reads are her own
    await expect(dot()).toHaveCount(1)
  })
}
