// Finance & settlements tabs (WAVE5_MAP §2–4, §9.2, §10.6, §11.6): the four tabs AR/EN (URL + stat cards), the weekly
// net «1,411,102.57» (live), the exceptions («افتح التذكرة» → NB-T-2310, «راسل المزود» → toast with the ticked channels),
// the Taiba row → its statement, History No results for «ST-1448-35», Refunds rows → the Wave 4 refund page, and the
// auditor view («شوف التسوية», «راسل المزود» disabled). Runs against the static build (serve:pages on 3601). Below 1024
// the lists render cards next to a hidden table, so links use :visible.
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const tabsRow = (page) => page.getByRole('tablist').first()
const desktop = () => test.info().project.name === 'desktop'
const primary = (page) => page.locator('[data-tour="page-primary"]:visible').first()
const page$ = (page) => page.locator('[data-slot="finance-page"]')

const COPY = {
  ar: {
    tabs: ['التسوية الأسبوعية', 'سجل التسويات', 'المبالغ المستردة', 'النقاط والعمولات'],
    net: '1,411,102.57',
    netLabel: 'صافي للمزودين',
    steps: 'خطوات التسوية · ST-1448-28',
    exceptions: 'استثناءات لازم تنحل قبل الأحد',
    tawazun: 'مركز توازن للعلاج الطبيعي: الآيبان الجديد ما تأكّد',
    message: 'راسل المزود',
    send: 'أرسل الرسالة',
    toast: 'أرسلنا رسالتك لمركز توازن',
    via: 'على البوابة والبريد',
    viaSms: 'على البوابة والبريد ورسالة نصية',
    sms: 'رسالة نصية',
    openTicket: 'افتح التذكرة',
    showMore: 'اعرض 20 مزود زيادة',
    showMoreCards: 'اعرض 22 مزود زيادة',
    search: 'دوّر برقم التسوية أو المزود',
    historyCount: '28 تسوية في 1448',
    noResults: 'ما لقينا تسوية بهالبحث',
    noResultsCount: 'ما فيه نتائج للبحث',
    clear: 'امسح البحث',
    refundsCount: '38 استرداد في رجب',
    waiting: 'اثنين عند المالية وواحد عند المدير المالي',
    run: 'جهّز التسوية',
    view: 'شوف التسوية',
    auditor: 'المالية والمدير المالي والمشرف العام بس يراسلون المزودين عن التسوية',
  },
  en: {
    tabs: ['Weekly settlement', 'Settlement history', 'Refunds', 'Points & commissions'],
    net: '1,411,102.57',
    netLabel: 'Net to providers',
    steps: 'Settlement steps · ST-1448-28',
    exceptions: 'Exceptions to clear before Sunday',
    tawazun: 'Tawazun Physiotherapy: new IBAN not confirmed',
    message: 'Message provider',
    send: 'Send message',
    toast: 'Message sent to Tawazun',
    via: 'By portal and email',
    viaSms: 'By portal, email and SMS',
    sms: 'SMS',
    openTicket: 'Open ticket',
    showMore: 'Show 20 more providers',
    showMoreCards: 'Show 22 more providers',
    search: 'Search by settlement no. or provider',
    historyCount: '28 settlements in 1448',
    noResults: 'No settlement matches this search',
    noResultsCount: 'No results for this search',
    clear: 'Clear search',
    refundsCount: '38 refunds in Rajab',
    waiting: '2 with finance, 1 with the finance manager',
    run: 'Run settlement',
    view: 'View settlement',
    auditor: 'Only finance, the finance manager and the super admin can message providers about the settlement',
  },
}

const KEYS = ['weekly', 'history', 'refunds', 'rules']

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: the four tabs switch with the URL`, async ({ page }) => {
    await page.goto(`${locale}/finance/?tab=weekly`, { waitUntil: 'networkidle' })
    for (const [i, key] of KEYS.entries()) {
      await tabsRow(page).getByRole('tab', { name: new RegExp(`^${c.tabs[i]}$`) }).click()
      await expect(page).toHaveURL(new RegExp(`tab=${key}`))
      if (key === 'weekly') await expect(page.locator('[data-slot="stat-card"]:visible')).toHaveCount(desktop() ? 4 : 2)
      if (key === 'history' || key === 'refunds') await expect(page.locator('[data-slot="stat-card"]')).toHaveCount(4)
    }
    await page.goto(`${locale}/finance/?tab=history`, { waitUntil: 'networkidle' })
    if (desktop()) await expect(page.getByTestId('finance-count').filter({ visible: true }).first()).toHaveText(c.historyCount)
    await page.goto(`${locale}/finance/?tab=refunds`, { waitUntil: 'networkidle' })
    if (desktop()) await expect(page.getByTestId('finance-count').filter({ visible: true }).first()).toHaveText(c.refundsCount)
    await expect(page.locator('[data-stat="waiting"]')).toContainText(c.waiting)
  })

  test(`${locale}: weekly net, steps, exceptions and the Taiba row`, async ({ page }) => {
    await page.goto(`${locale}/finance/?tab=weekly`, { waitUntil: 'networkidle' })
    const net = page.locator('[data-stat="net"]')
    await expect(net).toContainText(c.netLabel)
    await expect(net).toContainText(c.net)
    await expect(page.locator('[data-slot="weekly-steps"]')).toContainText(c.steps)
    const ex = page.locator('[data-slot="weekly-exceptions"]')
    await expect(ex).toContainText(c.exceptions)
    await expect(ex).toContainText(c.tawazun)
    // One negative only: «الرصيد بالسالب 240 ر.س» / "balance SAR −240"; Diqqa by its drawn short name.
    await expect(ex).toContainText(locale === 'ar' ? 'الرصيد بالسالب 240 ر.س' : 'balance SAR \u2212240')
    await expect(ex).toContainText(locale === 'ar' ? 'مختبرات دقة: معترضين' : 'Diqqa Labs: disputing')
    await expect(ex.getByRole('link', { name: c.openTicket })).toHaveAttribute('href', /\/bookings\/tickets\/NB-T-2310/)
    await expect(primary(page)).toHaveAttribute('href', /\/finance\/settlements\/ST-1448-28/)
    await expect(page$(page).getByRole('button', { name: desktop() ? c.showMore : c.showMoreCards }).filter({ visible: true })).toBeVisible()
    await page.locator('[data-slot="finance-page"] a[href*="/finance/settlements/ST-1448-28/statements/PR-0009"]:visible').first().click()
    await expect(page).toHaveURL(/\/finance\/settlements\/ST-1448-28\/statements\/PR-0009/)
  })

  test(`${locale}: Message provider → toast with the ticked channels`, async ({ page }) => {
    await page.goto(`${locale}/finance/?tab=weekly`, { waitUntil: 'networkidle' })
    await page.locator('[data-slot="weekly-exceptions"]').getByRole('button', { name: c.message }).click()
    const dialog = page.getByTestId('finance-message-provider')
    await expect(dialog).toContainText(c.message)
    await expect(dialog.getByRole('textbox')).toHaveValue(/32,880/)
    await dialog.getByRole('button', { name: c.send }).click()
    await expect(toast(page, c.toast)).toBeVisible()
    await expect(toast(page, c.via)).toBeVisible()
  })

  test(`${locale}: History No results for ST-1448-35, stats stay`, async ({ page }) => {
    await page.goto(`${locale}/finance/?tab=history`, { waitUntil: 'networkidle' })
    await page.getByPlaceholder(c.search).filter({ visible: true }).first().fill('ST-1448-35')
    const empty = page.locator('[data-slot="finance-no-results"]')
    await expect(empty).toBeVisible()
    await expect(empty).toContainText(c.noResults)
    if (desktop()) await expect(page.getByTestId('finance-count').filter({ visible: true }).first()).toHaveText(c.noResultsCount)
    await expect(page.locator('[data-slot="stat-card"]')).toHaveCount(4)
    await expect(page.locator('[data-stat="lastTransfer"]')).toContainText(locale === 'ar' ? '1.30 مليون' : 'SAR 1.30M')
    await empty.getByRole('button', { name: c.clear }).filter({ visible: true }).first().click()
    await expect(page.locator('[data-slot="finance-page"] a[href*="/finance/settlements/ST-1448-27"]:visible').first()).toBeVisible()
  })

  test(`${locale}: a Refunds row opens the Wave 4 refund page`, async ({ page }) => {
    await page.goto(`${locale}/finance/?tab=refunds`, { waitUntil: 'networkidle' })
    // The drawn five on the first page, in the drawn order (RF-0915 and RF-0906 included).
    // 1440 shows 5 rows, 768 shows 4 cards before Show more (as Wave 4).
    const drawn = ['RF-0912', 'RF-0914', 'RF-0915', 'RF-0908', 'RF-0906'].slice(0, desktop() ? 5 : 4)
    for (const id of drawn) await expect(page.locator(`[data-slot="finance-page"] a[href*="/bookings/refunds/${id}"]:visible`).first()).toBeVisible()
    await page.locator('[data-slot="finance-page"] a[href*="/bookings/refunds/RF-0912"]:visible').first().click()
    await expect(page).toHaveURL(/\/bookings\/refunds\/RF-0912/)
  })

  test(`${locale}: ?as=auditor reads «شوف التسوية» and messages no one`, async ({ page }) => {
    await page.goto(`${locale}/finance/?tab=weekly&as=auditor`, { waitUntil: 'networkidle' })
    await expect(primary(page)).toHaveAttribute('href', /\/finance\/settlements\/ST-1448-28/)
    if (desktop()) await expect(primary(page)).toContainText(c.view)
    else await expect(primary(page)).toHaveAttribute('aria-label', c.view)
    await expect(page.locator('[data-tour="finance-message-provider"]')).toHaveAttribute('data-disabled-reason', c.auditor)
  })
}

test('en: Message provider refuses a single channel (portal-only) and follows the ticked channels', async ({ page }) => {
  const c = COPY.en
  await page.goto('en/finance/?tab=weekly', { waitUntil: 'networkidle' })
  await page.locator('[data-slot="weekly-exceptions"]').getByRole('button', { name: c.message }).click()
  const dialog = page.getByTestId('finance-message-provider')
  await dialog.getByRole('checkbox', { name: 'Email' }).click()
  await dialog.getByRole('button', { name: c.send }).click()
  await expect(dialog).toContainText('Pick at least two channels, a message never goes by one alone.')
  await dialog.getByRole('checkbox', { name: 'Email' }).click()
  await dialog.getByRole('checkbox', { name: c.sms }).click()
  await dialog.getByRole('button', { name: c.send }).click()
  await expect(toast(page, c.viaSms)).toBeVisible()
})
