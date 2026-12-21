// Charity requests (brief §6d; WAVE3_MAP §4 CHR-0031, §9.2 approve, §9.3 reject, §6.2 empty New requests): steps + 4
// documents, the read-only document view, approve → Approved tab (sidebar badge 1 → 0), reject → the New requests empty
// state, role view read-only. AR and EN. Runs against the static build (serve:pages on 3601, playwright.config.mjs).
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const primary = (page) => page.locator('[data-tour="page-primary"]:visible').first()
const request = (page) => page.locator('[data-slot="charity-request"]')
const docRows = (page) => page.locator('[data-slot="request-documents"] [data-slot="document-row"]')
const navBadge = (page) => page.locator('[data-shell-nav] [data-module="charities"]:visible').first()
const desktop = () => test.info().project.name === 'desktop'

const COPY = {
  ar: {
    steps: ['الطلب', 'المستندات', 'الاعتماد'],
    alert: 'المستندات الأربع مطابقة. راجع إعدادات الجمعية تحت واعتمدها.',
    docsTitle: 'المستندات · 4 من 4',
    licence: 'ترخيص المركز الوطني لتنمية القطاع غير الربحي',
    view: 'شوف',
    close: 'سكّر',
    licenceNo: '1447-NCNP-2218',
    approve: 'اعتمد الجمعية',
    approveTitle: 'تعتمد جمعية بلسم الصحية الخيرية؟',
    approvedToast: 'اعتمدنا جمعية بلسم الصحية الخيرية',
    name: 'جمعية بلسم الصحية الخيرية',
    reject: 'ارفض الطلب',
    reason: 'ترخيص المركز الوطني منتهي',
    rejectTitle: 'ترفض طلب جمعية بلسم؟',
    rejectedToast: 'رفضنا طلب جمعية بلسم',
    empty: 'ما فيه طلبات جديدة',
    roleGate: 'التشغيل والمشرف العام بس يراجعون طلبات الجمعيات',
  },
  en: {
    steps: ['Request', 'Documents', 'Approval'],
    alert: 'All four documents are verified. Check the charity settings below, then approve.',
    docsTitle: 'Documents · 4 of 4',
    licence: 'NCNP licence',
    view: 'View',
    close: 'Close',
    licenceNo: '1447-NCNP-2218',
    approve: 'Approve charity',
    approveTitle: 'Approve Balsam Health Charity?',
    approvedToast: 'Balsam Health Charity approved',
    name: 'Balsam Health Charity',
    reject: 'Reject request',
    reason: 'NCNP licence expired',
    rejectTitle: 'Reject Balsam’s request?',
    rejectedToast: 'Balsam’s request rejected',
    empty: 'No new requests',
    roleGate: 'Only operations and the super admin can review charity requests',
  },
}

/** Reject sits on the row at 1440 (tab end); below 1024 it folds into the ⋯ menu. */
async function openReject(page, c) {
  if (desktop()) return page.locator('[data-tour="page-export"]:visible').first().click()
  await page.locator('[data-tour="page-more"]:visible').first().click()
  await page.getByRole('menuitem', { name: c.reject }).click()
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: CHR-0031 shows the 3 steps, the success alert and 4 verified documents`, async ({ page }) => {
    await page.goto(`${locale}/charities/requests/CHR-0031/`, { waitUntil: 'networkidle' })
    await expect(request(page)).toHaveAttribute('data-phase', 'ready')
    const stepper = page.locator('[data-slot="request-stepper"]')
    // Below md only the current Arabic label shows (sr-only for the rest), so read the text, not the visibility.
    for (const s of c.steps) await expect(stepper).toContainText(s)
    await expect(page.locator('[data-slot="request-alert"]')).toContainText(c.alert)
    await expect(page.locator('[data-slot="request-charity"]')).toContainText(c.licenceNo)
    await expect(page.locator('[data-slot="request-documents"]')).toContainText(c.docsTitle)
    await expect(docRows(page)).toHaveCount(4)
    for (let i = 0; i < 4; i++) await expect(docRows(page).nth(i)).toHaveAttribute('data-status', 'verified')
    await expect(page.locator('[data-slot="request-settings"]')).toHaveAttribute('data-mode', 'edit')

    // «شوف» opens the read-only document view (no verify / return for charity documents).
    await docRows(page).filter({ hasText: c.licence }).getByRole('button', { name: c.view }).click()
    const viewer = page.locator('[data-slot="request-document-dialog"]')
    await expect(viewer).toBeVisible()
    await expect(viewer).toContainText(c.licenceNo)
    await viewer.locator('[data-slot="dialog-close"]').filter({ hasText: c.close }).click() // the footer button, not the corner ×
    await expect(viewer).toBeHidden()
  })

  test(`${locale}: approve → toast → Approved tab shows Balsam, the Charities badge clears`, async ({ page }) => {
    await page.goto(`${locale}/charities/requests/CHR-0031/`, { waitUntil: 'networkidle' })
    if (desktop()) await expect(navBadge(page)).toContainText('1')
    await primary(page).click()
    const alert = page.locator('[data-slot="request-approve-alert"]')
    await expect(alert).toContainText(c.approveTitle)
    await alert.getByRole('button', { name: c.approve, exact: true }).click()
    await expect(toast(page, c.approvedToast)).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`/${locale}/charities/?\\?tab=approved`))
    await expect(page.getByText(c.name).filter({ visible: true }).first()).toBeVisible()
    if (desktop()) await expect(navBadge(page)).not.toContainText('1')

    // The request page doesn't dead-end: approved state + «افتح صفحة الجمعية».
    await page.goto(`${locale}/charities/requests/CHR-0031/`, { waitUntil: 'networkidle' })
    await expect(request(page)).toHaveAttribute('data-phase', 'approved')
    await expect(page.locator('[data-slot="request-settings"]')).toHaveAttribute('data-mode', 'readonly')
  })

  test(`${locale}: reject with a reason → toast → New requests is the empty state`, async ({ page }) => {
    await page.goto(`${locale}/charities/requests/CHR-0031/`, { waitUntil: 'networkidle' })
    await openReject(page, c)
    const dialog = page.locator('[data-slot="request-reject-dialog"]')
    await expect(dialog).toContainText(c.rejectTitle)
    // Submitting without a reason keeps the dialog open.
    await dialog.getByRole('button', { name: c.reject, exact: true }).click()
    await expect(dialog).toBeVisible()
    await dialog.getByRole('combobox').click()
    await page.getByRole('option', { name: c.reason }).click()
    await expect(dialog.locator('textarea')).not.toHaveValue('') // the drawn note follows the drawn reason
    await dialog.getByRole('button', { name: c.reject, exact: true }).click()
    await expect(toast(page, c.rejectedToast)).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`/${locale}/charities/?\\?tab=new`))
    await expect(page.getByText(c.empty).filter({ visible: true }).first()).toBeVisible()
  })

  test(`${locale}: ?as=support sees approve and reject disabled with the role tooltip`, async ({ page }) => {
    await page.goto(`${locale}/charities/requests/CHR-0031/?as=support`, { waitUntil: 'networkidle' })
    await expect(primary(page)).toHaveAttribute('aria-disabled', 'true')
    await expect(primary(page)).toHaveAttribute('data-disabled-reason', new RegExp(c.roleGate))
    if (desktop()) {
      await expect(page.locator('[data-tour="page-export"]:visible').first()).toHaveAttribute('aria-disabled', 'true')
      // Support may message charities (charity.message): the secondary stays live.
      await expect(page.locator('[data-tour="page-secondary"]:visible').first()).not.toHaveAttribute('aria-disabled', 'true')
    }
    await expect(page.locator('[data-slot="request-settings"] [data-setting="commission"] [data-slot="switch"]')).toBeDisabled()
  })
}

test('an unknown request id shows Not found', async ({ page }) => {
  await page.goto('en/charities/requests/CHR-9999/')
  await expect(page).toHaveURL(/\/en\/charities\/requests\/CHR-9999\/?$/)
  await expect(page.locator('[data-slot="charity-request"][data-state="not-found"]')).toBeVisible()
})
