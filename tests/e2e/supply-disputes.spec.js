// Supply disputes & returns + unified catalogue (Wave 6; WAVE6_MAP §2.5, §2.7, §7, §8.3, §8.4, §9.8, §9.9, §10.7, §10.8):
// DR-0142 reads as drawn (deadline «باقي يومين», claims, the held 2,400 «جزء معلّق» on SST-1448-28, attachments · 7),
// resolve by replacement → toast 10.8 → the Disputes list in its empty state; the refund decision → a charge on Nukhba's
// next supply week; «اطلب صور زيادة» → the shared message dialog, prefilled; RT-0388 → the return detail (SO-20431);
// catalogue merge → toast 10.7 → no-duplicates state; the auditor sees every action disabled with the role tooltip.
// Runs against the static build (serve:pages on 3601, playwright.config.mjs) at 1440 and 768.
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const desktop = () => test.info().project.name === 'desktop'
const primary = (page) => page.locator('[data-tour="page-primary"]:visible').first()
const stored = async (page) => JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))

const COPY = {
  ar: {
    deadline: 'باقي يومين على مهلة الحسم. لو ما انحسم، يرجع المبلغ المعلّق للمنشأة تلقائي.',
    claim: 'وصلت 10 علب قفازات من 30 ممزّقة والتغليف مبلول.',
    partOnHold: 'جزء معلّق',
    releaseOn: 'بعد الاستلام · 10 رجب',
    nextCharge: 'تسوية الأسبوع الجاي',
    chargeLabel: 'خصم استرداد نزاع',
    ready: 'جاهزة',
    attachments: 'المرفقات · 7',
    resolve: 'احسم النزاع',
    replaceTitle: 'تحسم النزاع بالتبديل؟',
    replaceBody: 'النخبة للتجهيزات تبدّل 10 علب خلال يومين، والمبلغ المعلّق 2,400 ر.س يتحرّر بعد الاستلام. نبلغ الطرفين وينحفظ القرار في سجل التدقيق.',
    confirm: 'احسمه',
    toast: 'انحسم النزاع',
    toastBody: 'بلّغنا المستشفى والمزوّد',
    empty: 'ما فيه نزاعات مفتوحة',
    refundRadio: 'استرداد للمنشأة بـ 2,400 ر.س',
    refundTitle: 'تحسم النزاع بالاسترداد؟',
    askPhotos: 'اطلب صور زيادة',
    send: 'أرسل الرسالة',
    messageToast: 'أرسلنا رسالتك لمستشفى رواء',
    photosAsked: 'طلبنا صور زيادة من المنشأة',
    returnAlert: 'المزوّد يستلم الكمية من الفرع، والمبلغ يرجع للمنشأة بعد الاستلام.',
    merge: 'ادمجها',
    mergeTitle: 'ادمج 3 منتجات مكررة',
    mergeToast: 'دمجنا 3 منتجات',
    mergeToastBody: 'تحت قفازات نيتريل M',
    noDuplicates: 'ما فيه منتجات مكررة',
    denyDispute: 'إدارة التوريد والمشرف العام بس يقررون في النزاعات',
    denyMessage: 'إدارة التوريد والمشرف العام بس يراسلون المزوّدين',
    denyCatalogue: 'إدارة التوريد والمشرف العام بس يضيفون منتجات للكتالوج',
    notFound: 'ما لقينا هالسجل',
  },
  en: {
    deadline: '2 days left to resolve. If not resolved, the held amount goes back to the facility automatically.',
    claim: '10 of 30 glove boxes arrived torn and the packing was wet.',
    partOnHold: 'Part on hold',
    releaseOn: 'On receipt · 10 Rajab',
    ready: 'Ready',
    attachments: 'Attachments · 7',
    resolve: 'Resolve dispute',
    replaceTitle: 'Resolve by replacement?',
    replaceBody: 'Al Nukhba replaces 10 boxes within 2 days; the held SAR 2,400 is released on receipt. We tell both sides and save the decision in the audit log.',
    confirm: 'Resolve',
    toast: 'Dispute resolved',
    toastBody: 'We told the hospital and the supplier',
    empty: 'No open disputes',
    refundRadio: 'Refund SAR 2,400 to the facility',
    refundTitle: 'Resolve by refund?',
    askPhotos: 'Ask for more photos',
    send: 'Send message',
    messageToast: 'Rawa Hospital',
    photosAsked: 'We asked the facility for more photos',
    returnAlert: 'The supplier collects the items from the branch; the money goes back to the facility after collection.',
    merge: 'Merge',
    mergeTitle: 'Merge 3 duplicate items',
    mergeToast: '3 items merged',
    mergeToastBody: 'Under Nitrile gloves M',
    noDuplicates: 'No duplicate items',
    denyDispute: 'Only supply admins and the super admin can decide disputes',
    denyMessage: 'Only supply admins and the super admin can message suppliers',
    denyCatalogue: 'Only supply admins and the super admin can add catalogue items',
    notFound: 'find this record',
  },
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

/** «اطلب صور زيادة» is the Outline secondary at 1440; below 1024 it folds into the ⋯ menu next to the round primary. */
async function openAskPhotos(page, label) {
  if (desktop()) return page.locator('[data-tour="page-secondary"]:visible').first().click()
  await page.locator('[data-tour="page-more"]:visible').first().click()
  await page.getByRole('menuitem', { name: label }).filter({ visible: true }).first().click()
}

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: DR-0142 reads as drawn`, async ({ page }) => {
    await page.goto(`${locale}/supply/disputes/DR-0142/`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="dispute-page"]')).toHaveAttribute('data-dispute', 'DR-0142')
    await expect(page.locator('[data-slot="breadcrumb-page"]').last()).toHaveText('DR-0142')
    await expect(page.getByTestId('dispute-deadline')).toHaveText(c.deadline)
    await expect(page.getByTestId('dispute-claims')).toContainText(c.claim)
    const details = page.getByTestId('dispute-details')
    await expect(details).toContainText('SO-20470')
    await expect(details).toContainText('SST-1448-28')
    await expect(details).toContainText(c.partOnHold)
    await expect(details.getByRole('link', { name: 'SO-20470' })).toHaveAttribute('href', /\/supply\/orders\/SO-20470/)
    await expect(details.locator('a[href*="/supply/facilities/FC-0094"]')).toHaveCount(1)
    await expect(details.locator('a[href*="/supply/suppliers/SP-0251"]')).toHaveCount(1)
    await expect(page.getByTestId('dispute-attachments')).toContainText(c.attachments)
    await expect(page.getByTestId('dispute-trail')).toBeVisible()
    await expect(primary(page)).not.toHaveAttribute('aria-disabled', 'true')
  })

  test(`${locale}: resolve DR-0142 by replacement → toast → empty Disputes list`, async ({ page }) => {
    await page.goto(`${locale}/supply/disputes/DR-0142/`, { waitUntil: 'networkidle' })
    await primary(page).click()
    const dialog = page.getByTestId('resolve-dispute-dialog')
    await expect(dialog).toHaveAttribute('data-decision', 'replace')
    await expect(dialog).toContainText(c.replaceTitle)
    await expect(dialog).toContainText(c.replaceBody)
    await dialog.getByRole('button', { name: c.confirm }).click()
    await expect(toast(page, c.toast)).toContainText(c.toastBody)
    await expect(page).toHaveURL(/\/supply\/disputes\/?$/)
    await expect(page.getByTestId('disputes-empty')).toContainText(c.empty)
    // Lead decision: the side nav and the stats stay; only the list shows the Empty.
    await expect(page.locator('[data-slot="supply-stats"]')).toBeVisible()

    const state = await stored(page)
    const d = state.data.disputes.find((x) => x.id === 'DR-0142')
    expect(d).toMatchObject({ status: 'closed', resolution: 'replace', decision: { key: 'replace' } })
    expect(d.heldReleasedAt).toBeTruthy() // the planned day on receipt (10 Rajab), not now
    expect(state.data.audit.find((a) => a.id === d.decision.auditId)).toMatchObject({ area: 'supply', action: 'supply.dispute' })

    // Review S1: until the replacement arrives the 2,400 stays held — the case still reads «جزء معلّق».
    await page.goto(`${locale}/supply/disputes/DR-0142/`, { waitUntil: 'networkidle' })
    await expect(page.getByTestId('dispute-details')).toContainText(c.partOnHold)
    await expect(page.getByTestId('dispute-details')).toContainText(c.releaseOn)
  })

  test(`${locale}: RT-0388 opens the return detail linked to SO-20431`, async ({ page }) => {
    await page.goto(`${locale}/supply/disputes/RT-0388/`, { waitUntil: 'networkidle' })
    await expect(page.getByTestId('return-view')).toBeVisible()
    await expect(page.getByTestId('return-alert')).toHaveText(c.returnAlert)
    await expect(page.getByTestId('return-details')).toContainText('SO-20431')
    await expect(page.locator('[data-tour="page-primary"]:visible')).toHaveCount(0)
  })

  test(`${locale}: catalogue merge → toast → no duplicates`, async ({ page }) => {
    await page.goto(`${locale}/supply/catalogue/`, { waitUntil: 'networkidle' })
    const alert = page.getByTestId('catalogue-duplicates-alert')
    await alert.getByRole('button', { name: c.merge }).click()
    const dialog = page.getByTestId('merge-items-dialog')
    await expect(dialog).toContainText(c.mergeTitle)
    await expect(dialog).toContainText('6281100294417')
    await expect(dialog.getByRole('radio').first()).toBeChecked()
    await dialog.getByTestId('merge-items-submit').click()
    await expect(toast(page, c.mergeToast)).toContainText(c.mergeToastBody)
    await expect(page.getByTestId('catalogue-no-duplicates')).toContainText(c.noDuplicates)
    await expect(page.getByTestId('catalogue-duplicates-alert')).toHaveCount(0)

    const items = (await stored(page)).data.catalogue
    expect(items.find((x) => x.id === 'CT-1180')).toMatchObject({ status: 'unified', mergedInto: null })
    expect(items.find((x) => x.id === 'CT-1180').offers).toHaveLength(3)
    expect(items.find((x) => x.id === 'CT-2207').mergedInto).toBe('CT-1180')
    expect(items.find((x) => x.id === 'CT-2251').mergedInto).toBe('CT-1180')
  })

  test(`${locale}: the auditor sees every action disabled with the role tooltip`, async ({ page }) => {
    await page.goto(`${locale}/supply/disputes/DR-0142/?as=auditor`, { waitUntil: 'networkidle' })
    await expect(primary(page)).toHaveAttribute('aria-disabled', 'true')
    await expect(primary(page)).toHaveAttribute('data-disabled-reason', c.denyDispute)
    if (desktop()) await expect(page.locator('[data-tour="page-secondary"]:visible').first()).toHaveAttribute('data-disabled-reason', c.denyMessage)
    await expect(page.getByTestId('dispute-decision').getByRole('radio').first()).toBeDisabled()

    await page.goto(`${locale}/supply/catalogue/?as=auditor`, { waitUntil: 'networkidle' })
    await expect(primary(page)).toHaveAttribute('data-disabled-reason', c.denyCatalogue)
    await page.getByTestId('catalogue-duplicates-alert').getByRole('button', { name: c.merge }).click()
    const dialog = page.getByTestId('merge-items-dialog')
    await expect(dialog.locator('[data-disabled-reason]')).toHaveAttribute('data-disabled-reason', c.denyCatalogue)
    await expect(dialog.getByTestId('merge-items-submit')).toHaveCount(0)
  })
}

test('ar: the refund decision → a 2,400 charge on Nukhba’s next supply week', async ({ page }) => {
  const c = COPY.ar
  await page.goto('ar/supply/disputes/DR-0142/', { waitUntil: 'networkidle' })
  await page.getByTestId('dispute-decision').getByRole('radio', { name: c.refundRadio }).click()
  await primary(page).click()
  const dialog = page.getByTestId('resolve-dispute-dialog')
  await expect(dialog).toHaveAttribute('data-decision', 'refund')
  await expect(dialog).toContainText(c.refundTitle)
  await dialog.getByRole('button', { name: c.confirm }).click()
  await expect(toast(page, c.toast)).toContainText(c.toastBody)

  const state = await stored(page)
  const d = state.data.disputes.find((x) => x.id === 'DR-0142')
  expect(d).toMatchObject({ status: 'closed', resolution: 'refund', decision: { key: 'refund', weekId: 'SST-1448-29' } })
  expect(state.data.supplyCharges).toEqual([expect.objectContaining({ kind: 'disputeRefund', supplierId: 'SP-0251', weekId: 'SST-1448-29', amount: 240000 })])
  expect(state.data.supplySettlements.find((w) => w.id === 'SST-1448-29')).toMatchObject({ status: 'upcoming' })

  await page.goto('ar/supply/disputes/DR-0142/', { waitUntil: 'networkidle' })
  await expect(page.getByTestId('dispute-resolved')).toHaveAttribute('data-decision', 'refund')
  await expect(page.getByTestId('dispute-details')).toContainText(c.ready)
  await expect(page.locator('[data-tour="page-primary"]:visible')).toHaveCount(0)

  // Review S6: the −2,400 on next week's settlement shows on Commissions and on Nukhba's week card.
  await page.goto('ar/supply/commissions/', { waitUntil: 'networkidle' })
  const charge = page.getByTestId('supply-settlement-charge')
  await expect(charge).toContainText(c.nextCharge)
  await expect(charge).toContainText(c.chargeLabel)
  await expect(charge).toContainText('SST-1448-29')
  await expect(charge).toContainText('2,400')
  await page.goto('ar/supply/suppliers/SP-0251/', { waitUntil: 'networkidle' })
  await expect(page.locator('[data-slot="supplier-week"]').first()).toContainText(c.chargeLabel)
})

test('ar: «اطلب صور زيادة» → the facility message, prefilled → toast + case path step', async ({ page }) => {
  const c = COPY.ar
  await page.goto('ar/supply/disputes/DR-0142/', { waitUntil: 'networkidle' })
  await openAskPhotos(page, c.askPhotos)
  const dialog = page.getByTestId('supply-message-dialog')
  await expect(dialog).toContainText(c.askPhotos)
  await expect(dialog.getByRole('textbox')).toHaveValue(/DR-0142/)
  await dialog.getByRole('button', { name: c.send }).click()
  await expect(toast(page, c.messageToast)).toBeVisible()
  await expect(page.getByTestId('dispute-trail')).toContainText(c.photosAsked)
})

test('unknown dispute id → Not found', async ({ page }) => {
  await page.goto('en/supply/disputes/_/', { waitUntil: 'networkidle' })
  await expect(page.locator('[data-slot="record-not-found"]')).toContainText(COPY.en.notFound)
})
