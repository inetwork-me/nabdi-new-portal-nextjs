// Users list + profile (brief §6b, §6c, §6g; WAVE3_MAP §1, §2, §6.1, §7, §8): list tabs AR/EN, no results, open Noura,
// adjust points +300 → 1,540 «تساوي 77 ر.س», block + unblock Khalid, ?as=auditor sees every action disabled with the
// role tooltip. Runs against the static build (serve:pages on 3601, playwright.config.mjs). Below 1024 the list renders
// cards next to a hidden table, so row links use :visible.
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const tabsRow = (page) => page.getByRole('tablist').first()
const adjust = (page) => page.locator('[data-tour="user-adjust-points"]:visible').first()
const desktop = () => test.info().project.name === 'desktop'

const COPY = {
  ar: {
    tabs: ['الكل', 'نشطون', 'محظورون'],
    search: 'دوّر بالاسم أو الجوال أو رقم المستخدم',
    noResults: 'ما لقينا مستخدم بهالبحث',
    clear: 'امسح البحث',
    blockedInfo: 'الحظر يوقف الحجز والطلبات بس',
    noura: 'نورة العتيبي',
    review: 'راجع التعديل',
    confirm: 'أكّد التعديل',
    pointsToast: 'أضفنا 300 نقطة لنورة العتيبي',
    worth: 'تساوي 77 ر.س',
    block: 'احظر المستخدم',
    blockedToast: 'حظرنا خالد المطيري',
    blockedToastBody: 'ألغينا حجزيه ورجّعنا المبلغ',
    unblock: 'ارفع الحظر',
    unblockedToast: 'رفعنا الحظر عن خالد المطيري',
    // ?as=auditor: the auditor's role tooltip on every action (WAVE10 §3.3e).
    denyPoints: 'الدعم والمشرف العام بس يعدّلون النقاط',
    denyMessage: 'الدعم والمشرف العام بس يراسلون المستخدمين',
    denyBlock: 'الدعم والمشرف العام بس يحظرون المستخدمين',
  },
  en: {
    tabs: ['All', 'Active', 'Blocked'],
    search: 'Search by name, mobile or user no.',
    noResults: 'No user matches this search',
    clear: 'Clear search',
    blockedInfo: 'Blocking stops bookings and orders only',
    noura: 'Noura Al-Otaibi',
    review: 'Review change',
    confirm: 'Confirm change',
    pointsToast: '300 points added for Noura Al-Otaibi',
    worth: 'Worth SAR 77',
    block: 'Block user',
    blockedToast: 'Khalid Al-Mutairi blocked',
    blockedToastBody: 'We cancelled their 2 bookings and refunded them',
    unblock: 'Lift block',
    unblockedToast: 'Block lifted for Khalid Al-Mutairi',
    denyPoints: 'Only support and the super admin can adjust points',
    denyMessage: 'Only support and the super admin can message users',
    denyBlock: 'Only support and the super admin can block users',
  },
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: list tabs switch with the URL; Blocked shows the info alert`, async ({ page }) => {
    await page.goto(`${locale}/users/?tab=all`, { waitUntil: 'networkidle' })
    for (const [i, key] of ['all', 'active', 'blocked'].entries()) {
      await tabsRow(page).getByRole('tab', { name: new RegExp(`^${c.tabs[i]}$`) }).click()
      await expect(page).toHaveURL(new RegExp(`tab=${key}`))
    }
    await expect(page.locator('[data-slot="users-blocked-info"]')).toContainText(c.blockedInfo)
    await expect(page.locator('[data-slot="users-list"] a[href*="/users/U-18742"]:visible').first()).toBeVisible()
    await expect(page.locator('[data-slot="users-list"] a[href*="/users/U-20417"]:visible')).toHaveCount(0)
  })

  test(`${locale}: search with no match shows No results without stat cards`, async ({ page }) => {
    await page.goto(`${locale}/users/?tab=all`, { waitUntil: 'networkidle' })
    await page.getByPlaceholder(c.search).filter({ visible: true }).first().fill('zzzz-nothing')
    const empty = page.locator('[data-slot="users-no-results"]')
    await expect(empty).toBeVisible()
    await expect(empty).toContainText(c.noResults)
    await expect(page.locator('[data-slot="stat-card"]')).toHaveCount(0)
    await empty.getByRole('button', { name: c.clear }).filter({ visible: true }).first().click()
    await expect(empty).toHaveCount(0)
    await expect(page.locator('[data-slot="users-list"] a[href*="/users/U-20417"]:visible').first()).toBeVisible()
  })

  test(`${locale}: open Noura from the list`, async ({ page }) => {
    await page.goto(`${locale}/users/?tab=all`, { waitUntil: 'networkidle' })
    await page.locator('[data-slot="users-list"] a[href*="/users/U-20417"]:visible').first().click()
    await expect(page).toHaveURL(/\/users\/U-20417/)
    await expect(page.locator('[data-slot="user-profile"]')).toHaveAttribute('data-user', 'U-20417')
    await expect(page.locator('[data-slot="breadcrumb-page"]').last()).toContainText(c.noura)
    await expect(page.locator('[data-stat="points"]')).toContainText('1,240')
  })

  test(`${locale}: adjust points +300 → 1,540 and its value`, async ({ page }) => {
    await page.goto(`${locale}/users/U-20417/?tab=points`, { waitUntil: 'networkidle' })
    await adjust(page).click()
    const dialog = page.getByTestId('adjust-points-dialog')
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: c.review }).click()
    const confirm = page.getByTestId('confirm-points-dialog')
    await expect(confirm).toContainText('1,540')
    await confirm.getByRole('button', { name: c.confirm }).click()
    await expect(toast(page, c.pointsToast)).toBeVisible()

    const stat = page.locator('[data-stat="points"]')
    await expect(stat).toContainText('1,540')
    await expect(stat).toContainText(c.worth)
    await expect(page.locator('[data-slot="user-points"]')).toContainText('+300')

    const state = JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))
    const noura = state.data.users.find((u) => u.id === 'U-20417')
    expect(noura.points).toBe(1540)
    expect((state.data.audit ?? []).some((a) => a.area === 'users' && a.target?.id === 'U-20417' && a.points?.after === 1540)).toBe(true)
  })

  test(`${locale}: block Khalid, then lift the block`, async ({ page }) => {
    test.skip(!desktop(), 'Block sits on the tabs row at 1440; below 1024 it folds into ⋯ (covered by the unit test)')
    await page.goto(`${locale}/users/U-17320/`, { waitUntil: 'networkidle' })
    const profile = page.locator('[data-slot="user-profile"]')
    await page.locator('[data-tour="page-secondary"]:visible').first().click()
    const dialog = page.getByTestId('block-user-dialog')
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: c.block }).click()
    await expect(toast(page, c.blockedToast)).toBeVisible()
    await expect(toast(page, c.blockedToastBody)).toBeVisible()
    await expect(profile).toHaveAttribute('data-status', 'blocked')

    await expect(page.locator('[data-tour="page-secondary"]:visible').first()).toContainText(c.unblock)
    await page.locator('[data-tour="page-secondary"]:visible').first().click()
    const alert = page.getByTestId('unblock-user-dialog')
    await expect(alert).toBeVisible()
    await alert.getByRole('button', { name: c.unblock }).click()
    await expect(toast(page, c.unblockedToast)).toBeVisible()
    await expect(profile).toHaveAttribute('data-status', 'active')
  })

  test(`${locale}: ?as=auditor sees the user actions disabled with the role tooltip`, async ({ page }) => {
    await page.goto(`${locale}/users/U-20417/?tab=points&as=auditor`, { waitUntil: 'networkidle' })
    await expect(adjust(page)).toHaveAttribute('aria-disabled', 'true')
    await expect(adjust(page)).toHaveAttribute('data-disabled-reason', c.denyPoints)
    await expect(page.locator('[data-tour="page-primary"]:visible').first()).toHaveAttribute('data-disabled-reason', c.denyMessage)
    if (desktop()) await expect(page.locator('[data-tour="page-secondary"]:visible').first()).toHaveAttribute('data-disabled-reason', c.denyBlock)
  })
}

test('en: Message user refuses an app-only send', async ({ page }) => {
  test.skip(!desktop(), 'dialog layout checked at 1440')
  await page.goto('en/users/U-20417/', { waitUntil: 'networkidle' })
  await page.locator('[data-tour="page-primary"]:visible').first().click()
  const dialog = page.getByTestId('message-user-dialog')
  await expect(dialog.getByLabel('Subject')).toHaveValue('About your dental appointment complaint')
  await dialog.getByRole('button', { name: 'Send message' }).click()
  await expect(toast(page, 'Message sent to Noura Al-Otaibi')).toBeVisible()
  await expect(toast(page, 'By SMS, WhatsApp and the app')).toBeVisible()
})
