// Providers list + profile (brief §6d; WAVE2_MAP §6–§11): list tabs AR/EN, «show more», no results, open Taiba,
// edit commission as super → AU-20917 in the store + history «مجدول» 9%, ?as=support sees Edit commission disabled with
// the role tooltip, suspend → Suspended tab. Runs against the static build (serve:pages on 3601, playwright.config.mjs).
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const tabsRow = (page) => page.getByRole('tablist').first()
const editCommission = (page) => page.locator('[data-tour="provider-edit-commission"]:visible').first()
const desktop = () => test.info().project.name === 'desktop'

const COPY = {
  ar: {
    tabs: ['طلبات جديدة', 'بانتظار العقد', 'مفعّلون', 'موقوفون'],
    search: 'دوّر بالاسم أو رقم الطلب',
    noResults: 'ما لقينا مزود بهالبحث',
    clear: 'مسح الفلاتر',
    showMore: /اعرض .*زيادة/,
    taiba: 'مستشفى طيبة',
    contractTab: 'العقد والعمولة',
    edit: 'عدّل العمولة',
    review: 'راجع التغيير',
    confirm: 'أكّد التغيير',
    savedToast: 'حفظنا العمولة الجديدة',
    scheduled: 'مجدول',
    deny: 'المدير المالي والمشرف العام بس يغيّرون عمولة المزودين',
    suspend: 'أوقف المزود',
    suspendedToast: 'أوقفنا مستشفى طيبة',
  },
  en: {
    tabs: ['New requests', 'Waiting for contract', 'Activated', 'Suspended'],
    search: 'Search by name or request no.',
    noResults: 'No provider matches your search',
    clear: 'Clear filters',
    showMore: /Show \d+ more provider/,
    taiba: 'Taiba Hospital',
    contractTab: 'Contract & commission',
    edit: 'Edit commission',
    review: 'Review change',
    confirm: 'Confirm change',
    savedToast: 'New commission saved',
    scheduled: 'Scheduled',
    deny: 'Only the finance manager and the super admin can change provider commissions',
    suspend: 'Suspend provider',
    suspendedToast: 'Taiba Hospital suspended',
  },
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: list tabs switch with the URL`, async ({ page }) => {
    await page.goto(`${locale}/providers/?tab=active`, { waitUntil: 'networkidle' })
    for (const [i, key] of ['new', 'waiting', 'active', 'suspended'].entries()) {
      await tabsRow(page).getByRole('tab', { name: new RegExp(c.tabs[i]) }).click()
      await expect(page).toHaveURL(new RegExp(`tab=${key}`))
    }
    await expect(page.locator('[data-slot="providers-empty"][data-tab="suspended"]')).toBeVisible()
  })

  test(`${locale}: show more adds rows, search with no match shows No results`, async ({ page }) => {
    await page.goto(`${locale}/providers/?tab=active`, { waitUntil: 'networkidle' })
    const more = page.getByRole('button', { name: c.showMore }).filter({ visible: true }).first()
    const rows = page.locator('[data-slot="providers-list"] a[href*="/providers/PR-"]:visible')
    const before = await rows.count()
    await more.click()
    await expect.poll(() => rows.count()).toBeGreaterThan(before)

    await page.getByPlaceholder(c.search).filter({ visible: true }).first().fill('zzzz-nothing')
    await expect(page.locator('[data-slot="providers-no-results"]')).toBeVisible()
    await expect(page.getByText(c.noResults)).toBeVisible()
    await page.locator('[data-slot="providers-no-results"]').getByRole('button', { name: c.clear }).filter({ visible: true }).first().click()
    await expect(page.locator('[data-slot="providers-no-results"]')).toHaveCount(0)
  })

  test(`${locale}: open Taiba from the list`, async ({ page }) => {
    await page.goto(`${locale}/providers/?tab=active`, { waitUntil: 'networkidle' })
    await page.locator('[data-slot="providers-list"] a[href*="/providers/PR-0009"]:visible').first().click()
    await expect(page).toHaveURL(/\/providers\/PR-0009/)
    await expect(page.locator('[data-slot="provider-profile"]')).toHaveAttribute('data-provider', 'PR-0009')
    await expect(page.locator('[data-slot="breadcrumb-page"]').last()).toContainText(c.taiba)
  })

  test(`${locale}: edit commission as super → audit entry + scheduled 9% in the history`, async ({ page }) => {
    await page.goto(`${locale}/providers/PR-0009/?tab=contract`, { waitUntil: 'networkidle' })
    await editCommission(page).click()
    await page.getByRole('button', { name: c.review }).click()
    await page.getByRole('button', { name: c.confirm }).click()
    await expect(toast(page, c.savedToast)).toBeVisible()

    const history = page.locator('[data-slot="commission-history"]')
    const row = history.locator('tr').filter({ hasText: c.scheduled })
    await expect(row).toHaveCount(1)
    await expect(row).toContainText('9%')
    await expect(page.locator('[data-slot="current-commission"]')).toContainText('10%')

    const stored = await page.evaluate(() => localStorage.getItem('nabdi-admin:v1'))
    const state = JSON.parse(stored)
    const audit = (state.data?.audit ?? []).find((a) => a.id === 'AU-20917')
    expect(audit?.area).toBe('commissions')
    expect((state.data?.alerts ?? []).some((a) => a.id === 'AL-113' && a.href === '/settings/audit/AU-20917')).toBe(true)
  })

  test(`${locale}: ?as=support sees Edit commission disabled with the role tooltip`, async ({ page }) => {
    await page.goto(`${locale}/providers/PR-0009/?tab=contract&as=support`, { waitUntil: 'networkidle' })
    await expect(editCommission(page)).toHaveAttribute('aria-disabled', 'true')
    await expect(editCommission(page)).toHaveAttribute('data-disabled-reason', c.deny)
  })

  test(`${locale}: suspend Taiba → it moves to the Suspended tab`, async ({ page }) => {
    test.skip(!desktop(), 'Suspend sits on the tabs row at 1440; below 1024 it folds into ⋯ (covered by the unit test)')
    await page.goto(`${locale}/providers/PR-0009/`, { waitUntil: 'networkidle' })
    await page.locator('[data-tour="page-secondary"]:visible').first().click()
    const dialog = page.getByTestId('suspend-provider-dialog')
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: c.suspend }).click()
    await expect(toast(page, c.suspendedToast)).toBeVisible()

    await page.goto(`${locale}/providers/?tab=suspended`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="providers-list"] a[href*="/providers/PR-0009"]:visible').first()).toBeVisible()
  })
}

test('en: Edit commission follows the chosen item (Home care 12%) and refuses 150%', async ({ page }) => {
  await page.goto('en/providers/PR-0009/?tab=contract', { waitUntil: 'networkidle' })
  await editCommission(page).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('combobox', { name: 'Item' }).click()
  await page.getByRole('option', { name: 'Home care' }).click()
  await expect(dialog.getByLabel('Current commission')).toHaveValue('12')
  await expect(dialog.locator('[data-slot="alert"]').filter({ hasText: 'Home care' })).toBeVisible()
  const next = dialog.getByLabel('New commission')
  await next.fill('150')
  await dialog.getByRole('button', { name: 'Review change' }).click()
  await expect(next).toHaveAttribute('aria-invalid', 'true')
  await next.fill('11')
  await dialog.getByRole('button', { name: 'Review change' }).click()
  await expect(page.getByRole('alertdialog')).toContainText('11%')
})
