// Settlement run + statements (WAVE5_MAP §6–§10, §17 #8 #9): the full ST-1448-28 run as the finance manager (AR; key steps
// in EN), the finance view (Approve disabled «يعتمدها المدير المالي» + the alert, My alerts item for Hind), ?fail=wafeq →
// «ما رحّلنا» → «جرّب مرة ثانية» → posted, the Taiba statement (net 181,951.25 → send toast), ST-1448-27 detail and an
// unknown statement pair. Runs against the static build (serve:pages on 3601) at 1440 and 768; below 1024 the page
// primary is a round button (same data-tour), so locators use :visible.
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const primary = (page) => page.locator('[data-tour="page-primary"]:visible').first()
const runPage = (page) => page.locator('[data-slot="settlement-page"]')
const header = (page) => page.getByTestId('settlement-header')
const stored = async (page) => JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))
const RUN = 'finance/settlements/ST-1448-28/'

const COPY = {
  ar: {
    start: 'جهّز التسوية',
    wafeqTitle: 'قيود وافق · 6 أسطر',
    balanced: 'المدين يساوي الدائن: 1,642,380 ر.س',
    postConfirm: 'رحّل القيود',
    posted: 'رحّلنا القيود لوافق',
    postedBody: 'JV-1448-0928',
    exportBankFile: 'صدّر ملف البنك',
    exportConfirm: 'صدّر الملف',
    bankFileToast: 'جهّزنا ملف البنك',
    sendStatements: 'أرسل الكشوف',
    statementsToast: 'أرسلنا 26 كشف',
    statementsBody: 'على بوابة المزود والبريد',
    waiting: 'بانتظار الاعتماد',
    transfer: '1,378,462.57',
    approveTitle: 'تعتمد تحويل 1,378,462.57 ر.س لـ 24 مزود؟',
    approve: 'اعتمد وحوّل',
    transferredToast: 'حوّلنا 1,378,462.57 ر.س',
    transferredBody: '24 مزود · في سجل التدقيق',
    transferred: 'حوّلناها',
    bankFileFirst: 'صدّر ملف البنك أول',
  },
  en: {
    start: 'Run settlement',
    wafeqTitle: 'Wafeq entries · 6 lines',
    balanced: 'Debit equals credit: SAR 1,642,380',
    postConfirm: 'Post entries',
    posted: 'Entries posted to Wafeq',
    postedBody: 'JV-1448-0928',
    exportBankFile: 'Export bank file',
    exportConfirm: 'Export file',
    bankFileToast: 'Bank file ready',
    sendStatements: 'Send statements',
    statementsToast: '26 statements sent',
    statementsBody: 'By provider portal and email',
    waiting: 'Waiting for approval',
    transfer: '1,378,462.57',
    approveTitle: 'Approve transferring SAR 1,378,462.57 to 24 providers?',
    approve: 'Approve & transfer',
    transferredToast: 'SAR 1,378,462.57 transferred',
    transferredBody: '24 providers · in the audit log',
    transferred: 'Transferred',
    bankFileFirst: 'Export the bank file first',
  },
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

/** Steps 1–2 (start + post to Wafeq) from the run page. */
async function startAndPost(page, c) {
  await expect(primary(page)).toBeVisible()
  await primary(page).click() // «جهّز التسوية»
  await expect(runPage(page)).toHaveAttribute('data-step', 'wafeq')
  await expect(page.getByTestId('run-wafeq')).toContainText(c.wafeqTitle)
  await expect(page.getByTestId('run-wafeq')).toContainText(c.balanced)
  await primary(page).click() // «رحّل القيود لوافق»
  const dialog = page.getByTestId('post-wafeq-dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByTestId('post-wafeq-confirm').click()
  await expect(page.getByTestId('posting-dialog')).toBeVisible()
  await expect(toast(page, c.posted)).toContainText(c.postedBody)
  await expect(runPage(page)).toHaveAttribute('data-step', 'bankFile')
}

/** Steps 3–4 (bank file + statements) from the run items card. */
async function bankFileAndStatements(page, c) {
  const items = page.getByTestId('run-items')
  await items.getByRole('button', { name: c.exportBankFile, exact: true }).click()
  await page.getByTestId('bank-file-dialog').getByTestId('bank-file-confirm').click()
  await expect(toast(page, c.bankFileToast)).toContainText('NB-BF-1448-28.xml')
  await expect(runPage(page)).toHaveAttribute('data-step', 'statements')
  await items.getByRole('button', { name: c.sendStatements, exact: true }).click()
  await page.getByTestId('send-statements-dialog').getByTestId('send-statements-confirm').click()
  await expect(toast(page, c.statementsToast)).toContainText(c.statementsBody)
  await expect(runPage(page)).toHaveAttribute('data-step', 'approve')
}

test('ar: the full run as the finance manager → transferred 1,378,462.57 to 24', async ({ page }) => {
  const c = COPY.ar
  await page.goto(`ar/${RUN}?as=financeManager`, { waitUntil: 'networkidle' })
  await expect(runPage(page)).toHaveAttribute('data-step', 'exceptions')
  await expect(page.getByTestId('run-exceptions')).toContainText('مركز توازن للعلاج الطبيعي: الآيبان الجديد ما تأكّد')
  await startAndPost(page, c)
  // Approve stays visible but waits for the bank file.
  await expect(primary(page)).toHaveAttribute('data-disabled-reason', c.bankFileFirst)
  await bankFileAndStatements(page, c)

  await expect(header(page)).toContainText(c.waiting)
  await expect(page.getByTestId('run-transfer')).toContainText(c.transfer)
  await expect(page.getByTestId('run-transfer')).toContainText('NB-BF-1448-28')
  // She ran the steps herself: nothing was sent for approval, so the activity shows the approve step, not «بانتظار…».
  await expect(page.getByTestId('settlement-activity')).toContainText('اعتماد وتحويل')
  await expect(page.getByTestId('settlement-activity')).not.toContainText('بانتظار اعتماد المدير المالي')

  await primary(page).click()
  const alert = page.getByTestId('approve-transfer-dialog')
  await expect(alert).toContainText(c.approveTitle)
  await alert.getByTestId('approve-transfer-confirm').click()
  await expect(toast(page, c.transferredToast)).toContainText(c.transferredBody)
  await expect(runPage(page)).toHaveAttribute('data-step', 'transferred')
  await expect(header(page)).toContainText(c.transferred)
  await expect(page.getByTestId('run-done-alert')).toContainText('TRF-1448-28-0091')
  await expect(page.getByTestId('settlement-activity')).toContainText('اعتمدتها هند السالم وحوّلناها')

  const state = await stored(page)
  const st = state.data.settlements.find((s) => s.id === 'ST-1448-28')
  expect(st).toMatchObject({ status: 'transferred', bankRef: 'TRF-1448-28-0091', bankFile: 'NB-BF-1448-28' })
  expect(st.run).toMatchObject({ selfApproved: true, sentForApprovalAt: '2026-12-20T10:05:00+03:00' })
  expect(state.data.settlements.find((s) => s.id === 'ST-1448-29')).toMatchObject({ status: 'open' })
  expect(state.data.audit.find((a) => a.id === st.auditId)).toMatchObject({ area: 'settlements', action: 'settlement.transfer' })
})

test('en: key steps — post, bank file, statements, approve dialog', async ({ page }) => {
  const c = COPY.en
  await page.goto(`en/${RUN}?as=financeManager`, { waitUntil: 'networkidle' })
  await startAndPost(page, c)
  await bankFileAndStatements(page, c)
  await expect(header(page)).toContainText(c.waiting)
  await primary(page).click()
  await expect(page.getByTestId('approve-transfer-dialog')).toContainText(c.approveTitle)
  await page.getByTestId('approve-transfer-dialog').getByTestId('approve-transfer-confirm').click()
  await expect(toast(page, c.transferredToast)).toContainText(c.transferredBody)
  await expect(header(page)).toContainText(c.transferred)
})

test('ar: ?as=finance prepares, sends for approval, then sees Approve disabled «يعتمدها المدير المالي»', async ({ page }) => {
  const c = COPY.ar
  await page.goto(`ar/${RUN}?as=finance`, { waitUntil: 'networkidle' })
  await startAndPost(page, c)
  await bankFileAndStatements(page, c)
  await expect(page.getByTestId('run-role-alert')).toBeVisible()
  await primary(page).click() // «أرسل للاعتماد»
  await expect(toast(page, 'أرسلناها لهند السالم تعتمدها')).toContainText('نبلّغك أول ما تعتمد')
  await expect(primary(page)).toHaveAttribute('aria-disabled', 'true')
  await expect(primary(page)).toHaveAttribute('data-disabled-reason', 'يعتمدها المدير المالي')
  await expect(page.getByTestId('run-role-alert')).toHaveText('الاعتماد والتحويل عند المدير المالي. أرسلنا لهند السالم تنبيه.')
  await primary(page).focus()
  await expect(page.getByRole('tooltip').filter({ hasText: 'يعتمدها المدير المالي' }).first()).toBeVisible()

  const state = await stored(page)
  expect(state.data.alerts.find((a) => a.to === 'AD-05' && a.settlementId === 'ST-1448-28')).toBeTruthy()
  expect(state.data.settlements.find((s) => s.id === 'ST-1448-28').status).toBe('running')
})

test('ar: ?as=auditor reads only', async ({ page }) => {
  await page.goto(`ar/${RUN}?as=auditor`, { waitUntil: 'networkidle' })
  await expect(primary(page)).toHaveAttribute('aria-disabled', 'true')
  await expect(primary(page)).toHaveAttribute('data-disabled-reason', 'المالية والمدير المالي والمشرف العام بس يجهّزون التسوية')
})

test('ar: ?fail=wafeq → «ما رحّلنا» → «جرّب مرة ثانية» → posted', async ({ page }) => {
  const c = COPY.ar
  await page.goto(`ar/${RUN}?as=finance&fail=wafeq`, { waitUntil: 'networkidle' })
  await primary(page).click()
  await expect(runPage(page)).toHaveAttribute('data-step', 'wafeq')
  await primary(page).click()
  await page.getByTestId('post-wafeq-dialog').getByTestId('post-wafeq-confirm').click()
  await expect(runPage(page)).toHaveAttribute('data-failed', 'true')
  await expect(page.getByTestId('run-failed-alert')).toHaveText('وافق ما ردّ، وما رحّلنا ولا قيد. التسوية ما تتأثر، جرّب بعد دقايق.')
  await expect(header(page)).toContainText('ما رحّلنا')
  expect((await stored(page)).data.settlements.find((s) => s.id === 'ST-1448-28').run.snapshot).toBeNull()

  await expect(page.getByTestId('posting-dialog')).toBeHidden() // the failed attempt's dialog has closed
  await primary(page).click() // «جرّب مرة ثانية»
  await expect(page.getByTestId('posting-dialog')).toBeVisible()
  await expect(toast(page, c.posted)).toContainText(c.postedBody)
  await expect(runPage(page)).toHaveAttribute('data-step', 'bankFile')
  await expect(runPage(page)).not.toHaveAttribute('data-failed', 'true')
})

for (const locale of ['ar', 'en']) {
  test(`${locale}: Taiba statement — net 181,951.25 → send`, async ({ page }) => {
    await page.goto(`${locale}/${RUN}statements/PR-0009/`, { waitUntil: 'networkidle' })
    await expect(page.getByTestId('statement-header')).toContainText(locale === 'ar' ? 'كشف مستشفى طيبة التخصصي' : 'Taiba Specialist Hospital statement')
    await expect(page.getByTestId('statement-payments')).toContainText('214,600')
    await expect(page.getByTestId('statement-deductions')).toContainText('32,648.75')
    await expect(page.getByTestId('statement-deductions').getByRole('link', { name: 'RF-0912' })).toHaveAttribute('href', /\/bookings\/refunds\/RF-0912\/?$/)
    await expect(page.getByTestId('statement-net')).toContainText('181,951.25')
    // Excel is in the ⋯ menu at every width (Wave 5 S9); the page top keeps the drawn PDF + send.
    const excel = locale === 'ar' ? 'حمّل Excel' : 'Download Excel'
    await expect(page.locator('[data-slot="page-actions"] button:visible', { hasText: excel })).toHaveCount(0)
    await page.locator('[data-tour="page-more"]:visible').first().click()
    await expect(page.getByText(excel, { exact: true }).first()).toBeVisible()
    await page.keyboard.press('Escape')
    await primary(page).click()
    const dialog = page.getByTestId('send-statement-dialog')
    await expect(dialog).toContainText(locale === 'ar' ? 'أرسل كشف طيبة' : 'Send Taiba statement')
    await dialog.getByTestId('send-statement-confirm').click()
    await expect(toast(page, locale === 'ar' ? 'أرسلنا كشف طيبة' : 'Taiba statement sent')).toContainText(locale === 'ar' ? 'على البوابة والبريد' : 'By portal and email')
    await expect(page.getByTestId('statement-timeline')).toContainText(locale === 'ar' ? 'أرسلناه للمزود' : 'Sent to the provider')
  })
}

test('ar: a held provider reads «موقوف»; a negative one carries over', async ({ page }) => {
  await page.goto(`ar/${RUN}statements/PR-0128/`, { waitUntil: 'networkidle' })
  await expect(page.getByTestId('statement-header')).toContainText('موقوف')
  await expect(page.getByTestId('statement-net')).toContainText('لين يتأكّد الآيبان')
  await page.goto(`ar/${RUN}statements/PR-0143/`, { waitUntil: 'networkidle' })
  await expect(page.getByTestId('statement-header')).toContainText('ينتقل للجاي')
  await expect(page.getByTestId('statement-net')).toContainText('ينتقل للأسبوع الجاي')
})

test('an unknown statement pair → record not found', async ({ page }) => {
  await page.goto(`en/${RUN}statements/PR-9999/`, { waitUntil: 'networkidle' })
  await expect(page.locator('[data-slot="statement-page"]')).toHaveAttribute('data-state', 'not-found')
  await expect(page.locator('[data-slot="record-not-found"]')).toBeVisible()
})

test('ar: ST-1448-27 detail (transferred, events, report download)', async ({ page }) => {
  await page.goto('ar/finance/settlements/ST-1448-27/', { waitUntil: 'networkidle' })
  await expect(header(page)).toContainText('تسوية الأسبوع من 26 جمادى الآخرة لين 3 رجب')
  await expect(header(page)).toContainText('حوّلناها')
  await expect(page.getByTestId('settlement-steps')).toHaveCount(0)
  const transfer = page.getByTestId('run-transfer')
  await expect(transfer).toContainText('1,296,415.80')
  await expect(transfer).toContainText('TRF-1448-27-0091')
  await expect(transfer).toContainText('JV-1448-0915')
  await expect(page.getByTestId('settlement-summary')).toContainText('43,957.03')
  await expect(page.getByTestId('settlement-activity')).toContainText('وصلت للمزودين')
  const download = page.waitForEvent('download')
  // No primary on a past week, so «حمّل التقرير» stays a full button at 768 too.
  await page.locator('[data-tour="page-export"]:visible').first().click()
  expect((await download).suggestedFilename()).toBe('ST-1448-27-report.xlsx')
  await expect(toast(page, 'جهّزنا الملف')).toContainText('ST-1448-27-report.xlsx')
})
