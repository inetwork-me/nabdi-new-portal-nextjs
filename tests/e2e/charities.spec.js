// Charities list + Wasl profile (brief §6b–§6d; WAVE3_MAP §3, §5, §9–§10): list tabs AR/EN, open Wasl and its 3 tabs,
// edit settings as super → «مجدول» 75,000 row + AU-20905 in the store (50,000 still in force), ?as=support sees Edit
// settings disabled with the role tooltip, suspend → Rejected & suspended tab, then reactivate. Runs against the static
// build (serve:pages on 3601, playwright.config.mjs) at 1440 and 768.
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const tabsRow = (page) => page.getByRole('tablist').first()
const editSettings = (page) => page.locator('[data-tour="charity-edit-settings"]:visible').first()
const desktop = () => test.info().project.name === 'desktop'
const listLink = (page, id) => page.locator(`[data-slot="charities-list"] a[href*="/charities/${id}"]:visible`).first()

const COPY = {
  ar: {
    tabs: ['طلبات جديدة', 'معتمدة', 'مرفوضة وموقوفة'],
    profileTabs: ['نظرة عامة', 'الحالات', 'العمولة والحجز'],
    search: 'دوّر باسم الجمعية أو رقمها',
    noResults: 'ما لقينا جمعية بهالبحث',
    wasl: 'جمعية وصل الصحية',
    allCases: 'كل الحالات',
    casesCount: '18 حالة',
    review: 'راجع التغيير',
    confirm: 'أكّد التغيير',
    savedToast: 'حفظنا إعدادات جمعية وصل',
    scheduled: 'مجدول',
    limitNow: '50,000 ر.س',
    deny: 'المدير المالي والمشرف العام بس يغيّرون عمولة الجمعيات',
    suspend: 'أوقف الجمعية',
    suspendedToast: 'أوقفنا جمعية وصل الصحية',
    reactivate: 'رجّع الجمعية',
    reactivatedToast: 'رجّعنا جمعية وصل الصحية',
  },
  en: {
    tabs: ['New requests', 'Approved', 'Rejected & suspended'],
    profileTabs: ['Overview', 'Cases', 'Commission & hold'],
    search: 'Search by charity name or no.',
    noResults: 'No charity matches your search',
    wasl: 'Wasl Health Charity',
    allCases: 'All cases',
    casesCount: '18 cases',
    review: 'Review change',
    confirm: 'Confirm change',
    savedToast: 'Wasl settings saved',
    scheduled: 'Scheduled',
    limitNow: 'SAR 50,000',
    deny: 'Only the finance manager and the super admin can change charity commissions',
    suspend: 'Suspend charity',
    suspendedToast: 'Wasl Health Charity suspended',
    reactivate: 'Reactivate charity',
    reactivatedToast: 'Wasl Health Charity reactivated',
  },
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: list tabs switch with the URL and show their rows`, async ({ page }) => {
    await page.goto(`${locale}/charities/?tab=new`, { waitUntil: 'networkidle' })
    await expect(listLink(page, 'requests/CHR-0031')).toBeVisible()
    for (const [i, key] of ['new', 'approved', 'rejected'].entries()) {
      await tabsRow(page).getByRole('tab', { name: new RegExp(c.tabs[i]) }).click()
      await expect(page).toHaveURL(new RegExp(`tab=${key}`))
    }
    await expect(listLink(page, 'CHR-0010')).toBeVisible()
    await expect(listLink(page, 'requests/CHR-0028')).toBeVisible()

    await page.goto(`${locale}/charities/?tab=approved`, { waitUntil: 'networkidle' })
    await page.getByPlaceholder(c.search).filter({ visible: true }).first().fill('zzzz-nothing')
    await expect(page.locator('[data-slot="charities-no-results"]')).toBeVisible()
    await expect(page.getByText(c.noResults)).toBeVisible()
  })

  test(`${locale}: open Wasl from the list and walk its tabs`, async ({ page }) => {
    await page.goto(`${locale}/charities/?tab=approved`, { waitUntil: 'networkidle' })
    await listLink(page, 'CHR-0007').click()
    await expect(page).toHaveURL(/\/charities\/CHR-0007/)
    await expect(page.locator('[data-slot="charity-profile"]')).toHaveAttribute('data-charity', 'CHR-0007')
    await expect(page.locator('[data-slot="breadcrumb-page"]').last()).toContainText(c.wasl)
    await expect(page.locator('[data-row="CH-0318"]:visible, tr:has-text("CH-0318"):visible').first()).toBeVisible()

    await tabsRow(page).getByRole('tab', { name: new RegExp(c.profileTabs[1]) }).click()
    await expect(page).toHaveURL(/tab=cases/)
    if (desktop()) await expect(page.getByTestId('cases-count').filter({ visible: true }).first()).toHaveText(c.casesCount)
    await expect(page.locator('[data-row="CH-0309"]:visible, tr:has-text("CH-0309"):visible').first()).toBeVisible()

    await tabsRow(page).getByRole('tab', { name: new RegExp(c.profileTabs[2]) }).click()
    await expect(page).toHaveURL(/tab=commission/)
    await expect(page.locator('[data-slot="charity-settings"]')).toContainText(c.limitNow)
    await expect(page.locator('[data-slot="settings-log"] tbody tr')).toHaveCount(2)
  })

  test(`${locale}: edit settings as super → «${c.scheduled}» 75,000 row + AU-20905 in the store`, async ({ page }) => {
    await page.goto(`${locale}/charities/CHR-0007/?tab=commission`, { waitUntil: 'networkidle' })
    await editSettings(page).click()
    await expect(page.getByTestId('charity-settings-dialog')).toBeVisible()
    await page.getByRole('button', { name: c.review }).click()
    await expect(page.getByTestId('charity-settings-confirm')).toContainText('75,000')
    await page.getByRole('button', { name: c.confirm }).click()
    await expect(toast(page, c.savedToast)).toBeVisible()

    const row = page.locator('[data-slot="settings-log"] tbody tr').filter({ hasText: c.scheduled })
    await expect(row).toHaveCount(1)
    await expect(row).toContainText('75,000')
    await expect(page.locator('[data-slot="charity-settings"]')).toContainText(c.limitNow)

    const state = JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))
    const audit = (state.data?.audit ?? []).find((a) => a.id === 'AU-20905')
    expect(audit?.area).toBe('commissions')
    expect(audit?.target?.id).toBe('CHR-0007')
    const wasl = state.data.charities.find((x) => x.id === 'CHR-0007')
    expect(wasl.settings.caseLimit).toBe(5000000)
  })

  test(`${locale}: ?as=support sees Edit settings disabled with the role tooltip`, async ({ page }) => {
    await page.goto(`${locale}/charities/CHR-0007/?tab=commission&as=support`, { waitUntil: 'networkidle' })
    await expect(editSettings(page)).toHaveAttribute('aria-disabled', 'true')
    await expect(editSettings(page)).toHaveAttribute('data-disabled-reason', c.deny)
  })

  test(`${locale}: suspend Wasl → Rejected & suspended tab, then reactivate`, async ({ page }) => {
    test.skip(!desktop(), 'Suspend sits on the tabs row at 1440; below 1024 it folds into ⋯ (covered by the unit test)')
    await page.goto(`${locale}/charities/CHR-0007/`, { waitUntil: 'networkidle' })
    await page.locator('[data-tour="page-secondary"]:visible').first().click()
    const dialog = page.getByTestId('suspend-charity-dialog')
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: c.suspend }).click()
    await expect(toast(page, c.suspendedToast)).toBeVisible()
    await expect(page.locator('[data-slot="charity-profile"]')).toHaveAttribute('data-stage', 'suspended')

    await page.goto(`${locale}/charities/?tab=rejected`, { waitUntil: 'networkidle' })
    await expect(listLink(page, 'CHR-0007')).toBeVisible()

    await page.goto(`${locale}/charities/CHR-0007/`, { waitUntil: 'networkidle' })
    await page.locator('[data-tour="page-secondary"]:visible').first().click()
    await page.getByTestId('reactivate-charity-dialog').getByRole('button', { name: c.reactivate }).click()
    await expect(toast(page, c.reactivatedToast)).toBeVisible()
    await page.goto(`${locale}/charities/?tab=approved`, { waitUntil: 'networkidle' })
    await expect(listLink(page, 'CHR-0007')).toBeVisible()
  })
}

test('ar: message Wasl refuses the portal alone, then sends by portal + email', async ({ page }) => {
  test.skip(!desktop(), 'Message is the round primary at 768; same dialog')
  await page.goto('ar/charities/CHR-0007/', { waitUntil: 'networkidle' })
  await page.locator('[data-tour="page-primary"]:visible').first().click()
  const dialog = page.getByTestId('message-charity-dialog')
  await dialog.getByLabel('البريد').click()
  await dialog.getByRole('button', { name: 'أرسل الرسالة' }).click()
  await expect(dialog).toContainText('ما نرسل عبر بوابة الجمعيات بس')
  await dialog.getByLabel('البريد').click()
  await dialog.getByRole('button', { name: 'أرسل الرسالة' }).click()
  await expect(toast(page, 'أرسلنا رسالتك لجمعية وصل')).toContainText('في بوابة الجمعيات والبريد')
})

test('unknown charity id shows record not found', async ({ page }) => {
  await page.goto('ar/charities/_/', { waitUntil: 'networkidle' })
  await expect(page.locator('[data-slot="record-not-found"]')).toBeVisible()
})
