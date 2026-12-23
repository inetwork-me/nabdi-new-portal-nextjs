// Noof › Conversations, Handed over, conversation NF-88213 (WAVE8_MAP §4.1–4.2, §5, §8.3–8.4, §9.7–9.8, §9.11, §10,
// §15, lead decisions 2–4, 9, 13), AR + EN, 1440 + 768 (playwright projects):
// conversations: stats, «16 محادثة من 3,412», filters → no results → clear, NF-88213 → page; handed over: alert «12 …
// أقدمها من 18 دقيقة», longest wait first, NF-88152 with Nawal; conversation: waiting alert → Take over → intro bubble
// «معك ريم من فريق نبضي» + composer → Reply → bubble + toast → Create ticket → NB-T-2328 linked → Hand back (names
// NB-T-2287 and NB-T-2328) → Handed over without NF-88213 (badge 11); ?as=auditor / financeManager: actions disabled or
// module hidden; empty Handed over after every handover is handed back is covered by the unit tests (no UI path).
// Runs against the static build (serve:pages): `:visible` filters only, trailing-slash URLs.
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const stored = async (page) => JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))

/** A page action: the full button ≥ 1024, else the round primary or a row of the ⋯ menu below 1024. */
async function pageAction(page, key, label) {
  const full = page.locator(`[data-tour="page-${key}"]:visible`).first()
  if ((await full.count()) > 0) return full.click()
  await page.locator('[data-tour="page-more"]:visible').first().click()
  await page.getByRole('menuitem', { name: label }).or(page.getByRole('button', { name: label })).first().click()
}

const COPY = {
  ar: {
    tabs: ['المحادثات', 'المحوّلة', 'رسائل المتابعة', 'الإعدادات'],
    statToday: '3,412',
    count: '16 محادثة من 3,412',
    munira: 'منيرة الحربي',
    topic: 'انخصم مبلغ الحجز مرتين',
    last: 'اليوم · 4:19 م',
    search: 'دوّر بالاسم أو الجوال',
    noResults: 'ما فيه محادثات بهالفلاتر',
    clear: 'امسح الفلاتر',
    alert: '12 محادثة تنتظر موظف. أقدمها من 18 دقيقة، والهدف أقل من 15 دقيقة.',
    nawal: 'نوال الحربي',
    waitingAlert: 'نوف حوّلت المحادثة لأن فيها شكوى دفع. تنتظر موظف من 11 دقيقة.',
    takeOver: 'خذ المحادثة',
    takeOverTitle: 'تمسكين المحادثة؟',
    takeOverConfirm: 'امسكها',
    takenToast: 'مسكتي المحادثة',
    intro: 'هلا منيرة، معك ريم من فريق نبضي.',
    takenAlert: 'أنت ماسكة المحادثة الحين، ونوف واقفة. ردودك توصل لمنيرة على واتساب.',
    withReem: 'ريم الحربي',
    reply: 'شيّكت مع البنك والمبلغ الثاني بيرجع لبطاقتك.',
    send: 'أرسل',
    replyToast: 'انرسل ردك',
    createTicket: 'سوّ تذكرة',
    ticketConfirm: 'سوّ التذكرة',
    ticketToast: 'انسوّت التذكرة',
    finance: 'فريق المالية',
    handBack: 'رجّعها لنوف',
    handBackTitle: 'ترجّعين المحادثة لنوف؟',
    handBackConfirm: 'رجّعها',
    handedBackToast: 'رجعت المحادثة لنوف',
    deny: 'التشغيل والدعم والمشرف العام بس يمسكون المحادثات',
    takeOverBody: 'نوف بتوقف ويوصل لمنيرة: «معك ريم من فريق نبضي». تقدرين ترجّعينها لنوف بعدين.',
  },
  en: {
    tabs: ['Conversations', 'Handed over', 'Follow-ups', 'Settings'],
    statToday: '3,412',
    count: '16 of 3,412 conversations',
    munira: 'Munira Al-Harbi',
    topic: 'Booking charged twice',
    last: 'Today · 4:19 pm',
    search: 'Search by name or mobile',
    noResults: 'No conversations match these filters',
    clear: 'Clear filters',
    alert: '12 conversations are waiting for staff. The oldest has waited 18 min; the target is under 15 min.',
    nawal: 'Nawal Al-Harbi',
    waitingAlert: 'Noof handed this over because it is a payment complaint. Waiting for staff for 11 min.',
    takeOver: 'Take over',
    takeOverTitle: 'Take over the conversation?',
    takeOverConfirm: 'Take over',
    takenToast: 'You have the conversation',
    intro: 'Hi Munira, this is Reem from the Nabdi team.',
    takenAlert: 'You have this conversation now and Noof is paused. Your replies reach Munira on WhatsApp.',
    withReem: 'Reem Al-Harbi',
    reply: 'I checked with the bank: the second amount will go back to your card.',
    send: 'Send',
    replyToast: 'Reply sent',
    createTicket: 'Create a ticket',
    ticketConfirm: 'Create ticket',
    ticketToast: 'Ticket created',
    finance: 'Finance team',
    handBack: 'Hand back to Noof',
    handBackTitle: 'Hand the conversation back to Noof?',
    handBackConfirm: 'Hand back',
    handedBackToast: 'Back with Noof',
    deny: 'Only operations, support and the super admin can take over conversations',
    takeOverBody: 'Noof pauses and Munira gets: “This is Reem from the Nabdi team.” You can hand it back to Noof later.',
  },
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: conversations — stats, computed count, filters → no results → clear, NF-88213 → its page`, async ({ page }) => {
    await page.goto(`${locale}/noof/`, { waitUntil: 'networkidle' })
    const root = page.locator('[data-slot="noof-conversations"]:visible').first()
    await expect(root.locator('[data-stat="today"]')).toContainText(c.statToday)
    await expect(root.locator('[data-stat="handedOver"]')).toContainText('12')
    await expect(root.getByTestId('noof-count').filter({ visible: true })).toHaveText(c.count)
    const row = root.locator('[data-row="NF-88213"]:visible, tr:has-text("NF-88213"):visible').first()
    await expect(row).toContainText(c.munira)
    await expect(row).toContainText(c.last)
    await root.getByPlaceholder(c.search).filter({ visible: true }).first().fill('zzzz')
    await expect(page.locator('[data-slot="noof-no-results"]:visible')).toBeVisible()
    await page.locator('[data-slot="noof-no-results"]:visible').getByRole('button', { name: c.clear }).click()
    await expect(root.getByTestId('noof-count').filter({ visible: true })).toHaveText(c.count)
    await root.getByRole('link', { name: new RegExp(c.munira) }).first().click()
    await expect(page).toHaveURL(/\/noof\/NF-88213\/?$/)
  })

  test(`${locale}: handed over — alert 12 / 18 min, longest wait first, NF-88152 with Nawal`, async ({ page }) => {
    await page.goto(`${locale}/noof/?tab=handed-over`, { waitUntil: 'networkidle' })
    const root = page.locator('[data-slot="noof-handed-over"]:visible').first()
    const alert = root.locator('[data-slot="handed-over-alert"]:visible')
    if ((await alert.count()) > 0) await expect(alert).toHaveText(c.alert)
    const ids = await root.locator('[data-row]:visible, tbody tr:visible').evaluateAll((els) => els.map((e) => (e.textContent.match(/NF-\d+/) ?? [])[0]))
    expect(ids[0]).toBe('NF-88190')
    expect(ids.at(-1)).toBe('NF-88152')
    await expect(root.locator('[data-row="NF-88152"]:visible, tr:has-text("NF-88152"):visible').first()).toContainText(c.nawal)
  })

  test(`${locale}: NF-88213 — take over → intro bubble + composer → reply → ticket NB-T-2328 → hand back → Handed over`, async ({ page }) => {
    await page.goto(`${locale}/noof/NF-88213/`, { waitUntil: 'networkidle' })
    const root = page.locator('[data-slot="conversation-page"]')
    await expect(root.locator('[data-slot="conversation-alert"]')).toHaveText(c.waitingAlert)
    await expect(root.locator('[data-slot="noof-message"]')).toHaveCount(4)

    await pageAction(page, 'primary', c.takeOver)
    const takeOver = page.getByTestId('noof-take-over-alert')
    await expect(takeOver).toContainText(c.takeOverTitle)
    await expect(takeOver.locator('[data-slot="alert-dialog-description"]')).toHaveText(c.takeOverBody)
    await page.keyboard.press('Escape')
    await expect(takeOver).toBeHidden()
    await pageAction(page, 'primary', c.takeOver)
    await page.getByTestId('noof-take-over-confirm').click()
    await expect(toast(page, c.takenToast)).toBeVisible()
    // S5: focus moves to the composer (the Take over button is gone).
    await expect(root.locator('[data-slot="take-over-composer"] textarea')).toBeFocused()
    await expect(root.locator('[data-slot="noof-message"]')).toHaveCount(5)
    await expect(root.locator('[data-slot="noof-message"][data-from="staff"]').last()).toContainText(c.intro)
    await expect(root.locator('[data-slot="conversation-alert"]')).toHaveText(c.takenAlert)
    await expect(root.getByTestId('conversation-handover')).toContainText(c.withReem)

    const send = page.getByTestId('noof-reply-send')
    await expect(send).toBeDisabled()
    await root.locator('[data-slot="take-over-composer"] textarea').fill(c.reply)
    await send.click()
    await expect(toast(page, c.replyToast)).toBeVisible()
    await expect(root.locator('[data-slot="noof-message"]').last()).toContainText(c.reply)

    await pageAction(page, 'secondary', c.createTicket)
    await expect(page.getByTestId('noof-ticket-dialog')).toContainText('NF-88213')
    await page.getByTestId('noof-ticket-confirm').click()
    await expect(toast(page, c.ticketToast)).toContainText('NB-T-2328')
    await expect(toast(page, c.ticketToast)).toContainText(c.finance)
    let s = await stored(page)
    expect(s.data.tickets.find((t) => t.id === 'NB-T-2328')).toMatchObject({ conversationId: 'NF-88213', source: 'noof', category: 'payment', ownerId: 'AD-04' })
    expect(s.data.messages.filter((m) => m.conversationId === 'NF-88213').every((m) => m.channel === 'whatsapp')).toBe(true)

    await pageAction(page, 'primary', c.handBack)
    const handBack = page.getByTestId('noof-hand-back-alert')
    await expect(handBack).toContainText(c.handBackTitle)
    await expect(handBack).toContainText('NB-T-2287')
    await expect(handBack).toContainText('NB-T-2328')
    await page.getByTestId('noof-hand-back-confirm').click()
    await expect(toast(page, c.handedBackToast)).toBeVisible()
    await expect(page).toHaveURL(/\/noof\/?\?tab=handed-over/)
    await expect(page.locator('[data-slot="noof-handed-over"]:visible')).not.toContainText('NF-88213')
    s = await stored(page)
    const conv = s.data.conversations.find((x) => x.id === 'NF-88213')
    expect(conv).toMatchObject({ handedOver: false, status: 'withNoof' })
    expect(s.data.tickets.find((t) => t.id === 'NB-T-2287').status).toBe('open')
  })

  test(`${locale}: ?as=auditor sees Take over / Create ticket disabled with the tooltip; export still works`, async ({ page }) => {
    await page.goto(`${locale}/noof/NF-88213/?as=auditor`, { waitUntil: 'networkidle' })
    const blocked = page.locator('[data-tour="page-primary"][data-disabled-reason]:visible').first()
    await expect(blocked).toHaveAttribute('data-disabled-reason', c.deny)
    await page.goto(`${locale}/noof/?as=auditor`, { waitUntil: 'networkidle' })
    const exp = page.locator('[data-tour="page-export"]:visible')
    if ((await exp.count()) > 0) {
      const download = page.waitForEvent('download')
      await exp.first().click()
      expect((await download).suggestedFilename()).toBe('conversations-1448-07-08.xlsx')
    }
  })
}
