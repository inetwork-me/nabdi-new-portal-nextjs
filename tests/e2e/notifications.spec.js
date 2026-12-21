// Notifications › Matrix, Templates, Send log, template editor, message page (WAVE7_MAP §4–6, §8.2–8.3, §9.5, §9.7,
// §9.9, §10, §17.2, §17.8, §17.11–17.13), AR + EN, 1440 + 768:
// matrix: untick Email on the reminder → Save → the dialog sentence → toast → stored + audit; templates: approved TP-012
// opens the gate, TP-021 opens the editor (real SMS counter, pending alert) → test send → save → toast → Templates;
// send log: order, filters → no results → clear; MS-7731902 → «أعد الإرسال» → MS-7731955 by SMS; another channel dialog
// (WhatsApp disabled); ?as=auditor sees the actions disabled with the tooltip.
// Runs against the static build (serve:pages, playwright.config.mjs) at 1440 and 768: `:visible` filters only.
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const stored = async (page) => JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))

/** A page action: the full button ≥ 1024, else the round primary or a row of the ⋯ menu below 1024. */
async function pageAction(page, key, label) {
  const full = page.locator(`[data-tour="page-${key}"]:visible`).first()
  if ((await full.count()) > 0) return full.click()
  await page.locator('[data-tour="page-more"]:visible').first().click()
  await page.getByRole('menuitem', { name: label }).or(page.getByRole('button', { name: label })).first().click()
}

const COPY = {
  ar: {
    tabs: ['مصفوفة الإشعارات', 'القوالب', 'الحملات', 'سجل الإرسال'],
    tabsShort: ['المصفوفة', 'القوالب', 'الحملات', 'السجل'],
    delivery: '98.9%',
    cost: '18,420 ر.س',
    alert: 'رسائل المريض ما تطلع بالتطبيق لحاله: لازم معها رسالة نصية أو واتساب.',
    reminderEmail: 'تذكير قبل الموعد · الإيميل',
    smsFallback: 'بالنصية لين يعتمد واتساب القالب',
    save: 'احفظ التغييرات',
    confirmTitle: 'تحفظ تغييرات المصفوفة؟',
    confirmBody: 'شلت الإيميل من «تذكير قبل الموعد». التغيير يطبّق على الرسائل الجديدة من اليوم 8 رجب 1448، وينحفظ في سجل التدقيق.',
    audit: 'شوف سجل التدقيق',
    confirm: 'احفظ',
    matrixToast: 'انحفظت المصفوفة',
    matrixToastBody: 'تطبّق على الرسائل الجديدة',
    tp012: 'تأكيد الحجز',
    meta012: 'عربي وإنجليزي · 4 متغيرات',
    allChannels: 'كل القنوات',
    pendingBadge: 'بانتظار واتساب',
    gateTitle: 'تعدّل قالب معتمد؟',
    gateConfirm: 'عدّل القالب',
    tp021: 'المزود ألغى الموعد',
    pendingAlert: 'واتساب لسه يراجع هالقالب. لين يعتمدونه توصل الرسالة بالنصية بداله.',
    counter: '102 حرف من 134 · رسالتين نصيّتين',
    preview: 'هلا نورة، عيادات نجد سمايل اعتذر عن موعدك الأحد 11 رجب · 4:30 م. احجز موعد ثاني من هنا: nabdi.sa/b/7Q2',
    sendTest: 'أرسل تجربة',
    testTitle: 'أرسل تجربة',
    testSend: 'أرسل التجربة',
    testToast: 'وصلتك التجربة',
    testToastBody: 'شيّك جوالك',
    saveTemplate: 'احفظ القالب',
    savedToast: 'انحفظ القالب',
    savedToastBody: 'انرسل لواتساب يراجعونه',
    logCount: '5 رسائل من 284,310',
    search: 'دوّر برقم الجوال أو الرسالة',
    channelEmail: 'الإيميل',
    statusFailed: 'ما وصلت',
    noResults: 'ما لقينا رسائل بهالبحث',
    clear: 'امسح الفلاتر',
    khalid: 'خالد المطيري',
    failedAlert: 'ما وصلت بالواتساب: الرقم ما عنده واتساب. وصلت له نفس الرسالة بالنصية بعد دقيقة.',
    errorCode: '131026 · الرقم ما عنده واتساب',
    steps: ['انطلبت الرسالة', 'ما وصلت بالواتساب', 'انرسلت بالنصية تلقائي', 'وصلت بالنصية'],
    resend: 'أعد الإرسال',
    other: 'أرسل بقناة ثانية',
    noWhatsapp: 'الرقم ما عنده واتساب',
    resentToast: 'انرسلت بالنصية',
    otherSend: 'أرسلها',
    appWord: 'التطبيق',
    denyMatrix: 'التسويق والمشرف العام بس يعدّلون مصفوفة الإشعارات',
    denyTemplate: 'التسويق والمشرف العام بس يعدّلون القوالب',
    denyResend: 'الدعم والتسويق والمشرف العام بس يعيدون إرسال الرسائل',
  },
  en: {
    tabs: ['Matrix', 'Templates', 'Campaigns', 'Send log'],
    tabsShort: ['Matrix', 'Templates', 'Campaigns', 'Send log'],
    delivery: '98.9%',
    cost: 'SAR 18,420',
    alert: 'Patient messages never go by the app alone: SMS or WhatsApp always goes with them.',
    reminderEmail: 'Appointment reminder · Email',
    smsFallback: 'By SMS until WhatsApp approves the template',
    save: 'Save changes',
    confirmTitle: 'Save the matrix changes?',
    confirmBody: 'You removed Email from “Appointment reminder”. The change applies to new messages from today 8 Rajab 1448 and is saved in the audit log.',
    audit: 'View audit log',
    confirm: 'Save',
    matrixToast: 'Matrix saved',
    matrixToastBody: 'Applies to new messages',
    tp012: 'Booking confirmed',
    meta012: 'Arabic and English · 4 variables',
    allChannels: 'All channels',
    pendingBadge: 'Pending WhatsApp',
    gateTitle: 'Edit an approved template?',
    gateConfirm: 'Edit template',
    tp021: 'Provider cancelled',
    pendingAlert: 'WhatsApp is still reviewing this template. Until it is approved, the message goes by SMS instead.',
    counter: '102 of 134 characters · 2 SMS',
    preview: 'Hi Noura, Najd Smile Clinics cancelled your appointment Sun 11 Rajab, 4:30 pm. Book another one here: nabdi.sa/b/7Q2',
    sendTest: 'Send a test',
    testTitle: 'Send a test',
    testSend: 'Send test',
    testToast: 'Test sent',
    testToastBody: 'Check your phone',
    saveTemplate: 'Save template',
    savedToast: 'Template saved',
    savedToastBody: 'Sent to WhatsApp for review',
    logCount: '5 of 284,310 messages',
    search: 'Search by mobile or message',
    channelEmail: 'Email',
    statusFailed: 'Failed',
    noResults: 'No messages match this search',
    clear: 'Clear filters',
    khalid: 'Khalid Al-Mutairi',
    failedAlert: 'Not delivered on WhatsApp: the number has no WhatsApp. The same message reached him by SMS a minute later.',
    errorCode: '131026 · Number has no WhatsApp',
    steps: ['Message queued', 'WhatsApp failed', 'Sent by SMS automatically', 'Delivered by SMS'],
    resend: 'Resend',
    other: 'Send by another channel',
    noWhatsapp: 'The number has no WhatsApp',
    resentToast: 'Sent by SMS',
    otherSend: 'Send it',
    appWord: 'in the app',
    denyMatrix: 'Only marketing and the super admin can change the notification matrix',
    denyTemplate: 'Only marketing and the super admin can edit templates',
    denyResend: 'Only support, marketing and the super admin can resend messages',
  },
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: matrix — tabs, stats, alert; untick Email on the reminder → Save → sentence → toast → stored + audit`, async ({ page }) => {
    await page.goto(`${locale}/notifications/`, { waitUntil: 'networkidle' })
    const root = page.locator('[data-slot="notify-matrix"]:visible').first()
    await expect(root).toBeVisible()
    const wide = (page.viewportSize()?.width ?? 1440) >= 1024
    const labels = wide ? c.tabs : c.tabsShort
    for (const l of labels) await expect(page.getByRole('tab', { name: l })).toBeVisible()
    await expect(root.locator('[data-stat="deliveryRate"]')).toContainText(c.delivery)
    await expect(root.locator('[data-stat="costThisMonth"]')).toContainText(c.cost)
    await expect(root).toContainText(c.alert)
    // S5: TP-021 (Provider cancelled) is under WhatsApp review → its row goes by SMS meanwhile.
    await expect(root.locator('[data-slot="matrix-row-note"]')).toHaveCount(1)
    await expect(root.locator('[data-slot="matrix-row-note"]')).toHaveText(c.smsFallback)

    const email = root.getByRole('checkbox', { name: c.reminderEmail })
    await expect(email).toBeChecked()
    await email.click()
    await expect(root).toHaveAttribute('data-dirty', 'true')
    await pageAction(page, 'secondary', c.save)
    const confirm = page.getByTestId('matrix-confirm')
    await expect(confirm).toContainText(c.confirmTitle)
    await expect(confirm).toContainText(c.confirmBody)
    await expect(confirm.getByRole('link', { name: c.audit })).toHaveAttribute('href', /\/settings\/audit/)
    await confirm.getByRole('button', { name: c.confirm, exact: true }).click()
    await expect(toast(page, c.matrixToast)).toContainText(c.matrixToastBody)
    await expect(root.getByRole('checkbox', { name: c.reminderEmail })).not.toBeChecked()

    const state = await stored(page)
    expect(state.data.notificationMatrix.find((r) => r.key === 'reminder').channels.email).toBe(false)
    expect(state.data.audit[0]).toMatchObject({ area: 'growth', action: 'notifications.matrix', appliesFrom: '2026-12-17' })
  })

  test(`${locale}: templates — 6 rows; approved TP-012 opens the gate; TP-021 → editor (counter, alert) → test → save`, async ({ page }) => {
    await page.goto(`${locale}/notifications/?tab=templates`, { waitUntil: 'networkidle' })
    const root = page.locator('[data-slot="notify-templates"]:visible').first()
    await expect(root).toContainText(c.tp012)
    await expect(root).toContainText(c.meta012)
    await expect(root).toContainText(c.allChannels)
    await expect(root).toContainText(c.pendingBadge)
    await expect(root).toContainText('TP-040')

    await root.getByText(c.tp012, { exact: true }).first().click()
    const gate = page.getByTestId('template-gate')
    await expect(gate).toContainText(c.gateTitle)
    await gate.getByRole('button', { name: c.gateConfirm }).click()
    await expect(page).toHaveURL(/\/notifications\/templates\/TP-012\/?$/)

    await page.goto(`${locale}/notifications/templates/TP-021/`, { waitUntil: 'networkidle' })
    const editor = page.locator('[data-slot="template-page"]:visible').first()
    await expect(editor.locator('[data-slot="template-pending"]')).toContainText(c.pendingAlert)
    await expect(editor.locator('[data-slot="template-arabic"]')).toContainText(locale === 'ar' ? c.counter : '102 of 134 characters · 2 SMS')
    await expect(editor.locator('[data-slot="template-english"]')).toContainText(locale === 'ar' ? '116 حرف من 160 · رسالة نصيّة' : '116 of 160 characters · one SMS')
    await expect(editor.locator('[data-slot="chat-preview"]').first()).toContainText(c.preview)

    await pageAction(page, 'secondary', c.sendTest)
    const test = page.getByTestId('test-send')
    await expect(test).toContainText(c.testTitle)
    await expect(test.locator('input:visible')).toHaveValue('+966 50 ••• 0412')
    await test.getByRole('button', { name: c.testSend }).click()
    await expect(toast(page, c.testToast)).toContainText(c.testToastBody)

    await pageAction(page, 'primary', c.saveTemplate)
    await expect(toast(page, c.savedToast)).toContainText(c.savedToastBody)
    await expect(page).toHaveURL(/\/notifications\/?\?tab=templates/)
  })

  test(`${locale}: send log — order, count, filters → no results → clear`, async ({ page }) => {
    await page.goto(`${locale}/notifications/?tab=log`, { waitUntil: 'networkidle' })
    const root = page.locator('[data-slot="notify-log"]:visible').first()
    await expect(root.getByTestId('log-count').first()).toHaveText(c.logCount)
    const ids = await root.locator('[data-row]:visible').evaluateAll((els) => els.map((e) => e.getAttribute('data-row')))
    expect(ids.slice(0, 5)).toEqual(['MS-7731902', 'MS-7731888', 'MS-7731840', 'MS-7731895', 'MS-7731891'])
    await expect(root).toContainText(c.khalid)
    if ((page.viewportSize()?.width ?? 1440) < 1024) {
      // S4: one column of cards at 768 (C 1010:3113).
      const xs = await root.locator('li[data-row]:visible').evaluateAll((els) => els.slice(0, 2).map((e) => Math.round(e.getBoundingClientRect().left)))
      expect(xs[0]).toBe(xs[1])
    }

    const search = root.getByPlaceholder(c.search).first()
    if (await search.isVisible()) {
      await search.fill('0031')
      await expect(root.locator('[data-slot="log-no-results"]')).toContainText(c.noResults)
      await root.getByRole('button', { name: c.clear }).last().click()
      await expect(root.getByTestId('log-count').first()).toHaveText(c.logCount)
    }
  })

  test(`${locale}: failed MS-7731902 — alert, rows, timeline; resend → MS-7731955 by SMS → Send log`, async ({ page }) => {
    await page.goto(`${locale}/notifications/messages/MS-7731902/`, { waitUntil: 'networkidle' })
    const root = page.locator('[data-slot="message-page"]:visible').first()
    await expect(root.locator('[data-slot="message-alert"]')).toHaveText(c.failedAlert)
    await expect(root).toContainText(c.errorCode)
    await expect(root).toContainText('BK-48213')
    for (const s of c.steps) await expect(root.locator('[data-slot="activity-timeline"]')).toContainText(s)
    await expect(root.locator('[data-slot="activity-timeline"] li').last()).toHaveAttribute('data-state', 'current')

    await pageAction(page, 'secondary', c.other)
    const dialog = page.getByTestId('other-channel')
    await expect(dialog.locator('[data-channel="whatsapp"]')).toHaveAttribute('data-disabled', 'true')
    await expect(dialog.locator('[data-channel="whatsapp"]')).toContainText(c.noWhatsapp)
    await page.keyboard.press('Escape')

    await pageAction(page, 'primary', c.resend)
    await expect(toast(page, c.resentToast)).toContainText('MS-7731955')
    await expect(page).toHaveURL(/\/notifications\/?\?tab=log/)
    const state = await stored(page)
    expect(state.data.messages.find((m) => m.id === 'MS-7731955')).toMatchObject({ channel: 'sms', resendOf: 'MS-7731902' })
  })

  test(`${locale}: a test send keeps MS-7731955 free; «أرسل بقناة ثانية» SMS + app → MS-7731955 = the SMS, toast «انرسلت بالنصية»`, async ({ page }) => {
    await page.goto(`${locale}/notifications/templates/TP-021/`, { waitUntil: 'networkidle' })
    await pageAction(page, 'secondary', c.sendTest)
    const test = page.getByTestId('test-send')
    await test.getByRole('button', { name: c.testSend }).click()
    await expect(toast(page, c.testToast)).toBeVisible()
    await page.goto(`${locale}/notifications/messages/MS-7731902/`, { waitUntil: 'networkidle' })
    await pageAction(page, 'secondary', c.other)
    const dialog = page.getByTestId('other-channel')
    await dialog.getByRole('button', { name: c.otherSend, exact: true }).click()
    const t = toast(page, c.resentToast)
    await expect(t).toContainText('MS-7731955')
    await expect(t).not.toContainText(c.appWord)
    const state = await stored(page)
    expect(state.data.messages.find((m) => m.id === 'MS-7731955')).toMatchObject({ channel: 'sms', resendOf: 'MS-7731902' })
    expect(state.data.messages.find((m) => m.test)?.id).not.toBe('MS-7731955')
  })

  test(`${locale}: ?as=auditor sees the matrix read-only and Save / New template / Resend disabled with the tooltip`, async ({ page }) => {
    await page.goto(`${locale}/notifications/?as=auditor`, { waitUntil: 'networkidle' })
    const root = page.locator('[data-slot="notify-matrix"]:visible').first()
    await expect(root.getByRole('checkbox', { name: c.reminderEmail })).toBeDisabled()
    const wide = (page.viewportSize()?.width ?? 1440) >= 1024
    if (wide) await expect(page.locator('[data-tour="page-secondary"]:visible').first()).toHaveAttribute('data-disabled-reason', c.denyMatrix)
    await page.goto(`${locale}/notifications/?tab=templates&as=auditor`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-tour="page-primary"]:visible').first()).toHaveAttribute('data-disabled-reason', c.denyTemplate)
    // S3: the read-only editor's channel checkboxes are disabled too.
    await page.goto(`${locale}/notifications/templates/TP-021/?as=auditor`, { waitUntil: 'networkidle' })
    const boxes = page.locator('[data-slot="template-page"]:visible [role="checkbox"]')
    await expect(boxes).toHaveCount(4)
    for (let i = 0; i < 4; i++) await expect(boxes.nth(i)).toBeDisabled()
    await page.goto(`${locale}/notifications/messages/MS-7731902/?as=auditor`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-tour="page-primary"]:visible').first()).toHaveAttribute('data-disabled-reason', c.denyResend)
  })
}
