// Banners & offers (brief §6 Wave 7; WAVE7_MAP §2–§3, §8.1, §9–§11, §15, §17): All (stats, filter, count, table /
// 768 cards), the row menu per status (pause / resume / end / duplicate / publish now), the Active reorder (Save order
// → toast → All; Cancel → All), the New banner form (Figma values → «رابع» in the publish sentence → toast → All),
// Image too big (Publish disabled + alert), Save draft, edit a live banner, an ended banner read-only, Export, and the
// auditor (actions disabled with the role tooltip). AR and EN, desktop 1440 + tablet 768.
// Runs against the static build (serve:pages on 3601, playwright.config.mjs). Below 1024 the page top folds the
// export / secondary actions into the round ⋯ (`page-more`) when there is a primary, so those go through pageAction.
import { test, expect } from '@playwright/test'

const stored = async (page) => JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))
const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const slot = (page, name) => page.locator(`[data-tour="page-${name}"]:visible`).first()
const desktop = () => test.info().project.name === 'desktop'
/** A row (table ≥ 1024, card below). */
const row = (page, id) => (desktop() ? page.locator('[data-slot="banners-table"] tr').filter({ hasText: id }) : page.locator(`[data-slot="banners-cards"] [data-row="${id}"]`))
const rowsCount = (page) => (desktop() ? page.locator('[data-slot="banners-table"] tbody tr') : page.locator('[data-slot="banners-cards"] > li'))

const COPY = {
  ar: {
    count7: '7 بانرات',
    count1: 'بانر واحد',
    activeStat: 'واثنين مجدولة',
    views: '1.2 مليون',
    search: 'دوّر باسم البانر أو رقمه',
    noResults: 'ما لقينا بانرات بهالبحث',
    active1: 'نشط · 1',
    menu: 'خيارات',
    pause: 'أوقفه مؤقت',
    pauseTitle: 'توقف البانر مؤقت؟',
    pauseBody: 'يختفي من التطبيق والموقع، وتقدر ترجّعه قبل 30 رجب بدون ما يتغيّر ترتيبه.',
    pauseConfirm: 'أوقفه',
    pausedToast: 'أوقفنا البانر مؤقت',
    paused: 'أوقفناه',
    resume: 'رجّعه',
    resumedToast: 'رجّعنا البانر',
    resumedBody: 'رجع لمكانه 2 في الرئيسية',
    end: 'أنهِه الحين',
    endTitle: 'تنهي البانر الحين؟',
    endConfirm: 'أنهِه',
    endedToast: 'أنهينا البانر',
    duplicate: 'انسخه',
    copiedToast: 'نسخنا البانر كمسودة',
    draft: 'مسودة',
    publishNow: 'انشره الحين',
    publishedToast: 'نشرنا البانر',
    publishTitle: 'تنشر البانر الحين؟',
    publishConfirm: 'انشره',
    orderToast: 'حفظنا الترتيب',
    handle: 'رتّب فحص شامل وأنت في بيتك',
    title: 'العنوان',
    subtitle: 'الوصف',
    cta: 'نص الزر',
    titleEn: 'العنوان بالإنجليزي',
    offer: 'العرض',
    offerOption: 'تنظيف الأسنان بخصم 25% · نجد سمايل',
    website: 'الموقع',
    sentence: 'يظهر في التطبيق والموقع للرياض من 8 لين 22 رجب، ويصير رابع في ترتيب الرئيسية.',
    titleError: 'اكتب عنوان البانر',
    draftToast: 'حفظنا المسودة',
    tooBig: 'صورة التطبيق أكبر من الحد. ارفع صورة أقل من 300 ك.ب قبل النشر.',
    savedToast: 'حفظنا التعديلات',
    endedAlert: 'البانر انتهى، تقدر تشوفه بس.',
    exportToast: 'جهّزنا الملف',
    denyEdit: 'التسويق والمشرف العام بس يسوّون البانرات ويعدّلونها',
    denyReorder: 'التسويق والمشرف العام بس يرتّبون البانرات',
    previewNote: 'يظهر رابع في ترتيب الرئيسية',
  },
  en: {
    count7: '7 banners',
    count1: '1 banner',
    activeStat: '2 scheduled',
    views: '1.2M',
    search: 'Search by banner name or no.',
    noResults: 'No banners match this search',
    active1: 'Active · 1',
    menu: 'Options for',
    pause: 'Pause',
    pauseTitle: 'Pause the banner?',
    pauseBody: 'It leaves the app and website; you can bring it back before 30 Rajab in the same spot.',
    pauseConfirm: 'Pause',
    pausedToast: 'Banner paused',
    paused: 'Paused',
    resume: 'Resume',
    resumedToast: 'Banner resumed',
    resumedBody: 'Back in spot 2 on Home',
    end: 'End now',
    endTitle: 'End the banner now?',
    endConfirm: 'End it',
    endedToast: 'Banner ended',
    duplicate: 'Duplicate',
    copiedToast: 'Banner duplicated as a draft',
    draft: 'Draft',
    publishNow: 'Publish now',
    publishedToast: 'Banner published',
    publishTitle: 'Publish the banner now?',
    publishConfirm: 'Publish',
    orderToast: 'Order saved',
    handle: 'Reorder Full check-up at home',
    title: 'Title',
    subtitle: 'Subtitle',
    cta: 'Button text',
    titleEn: 'English title',
    offer: 'Offer',
    offerOption: 'Dental cleaning 25% off · Najd Smile',
    website: 'Website',
    sentence: 'It shows in the app and on the website for Riyadh from 8 to 22 Rajab, fourth on Home.',
    titleError: 'Add a title',
    draftToast: 'Draft saved',
    tooBig: 'The app image is over the limit. Upload one under 300 KB before publishing.',
    savedToast: 'Changes saved',
    endedAlert: 'This banner has ended, so you can only view it.',
    exportToast: 'File ready',
    denyEdit: 'Only marketing and the super admin can create and edit banners',
    denyReorder: 'Only marketing and the super admin can reorder banners',
    previewNote: 'shows fourth on Home',
  },
}

async function folds(page, name) {
  if (desktop()) return false
  await page.locator(`[data-tour="page-${name}"]:visible, [data-tour="page-more"]:visible`).first().waitFor()
  return (await slot(page, name).count()) === 0
}
async function pageAction(page, name, label) {
  if (!(await folds(page, name))) return slot(page, name).click()
  await slot(page, 'more').click()
  await page.getByRole('menuitem', { name: label }).click()
}
async function rowMenu(page, id, item) {
  await row(page, id).locator('button[aria-label]:visible').last().click()
  await page.getByRole('menuitem', { name: item }).click()
}
const jpeg = (name, kb) => ({ name, mimeType: 'image/jpeg', buffer: Buffer.alloc(kb * 1024, 1) })

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: All shows 7 banners, the stats, «نشط · 1» and the offer row; search narrows to none`, async ({ page }) => {
    await page.goto(`${locale}/banners/`, { waitUntil: 'networkidle' })
    await expect(page.getByTestId('banners-count').filter({ visible: true }).first()).toHaveText(c.count7)
    await expect(page.locator('[data-stat="active"]')).toContainText('3')
    await expect(page.locator('[data-stat="active"]')).toContainText(c.activeStat)
    await expect(page.locator('[data-stat="views"]')).toContainText(c.views)
    await expect(rowsCount(page)).toHaveCount(7)
    await expect(row(page, 'BN-0214')).toContainText(c.active1)
    await expect(row(page, 'BN-0214')).toContainText('4.8%')
    await expect(row(page, 'BN-0192')).toContainText(c.paused)

    if (desktop()) {
      await page.getByPlaceholder(c.search).filter({ visible: true }).first().fill('BN-0211')
      await expect(page.getByTestId('banners-count').first()).toHaveText(c.count1)
      await page.getByPlaceholder(c.search).filter({ visible: true }).first().fill('zzz')
      await expect(page.locator('[data-slot="banners-no-results"]')).toContainText(c.noResults)
    }
  })

  test(`${locale}: pause BN-0211 → toast → All shows it paused → resume back in spot 2`, async ({ page }) => {
    await page.goto(`${locale}/banners/`, { waitUntil: 'networkidle' })
    await rowMenu(page, 'BN-0211', c.pause)
    const alert = page.getByTestId('banner-pause-alert')
    await expect(alert).toContainText(c.pauseTitle)
    await expect(alert).toContainText(c.pauseBody)
    await alert.getByRole('button', { name: c.pauseConfirm, exact: true }).click()
    await expect(toast(page, c.pausedToast)).toBeVisible()
    await expect(row(page, 'BN-0211')).toContainText(c.paused)
    await page.goto(`${locale}/banners/?tab=active`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="banners-reorder"] li')).toHaveCount(2)
    await page.goto(`${locale}/banners/`, { waitUntil: 'networkidle' })
    await rowMenu(page, 'BN-0211', c.resume)
    await expect(toast(page, c.resumedToast)).toContainText(c.resumedBody)
  })

  test(`${locale}: end BN-0209 (Destructive) → Ended; duplicate BN-0214 → a draft; publish now BN-0216`, async ({ page }) => {
    await page.goto(`${locale}/banners/`, { waitUntil: 'networkidle' })
    await rowMenu(page, 'BN-0209', c.end)
    const end = page.getByTestId('banner-end-alert')
    await expect(end).toContainText(c.endTitle)
    await end.getByRole('button', { name: c.endConfirm, exact: true }).click()
    await expect(toast(page, c.endedToast)).toBeVisible()
    await page.goto(`${locale}/banners/?tab=ended`, { waitUntil: 'networkidle' })
    await expect(row(page, 'BN-0209')).toBeVisible()

    await page.goto(`${locale}/banners/`, { waitUntil: 'networkidle' })
    await rowMenu(page, 'BN-0214', c.duplicate)
    await expect(toast(page, c.copiedToast)).toBeVisible()
    await expect(row(page, 'BN-0218')).toContainText(c.draft)
    // S8: the gold offer badge stays on BN-0214 only.
    const copy = (await stored(page)).data.banners.find((b) => b.id === 'BN-0218')
    expect(copy.offerBadge).toBeUndefined()

    await rowMenu(page, 'BN-0216', c.publishNow)
    const pub = page.getByTestId('banner-publish-alert')
    await expect(pub).toContainText(c.publishTitle)
    await pub.getByRole('button', { name: c.publishConfirm, exact: true }).click()
    await expect(toast(page, c.publishedToast)).toBeVisible()
    await page.goto(`${locale}/banners/?tab=active`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="banners-reorder"] li')).toHaveCount(3) // 0209 ended, 0216 live
  })

  test(`${locale}: Active reorder by keyboard → Save order → toast → All; Cancel → All`, async ({ page }) => {
    await page.goto(`${locale}/banners/?tab=active`, { waitUntil: 'networkidle' })
    await expect(slot(page, 'primary')).toBeDisabled()
    const handle = page.getByRole('button', { name: new RegExp(c.handle) })
    await handle.focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Space')
    await expect(page.locator('[data-slot="banners-reorder"] li').first()).toContainText('BN-0211')
    await slot(page, 'primary').click()
    await expect(toast(page, c.orderToast)).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`/${locale}/banners/?$`))
    await expect(row(page, 'BN-0211')).toContainText(c.active1)

    await page.goto(`${locale}/banners/?tab=active`, { waitUntil: 'networkidle' })
    await pageAction(page, 'secondary', locale === 'ar' ? 'إلغاء' : 'Cancel')
    await expect(page).toHaveURL(new RegExp(`/${locale}/banners/?$`))
  })

  test(`${locale}: New banner — title needed, Figma values → «رابع» → publish → toast → All with 8`, async ({ page }) => {
    await page.goto(`${locale}/banners/new/`, { waitUntil: 'networkidle' })
    await slot(page, 'primary').click()
    await expect(page.getByText(c.titleError)).toBeVisible()

    await page.getByLabel(c.title, { exact: true }).fill('خصم 25% على تنظيف الأسنان')
    await page.getByLabel(c.subtitle, { exact: true }).fill('عند نجد سمايل في الرياض لين 15 رجب')
    await page.getByLabel(c.cta, { exact: true }).fill('احجز الحين')
    await page.getByLabel(c.titleEn, { exact: true }).fill('25% off dental cleaning')
    await page.getByRole('combobox', { name: c.offer, exact: true }).click()
    await page.getByRole('option', { name: c.offerOption }).click()
    await page.getByRole('checkbox', { name: c.website, exact: true }).check()
    await page.locator('[data-image="app"] input[type="file"]').setInputFiles(jpeg('dental-app.jpg', 214))
    await page.locator('[data-image="web"] input[type="file"]').setInputFiles(jpeg('dental-web.jpg', 388))
    await expect(page.locator('[data-slot="banner-preview-note"]')).toContainText(c.previewNote)

    await slot(page, 'primary').click()
    const pub = page.getByTestId('banner-publish-alert')
    await expect(pub).toContainText(c.sentence)
    await pub.getByRole('button', { name: c.publishConfirm, exact: true }).click()
    await expect(toast(page, c.publishedToast)).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`/${locale}/banners/?$`))
    await expect(rowsCount(page)).toHaveCount(8)
    await expect(row(page, 'BN-0218')).toContainText(locale === 'ar' ? 'نشط · 4' : 'Active · 4')
  })

  test(`${locale}: Image too big → alert + Publish disabled; Upload again fixes it; Save draft → toast`, async ({ page }) => {
    await page.goto(`${locale}/banners/new/`, { waitUntil: 'networkidle' })
    await page.getByLabel(c.title, { exact: true }).fill('خصم 25% على تنظيف الأسنان')
    await page.locator('[data-image="app"] input[type="file"]').setInputFiles(jpeg('dental-app.jpg', 640))
    await expect(page.locator('[data-slot="banner-image-alert"]')).toContainText(c.tooBig)
    await expect(page.locator('[data-image="app"]')).toHaveAttribute('data-state', 'error')
    await expect(slot(page, 'primary')).toBeDisabled()
    await page.locator('[data-image="app"] input[type="file"]').setInputFiles(jpeg('dental-app.jpg', 214))
    await expect(page.locator('[data-slot="banner-image-alert"]')).toHaveCount(0)
    await expect(slot(page, 'primary')).toBeEnabled()
    await pageAction(page, 'secondary', locale === 'ar' ? 'احفظ كمسودة' : 'Save draft')
    await expect(toast(page, c.draftToast)).toBeVisible()
    await expect(row(page, 'BN-0218')).toContainText(c.draft)
  })

  test(`${locale}: edit live BN-0214 → Save changes; ended BN-0198 is read-only with Duplicate only`, async ({ page }) => {
    await page.goto(`${locale}/banners/BN-0214/edit/`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="breadcrumb-page"]:visible').last()).toHaveText('BN-0214')
    await expect(page.getByLabel(c.title, { exact: true })).toHaveValue('خصم 25% على تنظيف الأسنان')
    await page.getByLabel(c.cta, { exact: true }).fill('احجز موعدك')
    await slot(page, 'primary').click()
    await expect(toast(page, c.savedToast)).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`/${locale}/banners/?$`))

    await page.goto(`${locale}/banners/BN-0198/edit/`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="banner-form"]')).toHaveAttribute('data-readonly', 'true')
    await expect(page.getByText(c.endedAlert)).toBeVisible()
    await expect(page.getByLabel(c.title, { exact: true })).toBeDisabled()
    await expect(slot(page, 'secondary')).toHaveText(c.duplicate)
    await expect(page.locator('[data-tour="page-primary"]')).toHaveCount(0)
    // M3: the copy of an ended banner opens as a draft with fresh dates (today 8 Rajab → +14), not the past ones.
    await slot(page, 'secondary').click()
    await expect(toast(page, c.copiedToast)).toBeVisible()
    const copy = (await stored(page)).data.banners.find((b) => b.copiedFrom === 'BN-0198')
    expect(copy).toMatchObject({ status: 'draft', start: '2026-12-17', end: '2026-12-31' })
  })

  test(`${locale}: Export → file toast`, async ({ page }) => {
    await page.goto(`${locale}/banners/`, { waitUntil: 'networkidle' })
    await pageAction(page, 'export', locale === 'ar' ? 'صدّر' : 'Export')
    await expect(toast(page, c.exportToast)).toContainText('banners-1448-07-08.xlsx')
  })

  test(`${locale}: the auditor sees every action disabled with the role reason`, async ({ page }) => {
    await page.goto(`${locale}/banners/?as=auditor`, { waitUntil: 'networkidle' })
    await expect(slot(page, 'primary')).toHaveAttribute('data-disabled-reason', c.denyEdit)
    await row(page, 'BN-0214').locator('button[aria-label]:visible').last().click()
    await expect(page.getByRole('menuitem', { name: new RegExp(c.pause) })).toBeDisabled()
    await page.keyboard.press('Escape')
    await page.goto(`${locale}/banners/?tab=active&as=auditor`, { waitUntil: 'networkidle' })
    await expect(slot(page, 'primary')).toHaveAttribute('data-disabled-reason', c.denyReorder)
    await expect(page.getByRole('button', { name: new RegExp(c.handle) })).toBeDisabled()
    await page.goto(`${locale}/banners/BN-0214/edit/?as=auditor`, { waitUntil: 'networkidle' })
    await expect(page.getByLabel(c.title, { exact: true })).toBeDisabled()
    await expect(slot(page, 'primary')).toHaveAttribute('data-disabled-reason', c.denyEdit)
  })
}

test('ar: RTL page actions on All read primary rightmost (desktop)', async ({ page }) => {
  test.skip(!desktop(), 'desktop row only')
  await page.goto('ar/banners/', { waitUntil: 'networkidle' })
  const primary = await slot(page, 'primary').boundingBox()
  const exp = await slot(page, 'export').boundingBox()
  expect(primary.x).toBeGreaterThan(exp.x)
})
