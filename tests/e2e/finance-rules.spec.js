// Finance › Points & commissions (WAVE5_MAP §5, §10.7–§10.11, §11.8–§11.9, §17): the tab in AR and EN, edit commission
// → confirm → toast → the change log shows the scheduled step (+ audit entry in the store), ?as=finance sees «عدّل»
// disabled with the role tooltip, review Fahad's off-Nabdi report → save → toast (+ the 36.80 settlement charge).
// Runs against the static build (serve:pages on 3601, playwright.config.mjs) at 1440 and 768: `:visible` filters only.
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const stored = async (page) => JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))
const tab = (page) => page.locator('[data-slot="finance-rules"]:visible').first()
const editCommissions = (page) => page.locator('[data-tour="rules-edit-commissions"]:visible').first()
const editPoints = (page) => page.locator('[data-tour="rules-edit-points"]:visible').first()
const reviewFahad = (page) => page.locator('[data-tour="report-review-FU-30377"]:visible').first()

const COPY = {
  ar: {
    liability: '386,240 نقطة',
    liabilitySar: 'تعادل 19,312 ر.س',
    commission: '151,860 ر.س',
    pointValue: 'نقطة = 5 هللات', // B 1017:2544 patched 2026-12-21
    points: 'نقاط الولاء',
    commissions: 'العمولات',
    reportsTitle: 'بلاغات برّا نبضي (من رسائل نوف)',
    fahad: 'فهد العنزي راجع مركز توازن برّا نبضي',
    munira: 'منيرة السبيعي دفعت لمستشفى طيبة كاش',
    salman: 'سلمان الحربي كمّل علاجه مع نفس الطبيب',
    log: 'سجل التغييرات',
    pharmacyRow: 'عمولة الصيدليات من',
    audit: 'شوف سجل التدقيق',
    editTitle: 'عدّل العمولات',
    reason: 'نواكب السوق',
    continue: 'كمّل',
    confirmTitle: /تغيّر عمولة الخدمات الإضافية من .*5%.* إلى .*6%.*؟/,
    confirm: 'اعتمد التغيير',
    toast: 'اعتمدنا تغيير العمولة',
    toastBody: 'يطبّق من 18 رجب · في سجل التدقيق',
    scheduled: 'ما بدأ للحين',
    upcoming: 'من 18 رجب:',
    deny: 'المدير المالي والمشرف العام بس يعدّلون القواعد المالية',
    impact: 'التزام النقاط يزيد تقريباً 8,200 ر.س بالأسبوع.',
    reviewTitle: 'راجع البلاغ',
    reply: 'رحت لنفس المركز ودفعت لهم مباشرة، أرخص لي.',
    charge: 'نطالب المزود بعمولة الجلسة (32 ر.س)',
    save: 'احفظ القرار',
    reportToast: 'حفظنا القرار',
    reportToastBody: 'نضيف 32 ر.س لتسوية توازن الجاية',
    charged: 'طالبنا المزود · 36.80 ر.س',
  },
  en: {
    liability: '386,240 points',
    liabilitySar: 'SAR 19,312 · 41,280 users', // B EN I1024:9500;42:370 (shortened 2026-12-21)
    commission: 'SAR 151,860',
    pointValue: '1 point = 5 halalas',
    points: 'Loyalty points',
    commissions: 'Commissions',
    reportsTitle: 'Off-Nabdi reports (from Noof follow-ups)',
    fahad: 'Fahad Al-Anazi visited Tawazun outside Nabdi',
    munira: 'Munira Al-Subaie paid Taiba Hospital in cash',
    salman: 'Salman Al-Harbi continued with the same doctor',
    log: 'Change log',
    pharmacyRow: 'Pharmacy commission 4% → 5%',
    audit: 'View audit log',
    editTitle: 'Edit commissions',
    reason: 'Keep up with the market',
    continue: 'Continue',
    confirmTitle: 'Change add-on services commission from 5% to 6%?',
    confirm: 'Confirm change',
    toast: 'Commission change confirmed',
    toastBody: 'Applies from 18 Rajab · in the audit log',
    scheduled: 'not started yet',
    upcoming: 'From 18 Rajab:',
    deny: 'Only the finance manager and the super admin can change the finance rules',
    impact: 'Points liability grows by about SAR 8,200 a week.',
    reviewTitle: 'Review report',
    reply: 'I went to the same centre and paid them directly, it’s cheaper for me.',
    charge: 'Charge the provider the session commission (SAR 32)',
    save: 'Save decision',
    reportToast: 'Decision saved',
    reportToastBody: 'We add SAR 32 to Tawazun’s next settlement',
    charged: 'Provider charged · SAR 36.80',
  },
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: the rules tab shows stats, rules, reports and the change log`, async ({ page }) => {
    await page.goto(`${locale}/finance/?tab=rules`, { waitUntil: 'networkidle' })
    const root = tab(page)
    await expect(root).toBeVisible()
    const stats = root.locator('[data-slot="rules-stats"]')
    await expect(stats.locator('[data-stat="liability"]')).toContainText(c.liability)
    await expect(stats.locator('[data-stat="liability"]')).toContainText(c.liabilitySar)
    await expect(stats.locator('[data-stat="commission"]')).toContainText(c.commission)
    await expect(stats.locator('[data-stat="reports"]')).toContainText('3')
    await expect(root.locator('[data-slot="rules-points"]')).toContainText(c.points)
    await expect(root.locator('[data-slot="rules-points"]')).toContainText(c.pointValue)
    await expect(root.locator('[data-slot="rules-commissions"]')).toContainText(c.commissions)
    const reports = root.locator('[data-slot="rules-reports"]')
    await expect(reports).toContainText(c.reportsTitle)
    await expect(reports.locator('[data-slot="report-row"]')).toHaveCount(3)
    for (const row of [c.fahad, c.munira, c.salman]) await expect(reports).toContainText(row)
    const log = root.locator('[data-slot="rules-change-log"]')
    await expect(log).toContainText(c.log)
    await expect(log.locator('li')).toHaveCount(3)
    await expect(log).toContainText(c.pharmacyRow)
    await expect(log.getByRole('link', { name: c.audit })).toHaveAttribute('href', new RegExp('/settings/audit'))
  })

  test(`${locale}: edit commission → confirm → toast → the change log shows the scheduled step`, async ({ page }) => {
    await page.goto(`${locale}/finance/?tab=rules`, { waitUntil: 'networkidle' })
    await editCommissions(page).click()
    const dialog = page.getByTestId('rules-edit-commissions')
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText(c.editTitle)
    // The drawn sample is prefilled (add-on 6%, from 18 Rajab); the §6b reason is required.
    await dialog.getByRole('button', { name: c.continue }).click()
    await expect(dialog).toBeVisible()
    await dialog.getByTestId('rules-reason').click()
    await page.getByRole('option', { name: c.reason }).click()
    await dialog.getByRole('button', { name: c.continue }).click()

    const confirm = page.getByTestId('rules-confirm')
    await expect(confirm).toBeVisible()
    if (typeof c.confirmTitle === 'string') await expect(confirm).toContainText(c.confirmTitle)
    else await expect(confirm.getByRole('heading').first()).toHaveText(c.confirmTitle)
    await expect(confirm.getByRole('link', { name: c.audit })).toBeVisible()
    await confirm.getByRole('button', { name: c.confirm }).click()
    await expect(toast(page, c.toast)).toContainText(c.toastBody)

    const log = tab(page).locator('[data-slot="rules-change-log"]')
    await expect(log.locator('li')).toHaveCount(4)
    await expect(log.locator('li').first()).toHaveAttribute('data-state', 'current')
    await expect(log.locator('li').first()).toContainText(c.scheduled)
    await expect(tab(page).locator('[data-slot="rules-commissions"] [data-slot="rule-upcoming"]')).toContainText(c.upcoming)

    const state = await stored(page)
    expect(state.data.rules.scheduled).toHaveLength(1)
    expect(state.data.rules.scheduled[0].changes).toEqual([{ rule: 'commissions.addOn', before: 0.05, after: 0.06 }])
    const audit = state.data.audit.find((a) => a.id === state.data.rules.scheduled[0].auditId)
    expect(audit?.area).toBe('commissions')
    expect(audit?.appliesFrom).toBe('2026-12-27')
    // Still 5% today.
    expect(state.data.rules.commissions.addOn).toBe(0.05)
  })

  test(`${locale}: edit points shows the computed impact line`, async ({ page }) => {
    await page.goto(`${locale}/finance/?tab=rules`, { waitUntil: 'networkidle' })
    await editPoints(page).click()
    const dialog = page.getByTestId('rules-edit-points')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByTestId('rules-impact')).toHaveText(c.impact)
  })

  test(`${locale}: ?as=finance sees «عدّل» disabled with the role tooltip`, async ({ page }) => {
    await page.goto(`${locale}/finance/?tab=rules&as=finance`, { waitUntil: 'networkidle' })
    for (const button of [editCommissions(page), editPoints(page)]) {
      await expect(button).toHaveAttribute('aria-disabled', 'true')
      await expect(button).toHaveAttribute('data-disabled-reason', c.deny)
    }
    // Finance still decides off-Nabdi reports.
    await expect(reviewFahad(page)).not.toHaveAttribute('aria-disabled', 'true')
  })

  test(`${locale}: review Fahad's report → save → toast, the 36.80 charge goes to the next settlement`, async ({ page }) => {
    await page.goto(`${locale}/finance/?tab=rules`, { waitUntil: 'networkidle' })
    await reviewFahad(page).click()
    const dialog = page.getByTestId('report-review-dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText(c.reviewTitle)
    await expect(dialog).toContainText(c.reply)
    await expect(dialog.getByRole('radio', { name: c.charge })).toBeChecked()
    await dialog.getByRole('button', { name: c.save }).click()
    await expect(toast(page, c.reportToast)).toContainText(c.reportToastBody)

    const row = tab(page).locator('[data-slot="report-row"][data-report="FU-30377"]')
    await expect(row).toHaveAttribute('data-decision', 'charge')
    await expect(row).toContainText(c.charged)
    await expect(tab(page).locator('[data-stat="reports"]')).toContainText('2')

    const state = await stored(page)
    const charge = state.data.settlementCharges?.[0]
    expect(charge).toMatchObject({ kind: 'offNabdiCommission', status: 'pending', providerId: 'PR-0128', settlementId: 'ST-1448-29', amount: 3200, vat: 480, total: 3680 })
    expect(state.data.audit.find((a) => a.id === charge.auditId)?.area).toBe('settlements')
  })
}
