// Notifications › Campaigns (Wave 7, WAVE7_MAP §4.3, §7, §9.6, §9.8, §10, §11 flow 7, §15, §17.5–17.6): the tab (stats +
// rows), the wizard step 1 → 4 with the drawn values (31,480 / 27,940 / 3,540 / 2,215; cost 1,680.20) → Schedule →
// toast → the tab with CP-0091; consent blocks Next; Cancel CP-0088 from the row menu and from its page; draft CP-0090
// resumes at step 2; the auditor acts on nothing. AR and EN, 1440 and 768 (playwright.config.mjs projects).
// The tab lives at /notifications/?tab=campaigns (builder B's page renders CampaignsTab).
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const slot = (page, name) => page.locator(`[data-tour="page-${name}"]:visible`).first()
const tab = (page) => page.locator('[data-slot="campaigns-tab"]:visible')
const wizard = (page) => page.locator('[data-slot="campaign-wizard"]:visible')
const row = (page, id) => page.locator(`[data-row="${id}"]:visible`).first()

const COPY = {
  ar: {
    scheduledOne: 'وحدة مجدولة',
    scheduledTwo: 'ثنتين مجدولة',
    none: 'ما فيه وحدة مجدولة',
    name: 'تذكير تطعيم الإنفلونزا',
    nameError: 'اكتب اسم للحملة',
    consentError: 'الحملات بس للي وافقوا على رسائل العروض. علّم المربع عشان تكمل.',
    next: 'التالي',
    schedule: 'جدول الحملة',
    scheduleTitle: 'تجدول الحملة؟',
    scheduleBody: 'توصل لـ 31,480 مستخدم الأحد 11 رجب الساعة 10:00 ص. التكلفة المتوقعة 1,680.20 ر.س.',
    scheduleConfirm: 'جدولها',
    scheduledToast: 'انجدولت الحملة',
    when: 'الأحد 11 رجب · 10:00 ص',
    reaches: '31,480 مستخدم',
    template: 'TP-040 · تذكير تطعيم',
    sendDay: 'الأحد 11 رجب 1448',
    total: '1,680.20 ر.س',
    cancelMenu: 'ألغِ الحملة',
    cancelTitle: 'تلغي الحملة المجدولة؟',
    cancelledToast: 'انلغت الحملة',
    cancelled: 'انلغت',
    draftToast: 'حفظنا المسودة',
    saveDraft: 'احفظ كمسودة',
    deny: 'التسويق والمشرف العام بس يجدولون الحملات',
    order: ['التالي', 'إلغاء', 'احفظ كمسودة'],
    viewOrder: ['ألغِ الحملة', 'رجوع'],
    options: 'خيارات تذكير تطعيم الإنفلونزا',
  },
  en: {
    scheduledOne: '1 scheduled',
    scheduledTwo: '2 scheduled',
    none: 'None scheduled',
    name: 'Flu shot reminder',
    nameError: 'Name the campaign',
    consentError: 'Campaigns only go to users who opted in. Tick the box to continue.',
    next: 'Next',
    schedule: 'Schedule campaign',
    scheduleTitle: 'Schedule the campaign?',
    scheduleBody: 'It reaches 31,480 users on Sun 11 Rajab at 10:00 am. Expected cost SAR 1,680.20.',
    scheduleConfirm: 'Schedule it',
    scheduledToast: 'Campaign scheduled',
    when: 'Sun 11 Rajab · 10:00 am',
    reaches: '31,480 users',
    template: 'TP-040 · Vaccine reminder',
    sendDay: 'Sun 11 Rajab 1448',
    total: 'SAR 1,680.20',
    cancelMenu: 'Cancel campaign',
    cancelTitle: 'Cancel the scheduled campaign?',
    cancelledToast: 'Campaign cancelled',
    cancelled: 'Cancelled',
    draftToast: 'Draft saved',
    saveDraft: 'Save as draft',
    deny: 'Only Marketing and the super admin can schedule campaigns',
    order: ['Cancel', 'Save as draft', 'Next'],
    viewOrder: ['Back', 'Cancel campaign'],
    options: 'Options for Flu shot reminder',
  },
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]
  const TAB = `${locale}/notifications/?tab=campaigns`

  test(`${locale}: Campaigns tab — 3 stats, 4 rows (draft first), CP-0088 scheduled`, async ({ page }) => {
    await page.goto(TAB, { waitUntil: 'networkidle' })
    await expect(tab(page).locator('[data-stat="thisMonth"]')).toContainText('6')
    await expect(tab(page).locator('[data-stat="thisMonth"]')).toContainText(c.scheduledOne)
    await expect(tab(page).locator('[data-stat="reached"]')).toContainText('86,420')
    await expect(tab(page).locator('[data-stat="openRate"]')).toContainText('41%')
    for (const id of ['CP-0090', 'CP-0088', 'CP-0086', 'CP-0084']) await expect(row(page, id)).toBeVisible()
    await expect(row(page, 'CP-0088').locator('[data-status="scheduled"]')).toBeVisible()
    await expect(row(page, 'CP-0088')).toContainText(c.when)
    await expect(row(page, 'CP-0086')).toContainText('21,940')
  })

  test(`${locale}: new campaign → step 1 checks → step 4 review → Schedule → toast → CP-0091 on the tab`, async ({ page }) => {
    await page.goto(TAB, { waitUntil: 'networkidle' })
    await slot(page, 'primary').click()
    await expect(page).toHaveURL(new RegExp(`/${locale}/notifications/campaigns/new/?`))
    await expect(wizard(page)).toHaveAttribute('data-step', '0')
    // Action order (AR primary rightmost = first in DOM; EN primary last).
    const labels = await wizard(page).locator('[data-slot="page-actions"] button:visible, [data-slot="page-actions"] a:visible').allInnerTexts()
    expect(labels.map((s) => s.trim())).toEqual(c.order)
    // Blank: the name is empty with Figma's value as placeholder; the drawn reach shows.
    const name = page.getByTestId('campaign-name')
    await expect(name).toHaveValue('')
    await expect(name).toHaveAttribute('placeholder', c.name)
    await expect(wizard(page)).toContainText('31,480')
    await expect(wizard(page)).toContainText('27,940')
    await expect(wizard(page)).toContainText('3,540')
    await expect(wizard(page)).toContainText('2,215')
    await slot(page, 'primary').click()
    await expect(wizard(page)).toContainText(c.nameError)
    await expect(wizard(page)).toHaveAttribute('data-step', '0')
    await name.fill(c.name)
    // Consent is a real checkbox: unticked blocks Next.
    await page.getByTestId('campaign-consent').click()
    await slot(page, 'primary').click()
    await expect(wizard(page)).toContainText(c.consentError)
    await expect(wizard(page)).toHaveAttribute('data-step', '0')
    await page.getByTestId('campaign-consent').click()
    // Unticking «skip recent» adds the 2,215 back (33,695), ticking again → 31,480.
    await page.getByTestId('campaign-skip-recent').click()
    await expect(wizard(page)).toContainText('33,695')
    await page.getByTestId('campaign-skip-recent').click()
    for (const step of ['1', '2', '3']) {
      await slot(page, 'primary').click()
      await expect(wizard(page)).toHaveAttribute('data-step', step)
    }
    await expect(wizard(page)).toContainText(c.reaches)
    await expect(wizard(page)).toContainText(c.template)
    await expect(wizard(page)).toContainText(c.sendDay)
    await expect(wizard(page)).toContainText(c.total)
    await expect(slot(page, 'primary')).toContainText(c.schedule)
    await slot(page, 'primary').click()
    const alert = page.getByTestId('campaign-schedule-alert')
    await expect(alert).toContainText(c.scheduleTitle)
    await expect(alert).toContainText(c.scheduleBody)
    await page.getByTestId('campaign-schedule-confirm').click()
    await expect(toast(page, c.scheduledToast)).toBeVisible()
    await expect(toast(page, c.scheduledToast)).toContainText(c.when)
    await expect(page).toHaveURL(/\/notifications\/?\?tab=campaigns/)
    await expect(row(page, 'CP-0091')).toBeVisible()
    await expect(tab(page).locator('[data-stat="thisMonth"]')).toContainText('7')
    await expect(tab(page).locator('[data-stat="thisMonth"]')).toContainText(c.scheduledTwo)
  })

  test(`${locale}: CP-0088 ⋯ → Cancel → toast → cancelled, none scheduled`, async ({ page }) => {
    await page.goto(TAB, { waitUntil: 'networkidle' })
    await row(page, 'CP-0088').getByRole('button', { name: c.options }).click()
    await page.getByRole('menuitem', { name: c.cancelMenu }).click()
    const alert = page.getByTestId('campaign-cancel-alert')
    await expect(alert).toContainText(c.cancelTitle)
    await expect(alert).toContainText('CP-0088')
    await page.getByTestId('campaign-cancel-confirm').click()
    await expect(toast(page, c.cancelledToast)).toContainText('CP-0088')
    await expect(row(page, 'CP-0088').locator('[data-status="cancelled"]')).toHaveText(c.cancelled)
    await expect(tab(page).locator('[data-stat="thisMonth"]')).toContainText(c.none)
  })

  test(`${locale}: CP-0088 page → Cancel campaign → the tab`, async ({ page }) => {
    await page.goto(`${locale}/notifications/campaigns/CP-0088/`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="campaign-view"]')).toHaveAttribute('data-status', 'scheduled')
    await expect(page.locator('[data-slot="campaign-scheduled-alert"]')).toBeVisible()
    await expect(page.locator('[data-slot="campaign-view"]')).toContainText(c.total)
    // M1: the Destructive cancel is the page primary (AR rightmost = first in DOM; EN last), «رجوع» secondary.
    if ((page.viewportSize()?.width ?? 0) >= 1024) {
      const labels = await page.locator('[data-slot="campaign-view"] [data-slot="page-actions"] :is(button, a):visible').allInnerTexts()
      expect(labels.map((s) => s.trim())).toEqual(c.viewOrder)
    }
    await expect(slot(page, 'primary')).toHaveAttribute('data-variant', 'destructive')
    await slot(page, 'primary').click()
    await page.getByTestId('campaign-cancel-confirm').click()
    await expect(toast(page, c.cancelledToast)).toBeVisible()
    await expect(page).toHaveURL(/\/notifications\/?\?tab=campaigns/)
    await page.goto(`${locale}/notifications/campaigns/CP-0088/`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="campaign-view"]')).toHaveAttribute('data-status', 'cancelled')
    await expect(page.locator('[data-slot="campaign-cancelled-alert"]')).toBeVisible()
  })

  test(`${locale}: sent CP-0086 page shows its results`, async ({ page }) => {
    await page.goto(`${locale}/notifications/campaigns/CP-0086/`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="campaign-results"] [data-stat="delivered"]')).toContainText('21,940')
    await expect(slot(page, 'primary')).toHaveCount(0)
  })

  test(`${locale}: draft CP-0090 resumes at step 2; Save as draft → toast → the tab`, async ({ page }) => {
    await page.goto(TAB, { waitUntil: 'networkidle' })
    await row(page, 'CP-0090').locator('a').first().click()
    await expect(page).toHaveURL(/\/notifications\/campaigns\/new\/?\?draft=CP-0090/)
    await expect(wizard(page)).toHaveAttribute('data-draft', 'CP-0090')
    await expect(wizard(page)).toHaveAttribute('data-step', '1')
    await expect(slot(page, 'export')).toBeVisible() // «احذف المسودة»
    await slot(page, 'after').click()
    await expect(toast(page, c.draftToast)).toBeVisible()
    await expect(page).toHaveURL(/\/notifications\/?\?tab=campaigns/)
  })

  test(`${locale}: ?as=auditor sees every action disabled with the role tooltip`, async ({ page }) => {
    await page.goto(`${TAB}&as=auditor`, { waitUntil: 'networkidle' })
    await page.goto(`${locale}/notifications/campaigns/new/?as=auditor`, { waitUntil: 'networkidle' })
    await expect(slot(page, 'after')).toHaveAttribute('aria-disabled', 'true')
    await page.getByTestId('campaign-name').fill(c.name)
    for (let i = 0; i < 3; i++) await slot(page, 'primary').click()
    await expect(wizard(page)).toHaveAttribute('data-step', '3')
    await expect(slot(page, 'primary')).toHaveAttribute('aria-disabled', 'true')
    await expect(slot(page, 'primary')).toHaveAttribute('data-disabled-reason', c.deny)
    await page.goto(`${locale}/notifications/campaigns/CP-0088/?as=auditor`, { waitUntil: 'networkidle' })
    await expect(slot(page, 'primary')).toHaveAttribute('aria-disabled', 'true')
  })
}
