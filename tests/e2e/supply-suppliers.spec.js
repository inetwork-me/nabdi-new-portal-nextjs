// Supply suppliers + facilities (brief §6 Wave 6; WAVE6_MAP §9 supplier request / profile, §10 facility profile):
// SP-0318 verify the warehouse licence → approve → the supplier page; return and reject toasts; SP-0274 score 4.8 +
// suspend / reactivate; FC-0112 block / unblock buying; invite a supplier; the auditor acts on nothing. AR and EN.
// Runs against the static build (serve:pages on 3601, playwright.config.mjs). At 768 the page top folds the export and
// secondary actions into the round ⋯ menu, so those go through `pageAction`.
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const slot = (page, name) => page.locator(`[data-tour="page-${name}"]:visible`).first()
const request = (page) => page.locator('[data-slot="supplier-request"]')
const docRows = (page) => page.locator('[data-slot="supplier-documents"] [data-slot="document-row"]')
const dialog = (page, id) => page.locator(`[data-testid="${id}"]`)
const desktop = () => test.info().project.name === 'desktop'

const COPY = {
  ar: {
    docs23: 'المستندات · 2 من 3',
    docs33: 'المستندات · 3 من 3',
    licenceFirst: 'تأكّد من رخصة المستودع أول',
    verify: 'تأكّدت منه',
    verifiedToast: 'تأكّدنا من رخصة المستودع',
    ready: 'المستندات الثلاثة تمام. تقدر تعتمد المزوّد الحين.',
    approveTitle: 'تعتمد مؤسسة سنا للمستلزمات الطبية؟',
    approveConfirm: 'اعتمده',
    approvedToast: 'اعتمدنا مؤسسة سنا',
    name: 'مؤسسة سنا للمستلزمات الطبية',
    short: 'مؤسسة سنا',
    returnAction: 'رجّعه للتعديل',
    returnSubmit: 'رجّعه',
    returnedToast: 'رجّعنا الطلب للمزوّد',
    reject: 'ارفض',
    rejectTitle: 'ترفض طلب مؤسسة سنا؟',
    rejectReason: 'المستندات ما تطابق بيانات المنشأة',
    rejectedToast: 'رفضنا الطلب',
    remind: 'ذكّره',
    suspend: 'أوقف المزوّد',
    suspendTitle: 'توقف الخليج للمستلزمات؟',
    suspendConfirm: 'أوقفه',
    suspendedToast: 'أوقفنا الخليج للمستلزمات',
    unsuspend: 'رجّع المزوّد',
    unsuspendConfirm: 'رجّعه',
    unsuspendedToast: 'رجّعنا الخليج للمستلزمات',
    block: 'أوقف الشراء',
    blockTitle: 'توقف الشراء لصيدليات الريحان؟',
    blockedToast: 'أوقفنا الشراء لصيدليات الريحان',
    unblock: 'رجّع الشراء',
    unblockedToast: 'رجّعنا الشراء لصيدليات الريحان',
    inviteName: 'شركة الإمداد الأولى للتوريد',
    inviteEmail: 'procurement@alimdad-supply.sa',
    inviteSend: 'أرسل الدعوة',
    inviteNameError: 'اكتب اسم المنشأة',
    invitedToast: 'أرسلنا الدعوة',
    reviewGate: 'إدارة التوريد والمشرف العام بس يعتمدون',
    suspendGate: 'إدارة التوريد والمشرف العام بس يوقفون المزوّدين',
    blockGate: 'إدارة التوريد والمشرف العام بس يوقفون الشراء',
    messageGate: 'إدارة التوريد والمشرف العام بس يراسلون',
    inviteGate: 'إدارة التوريد والمشرف العام بس يدعون مزوّدين',
  },
  en: {
    docs23: 'Documents · 2 of 3',
    docs33: 'Documents · 3 of 3',
    licenceFirst: 'Check the warehouse licence first',
    verify: 'Mark verified',
    verifiedToast: 'Warehouse licence verified',
    ready: 'All 3 documents check out. You can approve the supplier now.',
    approveTitle: 'Approve Sana Medical Supplies?',
    approveConfirm: 'Approve',
    approvedToast: 'Sana Supplies approved',
    name: 'Sana Medical Supplies',
    short: 'Sana Supplies',
    returnAction: 'Return for changes',
    returnSubmit: 'Return it',
    returnedToast: 'Request returned',
    reject: 'Reject',
    rejectTitle: 'Reject Sana Medical Supplies?',
    rejectReason: 'Documents don’t match the business details',
    rejectedToast: 'Request rejected',
    remind: 'Remind them',
    suspend: 'Suspend supplier',
    suspendTitle: 'Suspend Gulf Supplies?',
    suspendConfirm: 'Suspend',
    suspendedToast: 'Gulf Supplies suspended',
    unsuspend: 'Reactivate supplier',
    unsuspendConfirm: 'Reactivate',
    unsuspendedToast: 'Gulf Supplies reactivated',
    block: 'Block buying',
    blockTitle: 'Block buying for Al Rayhan Pharmacies?',
    blockedToast: 'Buying blocked for Al Rayhan',
    unblock: 'Unblock buying',
    unblockedToast: 'Buying unblocked for Al Rayhan',
    inviteName: 'Al Imdad Al Oula Supply Co.',
    inviteEmail: 'procurement@alimdad-supply.sa',
    inviteSend: 'Send invite',
    inviteNameError: 'Enter the business name',
    invitedToast: 'Invite sent',
    reviewGate: 'Only Supply admins and super admins approve',
    suspendGate: 'Only Supply admins and super admins suspend',
    blockGate: 'Only Supply admins and super admins block',
    messageGate: 'Only Supply admins and super admins message',
    inviteGate: 'Only Supply admins and super admins invite',
  },
}

/**
 * Export / secondary sit on the row at 1440; below 1024 they fold into the ⋯ menu when the page has a primary (the
 * request). Pages without a primary (supplier / facility profile) keep their buttons as they are at every width.
 */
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

/** The menu item (folded) or the row button for an action, to read its disabled state. */
async function foldedAction(page, name, label) {
  if (!(await folds(page, name))) return slot(page, name)
  await slot(page, 'more').click()
  return page.getByRole('menuitem', { name: label })
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: SP-0318 at 2 of 3 → verify the licence → ready → approve → the supplier page`, async ({ page }) => {
    await page.goto(`${locale}/supply/suppliers/requests/SP-0318/`, { waitUntil: 'networkidle' })
    await expect(request(page)).toHaveAttribute('data-phase', 'docs')
    await expect(page.locator('[data-slot="supplier-documents"]')).toContainText(c.docs23)
    await expect(docRows(page)).toHaveCount(3)
    await expect(docRows(page).nth(2)).toHaveAttribute('data-status', 'pending')
    // Approve waits for the last document: disabled with the reason.
    await expect(slot(page, 'primary')).toHaveAttribute('aria-disabled', 'true')
    await expect(slot(page, 'primary')).toHaveAttribute('data-disabled-reason', c.licenceFirst)

    await docRows(page).nth(2).getByRole('button', { name: c.verify }).click()
    await expect(toast(page, c.verifiedToast)).toBeVisible()
    await expect(request(page)).toHaveAttribute('data-phase', 'ready')
    await expect(page.locator('[data-slot="supplier-documents"]')).toContainText(c.docs33)
    await expect(page.locator('[data-slot="supplier-request-alert"]')).toContainText(c.ready)
    for (let i = 0; i < 3; i++) await expect(docRows(page).nth(i)).toHaveAttribute('data-status', 'confirmed')

    await expect(slot(page, 'primary')).not.toHaveAttribute('aria-disabled', 'true')
    await slot(page, 'primary').click()
    const alert = dialog(page, 'supplier-approve-alert')
    await expect(alert).toContainText(c.approveTitle)
    await alert.getByRole('button', { name: c.approveConfirm, exact: true }).click()
    await expect(toast(page, c.approvedToast)).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`/${locale}/supply/suppliers/SP-0318/?$`))
    await expect(page.locator('[data-slot="supplier-profile"]')).toHaveAttribute('data-stage', 'approved')
    // No record header on the profile: the supplier's short name is the last crumb.
    await expect(page.locator('[data-slot="breadcrumb-page"]:visible').last()).toHaveText(c.short)
  })

  test(`${locale}: SP-0318 return for changes → toast → the request shows returned`, async ({ page }) => {
    await page.goto(`${locale}/supply/suppliers/requests/SP-0318/`, { waitUntil: 'networkidle' })
    await pageAction(page, 'secondary', c.returnAction)
    const d = dialog(page, 'supplier-return-dialog')
    await expect(d).toBeVisible()
    await expect(d.locator('textarea')).not.toHaveValue('') // the drawn note for the uploaded licence
    await d.getByRole('button', { name: c.returnSubmit, exact: true }).click()
    await expect(toast(page, c.returnedToast)).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`/${locale}/supply/suppliers/?$`))

    await page.goto(`${locale}/supply/suppliers/requests/SP-0318/`, { waitUntil: 'networkidle' })
    await expect(request(page)).toHaveAttribute('data-phase', 'returned')
    await expect(docRows(page).nth(2)).toHaveAttribute('data-status', 'returned')
    // Returned: Approve waits for the supplier, the secondary becomes «ذكّره».
    await expect(slot(page, 'primary')).toHaveAttribute('aria-disabled', 'true')
    if (desktop()) await expect(slot(page, 'secondary')).toContainText(c.remind)
  })

  test(`${locale}: SP-0318 reject needs a reason → toast → the request shows rejected`, async ({ page }) => {
    await page.goto(`${locale}/supply/suppliers/requests/SP-0318/`, { waitUntil: 'networkidle' })
    await pageAction(page, 'export', c.reject)
    const d = dialog(page, 'supplier-reject-dialog')
    await expect(d).toContainText(c.rejectTitle)
    // No reason yet: the dialog stays open.
    await d.getByRole('button', { name: c.reject, exact: true }).click()
    await expect(d).toBeVisible()
    await d.getByRole('combobox').click()
    await page.getByRole('option', { name: c.rejectReason }).click()
    await d.getByRole('button', { name: c.reject, exact: true }).click()
    await expect(toast(page, c.rejectedToast)).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`/${locale}/supply/suppliers/?$`))

    await page.goto(`${locale}/supply/suppliers/requests/SP-0318/`, { waitUntil: 'networkidle' })
    await expect(request(page)).toHaveAttribute('data-phase', 'rejected')
    await expect(page.locator('[data-slot="supplier-request-alert"]')).toContainText(c.rejectReason)
  })

  test(`${locale}: SP-0315 uses the same layout, missing the licence`, async ({ page }) => {
    await page.goto(`${locale}/supply/suppliers/requests/SP-0315/`, { waitUntil: 'networkidle' })
    await expect(request(page)).toHaveAttribute('data-phase', 'docs')
    await expect(page.locator('[data-slot="supplier-documents"]')).toContainText(c.docs23)
    await expect(docRows(page).nth(2)).toHaveAttribute('data-status', 'missing')
    await expect(slot(page, 'primary')).toHaveAttribute('aria-disabled', 'true')
  })

  test(`${locale}: SP-0274 shows score 4.8, suspend → toast + alert, reactivate → toast`, async ({ page }) => {
    await page.goto(`${locale}/supply/suppliers/SP-0274/`, { waitUntil: 'networkidle' })
    const profile = page.locator('[data-slot="supplier-profile"]')
    await expect(profile).toHaveAttribute('data-stage', 'approved')
    await expect(profile).toContainText('4.8')
    await expect(page.locator('[data-slot="supplier-score"]')).toBeVisible()
    await expect(page.locator('[data-slot="supplier-orders"]')).toBeVisible()
    await expect(page.locator('[data-slot="supplier-week"]').first()).toBeVisible()

    await pageAction(page, 'export', c.suspend)
    const d = dialog(page, 'supplier-suspend-dialog')
    await expect(d).toContainText(c.suspendTitle)
    await d.getByRole('button', { name: c.suspendConfirm, exact: true }).click() // the drawn reason is preselected
    await expect(toast(page, c.suspendedToast)).toBeVisible()
    await expect(profile).toHaveAttribute('data-stage', 'suspended')
    await expect(page.locator('[data-slot="supplier-suspended"]')).toBeVisible()

    await pageAction(page, 'export', c.unsuspend)
    const alert = dialog(page, 'supplier-unsuspend-alert')
    await alert.getByRole('button', { name: c.unsuspendConfirm, exact: true }).click()
    await expect(toast(page, c.unsuspendedToast)).toBeVisible()
    await expect(profile).toHaveAttribute('data-stage', 'approved')
    await expect(page.locator('[data-slot="supplier-suspended"]')).toHaveCount(0)
  })

  test(`${locale}: FC-0112 block buying → toast + alert, unblock → toast`, async ({ page }) => {
    await page.goto(`${locale}/supply/facilities/FC-0112/`, { waitUntil: 'networkidle' })
    const profile = page.locator('[data-slot="facility-profile"]')
    await expect(profile).toHaveAttribute('data-blocked', 'false')
    await expect(page.locator('[data-slot="facility-orders"]')).toBeVisible()

    await pageAction(page, 'export', c.block)
    const alert = dialog(page, 'facility-block-alert')
    await expect(alert).toContainText(c.blockTitle)
    await alert.getByRole('button', { name: c.block, exact: true }).click()
    await expect(toast(page, c.blockedToast)).toBeVisible()
    await expect(profile).toHaveAttribute('data-blocked', 'true')
    await expect(page.locator('[data-slot="facility-blocked"]')).toBeVisible()

    await pageAction(page, 'export', c.unblock)
    await dialog(page, 'facility-unblock-alert').getByRole('button', { name: c.unblock, exact: true }).click()
    await expect(toast(page, c.unblockedToast)).toBeVisible()
    await expect(profile).toHaveAttribute('data-blocked', 'false')
  })

  test(`${locale}: invite a supplier from the Suppliers page (SMS + email)`, async ({ page }) => {
    await page.goto(`${locale}/supply/suppliers/`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="supply-suppliers"]')).toBeVisible()
    await slot(page, 'primary').click()
    const d = dialog(page, 'invite-supplier-dialog')
    await expect(d).toBeVisible()
    const name = d.getByRole('textbox').first()
    await expect(name).toHaveValue(c.inviteName)
    await expect(d.locator('input[type="email"]')).toHaveValue(c.inviteEmail)
    // An empty name keeps the dialog open with the error.
    await name.fill('')
    await d.getByRole('button', { name: c.inviteSend, exact: true }).click()
    await expect(d).toContainText(c.inviteNameError)
    await name.fill(c.inviteName)
    await d.getByRole('button', { name: c.inviteSend, exact: true }).click()
    await expect(toast(page, c.invitedToast)).toBeVisible()
    await expect(d).toBeHidden()
  })

  test(`${locale}: ?as=auditor acts on nothing (request, profile, facility, invite)`, async ({ page }) => {
    await page.goto(`${locale}/supply/suppliers/requests/SP-0318/?as=auditor`, { waitUntil: 'networkidle' })
    await expect(slot(page, 'primary')).toHaveAttribute('aria-disabled', 'true')
    await expect(slot(page, 'primary')).toHaveAttribute('data-disabled-reason', new RegExp(c.reviewGate))
    // Role-only actions stay visible: the RoleBlocked wrapper (role=button) carries aria-disabled + the reason.
    const verify = docRows(page).nth(2).getByRole('button', { name: c.verify })
    await expect(verify).toHaveAttribute('aria-disabled', 'true')
    await expect(verify).toHaveAttribute('data-disabled-reason', new RegExp(c.reviewGate))
    if (desktop()) await expect(slot(page, 'export')).toHaveAttribute('aria-disabled', 'true')

    await page.goto(`${locale}/supply/suppliers/SP-0274/?as=auditor`, { waitUntil: 'networkidle' })
    const suspend = await foldedAction(page, 'export', c.suspend)
    await expect(suspend).toHaveAttribute('aria-disabled', 'true')
    if (desktop()) {
      await expect(slot(page, 'export')).toHaveAttribute('data-disabled-reason', new RegExp(c.suspendGate))
      await expect(slot(page, 'secondary')).toHaveAttribute('data-disabled-reason', new RegExp(c.messageGate))
    } else await page.keyboard.press('Escape')

    await page.goto(`${locale}/supply/facilities/FC-0112/?as=auditor`, { waitUntil: 'networkidle' })
    const block = await foldedAction(page, 'export', c.block)
    await expect(block).toHaveAttribute('aria-disabled', 'true')
    if (desktop()) await expect(slot(page, 'export')).toHaveAttribute('data-disabled-reason', new RegExp(c.blockGate))
    else await page.keyboard.press('Escape')

    await page.goto(`${locale}/supply/suppliers/?as=auditor`, { waitUntil: 'networkidle' })
    await expect(slot(page, 'primary')).toHaveAttribute('aria-disabled', 'true')
    await expect(slot(page, 'primary')).toHaveAttribute('data-disabled-reason', new RegExp(c.inviteGate))
  })
}

test('an unknown supplier request id shows Not found', async ({ page }) => {
  await page.goto('en/supply/suppliers/requests/SP-9999/')
  await expect(page).toHaveURL(/\/en\/supply\/suppliers\/requests\/SP-9999\/?$/)
  await expect(page.locator('[data-slot="supplier-request"] [data-slot="record-not-found"]')).toBeVisible()
})
