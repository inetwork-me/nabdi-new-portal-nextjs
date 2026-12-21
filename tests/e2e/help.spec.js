// Help centre (WAVE9_MAP §4.3, §9.9–9.10, §10 «support», §15), AR + EN, 1440 + 768: search card, 6 topics, most read
// (5 × «اقرأ» → the article sheet; «سكّر» / Escape / «إيه» close), topic → its list (written + «قريب»), search → results
// → no result Empty → Contact support; Contact support validation → NB-S-0412 → toast; the «جولة سريعة» entry (Wave 10
// stub). Runs against the static build (serve:pages) at 1440 and 768: `:visible` filters only.
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const stored = async (page) => JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))

const COPY = {
  ar: {
    search: 'دوّر في المقالات',
    topics: ['البداية مع لوحة الإدارة', 'المزودين والعقود', 'التسويات والمالية', 'التذاكر والاسترداد', 'البانرات والإشعارات', 'الأدوار والأمان'],
    count: '9 مقالات',
    mostRead: 'الأكثر قراءة',
    read: 'اقرأ',
    article: 'تغيير العمولة بدون ما يتأثر اللي قبل',
    meta: 'المالية · 3 دقائق قراءة · آخر تحديث 2 رجب 1448',
    note: 'تغيير العمولة يحتاج دور المدير المالي أو المشرف العام.',
    close: 'سكّر',
    yes: 'إيه',
    topicList: 'المزودين والعقود · 9 مقالات',
    soon: 'قريب',
    query: 'العموله',
    none: 'ما لقينا مقال بهالكلمة',
    contactAction: 'تواصل مع الدعم',
    contactTitle: 'تواصل مع الدعم الفني',
    subject: 'مشكلة في الربط',
    subjectError: 'اختر الموضوع',
    textError: 'اكتب المشكلة',
    send: 'أرسل',
    toast: 'وصلت رسالتك',
    toastBody: 'NB-S-0412',
    support: 'admin-help@nabdi.sa',
    tour: 'جولة سريعة',
  },
  en: {
    search: 'Search articles',
    topics: ['Getting started', 'Providers and contracts', 'Settlements and finance', 'Tickets and refunds', 'Banners and notifications', 'Roles and security'],
    count: '9 articles',
    mostRead: 'Most read',
    read: 'Read',
    article: 'Changing a commission without touching past payments',
    meta: 'Finance · 3 min read · updated 2 Rajab 1448',
    note: 'Changing a commission needs the finance manager or super admin role.',
    close: 'Close',
    yes: 'Yes',
    topicList: 'Providers and contracts · 9 articles',
    soon: 'Coming soon',
    query: 'commission',
    none: 'No article matches that',
    contactAction: 'Contact support',
    contactTitle: 'Contact technical support',
    subject: 'Integration problem',
    subjectError: 'Choose a subject',
    textError: 'Describe the problem',
    send: 'Send',
    toast: 'Message received',
    toastBody: 'NB-S-0412',
    support: 'admin-help@nabdi.sa',
    tour: 'Quick tour',
  },
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: help — search, 6 topics, most read, support card, tour entry`, async ({ page }) => {
    await page.goto(`${locale}/help/`, { waitUntil: 'networkidle' })
    const root = page.locator('[data-slot="help-page"]:visible').first()
    await expect(root.getByRole('searchbox', { name: c.search }).or(root.getByRole('textbox', { name: c.search })).first()).toBeVisible()
    const topics = root.locator('[data-slot="help-topics"] [data-topic]')
    await expect(topics).toHaveCount(6)
    for (const [i, title] of c.topics.entries()) await expect(topics.nth(i)).toContainText(title)
    await expect(root.locator('[data-topic="providers"]')).toContainText(c.count)
    await expect(root.locator('[data-slot="help-most-read"] [data-article]')).toHaveCount(5)
    await expect(root.locator('[data-slot="help-support"]')).toContainText(c.support)
    await expect(root.locator('[data-slot="help-tour"]')).toContainText(c.tour)
    // The drawn row (Most read · Support) is equal height with no stretched blank: the support card is no taller than
    // the most-read card; the tour strip sits under the row, not inside it.
    const most = await root.locator('[data-slot="help-most-read"]').boundingBox()
    const support = await root.locator('[data-slot="help-support"]').boundingBox()
    const tour = await root.locator('[data-slot="help-tour"]').boundingBox()
    if ((page.viewportSize()?.width ?? 0) >= 1024) expect(Math.abs(support.height - most.height)).toBeLessThan(2)
    expect(tour.y).toBeGreaterThan(Math.max(most.y + most.height, support.y + support.height) - 1)
    // Wave 10: the card starts tours itself (quick tour + suggested); running them is covered in tours.spec.js.
    await expect(root.locator('[data-slot="help-tour"] button:visible').first()).toBeVisible()
  })

  test(`${locale}: article sheet — open from «اقرأ», content, close by button, Escape and «إيه»`, async ({ page }) => {
    await page.goto(`${locale}/help/`, { waitUntil: 'networkidle' })
    const row = page.locator('[data-slot="help-most-read"] [data-article="commission-change"]:visible')
    await row.getByRole('button').click()
    const sheet = page.getByTestId('help-article')
    await expect(sheet).toContainText(c.article)
    await expect(sheet).toContainText(c.meta)
    await expect(sheet).toContainText(c.note)
    await sheet.getByRole('button', { name: c.close, exact: true }).click()
    await expect(sheet).toBeHidden()
    await row.getByRole('button').click()
    await page.keyboard.press('Escape')
    await expect(sheet).toBeHidden()
    await row.getByRole('button').click()
    await sheet.getByRole('button', { name: c.yes, exact: true }).click()
    await expect(sheet).toBeHidden()
  })

  test(`${locale}: topic → its list (written + coming soon); search → results → no result → Contact support`, async ({ page }) => {
    await page.goto(`${locale}/help/`, { waitUntil: 'networkidle' })
    await page.locator('[data-slot="help-topics"] [data-topic="providers"]:visible').click()
    await expect(page).toHaveURL(/\/help\/?\?topic=providers/)
    const list = page.locator('[data-slot="help-topic"]:visible')
    await expect(list).toContainText(c.topicList)
    await expect(list.locator('[data-article]')).toHaveCount(9)
    await expect(list).toContainText(c.soon)
    const box = page.locator('[data-slot="help-search"] input:visible')
    await box.fill(c.query)
    await expect(page.locator('[data-slot="help-results"] [data-article="commission-change"]:visible')).toBeVisible()
    await box.fill('zzzz')
    const none = page.locator('[data-slot="help-no-results"]:visible')
    await expect(none).toContainText(c.none)
    await none.getByRole('button', { name: c.contactAction }).click()
    await expect(page.getByTestId('help-contact')).toContainText(c.contactTitle)
  })

  test(`${locale}: contact support — validation → NB-S-0412 → toast, no audit`, async ({ page }) => {
    await page.goto(`${locale}/help/`, { waitUntil: 'networkidle' })
    const before = (await stored(page)).data.audit.length
    await page.locator('[data-tour="page-secondary"]:visible').first().click()
    const dlg = page.getByTestId('help-contact')
    await dlg.getByRole('button', { name: c.send, exact: true }).click()
    await expect(dlg).toContainText(c.subjectError)
    await expect(dlg).toContainText(c.textError)
    await dlg.getByRole('combobox').click()
    await page.getByRole('option', { name: c.subject }).click()
    await dlg.getByRole('textbox').fill('401')
    await dlg.getByRole('button', { name: c.send, exact: true }).click()
    await expect(toast(page, c.toast)).toContainText(c.toastBody)
    const s = await stored(page)
    expect(s.data.supportRequests[0]).toMatchObject({ id: 'NB-S-0412', subject: 'integration', channels: ['whatsapp', 'email'] })
    expect(s.data.audit.length).toBe(before)
  })
}
