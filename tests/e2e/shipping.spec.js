// Shipping & delivery (WAVE8_MAP §2–3, §8–11, §12.1–12.3, §15, §17), AR + EN, 1440 + 768:
// shipments: stats, count «8 شحنات من 486», late badges from the demo clock, search → no results → clear, row → page;
// late: alert, order, SH-90302 ⋯ → Notify → toast (gender) → stored; ?state=empty → Empty → «شوف الشحنات»;
// SH-90377: alert, tracking, cards, action order (AR Notify · Open ticket · Print; EN mirrored) → notify / ticket
// NB-T-2328 / print toasts; zones: ZN-01 → Edit (22 / 20 / 15 Rajab) → Confirm → toast → pendingFees + AU-20931; New
// zone → ZN-05; settings: Save disabled until a change → sentence → toast → audit; ?as=auditor / financeManager.
// Runs against the static build (serve:pages, playwright.config.mjs) at 1440 and 768: `:visible` filters only.
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const stored = async (page) => JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))
const isWide = (page) => (page.viewportSize()?.width ?? 1440) >= 1024

/** A page action: the full button ≥ 1024, else the round primary or a row of the ⋯ menu below 1024. */
async function pageAction(page, key, label) {
  const full = page.locator(`[data-tour="page-${key}"]:visible`).first()
  if ((await full.count()) > 0) return full.click()
  await page.locator('[data-tour="page-more"]:visible').first().click()
  await page.getByRole('menuitem', { name: label }).or(page.getByRole('button', { name: label })).first().click()
}

/** A row's ⋯ menu item (table ≥ 1024, card / Bottom Sheet below). */
async function rowMenu(page, id, label) {
  await page.locator(`[data-testid="menu-${id}"]:visible`).first().click()
  await page.getByRole('menuitem', { name: label }).or(page.getByRole('button', { name: label })).first().click()
}

const COPY = {
  ar: {
    tabs: ['الشحنات', 'المتأخرة', 'المناطق والرسوم', 'الإعدادات'],
    tabsShort: ['الشحنات', 'المتأخرة', 'المناطق', 'الإعدادات'],
    onTime: '96.2%',
    oldest: 'أقدمها من أمس',
    avg: '5.4 ساعات',
    count: '8 شحنات من 486',
    search: 'دوّر برقم الطلب أو البوليصة',
    noResults: 'ما لقينا شحنات بهالبحث',
    clear: 'امسح الفلاتر',
    reema: 'صيدلية دار الدواء ← ريما الشهري',
    lateDay: 'متأخرة يوم',
    lateToday: 'متأخرة',
    zoneLine: 'جدة · اليوم الثاني',
    lateAlert: '3 شحنات تأخرت عن موعدها. بلّغ المريض بالنصية أو واتساب، ولو تأخرت أكثر من يومين افتح تذكرة.',
    notifyMenu: 'بلّغ المريض',
    notifyTitle: 'بلّغ المريض',
    send: 'أرسل',
    toastMale: 'انبلّغ المريض',
    toastFemale: 'انبلّغت المريضة',
    toastChannels: 'نصية',
    notified: 'انبلّغ',
    emptyTitle: 'ما فيه شحنات متأخرة',
    emptyAction: 'شوف الشحنات',
    detailAlert: 'متأخرة يوم: OTO يقول العنوان ناقص رقم المبنى. أرامكس بتحاول مرة ثانية اليوم قبل 8:00 م.',
    steps: ['انطلب الطلب', 'طلعت البوليصة تلقائي', 'استلمتها شركة الشحن', 'ما قدرنا نوصلها', 'محاولة ثانية', 'وصلت'],
    secondAttempt: 'اليوم قبل 8:00 م',
    pharmacy: 'صيدلية دار الدواء · فرع الروضة',
    items: '3 أصناف · منها دواء مبرّد',
    fee: '25 ر.س · اليوم الثاني',
    carrier: 'أرامكس عن طريق OTO',
    weight: '1.2 كجم',
    lastMessage: 'أمس 7:10 م · نصية وواتساب',
    actionOrder: ['بلّغ المريض', 'افتح تذكرة', 'اطبع البوليصة'],
    notifyText: 'هلا ريما، طلبك من صيدلية دار الدواء تأخر يوم لأن العنوان ناقص رقم المبنى. أرسلي رقم المبنى هنا: nabdi.sa/a/9F2',
    openTicket: 'افتح تذكرة',
    ticketConfirm: 'افتح التذكرة',
    ticketToast: 'انفتحت التذكرة',
    ticketTeam: 'فريق التشغيل',
    print: 'اطبع البوليصة',
    printToast: 'راحت البوليصة للطابعة',
    zonesAlert: 'تغيير الرسوم يطبّق على الطلبات الجديدة بس، من التاريخ اللي تختاره، وينحفظ في سجل التدقيق.',
    riyadhMeta: 'الطلب قبل 2:00 م',
    editFees: 'عدّل الرسوم',
    editTitle: 'عدّل رسوم الرياض',
    gregorian: 'يوافق 24 ديسمبر 2026',
    continue: 'كمّل',
    confirmTitle: 'تغيّر رسوم الرياض؟',
    confirmBody: 'نفس اليوم من 25 إلى 22 ر.س. يطبّق من 15 رجب 1448 (24 ديسمبر 2026) على الطلبات الجديدة بس، وينحفظ في سجل التدقيق.',
    changeFees: 'غيّر الرسوم',
    feesToast: 'تغيّرت رسوم الرياض',
    feesToastBody: 'من 15 رجب 1448',
    pending: '22 ر.س من 15 رجب',
    newZone: 'منطقة جديدة',
    zoneName: 'اسم المنطقة',
    cities: 'المدن',
    city: 'بريدة',
    nextDay: 'اليوم الثاني (ر.س)',
    addZone: 'أضف المنطقة',
    zoneToast: 'انضافت منطقة القصيم',
    zoneToastBody: 'تبدأ 15 رجب',
    qassim: 'القصيم',
    saveSettings: 'احفظ الإعدادات',
    cutoff: 'آخر وقت لتوصيل نفس اليوم',
    cutoffOption: '2:30 م',
    saveBody: 'آخر وقت لنفس اليوم يصير 2:30 م. يطبّق على الطلبات من بكرة 9 رجب، وينحفظ في سجل التدقيق.',
    saveConfirm: 'احفظ',
    settingsToast: 'انحفظت الإعدادات',
    lastChange: 'آخر وقت من 1:00 م إلى 2:00 م',
    newLastChange: 'آخر وقت من 2:00 م إلى 2:30 م',
    ticketSubject: 'تأخر الشحنة SH-90377',
    internalNote: 'ملاحظة داخلية',
    linkedShipment: 'الشحنة المرتبطة',
    vat: 'الرسوم شاملة الضريبة · نفس اليوم 19.13 + 2.87 ضريبة · اليوم الثاني 17.39 + 2.61 ضريبة',
    oto: 'اليوم · 9:41 ص',
    denyNewZone: 'المدير المالي والمشرف العام بس يضيفون مناطق',
    denySettings: 'التشغيل والمشرف العام بس يعدّلون إعدادات الشحن',
    denyNotify: 'التشغيل والمشرف العام بس يبلّغون المرضى عن الشحنات',
    denyZone: 'المدير المالي والمشرف العام بس يضيفون مناطق',
  },
  en: {
    tabs: ['Shipments', 'Late', 'Zones & fees', 'Settings'],
    tabsShort: ['Shipments', 'Late', 'Zones', 'Settings'],
    onTime: '96.2%',
    oldest: 'Oldest from yesterday',
    avg: '5.4 hours',
    count: '8 of 486 shipments',
    search: 'Search by order or waybill no.',
    noResults: 'No shipments match this search',
    clear: 'Clear filters',
    reema: 'Dar Al-Dawa Pharmacy → Reema Al-Shehri',
    lateDay: '1 day late',
    lateToday: 'Late',
    zoneLine: 'Jeddah · next day',
    lateAlert: '3 shipments are past their due time. Tell the patient by SMS or WhatsApp, and open a ticket if it is more than 2 days late.',
    notifyMenu: 'Notify the patient',
    notifyTitle: 'Notify the patient',
    send: 'Send',
    toastMale: 'Patient notified',
    toastFemale: 'Patient notified',
    toastChannels: 'SMS',
    notified: 'Notified',
    emptyTitle: 'No late shipments',
    emptyAction: 'View shipments',
    detailAlert: '1 day late: OTO says the address is missing the building number. Aramex will try again today before 8:00 pm.',
    steps: ['Order placed', 'Waybill created automatically', 'Picked up by carrier', 'Delivery attempt failed', 'Second attempt', 'Delivered'],
    secondAttempt: 'Today before 8:00 pm',
    pharmacy: 'Dar Al-Dawa Pharmacy · Al Rawdah branch',
    items: '3 items · 1 needs cooling',
    fee: 'SAR 25 · next day',
    carrier: 'Aramex via OTO',
    weight: '1.2 kg',
    lastMessage: 'Yesterday 7:10 pm · SMS and WhatsApp',
    actionOrder: ['Print waybill', 'Open a ticket', 'Notify the patient'],
    notifyText: 'Hi Reema, your Dar Al-Dawa Pharmacy order is a day late because the address is missing the building number. Send it here: nabdi.sa/a/9F2',
    openTicket: 'Open a ticket',
    ticketConfirm: 'Open ticket',
    ticketToast: 'Ticket opened',
    ticketTeam: 'Operations team',
    print: 'Print waybill',
    printToast: 'Waybill sent to printer',
    zonesAlert: 'Fee changes apply to new orders only, from the date you pick, and are saved in the audit log.',
    riyadhMeta: 'order before 2:00 pm',
    editFees: 'Edit fees',
    editTitle: 'Edit Riyadh fees',
    gregorian: 'Same as 24 Dec 2026',
    continue: 'Continue',
    confirmTitle: 'Change the Riyadh fees?',
    confirmBody: 'Same day from SAR 25 to SAR 22. Applies from 15 Rajab 1448 (24 Dec 2026) to new orders only, and is saved in the audit log.',
    changeFees: 'Change fees',
    feesToast: 'Riyadh fees changed',
    feesToastBody: 'From 15 Rajab 1448',
    pending: 'SAR 22 from 15 Rajab',
    newZone: 'New zone',
    zoneName: 'Zone name',
    cities: 'Cities',
    city: 'Buraydah',
    nextDay: 'Next day (SAR)',
    addZone: 'Add zone',
    zoneToast: 'Qassim zone added',
    zoneToastBody: 'starts 15 Rajab',
    qassim: 'Qassim',
    saveSettings: 'Save settings',
    cutoff: 'Same-day cut-off',
    cutoffOption: '2:30 pm',
    saveBody: 'Same-day cut-off becomes 2:30 pm. Applies to orders from tomorrow 9 Rajab, and is saved in the audit log.',
    saveConfirm: 'Save',
    settingsToast: 'Settings saved',
    lastChange: 'Cut-off from 1:00 pm to 2:00 pm',
    newLastChange: 'Cut-off from 2:00 pm to 2:30 pm',
    ticketSubject: 'Shipment SH-90377 delayed',
    internalNote: 'Internal note',
    linkedShipment: 'Linked shipment',
    vat: 'Fees include VAT · Same day SAR 19.13 + 2.87 VAT · Next day SAR 17.39 + 2.61 VAT',
    oto: 'Today · 9:41 am',
    denyNewZone: 'Only the finance manager and the super admin can add zones',
    denySettings: 'Only operations and the super admin can change shipping settings',
    denyNotify: 'Only operations and the super admin can notify patients about shipments',
    denyZone: 'Only the finance manager and the super admin can add zones',
  },
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: shipments — tabs, stats, count, late badges, search → no results → clear, row → SH-90377`, async ({ page }) => {
    await page.goto(`${locale}/shipping/`, { waitUntil: 'networkidle' })
    const root = page.locator('[data-slot="shipping-shipments"]:visible').first()
    await expect(root).toBeVisible()
    const wide = isWide(page)
    for (const label of wide ? c.tabs : c.tabsShort) await expect(root.getByRole('tab', { name: label, exact: true })).toBeVisible()
    await expect(root.locator('[data-stat="today"]')).toContainText('486')
    await expect(root.locator('[data-stat="onTime"]')).toContainText(c.onTime)
    await expect(root.locator('[data-stat="late"]')).toContainText('3')
    await expect(root.locator('[data-stat="late"]')).toContainText(c.oldest)
    await expect(root.locator('[data-stat="avgDelivery"]')).toContainText(c.avg)
    await expect(root.getByTestId('shipping-count').first()).toHaveText(c.count)
    // Export: Outline ≥ 1024, none at 768.
    if (wide) await expect(page.locator('[data-tour="page-export"]:visible')).toHaveCount(1)
    else await expect(page.locator('[data-tour="page-export"]:visible')).toHaveCount(0)

    const reema = root.locator('[data-row="SH-90377"]:visible, tr:has-text("SH-90377"):visible').first()
    await expect(reema).toContainText(c.reema)
    await expect(reema.locator('[data-slot="shipment-status"]')).toHaveText(c.lateDay)
    await expect(reema.locator('[data-slot="shipment-status"]')).toHaveAttribute('data-tone', 'destructive')
    if (wide) await expect(reema).toContainText(c.zoneLine)
    const today = root.locator('[data-row="SH-90302"]:visible, tr:has-text("SH-90302"):visible').first()
    await expect(today.locator('[data-slot="shipment-status"]')).toHaveText(c.lateToday)
    await expect(today.locator('[data-slot="shipment-status"]')).toHaveAttribute('data-tone', 'warning')

    const search = root.getByPlaceholder(c.search).first()
    if (await search.isVisible()) {
      await search.fill('OR-00000')
      await expect(root.locator('[data-slot="shipping-no-results"]')).toContainText(c.noResults)
      await root.getByRole('button', { name: c.clear }).last().click()
      await expect(root.getByTestId('shipping-count').first()).toHaveText(c.count)
    }

    await root.getByRole('link', { name: new RegExp(c.reema) }).first().click()
    await expect(page).toHaveURL(/\/shipping\/SH-90377\/?$/)
  })

  test(`${locale}: late — alert, order, SH-90302 ⋯ → Notify → toast → notified + Send log`, async ({ page }) => {
    await page.goto(`${locale}/shipping/?tab=late`, { waitUntil: 'networkidle' })
    const root = page.locator('[data-slot="shipping-late"]:visible').first()
    const wide = isWide(page)
    if (wide) await expect(root.locator('[data-slot="shipping-late-alert"]')).toHaveText(c.lateAlert)
    else {
      await expect(root.locator('[data-slot="shipping-late-alert"]:visible')).toHaveCount(0)
      await expect(page.locator('[data-tour="page-export"]:visible')).toHaveCount(0)
      const ids = await root.locator('li[data-row]:visible').evaluateAll((els) => els.map((e) => e.getAttribute('data-row')))
      expect(ids).toEqual(['SH-90377', 'SH-90302', 'SH-90288'])
    }

    // ≥ 1024 the row ⋯; at 768 (cards, no ⋯ drawn) the card opens the page and its round primary.
    if (wide) await rowMenu(page, 'SH-90302', c.notifyMenu)
    else {
      await page.goto(`${locale}/shipping/SH-90302/`, { waitUntil: 'networkidle' })
      await pageAction(page, 'primary', c.notifyMenu)
    }
    const dialog = page.getByTestId('shipping-notify')
    await expect(dialog).toContainText(c.notifyTitle)
    await expect(dialog.locator('[data-channel="email"] [role="checkbox"]')).not.toBeChecked()
    await dialog.getByRole('button', { name: c.send, exact: true }).click()
    await expect(toast(page, c.toastMale)).toContainText(c.toastChannels)
    const state = await stored(page)
    const s = state.data.shipments.find((x) => x.id === 'SH-90302')
    expect(s.late.patientNotified).toBe(true)
    expect(state.data.messages.some((m) => m.shipmentId === 'SH-90302' && m.id === 'MS-7731956')).toBe(true)
    expect(state.data.messages.some((m) => m.id === 'MS-7731955')).toBe(false)
  })

  test(`${locale}: late empty (?state=empty) → Empty + «شوف الشحنات» → Shipments`, async ({ page }) => {
    await page.goto(`${locale}/shipping/?tab=late&state=empty`, { waitUntil: 'networkidle' })
    const empty = page.locator('[data-slot="shipping-late-empty"]:visible').first()
    await expect(empty).toContainText(c.emptyTitle)
    await empty.getByRole('link', { name: c.emptyAction }).click()
    await expect(page).toHaveURL(/\/shipping\/?\?tab=shipments/)
  })

  test(`${locale}: SH-90377 — alert, tracking, cards, action order; notify, open ticket (NB-T-2328), print`, async ({ page }) => {
    await page.goto(`${locale}/shipping/SH-90377/`, { waitUntil: 'networkidle' })
    const root = page.locator('[data-slot="shipment-page"]:visible').first()
    await expect(root.locator('[data-slot="shipment-alert"]')).toHaveText(c.detailAlert)
    const tl = root.locator('[data-slot="activity-timeline"]')
    for (const s of c.steps) await expect(tl).toContainText(s)
    await expect(tl.locator('li').nth(4)).toHaveAttribute('data-state', 'current')
    await expect(tl.locator('li').nth(4)).toContainText(c.secondAttempt)
    await expect(tl.locator('li').nth(3)).toHaveAttribute('data-state', 'done')
    await expect(root.locator('[data-slot="shipment-order"]')).toContainText('OR-55844')
    await expect(root.locator('[data-slot="shipment-order"]')).toContainText(c.pharmacy)
    await expect(root.locator('[data-slot="shipment-order"]')).toContainText(c.items)
    await expect(root.locator('[data-slot="shipment-order"]')).toContainText(c.fee)
    await expect(root.locator('[data-slot="shipment-waybill"]')).toContainText('AWB 4471 2098 113')
    await expect(root.locator('[data-slot="shipment-waybill"]')).toContainText(c.carrier)
    await expect(root.locator('[data-slot="shipment-waybill"]')).toContainText(c.weight)
    await expect(root.locator('[data-slot="shipment-patient"]')).toContainText('+966 54 ••• 7720')
    await expect(root.locator('[data-slot="shipment-patient"]')).toContainText(c.lastMessage)

    if (isWide(page)) {
      // Visual order left → right: AR = Print · Open ticket · Notify (Notify rightmost); EN the same order, primary last.
      const buttons = page.locator('[data-slot="page-actions"]:visible button:visible')
      const boxes = await buttons.evaluateAll((els) => els.map((e) => ({ x: e.getBoundingClientRect().left, t: e.textContent.trim() })))
      const ltr = boxes.sort((a, b) => a.x - b.x).map((b) => b.t)
      expect(ltr).toEqual(locale === 'ar' ? [...c.actionOrder].reverse() : c.actionOrder)
      const heights = await buttons.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)))
      expect(new Set(heights).size).toBe(1)
    }

    await pageAction(page, 'primary', c.notifyMenu)
    const dialog = page.getByTestId('shipping-notify')
    await expect(dialog.locator('textarea')).toHaveValue(c.notifyText)
    await dialog.getByRole('button', { name: c.send, exact: true }).click()
    await expect(toast(page, c.toastFemale)).toBeVisible()

    await pageAction(page, 'secondary', c.openTicket)
    const ticket = page.getByTestId('shipping-ticket')
    await expect(ticket).toContainText('SH-90377')
    await expect(ticket).toContainText(c.ticketTeam)
    await ticket.getByRole('button', { name: c.ticketConfirm, exact: true }).click()
    await expect(toast(page, c.ticketToast)).toContainText('NB-T-2328')
    await expect(toast(page, c.ticketToast)).toContainText(c.ticketTeam)

    await pageAction(page, 'export', c.print)
    await expect(toast(page, c.printToast)).toContainText('AWB 4471 2098 113')

    const state = await stored(page)
    expect(state.data.tickets.find((t) => t.id === 'NB-T-2328')).toMatchObject({ shipmentId: 'SH-90377', category: 'shipping', ownerId: 'AD-02' })

    // M2: the ticket shows the subject from the shipment, the note as an internal staff note, and links back.
    await page.goto(`${locale}/bookings/tickets/NB-T-2328/`, { waitUntil: 'networkidle' })
    const detail = page.locator('[data-slot="ticket-detail"]')
    await expect(detail).toContainText(c.ticketSubject)
    const first = detail.locator('[data-slot="ticket-message"]').first()
    await expect(first).toHaveAttribute('data-kind', 'note')
    await expect(first).toContainText(c.internalNote)
    const source = detail.locator('[data-slot="ticket-source"]:visible')
    await expect(source).toContainText(c.linkedShipment)
    await expect(source).toContainText('SH-90377')
    await source.getByRole('link').click()
    await expect(page).toHaveURL(/\/shipping\/SH-90377\/?$/)
  })

  test(`${locale}: zones — ZN-01 → Edit (22 / 20 / 15 Rajab) → Confirm → toast → pending + AU-20931; New zone → ZN-05`, async ({ page }) => {
    await page.goto(`${locale}/shipping/?tab=zones`, { waitUntil: 'networkidle' })
    const root = page.locator('[data-slot="shipping-zones"]:visible').first()
    if (isWide(page)) await expect(root).toContainText(c.zonesAlert)
    await expect(root).toContainText(c.riyadhMeta)
    await rowMenu(page, 'ZN-01', c.editFees)
    const edit = page.getByTestId('zone-edit')
    await expect(edit).toContainText(c.editTitle)
    await expect(edit.locator('input').first()).toHaveValue('22')
    await expect(edit.locator('input').nth(1)).toHaveValue('20')
    await expect(edit).toContainText(c.gregorian)
    await expect(edit.locator('[data-slot="zone-vat-split"]')).toHaveText(c.vat)
    await edit.getByRole('button', { name: c.continue, exact: true }).click()
    const confirm = page.getByTestId('zone-confirm')
    await expect(confirm).toContainText(c.confirmTitle)
    await expect(confirm).toContainText(c.confirmBody)
    await confirm.getByRole('button', { name: c.changeFees, exact: true }).click()
    await expect(toast(page, c.feesToast)).toContainText(c.feesToastBody)
    await expect(root).toContainText(c.pending)
    let state = await stored(page)
    expect(state.data.zones.find((z) => z.id === 'ZN-01').pendingFees).toMatchObject({ sameDay: 2200, from: '2026-12-24', auditId: 'AU-20931' })
    expect(state.data.audit.find((a) => a.id === 'AU-20931')).toMatchObject({ action: 'zone.fee', at: '2026-12-17T09:12:00+03:00' })

    // M1: reopening the scheduled change → nothing edited → «كمّل» disabled (no second audit).
    await rowMenu(page, 'ZN-01', c.editFees)
    await expect(edit.locator('input').first()).toHaveValue('22')
    await expect(edit.getByRole('button', { name: c.continue, exact: true })).toBeDisabled()
    await page.keyboard.press('Escape')
    await expect(edit).toBeHidden()

    await pageAction(page, 'primary', c.newZone)
    const add = page.getByTestId('zone-new')
    await add.getByLabel(c.zoneName).fill(c.qassim)
    await add.getByRole('combobox', { name: c.cities }).click()
    await page.getByRole('option', { name: c.city }).or(page.getByRole('checkbox', { name: c.city })).first().click()
    // Popover (≥ 768): ticks apply at once, Escape closes it; Bottom Sheet (< 768): «اعتمد (1)» commits.
    const apply = page.getByRole('button', { name: /اعتمد|Apply/ })
    if (await apply.isVisible()) await apply.click()
    else await page.keyboard.press('Escape')
    await expect(add).toBeVisible()
    await add.getByLabel(c.nextDay).fill('30')
    await add.getByRole('button', { name: c.addZone, exact: true }).click()
    await expect(toast(page, c.zoneToast)).toContainText('ZN-05')
    await expect(toast(page, c.zoneToast)).toContainText(c.zoneToastBody)
    state = await stored(page)
    expect(state.data.zones.find((z) => z.id === 'ZN-05')).toMatchObject({ nextDayOnly: true, fees: { sameDay: null, nextDay: 3000 }, status: 'scheduled' })
  })

  test(`${locale}: settings — Save disabled until a change → sentence → toast → audit + last change`, async ({ page }) => {
    await page.goto(`${locale}/shipping/?tab=settings`, { waitUntil: 'networkidle' })
    const root = page.locator('[data-slot="shipping-settings"]:visible').first()
    await expect(root.locator('[data-slot="shipping-last-change"]')).toContainText(c.lastChange)
    await expect(root.locator('[data-slot="shipping-oto"]')).toContainText(c.oto)
    await expect(root.locator('[data-slot="shipping-oto"]')).toContainText('nabdi-ops')
    await expect(page.locator('[data-tour="page-primary"]:visible').first()).toBeDisabled()

    await root.getByRole('combobox', { name: c.cutoff }).click()
    await page.getByRole('option', { name: c.cutoffOption, exact: true }).click()
    await expect(root).toHaveAttribute('data-dirty', 'true')
    await pageAction(page, 'primary', c.saveSettings)
    const confirm = page.getByTestId('shipping-settings-confirm')
    await expect(confirm).toContainText(c.saveBody)
    await confirm.getByRole('button', { name: c.saveConfirm, exact: true }).click()
    await expect(toast(page, c.settingsToast)).toBeVisible()
    await expect(page.locator('[data-tour="page-primary"]:visible').first()).toBeDisabled()
    const state = await stored(page)
    expect(state.data.shippingSettings.sameDayCutoff).toBe('14:30')
    expect(state.data.audit[0]).toMatchObject({ action: 'shipping.settings', appliesFrom: '2026-12-18' })
    expect(state.data.shippingSettings.lastChangeId).toBe(state.data.audit[0].id)
    // S2 + S3: neutral audit wording; the link opens that entry; S5-style focus stays on the tab root.
    const last = root.locator('[data-slot="shipping-last-change"]')
    await expect(last).toContainText(c.newLastChange)
    await expect(last.getByRole('link')).toHaveAttribute('href', new RegExp(`/settings/audit/${state.data.audit[0].id}/?$`))
  })

  test(`${locale}: ?as=auditor — export open; New zone, Save, Notify disabled with the tooltip`, async ({ page }) => {
    await page.goto(`${locale}/shipping/?tab=zones&as=auditor`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-tour="page-primary"]:visible').first()).toHaveAttribute('data-disabled-reason', c.denyNewZone)
    await page.goto(`${locale}/shipping/?tab=settings&as=auditor`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-tour="page-primary"]:visible').first()).toHaveAttribute('data-disabled-reason', c.denySettings)
    await page.goto(`${locale}/shipping/SH-90377/?as=auditor`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-tour="page-primary"]:visible').first()).toHaveAttribute('data-disabled-reason', c.denyNotify)
    if (isWide(page)) {
      await page.goto(`${locale}/shipping/?as=auditor`, { waitUntil: 'networkidle' })
      const exp = page.locator('[data-tour="page-export"]:visible').first()
      await expect(exp).toBeEnabled()
      await expect(exp).not.toHaveAttribute('data-disabled-reason', /.+/)
    }
  })

  test(`${locale}: ?as=operations — New zone disabled (finance manager + super only)`, async ({ page }) => {
    await page.goto(`${locale}/shipping/?tab=zones&as=operations`, { waitUntil: 'networkidle' })
    const primary = page.locator('[data-tour="page-primary"]:visible').first()
    await expect(primary).toHaveAttribute('data-disabled-reason', /.+/)
    if (c.denyZone) await expect(primary).toHaveAttribute('data-disabled-reason', c.denyZone)
  })
}
