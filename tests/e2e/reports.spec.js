// Reports (WAVE9_MAP §5, §8.2, §9.11–9.12, §10, §12.8, §15; lead decision 7), AR + EN, 1440 + 768:
// Loading → 1448 (stats 96,480 · 38,640,200 · 3,512,400 · 186, period line, charts, privacy note); 1447 tab (142,300);
// «فترة مخصّصة» → Choose period (drawn sample 1448, B 1041:2942 patched 2026-12-21) → «اعرض التقرير» → its results in the
// 1448 layout (1040:1046); a range before launch (1446) → custom Empty → «غيّر الفترة»; a custom range with data; Export dialog
// → file download + Success toast + audit report.export; in-card Excel → Info toast + audit; marketing with View → Export
// disabled with the role tooltip (marketing given View on Reports). Runs against the static build (serve:pages) at 1440 and 768: `:visible` only.
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const stored = async (page) => JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))

/** The page's primary action: the full button ≥ 1024, the round one below. */
const exportButton = (page) => page.locator('[data-tour="page-primary"]:visible').first()

const COPY = {
  ar: {
    tabs: ['\u200F1448 حتى الآن', '1447', 'فترة مخصّصة'], // pages.json keeps an RLM before «1448» (Wave 1 bidi fix)
    period1448: 'من 1 محرم إلى 8 رجب 1448 · 16 يونيو إلى 17 ديسمبر 2026',
    period1447: 'من 1 محرم إلى 29 ذو الحجة 1447 · 26 يونيو 2025 إلى 15 يونيو 2026',
    periodCustom: 'من 1 محرم إلى 30 صفر 1448 · 16 يونيو إلى 13 أغسطس 2026',
    periodBefore: 'من 1 محرم إلى 30 صفر 1446 · 7 يوليو إلى 3 سبتمبر 2024',
    stats: ['96,480', '38,640,200 ر.س', '3,512,400 ر.س', '186'],
    orderValueLabel: 'قيمة الطلبات',
    stats1447: ['142,300', '51,920,400', '4,718,600', '141'],
    pharmacy: 'منها 21,350 طلب صيدلية',
    cities: 'في 14 مدينة',
    privacy: 'التقارير ما فيها بيانات المرضى الشخصية، بس أرقام وإجماليات.',
    chooseTitle: 'اختر الفترة',
    show: 'اعرض التقرير',
    emptyTitle: 'ما فيه بيانات في هالفترة',
    change: 'غيّر الفترة',
    exportTitle: 'صدّر تقرير',
    exportConfirm: 'صدّر',
    exportedToast: 'جهّزنا التقرير',
    exportedBody: 'بدأ تنزيل تقرير الإيرادات والعمولات لسنة 1448، ووصلتك نسخة على إيميلك.',
    downloadToast: 'بدأ التنزيل',
    deny: 'المالية والمدير المالي والمدقق والمشرف العام بس يصدّرون التقارير',
  },
  en: {
    tabs: ['1448 so far', '1447', 'Custom period'],
    period1448: '1 Muharram to 8 Rajab 1448 · 16 June to 17 December 2026',
    period1447: '1 Muharram to 29 Dhu al-Hijjah 1447 · 26 June 2025 to 15 June 2026',
    periodCustom: '1 Muharram to 30 Safar 1448 · 16 June to 13 August 2026',
    periodBefore: '1 Muharram to 30 Safar 1446 · 7 July to 3 September 2024',
    stats: ['96,480', '38,640,200', 'SAR 3,512,400', '186'], // EN 1042:2136: «Order value (SAR)» + a bare number
    orderValueLabel: 'Order value (SAR)',
    stats1447: ['142,300', '51,920,400', 'SAR 4,718,600', '141'],
    pharmacy: 'Incl. 21,350 pharmacy orders',
    cities: 'In 14 cities',
    privacy: 'Reports never hold patients’ personal details, only counts and totals.',
    chooseTitle: 'Choose a period',
    show: 'Show report',
    emptyTitle: 'No data for this period',
    change: 'Change the period',
    exportTitle: 'Export a report',
    exportConfirm: 'Export',
    exportedToast: 'Report ready',
    exportedBody: 'The 1448 revenue and commission report is downloading, and a copy is in your email.',
    downloadToast: 'Download started',
    deny: 'Only finance, the finance manager, auditors and the super admin can export reports',
  },
}

const STATS = ['bookingsAndOrders', 'orderValue', 'revenue', 'activeProviders']

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: 1448 — loading first, then period, stats, charts, ready-made, privacy`, async ({ page }) => {
    await page.goto(`${locale}/reports/?state=loading`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="reports-loading"]:visible')).toBeVisible()
    await page.goto(`${locale}/reports/`, { waitUntil: 'networkidle' })
    const root = page.locator('[data-slot="reports-page"]:visible').first()
    for (const label of c.tabs) await expect(root.getByRole('tab', { name: label, exact: true })).toBeVisible()
    await expect(root.locator('[data-slot="report-period"]')).toHaveText(c.period1448)
    for (const [i, key] of STATS.entries()) await expect(root.locator(`[data-stat="${key}"]`)).toContainText(c.stats[i])
    await expect(root.locator('[data-stat="bookingsAndOrders"]')).toContainText(c.pharmacy)
    await expect(root.locator('[data-stat="activeProviders"]')).toContainText(c.cities)
    await expect(root.locator('[data-stat="orderValue"]')).toContainText(c.orderValueLabel)
    // Money never wraps: each stat value is one line (B 1040:1046 / EN 1042:2136).
    for (const key of STATS) {
      const lines = await root.locator(`[data-stat="${key}"] .type-h2`).evaluate((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)))
      expect(lines, key).toBe(1)
    }
    // Body reading order: the wide card first in each row (month · type, city · quality, ready-made · top).
    const box = async (sel) => root.locator(sel).first().boundingBox()
    const ready = await box('[data-card="ready"]')
    const top = await box('[data-card="top"]')
    if ((page.viewportSize()?.width ?? 0) >= 1024) {
      expect(ready.width).toBeGreaterThan(top.width)
      expect(ready.y).toBe(top.y)
      if (locale === 'ar') expect(ready.x).toBeGreaterThan(top.x)
      else expect(ready.x).toBeLessThan(top.x)
    } else {
      expect(ready.y).toBeLessThan(top.y)
    }
    await expect(root.locator('[data-card="ready"] [data-report]')).toHaveCount(6)
    await expect(root.locator('[data-card="top"] [data-provider]')).toHaveCount(5)
    await expect(root.locator('[data-slot="reports-privacy"]')).toContainText(c.privacy)
  })

  test(`${locale}: 1447 tab; custom → Choose period (1448 sample) → results; before launch → Empty → «غيّر الفترة»; a range with data`, async ({ page }) => {
    await page.goto(`${locale}/reports/`, { waitUntil: 'networkidle' })
    const root = page.locator('[data-slot="reports-page"]:visible').first()
    await root.getByRole('tab', { name: c.tabs[1], exact: true }).click()
    await expect(page).toHaveURL(/period=1447/)
    await expect(root.locator('[data-slot="report-period"]')).toHaveText(c.period1447)
    for (const [i, key] of STATS.entries()) await expect(root.locator(`[data-stat="${key}"]`)).toContainText(c.stats1447[i])
    await root.getByRole('tab', { name: c.tabs[2], exact: true }).click()
    const dlg = page.getByTestId('reports-choose')
    await expect(dlg).toContainText(c.chooseTitle)
    await dlg.getByRole('button', { name: c.show, exact: true }).click()
    await expect(page).toHaveURL(/period=custom&from=2026-06-16&to=2026-08-13/)
    await expect(root.locator('[data-slot="report-period"]')).toHaveText(c.periodCustom)
    await expect(page.locator('[data-slot="reports-empty"]:visible')).toHaveCount(0)
    await expect(root.locator('[data-stat="bookingsAndOrders"]')).toContainText('26,744')
    await expect(root.locator('[data-stat="activeProviders"]')).toContainText('186')
    // before launch (1 Ramadan 1446) → the Custom-period Empty (1040:2744 / 1042:4597)
    await page.goto(`${locale}/reports/?period=custom&from=2024-07-07&to=2024-09-03`, { waitUntil: 'networkidle' })
    await expect(root.locator('[data-slot="report-period"]')).toHaveText(c.periodBefore)
    const empty = page.locator('[data-slot="reports-empty"]:visible')
    await expect(empty).toContainText(c.emptyTitle)
    await empty.getByRole('button', { name: c.change }).click()
    await expect(page.getByTestId('reports-choose')).toBeVisible()
    await page.keyboard.press('Escape')
    await page.goto(`${locale}/reports/?period=custom&from=2025-06-26&to=2026-06-15`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="report-view"]:visible [data-stat="bookingsAndOrders"]')).toContainText('142,300')
  })

  test(`${locale}: Export dialog → file + Success toast + audit report.export`, async ({ page }) => {
    await page.goto(`${locale}/reports/`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="report-view"]:visible')).toBeVisible()
    await exportButton(page).click()
    const dlg = page.getByTestId('reports-export')
    await expect(dlg).toContainText(c.exportTitle)
    const download = page.waitForEvent('download')
    await dlg.getByRole('button', { name: c.exportConfirm, exact: true }).click()
    expect((await download).suggestedFilename()).toBe('nabdi-revenue-1448.pdf')
    await expect(toast(page, c.exportedToast)).toContainText(c.exportedBody)
    const s = await stored(page)
    expect(s.data.audit[0]).toMatchObject({ action: 'report.export', kind: 'export', file: 'nabdi-revenue-1448.pdf' })
  })

  test(`${locale}: in-card Excel → Info toast + audit`, async ({ page }) => {
    await page.goto(`${locale}/reports/?period=1447`, { waitUntil: 'networkidle' })
    const row = page.locator('[data-card="ready"] [data-report="orders"]:visible')
    const download = page.waitForEvent('download')
    await row.getByRole('button', { name: 'Excel' }).click()
    expect((await download).suggestedFilename()).toBe('nabdi-orders-1447.xlsx')
    await expect(toast(page, c.downloadToast)).toBeVisible()
    const s = await stored(page)
    expect(s.data.audit[0]).toMatchObject({ action: 'report.export', format: 'excel' })
  })

  test(`${locale}: marketing with View on Reports (Settings › Roles) — Export and PDF / Excel disabled with the role tooltip`, async ({ page }) => {
    // Under the seed matrix every role that opens Reports may export; a View cell for marketing opens it without export.
    await page.evaluate(() => {
      const doc = JSON.parse(localStorage.getItem('nabdi-admin:v1'))
      doc.data.roleMatrix.reports.marketing = 'view'
      localStorage.setItem('nabdi-admin:v1', JSON.stringify(doc))
    })
    await page.goto(`${locale}/reports/?as=marketing`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="report-view"]:visible')).toBeVisible()
    const blocked = page.locator(`[data-disabled-reason="${c.deny}"]:visible`)
    await expect(blocked.first()).toBeVisible()
    expect(await blocked.count()).toBeGreaterThan(6)
  })
}
