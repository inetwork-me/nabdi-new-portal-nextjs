// Provider requests (brief §6d; WAVE2_MAP §4 PR-0142, §5 PR-0143): the 6-of-6 contract gate, document verify / return,
// contract → sign & stamp → activate (Activated tab + sidebar badge 3), role view read-only. AR and EN.
// Runs against the static build (serve:pages on 3601, playwright.config.mjs).
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const primary = (page) => page.locator('[data-tour="page-primary"]:visible').first()
const docRow = (page, name) => page.locator('[data-slot="request-documents"] [data-slot="document-row"]').filter({ hasText: name })
const navBadge = (page) => page.locator('[data-shell-nav] [data-module="providers"]:visible').first()

const COPY = {
  ar: {
    issue: 'أصدر العقد',
    docsGate: 'لازم تكتمل المستندات أول',
    cr: 'السجل التجاري',
    view: 'شوف',
    returnWithNote: 'ارجعه بملاحظة',
    returnIt: 'ارجعه',
    returnedToast: 'رجّعنا السجل التجاري بملاحظة',
    verified: 'مطابق',
    verifiedToast: 'علّمنا السجل التجاري مطابق',
    send: 'أرسل العقد',
    sentToast: 'أرسلنا العقد لمنصور الغامدي',
    contractNo: 'NB-CT-1448-0412',
    approve: 'اعتمد التوقيع والختم',
    approveConfirm: 'اعتمد',
    approvedToast: 'اعتمدنا التوقيع والختم',
    activate: 'فعّل المزود',
    firstSettlement: 'الأحد 18 رجب 1448',
    activatedToast: 'فعّلنا صيدلية دار الدواء',
    name: 'صيدلية دار الدواء',
    roleGate: 'التشغيل والمشرف العام بس يصدرون العقود',
  },
  en: {
    issue: 'Issue contract',
    docsGate: 'All six documents need to be verified first',
    cr: 'Commercial registration',
    view: 'View',
    returnWithNote: 'Return with a note',
    returnIt: 'Return it',
    returnedToast: 'Commercial registration returned with a note',
    verified: 'Verified',
    verifiedToast: 'Commercial registration marked verified',
    send: 'Send contract',
    sentToast: 'Contract sent to Mansour Al-Ghamdi',
    contractNo: 'NB-CT-1448-0412',
    approve: 'Approve signature & stamp',
    approveConfirm: 'Approve',
    approvedToast: 'Signature & stamp approved',
    activate: 'Activate provider',
    firstSettlement: 'Sunday 18 Rajab 1448',
    activatedToast: 'Dar Al-Dawa Pharmacy activated',
    name: 'Dar Al-Dawa Pharmacy',
    roleGate: 'Only operations and the super admin can issue contracts',
  },
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: PR-0142 shows «Issue contract» disabled with the documents reason`, async ({ page }) => {
    await page.goto(`${locale}/providers/requests/PR-0142/`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="provider-request"]')).toHaveAttribute('data-phase', 'docs')
    await expect(primary(page)).toHaveAttribute('aria-disabled', 'true')
    await expect(primary(page)).toHaveAttribute('data-disabled-reason', c.docsGate)
    await expect(page.locator('[data-slot="request-documents"]')).toContainText(locale === 'ar' ? '4 من 6' : '4 of 6')
  })

  test(`${locale}: return a document with a note, then verify it again`, async ({ page }) => {
    await page.goto(`${locale}/providers/requests/PR-0142/`, { waitUntil: 'networkidle' })
    await docRow(page, c.cr).getByRole('button', { name: c.view }).click()
    const viewer = page.locator('[data-slot="request-document-dialog"]')
    await expect(viewer).toBeVisible()
    await viewer.getByRole('button', { name: c.returnWithNote }).click()
    const ret = page.locator('[data-slot="request-return-dialog"]')
    await ret.locator('textarea').fill(locale === 'ar' ? 'الصورة مو واضحة' : 'The scan is blurry')
    await ret.getByRole('button', { name: c.returnIt, exact: true }).click()
    await expect(toast(page, c.returnedToast)).toBeVisible()
    await expect(docRow(page, c.cr)).toHaveAttribute('data-status', 'returned')
    await expect(page.locator('[data-slot="request-documents"]')).toContainText(locale === 'ar' ? '3 من 6' : '3 of 6')

    await docRow(page, c.cr).getByRole('button', { name: c.view }).click()
    await viewer.getByRole('button', { name: c.verified, exact: true }).click()
    await expect(toast(page, c.verifiedToast)).toBeVisible()
    await expect(docRow(page, c.cr)).toHaveAttribute('data-status', 'verified')
  })

  test(`${locale}: PR-0143 issue contract → approve signature & stamp → activate`, async ({ page }) => {
    await page.goto(`${locale}/providers/requests/PR-0143/`, { waitUntil: 'networkidle' })
    const desktop = test.info().project.name === 'desktop' // the 768 rail shows no count labels to read
    if (desktop) await expect(navBadge(page)).toContainText('4')
    await primary(page).click()
    const issue = page.locator('[data-slot="request-issue-dialog"]')
    await expect(issue).toBeVisible()
    await issue.getByRole('button', { name: c.send }).click()
    await expect(toast(page, c.sentToast)).toBeVisible()
    await expect(page.locator('[data-slot="request-contract"]')).toContainText(c.contractNo)
    await expect(page.locator('[data-slot="provider-request"]')).toHaveAttribute('data-phase', 'contract')
    if (desktop) await expect(navBadge(page)).toContainText('4') // still in review until activation (Figma 20:6972)

    await primary(page).click()
    await page.locator('[data-slot="request-approve-alert"]').getByRole('button', { name: c.approveConfirm, exact: true }).click()
    await expect(toast(page, c.approvedToast)).toBeVisible()
    await expect(page.locator('[data-slot="request-signature"]')).toBeVisible()

    await primary(page).click()
    const alert = page.locator('[data-slot="request-activate-alert"]')
    await expect(alert).toContainText(c.firstSettlement)
    await alert.getByRole('button', { name: c.activate }).click()
    await expect(toast(page, c.activatedToast)).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`/${locale}/providers/?\\?tab=active`))
    await expect(page.getByText(c.name).filter({ visible: true }).first()).toBeVisible()
    if (desktop) await expect(navBadge(page)).toContainText('3')
  })

  test(`${locale}: ?as=support sees the request actions disabled with the role tooltip`, async ({ page }) => {
    await page.goto(`${locale}/providers/requests/PR-0143/?as=support`, { waitUntil: 'networkidle' })
    await expect(primary(page)).toHaveAttribute('aria-disabled', 'true')
    await expect(primary(page)).toHaveAttribute('data-disabled-reason', new RegExp(c.roleGate))
    // Reject sits on the row at 1440; below 1024 it folds into the ⋯ menu.
    if (test.info().project.name === 'desktop') {
      await expect(page.locator('[data-tour="page-export"]:visible').first()).toHaveAttribute('aria-disabled', 'true')
    }
  })
}
