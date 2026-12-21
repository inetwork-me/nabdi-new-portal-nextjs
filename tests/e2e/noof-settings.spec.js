// Noof › Follow-ups + Settings (Wave 8 builder C; WAVE8_MAP §4.3–4.4, §9.9–9.10, §10, §11 flows 10, §12.6–12.7, §15,
// §17.1, §17.10, §17.13). Follow-ups: alert, 7 rows newest first, links to Finance `?report=`, the shipment and the
// user. Settings: knowledge (4 rows, «148 معلومة»), Add knowledge → KN-0149 → toast → «149 معلومة»; Edit; rules
// switch → Save rules alert with the diff sentence → toast → audit + Last change; emergency off warning; Save disabled
// until a change; the auditor acts on nothing. AR and EN, 1440 and 768 (playwright.config.mjs projects).
// The tabs live at /noof/?tab=follow-ups and /noof/?tab=settings (builder B's page renders FollowUpsTab /
// NoofSettingsTab with useNoofSettingsActions()).
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const slot = (page, name) => page.locator(`[data-tour="page-${name}"]:visible`).first()
const row = (page, id) => page.locator(`[data-row="${id}"]:visible`).first()
const followUps = (page) => page.locator('[data-slot="follow-ups-tab"]:visible')
const settings = (page) => page.locator('[data-slot="noof-settings-tab"]:visible')
const isWide = (page) => (page.viewportSize()?.width ?? 1440) >= 1024

/** Page action by slot; below 1024 the secondary folds into the ⋯ menu (page-top v1.1 #9). */
async function pressSecondary(page, label) {
  if (isWide(page)) return slot(page, 'secondary').click()
  await slot(page, 'more').click()
  await page.getByRole('menuitem', { name: label }).click()
}

const COPY = {
  ar: {
    alert: 'نوف ترسل سؤال بعد كل زيارة أو طلب. لو قال المريض إنه دفع برا نبضي، يروح البلاغ للمالية تلقائي.',
    pair: 'هند السالم ← عيادات نجد سمايل',
    yesterday: 'أمس 7:00 م',
    paidOutside: 'دفع برا نبضي',
    rated: 'تقييم 5',
    knowledgeTitle: 'الأجوبة والمعلومات',
    total148: '148 معلومة · 4 تظهر هنا',
    total149: '149 معلومة · 4 تظهر هنا',
    addKnowledge: 'أضف معلومة',
    addTitle: 'أضف معلومة لنوف',
    editTitle: 'عدّل المعلومة',
    question: 'متى يرجع المبلغ المعلّق من البنك؟',
    category: 'الدفع',
    answerAr: 'المبلغ المعلّق مو خصم. يرجع لبطاقتك خلال 3 إلى 5 أيام عمل حسب البنك.',
    answerEn: 'A held amount is not a charge. It returns to your card in 3 to 5 working days, depending on the bank.',
    errorAnswer: 'اكتب الجواب بالعربي',
    knowledgeToast: 'انضافت المعلومة',
    knowledgeEditToast: 'انحفظت المعلومة',
    knowledgeToastBody: 'نوف تستخدمها الحين',
    saveTitle: 'تحفظ قواعد التحويل؟',
    saveSentence: 'طفّيت «لو ما عرفت ترد مرتين». يطبّق على المحادثات الجديدة من الحين، وينحفظ في سجل التدقيق.',
    emergencyWarning: 'بدون هالقاعدة نوف ما تبلّغ الموظف عن الأعراض الطارئة.',
    rulesToast: 'انحفظت القواعد',
    lastChangeSeed: 'شغّلنا قاعدة الأعراض الطارئة',
    lastChangeNew: 'طفّينا «لو ما عرفت ترد مرتين»',
    seedDate: '3 رجب 1448',
    todayDate: '8 رجب 1448',
    by: 'ريم الحربي',
    whatsapp: '4 من 6',
    deny: 'التشغيل والمشرف العام بس يضيفون معلومات لنوف',
    footer: ['احفظ', 'رجوع'],
    dialogFooter: ['احفظ المعلومة', 'إلغاء'],
  },
  en: {
    alert: 'Noof asks a question after every visit or order. If the patient says they paid outside Nabdi, the report goes to Finance automatically.',
    pair: 'Hind Al-Salem → Najd Smile',
    yesterday: 'Yesterday 7:00 pm',
    paidOutside: 'Paid outside Nabdi',
    rated: 'Rated 5',
    knowledgeTitle: 'Answers and knowledge',
    total148: '148 items · 4 shown',
    total149: '149 items · 4 shown',
    addKnowledge: 'Add knowledge',
    addTitle: 'Add knowledge for Noof',
    editTitle: 'Edit knowledge',
    question: 'When does a held bank amount come back?',
    category: 'Payments',
    answerAr: 'المبلغ المعلّق مو خصم. يرجع لبطاقتك خلال 3 إلى 5 أيام عمل حسب البنك.',
    answerEn: 'A held amount is not a charge. It returns to your card in 3 to 5 working days, depending on the bank.',
    errorAnswer: 'Write the Arabic answer',
    knowledgeToast: 'Knowledge added',
    knowledgeEditToast: 'Knowledge saved',
    knowledgeToastBody: 'Noof uses it now',
    saveTitle: 'Save the handover rules?',
    saveSentence: 'You turned off “When Noof cannot answer twice”. Applies to new conversations from now, and is saved in the audit log.',
    emergencyWarning: 'Without this rule Noof won’t alert staff about emergency symptoms.',
    rulesToast: 'Rules saved',
    lastChangeSeed: 'Turned on the emergency rule',
    lastChangeNew: 'Turned off “When Noof cannot answer twice”',
    seedDate: '3 Rajab 1448',
    todayDate: '8 Rajab 1448',
    by: 'Reem Al-Harbi',
    whatsapp: '4 of 6',
    deny: 'Only operations and the super admin can add knowledge for Noof',
    footer: ['Back', 'Save'],
    dialogFooter: ['Cancel', 'Save knowledge'],
  },
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]
  const FOLLOW_UPS = `${locale}/noof/?tab=follow-ups`
  const SETTINGS = `${locale}/noof/?tab=settings`

  test(`${locale}: Follow-ups — 7 rows newest first, drawn copy, badges`, async ({ page }) => {
    await page.goto(FOLLOW_UPS, { waitUntil: 'networkidle' })
    await expect(followUps(page)).toBeVisible()
    if (isWide(page)) await expect(followUps(page)).toContainText(c.alert)
    const ids = await followUps(page).locator('[data-row]:visible').evaluateAll((els) => els.map((e) => e.getAttribute('data-row')))
    expect(ids).toEqual(['FU-30398', 'FU-30412', 'FU-30405', 'FU-30390', 'FU-30377', 'FU-30361', 'FU-30352'])
    await expect(row(page, 'FU-30412')).toContainText(c.pair)
    await expect(row(page, 'FU-30412')).toContainText(c.yesterday)
    await expect(row(page, 'FU-30412').locator('[data-status="paidOutside"]')).toContainText(c.paidOutside)
    await expect(row(page, 'FU-30405').locator('[data-status="rated"]')).toContainText(c.rated)
  })

  test(`${locale}: Follow-up rows link to Finance ?report=, the shipment and the user`, async ({ page }) => {
    await page.goto(FOLLOW_UPS, { waitUntil: 'networkidle' })
    await expect(row(page, 'FU-30377').locator('a').first()).toHaveAttribute('href', new RegExp(`/${locale}/finance/?\\?tab=rules&report=FU-30377$`))
    await expect(row(page, 'FU-30398').locator('a').first()).toHaveAttribute('href', new RegExp(`/${locale}/shipping/SH-90377/?$`))
    await expect(row(page, 'FU-30412').locator('a').first()).toHaveAttribute('href', new RegExp(`/${locale}/users/U-17654/?$`))
    await row(page, 'FU-30398').locator('a').first().click()
    await expect(page).toHaveURL(new RegExp(`/${locale}/shipping/SH-90377/?$`))
  })

  test(`${locale}: Settings — knowledge, rules on, hours, WhatsApp, Last change AU-20884; Save disabled`, async ({ page }) => {
    await page.goto(SETTINGS, { waitUntil: 'networkidle' })
    await expect(settings(page)).toContainText(c.knowledgeTitle)
    await expect(page.getByTestId('knowledge-total').filter({ visible: true })).toHaveText(c.total148)
    for (const id of ['KN-0148', 'KN-0147', 'KN-0146', 'KN-0145']) await expect(row(page, id)).toBeVisible()
    for (const k of ['askPerson', 'payment', 'failTwice', 'emergency']) await expect(page.getByTestId(`rule-${k}`).filter({ visible: true })).toHaveAttribute('aria-checked', 'true')
    await expect(settings(page).locator('[data-slot="noof-whatsapp"]')).toContainText(c.whatsapp)
    const last = settings(page).locator('[data-slot="noof-last-change"]')
    await expect(last).toHaveAttribute('data-audit', 'AU-20884')
    await expect(last).toContainText(c.lastChangeSeed)
    await expect(last).toContainText(c.by)
    await expect(last).toContainText(c.seedDate)
    await expect(page.getByTestId('last-change-audit').filter({ visible: true })).toHaveAttribute('href', new RegExp(`/${locale}/settings/audit/AU-20884/?$`))
    if (isWide(page)) await expect(slot(page, 'primary')).toBeDisabled()
  })

  test(`${locale}: Add knowledge → validation → KN-0149 → toast → 149`, async ({ page }) => {
    await page.goto(SETTINGS, { waitUntil: 'networkidle' })
    await pressSecondary(page, c.addKnowledge)
    const dialog = page.getByTestId('knowledge-dialog').filter({ visible: true })
    await expect(dialog).toContainText(c.addTitle)
    if (isWide(page)) {
      // DOM = reading order: AR primary first (rightmost), EN primary last.
      const labels = await dialog.locator('[data-slot="dialog-footer"] button:visible').allInnerTexts()
      expect(labels.map((s) => s.trim())).toEqual(c.dialogFooter)
    }
    await dialog.getByTestId('knowledge-question').fill(c.question)
    await dialog.getByRole('combobox').click()
    await page.getByRole('option', { name: c.category }).click()
    await dialog.getByTestId('knowledge-save').click()
    await expect(dialog).toContainText(c.errorAnswer)
    await dialog.getByTestId('knowledge-answer-ar').fill(c.answerAr)
    await dialog.getByTestId('knowledge-answer-en').fill(c.answerEn)
    await dialog.getByTestId('knowledge-save').click()
    await expect(toast(page, c.knowledgeToast)).toBeVisible()
    await expect(toast(page, c.knowledgeToast)).toContainText(c.knowledgeToastBody)
    await expect(row(page, 'KN-0149')).toContainText(c.question)
    await expect(page.getByTestId('knowledge-total').filter({ visible: true })).toHaveText(c.total149)
  })

  test(`${locale}: «عدّل» opens the dialog in edit mode with the item → toast, total unchanged`, async ({ page }) => {
    await page.goto(SETTINGS, { waitUntil: 'networkidle' })
    await row(page, 'KN-0147').getByRole('button').click()
    const dialog = page.getByTestId('knowledge-dialog').filter({ visible: true })
    await expect(dialog).toHaveAttribute('data-mode', 'edit')
    await expect(dialog).toContainText(c.editTitle)
    await expect(dialog.getByTestId('knowledge-answer-en')).not.toHaveValue('')
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await row(page, 'KN-0147').getByRole('button').click()
    await page.getByTestId('knowledge-save').filter({ visible: true }).click()
    await expect(toast(page, c.knowledgeEditToast)).toBeVisible()
    await expect(page.getByTestId('knowledge-total').filter({ visible: true })).toHaveText(c.total148)
  })

  test(`${locale}: rule off → Save rules (diff sentence) → toast → Last change = the new audit entry`, async ({ page }) => {
    await page.goto(SETTINGS, { waitUntil: 'networkidle' })
    await page.getByTestId('rule-failTwice').filter({ visible: true }).click()
    await expect(slot(page, 'primary')).toBeEnabled()
    await slot(page, 'primary').click()
    const alert = page.getByTestId('noof-rules-confirm')
    await expect(alert).toContainText(c.saveTitle)
    await expect(page.getByTestId('noof-rules-sentence')).toHaveText(c.saveSentence)
    await expect(page.getByTestId('noof-emergency-warning')).toHaveCount(0)
    const labels = await alert.locator('[data-slot="alert-dialog-footer"] button:visible').allInnerTexts()
    expect(labels.map((s) => s.trim())).toEqual(c.footer)
    await page.getByTestId('noof-rules-save').click()
    await expect(toast(page, c.rulesToast)).toBeVisible()
    // S5: Save turns disabled → focus goes to the tab root, never stranded on <body>.
    await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute('data-slot') ?? document.activeElement?.tagName)).toBe('noof-settings-tab')
    const last = settings(page).locator('[data-slot="noof-last-change"]')
    await expect(last).not.toHaveAttribute('data-audit', 'AU-20884')
    await expect(last).toContainText(c.lastChangeNew)
    await expect(last).toContainText(c.todayDate)
    await expect(page.getByTestId('rule-failTwice').filter({ visible: true })).toHaveAttribute('aria-checked', 'false')
    if (isWide(page)) await expect(slot(page, 'primary')).toBeDisabled()
  })

  test(`${locale}: emergency off shows the stronger warning; Back keeps the draft`, async ({ page }) => {
    await page.goto(SETTINGS, { waitUntil: 'networkidle' })
    await page.getByTestId('rule-emergency').filter({ visible: true }).click()
    await slot(page, 'primary').click()
    await expect(page.getByTestId('noof-emergency-warning')).toContainText(c.emergencyWarning)
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('noof-rules-confirm')).toHaveCount(0)
    await expect(page.getByTestId('rule-emergency').filter({ visible: true })).toHaveAttribute('aria-checked', 'false')
  })

  test(`${locale}: the auditor sees every action disabled with the tooltip`, async ({ page }) => {
    await page.goto(`${SETTINGS}&as=auditor`, { waitUntil: 'networkidle' })
    if (isWide(page)) {
      await expect(page.locator(`[data-disabled-reason="${c.deny}"]:visible`).first()).toBeVisible()
      await expect(slot(page, 'secondary')).toHaveAttribute('data-disabled-reason', c.deny)
    }
    await expect(page.getByTestId('rule-askPerson').filter({ visible: true })).toBeDisabled()
    await expect(row(page, 'KN-0148').locator('[data-disabled-reason]')).toHaveAttribute('data-disabled-reason', c.deny)
  })
}
