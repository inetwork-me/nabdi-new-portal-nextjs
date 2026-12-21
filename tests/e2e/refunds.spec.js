// Refund RF-0912 + refund dialogs (brief §6b, §6c; WAVE4_MAP §7, §9.5–§9.7, §10.5–§10.7): finance view (drawn as the super
// admin) approve → toast + «اعتمدته المالية», decline → «مرفوض» + reason row, ?as=support sees Approve / Decline disabled with
// the drawn role tooltip + the Info alert, and Request refund from OR-11846 (40 SAR) is approved at once with a fresh RF id.
// Runs against the static build (serve:pages on 3601, playwright.config.mjs) at 1440 and 768.
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const desktop = () => test.info().project.name === 'desktop'
const primary = (page) => page.locator('[data-tour="page-primary"]:visible').first()
const header = (page) => page.getByTestId('refund-header')
const stored = async (page) => JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))

const COPY = {
  ar: {
    waiting: 'بانتظار المالية',
    approvedBadge: 'اعتمدته المالية',
    declinedBadge: 'مرفوض',
    approveTitle: 'توافق على استرداد 1,800 ر.س؟',
    approve: 'وافق على الاسترداد',
    approvedToast: 'وافقنا على استرداد 1,800 ر.س',
    approvedToastBody: 'ينخصم من تسوية طيبة 11 رجب · في سجل التدقيق',
    decline: 'ارفض',
    declineConfirm: 'ارفض الاسترداد',
    declinedToast: 'رفضنا الاسترداد',
    declinedToastBody: 'أبلغنا سارة العنزي ترد على نورة',
    declineReason: 'الزيارة اكتملت حسب تقرير الفريق',
    deny: 'توافق عليه المالية: المبلغ فوق 500 ر.س',
    denyRole: 'المالية والمدير المالي والمشرف العام بس يوافقون على الاسترداد',
    faultTitleOff: 'تخليه على حساب نبضي؟',
    faultConfirmOff: 'خلّه على نبضي',
    faultToastOff: 'صار على حساب نبضي',
    roleAlert: 'المبلغ فوق سقف الدعم (500 ر.س)، فالموافقة عند المالية. تقدر تتابعه من هنا.',
    ladderHere: 'لين 2,000 ر.س · هنا الحين',
    patient: 'المريضة',
    reason: 'الفريق وصل متأخر ساعتين وما كمّل الفحص',
    requestRefund: 'اطلب استرداد',
    requestTitle: 'اطلب استرداد',
    requestSubmit: 'اعتمد الاسترداد',
    requestToast: 'اعتمدنا استرداد 40 ر.س',
  },
  en: {
    waiting: 'Waiting for finance',
    approvedBadge: 'Approved by finance',
    declinedBadge: 'Declined',
    approveTitle: 'Approve a SAR 1,800 refund?',
    approve: 'Approve refund',
    approvedToast: 'SAR 1,800 refund approved',
    approvedToastBody: 'Off Taiba’s 11 Rajab settlement · in the audit log',
    decline: 'Decline',
    declineConfirm: 'Decline refund',
    declinedToast: 'Refund declined',
    declinedToastBody: 'We told Sara Al-Anazi to reply to Noura',
    declineReason: 'The visit was completed per the team’s report',
    deny: 'Finance approves this: the amount is above SAR 500',
    denyRole: 'Only finance, the finance manager and the super admin can approve this refund',
    faultTitleOff: 'Charge it to Nabdi?',
    faultConfirmOff: 'Charge Nabdi',
    faultToastOff: 'Now charged to Nabdi',
    roleAlert: 'The amount is above the support ceiling (SAR 500), so finance approves it. You can follow it from here.',
    ladderHere: 'Up to SAR 2,000 · here now',
    patient: 'Patient',
    reason: 'The team was 2 hours late and didn’t finish the check-up',
    requestRefund: 'Request refund',
    requestTitle: 'Request refund',
    requestSubmit: 'Approve refund',
    requestToast: 'SAR 40 refund approved',
  },
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

/** Decline sits on the tabs row at 1440 (the `export` slot, Outline sm "Tab end"); below 1024 it is in the ⋯ menu. */
async function openDecline(page, label) {
  if (desktop()) return page.locator('[data-tour="page-export"]:visible').first().click()
  await page.locator('[data-tour="page-more"]:visible').first().click()
  await page.getByRole('menuitem', { name: label }).filter({ visible: true }).first().click()
}

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: RF-0912 finance view reads as drawn`, async ({ page }) => {
    await page.goto(`${locale}/bookings/refunds/RF-0912/`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="refund-page"]')).toHaveAttribute('data-refund', 'RF-0912')
    await expect(page.locator('[data-slot="breadcrumb-page"]').last()).toHaveText('RF-0912')
    await expect(header(page)).toContainText(c.waiting)
    await expect(page.getByTestId('refund-ladder-card')).toContainText(c.ladderHere)
    await expect(page.getByTestId('refund-details')).toContainText(c.reason)
    await expect(page.getByTestId('refund-details')).toContainText('NB-T-2296')
    await expect(page.getByTestId('refund-who-pays')).toContainText('ST-1448-28')
    await expect(page.getByTestId('refund-patient')).toContainText(c.patient)
    await expect(page.getByTestId('refund-patient')).toContainText('U-20417')
    await expect(page.getByTestId('refund-role-alert')).toHaveCount(0)
    await expect(primary(page)).not.toHaveAttribute('aria-disabled', 'true')
  })

  test(`${locale}: approve RF-0912 → toast, «${c.approvedBadge}», audit entry`, async ({ page }) => {
    await page.goto(`${locale}/bookings/refunds/RF-0912/`, { waitUntil: 'networkidle' })
    await primary(page).click()
    const dialog = page.getByTestId('approve-refund-dialog')
    await expect(dialog).toContainText(c.approveTitle)
    await dialog.getByRole('button', { name: c.approve }).click()
    await expect(toast(page, c.approvedToast)).toContainText(c.approvedToastBody)
    await expect(header(page)).toContainText(c.approvedBadge)
    await expect(page.locator('[data-slot="refund-page"]')).toHaveAttribute('data-status', 'approved')
    await expect(page.locator('[data-tour="page-primary"]:visible')).toHaveCount(0)

    const state = await stored(page)
    const r = state.data.refunds.find((x) => x.id === 'RF-0912')
    expect(r.status).toBe('approved')
    expect(state.data.audit.find((a) => a.id === r.auditId)?.action).toBe('refund.approve')
  })

  test(`${locale}: decline RF-0912 → «${c.declinedBadge}» + reason row`, async ({ page }) => {
    await page.goto(`${locale}/bookings/refunds/RF-0912/`, { waitUntil: 'networkidle' })
    await openDecline(page, c.decline)
    const dialog = page.getByTestId('decline-refund-dialog')
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: c.declineConfirm }).click()
    await expect(toast(page, c.declinedToast)).toContainText(c.declinedToastBody)
    await expect(header(page)).toContainText(c.declinedBadge)
    await expect(page.getByTestId('refund-details')).toContainText(c.declineReason)

    const r = (await stored(page)).data.refunds.find((x) => x.id === 'RF-0912')
    expect(r.status).toBe('declined')
    expect(r.settlementRelease).toEqual({ settlementId: 'ST-1448-28', providerId: 'PR-0009', amount: 180000 })
  })

  test(`${locale}: ?as=support sees Approve disabled with the drawn tooltip`, async ({ page }) => {
    await page.goto(`${locale}/bookings/refunds/RF-0912/?as=support`, { waitUntil: 'networkidle' })
    await expect(primary(page)).toHaveAttribute('aria-disabled', 'true')
    await expect(primary(page)).toHaveAttribute('data-disabled-reason', c.deny)
    if (desktop()) await expect(page.locator('[data-tour="page-export"]:visible').first()).toHaveAttribute('data-disabled-reason', c.deny)
    await expect(page.getByTestId('refund-role-alert')).toHaveText(c.roleAlert)
    await primary(page).focus()
    await expect(page.getByRole('tooltip').filter({ hasText: c.deny }).first()).toBeVisible()
  })

  test(`${locale}: ?as=auditor gets the role tooltip and no amount alert`, async ({ page }) => {
    await page.goto(`${locale}/bookings/refunds/RF-0912/?as=auditor`, { waitUntil: 'networkidle' })
    await expect(primary(page)).toHaveAttribute('data-disabled-reason', c.denyRole)
    await expect(page.getByTestId('refund-role-alert')).toHaveCount(0)
  })

  test(`${locale}: the provider-fault switch confirms first, then writes an audit entry`, async ({ page }) => {
    await page.goto(`${locale}/bookings/refunds/RF-0912/`, { waitUntil: 'networkidle' })
    await page.getByTestId('refund-who-pays').getByRole('switch').click()
    const dialog = page.getByTestId('refund-fault-confirm')
    await expect(dialog).toContainText(c.faultTitleOff)
    await dialog.getByRole('button', { name: c.faultConfirmOff }).click()
    await expect(toast(page, c.faultToastOff)).toBeVisible()
    const state = await stored(page)
    expect(state.data.refunds.find((x) => x.id === 'RF-0912').chargedTo).toBe('nabdi')
    const entry = state.data.audit.find((a) => a.action === 'refund.chargedTo')
    expect(entry).toMatchObject({ area: 'refunds', settlementId: 'ST-1448-28' })
    expect(entry.before.ar).toBe('على المزود')
    expect(entry.after.ar).toBe('على نبضي')
  })
}

test('ar: request a 40 SAR refund on OR-11846 → approved at once with a fresh RF id', async ({ page }) => {
  test.skip(!desktop(), 'The order page has no 768 frame; the dialog is the same')
  const c = COPY.ar
  await page.goto('ar/bookings/orders/OR-11846/', { waitUntil: 'networkidle' })
  // Opened by the order page (lists + details builder); its button carries the Figma label.
  await page.getByRole('button', { name: c.requestRefund }).filter({ visible: true }).first().click()
  const dialog = page.getByTestId('request-refund-dialog')
  await expect(dialog).toContainText(c.requestTitle)
  const amount = dialog.getByRole('textbox').first()
  await amount.fill('40')
  await expect(dialog.getByTestId('refund-ladder-note')).toHaveAttribute('data-level', '1')
  await dialog.getByTestId('request-refund-submit').click()
  await expect(toast(page, c.requestToast)).toContainText('RF-0917')

  const r = (await stored(page)).data.refunds.find((x) => x.id === 'RF-0917')
  expect(r).toMatchObject({ bookingId: 'OR-11846', status: 'approved', level: 1, amount: 4000, chargedTo: 'provider' })
})

test('ar: the cap — 125 SAR on OR-11846 (124 left after RF-0915) is refused', async ({ page }) => {
  test.skip(!desktop(), 'Same dialog at 768')
  await page.goto('ar/bookings/orders/OR-11846/', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: COPY.ar.requestRefund }).filter({ visible: true }).first().click()
  const dialog = page.getByTestId('request-refund-dialog')
  await dialog.getByRole('textbox').first().fill('125')
  await dialog.getByTestId('request-refund-submit').click()
  await expect(dialog).toContainText('أكثر مبلغ تقدر ترجعه 124 ر.س')
})

test('every other refund opens the same layout: RF-0908 automatic, RF-0915 approved', async ({ page }) => {
  await page.goto('en/bookings/refunds/RF-0908/', { waitUntil: 'networkidle' })
  await expect(page.locator('[data-slot="refund-page"]')).toHaveAttribute('data-status', 'auto')
  await expect(page.getByTestId('refund-activity')).toContainText('Automatic refund')
  await page.goto('en/bookings/refunds/RF-0915/', { waitUntil: 'networkidle' })
  await expect(header(page)).toContainText('Approved by support')
  await expect(page.getByTestId('refund-details')).toContainText('OR-11846')
})
