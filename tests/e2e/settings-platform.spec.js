// Settings › Cities & specialties, VAT & invoices, Integrations (Wave 9 builder B; WAVE9_MAP §2.4–2.6, §9.6–9.8, §10,
// §12.4–12.6, §15, lead decisions 3, 4, 8, 10), AR + EN, 1440 + 768:
// cities: «14 مدينة شغّالة», Hail off «طلبين انضمام · ما فتحت للمرضى للحين», «و8 مدن ثانية · 186 مزود في كل المدن»,
// show all (15), Hail switch → «تفتح حائل للمرضى؟» → «افتحها» → toast → 15 live + audit; Add city (Taif / Makkah
// Region, closed) → toast «انضافت الطائف · مقفلة للمرضى للحين»; Escape closes; specialties «33 تخصص» + show all.
// VAT: read-only CR / VAT number / rate, Save disabled until a change, prefix NB-INV-1448- → confirm sentence (1 Shaaban
// 1448 (9 Jan 2027)) → toast «انحفظت إعدادات الفواتير · من 1 شعبان 1448» → pendingPrefix + «آخر تغيير».
// Integrations: 6 cards in Figma order, Tamara Warning, Test → toast, Renew → validation → toast → «متصل» + audit;
// ?renew=tamara opens the dialog. ?as=auditor: Add city / Save / Test / Renew disabled with the settings.deny tooltip.
// Runs against the static build (serve:pages, playwright.config.mjs) at 1440 and 768: `:visible` filters only.
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const stored = async (page) => JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))
const primary = (page) => page.locator('[data-tour="page-primary"]:visible').first()
const dialog = (page, id) => page.locator(`[data-testid="${id}"]:visible`).first()
const card = (page, key) => page.locator(`[data-slot="integration-card"][data-integration="${key}"]:visible`).first()

const COPY = {
  ar: {
    live14: '14 مدينة شغّالة',
    live15: '15 مدينة شغّالة',
    hail: 'حائل',
    hailLine: 'طلبين انضمام · ما فتحت للمرضى للحين',
    riyadhLine: '64 مزود · توصيل نفس اليوم',
    more: 'و8 مدن ثانية · 186 مزود في كل المدن',
    showAll: 'اعرض كل المدن',
    openTitle: 'تفتح حائل للمرضى؟',
    openConfirm: 'افتحها',
    openToast: 'انفتحت حائل للمرضى',
    addTitle: 'أضف مدينة',
    addConfirm: 'أضف المدينة',
    taif: 'الطائف',
    region: 'منطقة مكة المكرمة',
    addToast: 'انضافت الطائف',
    addToastBody: 'مقفلة للمرضى للحين',
    specialties: '33 تخصص',
    family: 'طب الأسرة',
    familyCount: '42 مزود',
    specialtiesAll: 'اعرض الكل',
    cr: '1010000000',
    readOnly: 'تتغيّر من السجل التجاري والزكاة بس',
    prefixHint: 'تطبّق على الفواتير الجديدة من 1 شعبان 1448',
    saveTitle: 'تحفظ إعدادات الفواتير؟',
    saveSentence: 'يطبّق على الفواتير الجديدة من 1 شعبان 1448 (9 يناير 2027)، واللي طلعت ما تتغير.',
    save: 'احفظ',
    saveToast: 'انحفظت إعدادات الفواتير',
    saveToastBody: 'من 1 شعبان 1448',
    lastSeed: 'فاتورة العمولة صارت أسبوعية',
    lastBy: 'هند السالم',
    lastNew: /بداية رقم الفاتورة صارت .?NB-INV-1448-/,
    names: ['MyFatoorah · الدفع', 'تمارا · قسّمها', 'وافق · المحاسبة', 'OTO · الشحن', 'واتساب للأعمال', 'Unifonic · الرسائل النصية'],
    soon: 'المفتاح ينتهي قريب',
    connected: 'متصل',
    keyDays: 'ينتهي بعد 12 يوم',
    keyNext: 'ينتهي 20 رجب 1449',
    tamaraLast: 'قبل 40 دقيقة',
    templates: '18 قالب · 2 تحت المراجعة',
    test: 'اختبر الاتصال',
    testToast: 'الاتصال شغّال',
    testBody: 'MyFatoorah · رد خلال ثانية',
    renew: 'جدّد المفتاح',
    renewTitle: 'جدّد مفتاح تمارا',
    renewSub: 'المفتاح الحالي ينتهي بعد 12 يوم',
    renewConfirm: 'اختبر واحفظ',
    keyError: 'اكتب المفتاح الجديد',
    renewToast: 'تجدّد المفتاح',
    renewBody: 'تمارا · الاتصال شغّال',
    // The auditor's role tooltip everywhere (WAVE10 §3.3e).
    denyCity: 'المشرف العام بس يغيّر المدن',
    denyVat: 'المشرف العام بس يغيّر إعدادات الفواتير',
    denyTest: 'المشرف العام بس يجرّب الربط',
    denyKeys: 'المشرف العام بس يجدّد المفاتيح',
  },
  en: {
    live14: '14 cities live',
    live15: '15 cities live',
    hail: 'Hail',
    hailLine: '2 join requests · not open to patients yet',
    riyadhLine: '64 providers · same-day delivery',
    more: 'And 8 more cities · 186 providers in all',
    showAll: 'Show all cities',
    openTitle: 'Open Hail to patients?',
    openConfirm: 'Open it',
    openToast: 'Hail open to patients',
    addTitle: 'Add a city',
    addConfirm: 'Add city',
    taif: 'Taif',
    region: 'Makkah Region',
    addToast: 'Taif added',
    addToastBody: 'Not open to patients yet',
    specialties: '33 specialties',
    family: 'Family medicine',
    familyCount: '42 providers',
    specialtiesAll: 'Show all',
    cr: '1010000000',
    readOnly: 'Changed only through the CR and ZATCA records',
    prefixHint: 'Applies to new invoices from 1 Shaaban 1448',
    saveTitle: 'Save the invoice settings?',
    saveSentence: 'Applies to new invoices from 1 Shaaban 1448 (9 Jan 2027); issued ones do not change.',
    save: 'Save',
    saveToast: 'Invoice settings saved',
    saveToastBody: 'From 1 Shaaban 1448',
    lastSeed: 'Commission invoice now weekly',
    lastBy: 'Hind Al-Salem',
    lastNew: /Invoice number prefix now NB-INV-1448-/,
    names: ['MyFatoorah · Payments', 'Tamara · Pay later', 'Wafeq · Accounting', 'OTO · Shipping', 'WhatsApp Business', 'Unifonic · SMS'],
    soon: 'Key expires soon',
    connected: 'Connected',
    keyDays: 'Expires in 12 days',
    keyNext: 'Expires 20 Rajab 1449',
    tamaraLast: '40 min ago',
    templates: '18 templates · 2 in review',
    test: 'Test connection',
    testToast: 'Connection OK',
    testBody: 'MyFatoorah · replied within a second',
    renew: 'Renew key',
    renewTitle: 'Renew the Tamara key',
    renewSub: 'The current key expires in 12 days',
    renewConfirm: 'Test and save',
    keyError: 'Enter the new key',
    renewToast: 'Key renewed',
    renewBody: 'Tamara · connection OK',
    denyCity: 'Only the super admin can change cities',
    denyVat: 'Only the super admin can change invoice settings',
    denyTest: 'Only the super admin can test integrations',
    denyKeys: 'Only the super admin can renew keys',
  },
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: cities — badge, Hail off, caption, show all, Hail on → confirm → toast → 15 live + audit`, async ({ page }) => {
    await page.goto(`${locale}/settings/cities/`, { waitUntil: 'networkidle' })
    const cities = page.locator('[data-slot="cities-card"]:visible').first()
    await expect(cities.getByTestId('cities-live')).toHaveText(c.live14)
    await expect(cities.locator('[data-city="riyadh"]')).toContainText(c.riyadhLine)
    await expect(cities.locator('[data-city="hail"]')).toContainText(c.hailLine)
    await expect(cities.locator('[data-city="hail"] [role="switch"]')).toHaveAttribute('aria-checked', 'false')
    await expect(cities.locator('[data-city]')).toHaveCount(7)
    await expect(cities.getByTestId('cities-more')).toHaveText(c.more)
    await cities.getByRole('button', { name: c.showAll }).click()
    await expect(cities.locator('[data-city]')).toHaveCount(15)

    await cities.locator('[data-city="hail"] [role="switch"]').click()
    const confirm = dialog(page, 'city-toggle-confirm')
    await expect(confirm).toContainText(c.openTitle)
    await confirm.getByRole('button', { name: c.openConfirm }).click()
    await expect(toast(page, c.openToast)).toBeVisible()
    await expect(cities.getByTestId('cities-live')).toHaveText(c.live15)
    const state = await stored(page)
    expect(state.data.cities.find((x) => x.key === 'hail').live).toBe(true)
    expect(state.data.audit[0]).toMatchObject({ id: 'AU-20932', action: 'city.toggle', section: 'cities' })
  })

  test(`${locale}: Add city — Taif / Makkah Region, closed → toast; Escape closes`, async ({ page }) => {
    await page.goto(`${locale}/settings/cities/`, { waitUntil: 'networkidle' })
    await primary(page).click()
    let add = dialog(page, 'add-city')
    await expect(add).toContainText(c.addTitle)
    await page.keyboard.press('Escape')
    await expect(page.locator('[data-testid="add-city"]:visible')).toHaveCount(0)
    await primary(page).click()
    add = dialog(page, 'add-city')
    await expect(add).toContainText(c.taif)
    await expect(add).toContainText(c.region)
    await expect(add.getByRole('switch')).toHaveAttribute('aria-checked', 'false')
    await add.getByRole('button', { name: c.addConfirm }).click()
    await expect(toast(page, c.addToast)).toContainText(c.addToastBody)
    const state = await stored(page)
    expect(state.data.cities.find((x) => x.key === 'taif')).toMatchObject({ live: false, region: 'makkah' })
    expect(state.data.audit[0]).toMatchObject({ action: 'city.add', target: { id: 'taif' } })
    await expect(page.locator('[data-slot="cities-card"]:visible [data-city="taif"]')).toBeVisible()
  })

  test(`${locale}: specialties — 33, six shown, show all`, async ({ page }) => {
    await page.goto(`${locale}/settings/cities/`, { waitUntil: 'networkidle' })
    const sp = page.locator('[data-slot="specialties-card"]:visible').first()
    await expect(sp).toContainText(c.specialties)
    await expect(sp.locator('[data-slot="info-row"]')).toHaveCount(6)
    await expect(sp.locator('[data-slot="info-row"]').first()).toContainText(c.family)
    await expect(sp.locator('[data-slot="info-row"]').first()).toContainText(c.familyCount)
    await sp.getByRole('button', { name: c.specialtiesAll }).click()
    await expect(sp.locator('[data-slot="info-row"]')).toHaveCount(33)
  })

  test(`${locale}: VAT — read-only fields, Save disabled until a change, prefix → confirm → toast → pending + last change`, async ({ page }) => {
    await page.goto(`${locale}/settings/vat/`, { waitUntil: 'networkidle' })
    const details = page.locator('[data-slot="vat-details"]:visible').first()
    await expect(details.locator(`input[value="${c.cr}"]`)).toBeDisabled()
    await expect(details).toContainText(c.readOnly)
    const last = page.locator('[data-slot="vat-last-change"]:visible').first()
    await expect(last).toContainText(c.lastSeed)
    await expect(last).toContainText(c.lastBy)
    await expect(primary(page)).toBeDisabled()

    const invoices = page.locator('[data-slot="vat-invoices"]:visible').first()
    const prefix = invoices.locator('input[value="NB-INV-"]')
    await prefix.fill('NB-INV-1448-')
    await expect(invoices).toContainText(c.prefixHint)
    await expect(primary(page)).toBeEnabled()
    await primary(page).click()
    const confirm = dialog(page, 'vat-save-confirm')
    await expect(confirm).toContainText(c.saveTitle)
    await expect(confirm).toContainText(c.saveSentence)
    await confirm.getByRole('button', { name: c.save, exact: true }).click()
    await expect(toast(page, c.saveToast)).toContainText(c.saveToastBody)
    await expect(last).toContainText(c.lastNew)
    await expect(primary(page)).toBeDisabled()
    const state = await stored(page)
    expect(state.data.invoiceSettings).toMatchObject({ prefix: 'NB-INV-', pendingPrefix: { value: 'NB-INV-1448-', from: '2027-01-09' } })
    await expect(last.getByRole('link')).toHaveAttribute('href', new RegExp(`/settings/audit/${state.data.audit[0].id}/?$`))
  })

  test(`${locale}: integrations — order, badges, rows; Test → toast (no audit); Renew → validation → toast → connected`, async ({ page }) => {
    await page.goto(`${locale}/settings/integrations/`, { waitUntil: 'networkidle' })
    const cards = page.locator('[data-slot="integration-card"]:visible')
    await expect(cards).toHaveCount(6)
    for (let i = 0; i < 6; i++) await expect(cards.nth(i)).toContainText(c.names[i])
    await expect(page.locator('[data-tour="page-primary"]:visible')).toHaveCount(0)
    await expect(card(page, 'tamara')).toContainText(c.soon)
    await expect(card(page, 'tamara')).toContainText(c.keyDays)
    await expect(card(page, 'tamara')).toContainText(c.tamaraLast)
    await expect(card(page, 'myfatoorah')).toContainText(c.connected)
    await expect(card(page, 'whatsapp')).toContainText(c.templates)

    const before = (await stored(page)).data.audit.length
    await card(page, 'myfatoorah').getByRole('button', { name: c.test }).click()
    await expect(toast(page, c.testToast)).toContainText(c.testBody)
    expect((await stored(page)).data.audit.length).toBe(before)

    await card(page, 'tamara').getByRole('button', { name: c.renew }).click()
    const renew = dialog(page, 'renew-key')
    await expect(renew).toContainText(c.renewTitle)
    await expect(renew).toContainText(c.renewSub)
    await renew.getByRole('button', { name: c.renewConfirm }).click()
    await expect(renew).toContainText(c.keyError)
    await renew.locator('input').fill('tmr_live_0000000000003f9a')
    await renew.getByRole('button', { name: c.renewConfirm }).click()
    await expect(toast(page, c.renewToast)).toContainText(c.renewBody)
    await expect(card(page, 'tamara')).toContainText(c.connected)
    await expect(card(page, 'tamara')).toContainText(c.keyNext)
    const state = await stored(page)
    expect(state.data.integrations.find((x) => x.key === 'tamara')).toMatchObject({ keyLast4: '3f9a', status: 'connected' })
    expect(state.data.audit[0]).toMatchObject({ action: 'integration.key', section: 'integrations' })
    expect(JSON.stringify(state)).not.toContain('tmr_live')
  })

  test(`${locale}: ?renew=tamara (My alerts) opens the Renew dialog`, async ({ page }) => {
    await page.goto(`${locale}/settings/integrations/?renew=tamara`, { waitUntil: 'networkidle' })
    await expect(dialog(page, 'renew-key')).toContainText(c.renewTitle)
  })

  test(`${locale}: ?as=auditor — Add city, Save, Test, Renew disabled with the settings tooltip`, async ({ page }) => {
    await page.goto(`${locale}/settings/cities/?as=auditor`, { waitUntil: 'networkidle' })
    await expect(primary(page)).toHaveAttribute('data-disabled-reason', c.denyCity)
    await expect(page.locator('[data-slot="cities-card"]:visible [data-city="hail"] [role="switch"]')).toBeDisabled()
    await page.goto(`${locale}/settings/vat/?as=auditor`, { waitUntil: 'networkidle' })
    await expect(primary(page)).toHaveAttribute('data-disabled-reason', c.denyVat)
    await page.goto(`${locale}/settings/integrations/?as=auditor`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-tour="test-myfatoorah"]:visible').first()).toHaveAttribute('data-disabled-reason', c.denyTest)
    await expect(page.locator('[data-tour="renew-tamara"]:visible').first()).toHaveAttribute('data-disabled-reason', c.denyKeys)
  })

  test(`${locale}: ?as=financeManager — platform sections closed (Audit log only)`, async ({ page }) => {
    await page.goto(`${locale}/settings/?as=financeManager`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="settings-page"]:visible').first()).toHaveAttribute('data-section', 'audit')
  })
}
