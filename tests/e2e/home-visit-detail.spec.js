// V1.5 home-visit detail `/bookings/HC-xxxx` (CODE_CHAT V1.5 §5b–§5c, §6b, §6e, §6g; B 1077:13112 … 1089:17952):
// the 4 drawn visits AR/EN (HC-3318 on the way + live card · HC-3316 late + ticket NB-T-2327 · HC-3312 scheduled ·
// HC-3307 completed + summary + RF-0912), `?demo=gpsLost` on HC-3318 («الموقع منقطع»), `?as=auditor` (no live card,
// actions disabled with the role tooltip), Send tracking link (never app-only, toast «أرسلنا رابط التتبع لمنيرة», the
// visit log) and Message the provider (presets, toast «وصلت رسالتك لمختبرات دقة», the visit log), the ⋯ menu at 390.
// Runs against the static build (serve:pages on 3601, playwright.config.mjs).
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const desktop = () => test.info().project.name === 'desktop'
const primary = (page) => page.locator('[data-tour="page-primary"]:visible').first()
const secondary = (page) => page.locator('[data-tour="page-secondary"]:visible').first()
const after = (page) => page.locator('[data-tour="page-after"]:visible').first()
const stored = async (page) => JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))
const visitLog = async (page, id) => (await stored(page)).data.bookings.find((b) => b.id === id).tracking.log
const channel = (dialog, key) => dialog.locator(`[data-channel="${key}"] [role="checkbox"]`)

const COPY = {
  ar: {
    t3318: 'تمريض منزلي · منيرة السبيعي',
    onTheWay: 'في الطريق',
    live: 'مباشر',
    eta: 'يوصل 4:48 م تقريبًا',
    km: 'على بعد 4.6 كم',
    updated: 'آخر تحديث قبل 30 ثانية',
    timeline: 'خط سير الزيارة',
    practitioner: 'منى الغامدي',
    leftIn: 'طلعت فيها 4:18 م',
    privacy: 'العنوان الكامل ورقم الجوال عند المزوّد بس',
    t3316: 'سحب عينات · عبدالله',
    lateBadge: 'متأخرة 20 د',
    lateLine: 'متأخرة 20 دقيقة. الممارس على بعد 3.4 كم ويوصل 4:50 م تقريبًا.',
    lateTicket: 'المريض فتح تذكرة NB-T-2327 يسأل وين الفني.',
    lateTitle: 'في الطريق · متأخرة 20 دقيقة',
    waiting: 'التتبع يبدأ لما يطلع الممارس',
    ready: 'جاهزة للموعد',
    summary: 'ملخص الزيارة',
    arrivedLate: '12:00 م · متأخر ساعتين',
    duration: '35 د',
    refund: 'استرداد جزئي RF-0912',
    hold: 'موقوفة لين يتقرر الاسترداد RF-0912',
    gpsLost: 'الموقع منقطع',
    gpsAlert: 'ما وصلنا موقع الممارس من 6 دقائق.',
    gpsEta: 'آخر تقدير 4:48 م',
    gpsKm: 'كانت على بعد 4.6 كم',
    auditor: 'دورك مدقق',
    auditorLate: 'متأخرة 20 دقيقة عن الموعد.',
    denyLink: 'التشغيل والدعم والمشرف العام بس يرسلون رابط التتبع',
    denyMessage: 'التشغيل والدعم والمشرف العام بس يراسلون المرضى عن الحجوزات',
    sendLink: 'أرسل رابط التتبع',
    messagePatient: 'راسل المريضة',
    linkPrefill: 'هلا منيرة، الممرضة منى الغامدي في الطريق لك وتوصل 4:48 م تقريبًا. تتابعها من هنا: nabdi.sa/t/3318',
    noEmail: 'ما عندنا إيميل لها',
    appOnly: 'ما نرسل الرابط عبر التطبيق بس',
    sendBtn: 'أرسل الرابط',
    linkToast: 'أرسلنا رابط التتبع لمنيرة',
    linkChannels: 'برسالة نصية وواتساب والتطبيق',
    providerBtn: 'أرسل للمزوّد',
    providerPrefill: /الفني عمر الحازمي متأخر 20 دقيقة/,
    providerToast: 'وصلت رسالتك لمختبرات دقة',
    providerDesc: 'حفظناها في سجل الزيارة',
  },
  en: {
    t3318: 'Home nursing · Munira Al-Subaie',
    onTheWay: 'On the way',
    live: 'Live',
    eta: 'Arrives about 4:48 pm',
    km: '4.6 km away',
    updated: 'Updated 30 seconds ago',
    timeline: 'Visit timeline',
    practitioner: 'Mona Al-Ghamdi',
    leftIn: 'Left in it at 4:18 pm',
    privacy: 'The full address and phone number stay with the provider',
    t3316: 'Sample collection · Abdullah',
    lateBadge: '20 min late',
    lateLine: '20 minutes late. The practitioner is 3.4 km away and arrives around 4:50 pm.',
    lateTicket: 'The patient opened ticket NB-T-2327 asking where the technician is.',
    lateTitle: 'On the way · 20 minutes late',
    waiting: 'Tracking starts when the practitioner leaves',
    ready: 'Ready for the visit',
    summary: 'Visit summary',
    arrivedLate: '12:00 pm · 2 h late',
    duration: '35 min',
    refund: 'Partial refund RF-0912',
    hold: 'On hold until refund RF-0912 is decided',
    gpsLost: 'Location lost',
    gpsAlert: 'We haven’t had the practitioner’s location for 6 minutes.',
    gpsEta: 'Last estimate 4:48 pm',
    gpsKm: 'Was 4.6 km away',
    auditor: 'You’re an auditor',
    auditorLate: '20 minutes late.',
    denyLink: 'Only operations, support and the super admin can send the tracking link',
    denyMessage: 'Only operations, support and the super admin can message patients about bookings',
    sendLink: 'Send tracking link',
    messagePatient: 'Message patient',
    linkPrefill: 'Hi Munira, nurse Mona Al-Ghamdi is on her way and arrives around 4:48 pm. Follow her here: nabdi.sa/t/3318',
    noEmail: 'No email on file',
    appOnly: 'We never send the link by the app alone',
    sendBtn: 'Send link',
    linkToast: 'Tracking link sent to Munira',
    linkChannels: 'By SMS, WhatsApp and the app',
    providerBtn: 'Send to provider',
    providerPrefill: /Technician Omar Al-Hazmi is 20 minutes late/,
    providerToast: 'Message sent to Diqqa Labs',
    providerDesc: 'Saved to the visit log',
  },
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: HC-3318 on the way — live card, timeline, practitioner, patient without phone`, async ({ page }) => {
    await page.goto(`${locale}/bookings/HC-3318/`, { waitUntil: 'networkidle' })
    const header = page.locator('[data-slot="record-header"]')
    await expect(header).toContainText(c.t3318)
    await expect(header).toContainText(c.onTheWay)
    const live = page.locator('[data-tour="visit-live"]')
    await expect(live).toHaveAttribute('data-state', 'live')
    await expect(live).toContainText(c.live)
    await expect(live.locator('[data-chip="eta"]')).toHaveText(c.eta)
    await expect(live.locator('[data-chip="distance"]')).toHaveText(c.km)
    await expect(live).toContainText(c.updated)
    const timeline = page.locator('[data-tour="visit-timeline"]')
    await expect(timeline).toContainText(c.timeline)
    await expect(timeline.locator('li')).toHaveCount(7)
    await expect(timeline.locator('li[data-step="onTheWay"]')).toHaveAttribute('data-state', 'now')
    const practitioner = page.locator('[data-tour="visit-practitioner"]')
    await expect(practitioner).toContainText(c.practitioner)
    await expect(practitioner).toContainText(c.leftIn)
    await expect(practitioner.locator('[data-slot="plate"]')).toHaveAttribute('dir', 'ltr')
    await expect(practitioner.locator('[data-slot="plate"]')).toContainText('3318')
    const patient = page.locator('[data-slot="visit-patient"]')
    await expect(patient.locator('a[href*="/users/U-21118"]').first()).toBeVisible()
    await expect(patient).toContainText(c.privacy)
    await expect(patient).not.toContainText('6127')
    if (desktop()) await expect(after(page)).toContainText(c.sendLink)
  })

  test(`${locale}: HC-3316 late — warning alert with NB-T-2327, late badge and timeline row`, async ({ page }) => {
    await page.goto(`${locale}/bookings/HC-3316/`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="record-header"]')).toContainText(c.lateBadge)
    const alert = page.locator('[data-slot="visit-late"]')
    await expect(alert).toContainText(c.lateLine)
    await expect(alert).toContainText(c.lateTicket)
    await expect(page.locator('[data-tour="visit-live"]')).toHaveAttribute('data-state', 'late')
    await expect(page.locator('[data-tour="visit-live"] [data-chip="late"]')).toBeVisible()
    const row = page.locator('[data-tour="visit-timeline"] li[data-step="onTheWay"]')
    await expect(row).toHaveAttribute('data-state', 'late')
    await expect(row).toContainText(c.lateTitle)
    await expect(page.locator('[data-slot="linked-ticket"] a[href*="/bookings/tickets/NB-T-2327"]')).toBeVisible()
  })

  test(`${locale}: HC-3312 scheduled — tracking starts later, no Send tracking link`, async ({ page }) => {
    await page.goto(`${locale}/bookings/HC-3312/`, { waitUntil: 'networkidle' })
    const live = page.locator('[data-tour="visit-live"]')
    await expect(live).toHaveAttribute('data-state', 'waiting')
    await expect(live).toContainText(c.waiting)
    await expect(live.locator('[data-chip]')).toHaveCount(0)
    await expect(page.locator('[data-tour="visit-practitioner"]')).toContainText(c.ready)
    await expect(page.locator('[data-tour="visit-timeline"] li[data-step="assigned"]')).toHaveAttribute('data-state', 'now')
    await expect(page.locator('[data-tour="page-after"]')).toHaveCount(0)
  })

  test(`${locale}: HC-3307 completed — summary, linked refund RF-0912, settlement on hold`, async ({ page }) => {
    await page.goto(`${locale}/bookings/HC-3307/`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-tour="visit-live"]')).toHaveCount(0)
    const summary = page.locator('[data-slot="visit-summary"]')
    await expect(summary).toContainText(c.summary)
    await expect(summary).toContainText(c.arrivedLate)
    await expect(summary).toContainText(c.duration)
    const refund = page.locator('[data-slot="linked-refund"]')
    await expect(refund).toContainText(c.refund)
    await expect(refund.locator('a[href*="/bookings/refunds/RF-0912"]')).toBeVisible()
    await expect(page.locator('[data-slot="payment-card"]')).toContainText(c.hold)
    await expect(page.locator('[data-tour="visit-timeline"] li[data-step="arrived"]')).toHaveAttribute('data-state', 'late')
    await expect(page.locator('[data-tour="page-after"]')).toHaveCount(0)
  })

  test(`${locale}: ?demo=gpsLost on HC-3318 — «الموقع منقطع», faded pin, last estimate chips`, async ({ page }) => {
    await page.goto(`${locale}/bookings/HC-3318/?demo=gpsLost`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="record-header"]')).toContainText(c.onTheWay)
    const live = page.locator('[data-tour="visit-live"]')
    await expect(live).toHaveAttribute('data-state', 'gpsLost')
    await expect(live).toContainText(c.gpsLost)
    await expect(live.locator('[data-slot="visit-gps-lost"]')).toContainText(c.gpsAlert)
    await expect(live.locator('[data-chip="eta"]')).toHaveText(c.gpsEta)
    await expect(live.locator('[data-chip="distance"]')).toHaveText(c.gpsKm)
  })

  test(`${locale}: ?as=auditor on HC-3316 — no live location, every action disabled with the tooltip`, async ({ page }) => {
    await page.goto(`${locale}/bookings/HC-3316/?as=auditor`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="visit-auditor"]')).toContainText(c.auditor)
    await expect(page.locator('[data-tour="visit-live"]')).toHaveCount(0)
    await expect(page.locator('[data-slot="visit-late"]')).toContainText(c.auditorLate)
    await expect(page.locator('[data-slot="visit-late"]')).not.toContainText('3.4')
    await expect(page.locator('[data-tour="visit-timeline"]')).not.toContainText('4:50')
    await expect(page.locator('[data-tour="visit-practitioner"] [data-slot="plate"]')).toBeVisible()
    await expect(page.locator('[data-tour="visit-message-provider"]')).toHaveAttribute('aria-disabled', 'true')
    await expect(primary(page)).toHaveAttribute('aria-disabled', 'true')
    if (desktop()) {
      await expect(secondary(page)).toHaveAttribute('data-disabled-reason', c.denyMessage)
      await expect(after(page)).toHaveAttribute('data-disabled-reason', c.denyLink)
    }
  })
}

test('ar: Send tracking link on HC-3318 — never app-only, toast «أرسلنا رابط التتبع لمنيرة», visit log', async ({ page }) => {
  test.skip(!desktop(), 'the Outline button folds into ⋯ below 1024')
  const c = COPY.ar
  await page.goto('ar/bookings/HC-3318/', { waitUntil: 'networkidle' })
  await page.locator('[data-tour-fallback="visit-send-link"]:visible').first().click()
  const dialog = page.getByTestId('send-link-dialog')
  await expect(dialog.getByRole('textbox')).toHaveValue(c.linkPrefill)
  await expect(dialog.locator('[data-channel="email"]')).toHaveAttribute('data-disabled', 'true')
  await expect(dialog.locator('[data-channel="email"]')).toContainText(c.noEmail)
  await channel(dialog, 'sms').click()
  await channel(dialog, 'whatsapp').click()
  await dialog.getByRole('button', { name: c.sendBtn }).click()
  await expect(dialog).toContainText(c.appOnly)
  await channel(dialog, 'sms').click()
  await channel(dialog, 'whatsapp').click()
  await dialog.locator('[data-tour="dialog-confirm"]').click()
  await expect(toast(page, c.linkToast)).toBeVisible()
  await expect(toast(page, c.linkChannels)).toBeVisible()
  const log = await visitLog(page, 'HC-3318')
  expect(log.at(-1)).toMatchObject({ type: 'linkSent', again: true, channels: ['sms', 'whatsapp', 'app'] })
  await expect(page.locator('[data-slot="record-activity"] li')).toHaveCount(log.length)
})

test('en: Send tracking link refuses an empty message', async ({ page }) => {
  test.skip(!desktop(), 'the Outline button folds into ⋯ below 1024')
  await page.goto('en/bookings/HC-3316/', { waitUntil: 'networkidle' })
  await page.locator('[data-tour-fallback="visit-send-link"]:visible').first().click()
  const dialog = page.getByTestId('send-link-dialog')
  await expect(dialog.getByRole('textbox')).toHaveValue(/Hi Abdullah, technician Omar Al-Hazmi is on his way/)
  await dialog.getByRole('textbox').fill('')
  await dialog.getByRole('button', { name: 'Send link' }).click()
  await expect(dialog).toContainText('Write the message first.')
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]
  test(`${locale}: Message the provider on HC-3316 — presets, toast, visit log`, async ({ page }) => {
    await page.goto(`${locale}/bookings/HC-3316/`, { waitUntil: 'networkidle' })
    await page.locator('[data-tour="visit-message-provider"]').click()
    const dialog = page.getByTestId('message-provider-dialog')
    await expect(dialog.locator('[data-reason="late"]')).toHaveAttribute('aria-pressed', 'true')
    await expect(dialog.locator('[data-reason="patientAsks"]')).toHaveAttribute('aria-pressed', 'true')
    await expect(dialog.locator('[data-reason="notMoving"]')).toHaveAttribute('aria-pressed', 'false')
    await expect(dialog.getByRole('textbox')).toHaveValue(c.providerPrefill)
    await dialog.getByRole('button', { name: c.providerBtn }).click()
    await expect(toast(page, c.providerToast)).toBeVisible()
    await expect(toast(page, c.providerDesc)).toBeVisible()
    const log = await visitLog(page, 'HC-3316')
    expect(log.at(-1)).toMatchObject({ type: 'providerMessaged', reasons: ['late', 'patientAsks'] })
  })
}

test('ar: Message the provider refuses an empty message (HC-3318 GPS lost alert button)', async ({ page }) => {
  await page.goto('ar/bookings/HC-3318/?demo=gpsLost', { waitUntil: 'networkidle' })
  await page.locator('[data-slot="visit-gps-lost"]').getByRole('button', { name: 'راسل المزوّد' }).click()
  const dialog = page.getByTestId('message-provider-dialog')
  await expect(dialog.locator('[data-reason="patientAsks"]')).toHaveAttribute('aria-pressed', 'true')
  await dialog.getByRole('textbox').fill('')
  await dialog.locator('[data-tour="dialog-confirm"]').click()
  await expect(dialog).toContainText('اكتب الرسالة أول.')
})

test.describe('390', () => {
  test.use({ viewport: { width: 390, height: 844 } })
  for (const locale of ['ar', 'en']) {
    const c = COPY[locale]
    test(`${locale}: below 1024 the secondary actions fold into ⋯`, async ({ page }) => {
      test.skip(!desktop(), 'runs once (viewport forced to 390)')
      await page.goto(`${locale}/bookings/HC-3318/`, { waitUntil: 'networkidle' })
      await expect(primary(page)).toBeVisible()
      await page.locator('[data-tour="page-more"]:visible').first().click()
      const link = page.locator('[data-tour="visit-send-link"]:visible').first()
      await expect(link).toContainText(c.sendLink)
      await expect(page.getByText(c.messagePatient, { exact: true }).filter({ visible: true }).first()).toBeVisible()
      await link.click()
      await expect(page.getByTestId('send-link-dialog')).toBeVisible()
    })
  }
})
