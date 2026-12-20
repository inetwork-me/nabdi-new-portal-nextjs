// Ticket detail + dialogs (brief §6e, §6g; WAVE4_MAP §5, §6, §9.1–9.4, §10): NB-T-2304 AR/EN shows the drawn thread and
// the computed «باقي 3 ساعات»; a reply adds a bubble; Resolve → «محلولة» and the composer closes; NB-T-2309 shows the
// automatic escalation alert; New ticket from the Tickets tab gets the next free id (NB-T-2327, not Figma's NB-T-2318);
// a role without ticket.handle (?as=finance) sees the actions disabled with the role tooltip. Runs against the static
// build (serve:pages on 3601, playwright.config.mjs). Below 1024 the page top folds into a round primary + ⋯, so action
// buttons are found by their tour ids with :visible.
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const primary = (page) => page.locator('[data-tour="page-primary"]:visible').first()
const desktop = () => test.info().project.name === 'desktop'

const COPY = {
  ar: {
    subject: 'طلب صيدلية وصل ناقص',
    userMsg: 'الطلب وصل بدون الكريم المرطب، والمبلغ انخصم كامل.',
    note: 'كلّمت الصيدلية، الكريم خلص من فرع الياسمين.',
    left: 'باقي 3 ساعات',
    ends: '8 رجب · 8:02 م',
    escalatesTo: 'نوال الحربي · قائدة الدعم',
    placeholder: 'اكتب ردّك للمستخدم…',
    send: 'أرسل الرد',
    replyToast: 'أرسلنا ردّك لنورة',
    resolveSubmit: 'حلّ وأبلغها',
    resolveToast: 'حلّينا التذكرة وأبلغنا نورة',
    resolved: 'محلولة',
    escalated: 'متصعّدة',
    alert: 'خلص وقت الرد قبل ساعة و50 دقيقة، فصعّدناها تلقائي لنوال الحربي، وأبلغنا فهد الشمري.',
    newSubmit: 'افتح التذكرة',
    user: 'المستخدم',
    userOption: 'خالد المطيري',
    category: 'التصنيف',
    details: 'الوصف',
    newToast: 'فتحنا التذكرة NB-T-2327',
    deny: 'الدعم والعمليات والمشرف العام بس يتعاملون مع التذاكر',
    providerMessage: 'رسالة للمزود',
    providerSubmit: 'حلّ وأبلغ المزود',
    survey: 'رضاه',
  },
  en: {
    subject: 'Pharmacy order arrived incomplete',
    userMsg: 'The order came without the moisturising cream, and she was charged in full.',
    note: 'I called the pharmacy: the cream ran out at the Al Yasmin branch.',
    left: '3 hours left',
    ends: '8 Rajab · 8:02 pm',
    escalatesTo: 'Nawal Al-Harbi · Support lead',
    placeholder: 'Write your reply to the user…',
    send: 'Send reply',
    replyToast: 'Reply sent to Noura',
    resolveSubmit: 'Resolve and tell her',
    resolveToast: 'Ticket resolved and Noura told',
    resolved: 'Resolved',
    escalated: 'Escalated',
    alert: 'Response time ran out 1 hour 50 minutes ago, so we escalated it to Nawal Al-Harbi, and told Fahad Al-Shammari.',
    newSubmit: 'Open ticket',
    user: 'User',
    userOption: 'Khalid Al-Mutairi',
    category: 'Class',
    details: 'Description',
    newToast: 'Ticket NB-T-2327 opened',
    deny: 'Only Support, Operations and the super admin can handle tickets',
    providerMessage: 'Message to the provider',
    providerSubmit: 'Resolve and tell the provider',
    survey: 'how happy',
  },
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: NB-T-2304 shows the thread, the trail and the computed time left`, async ({ page }) => {
    await page.goto(`${locale}/bookings/tickets/NB-T-2304/`, { waitUntil: 'networkidle' })
    const detail = page.locator('[data-slot="ticket-detail"]')
    await expect(detail).toHaveAttribute('data-ticket', 'NB-T-2304')
    await expect(page.locator('[data-slot="breadcrumb-page"]').last()).toContainText('NB-T-2304')
    await expect(page.locator('[data-slot="ticket-header"]')).toContainText(c.subject)
    const thread = page.locator('[data-slot="ticket-messages"] [data-slot="ticket-message"]')
    await expect(thread).toHaveCount(4)
    await expect(thread.nth(0)).toContainText(c.userMsg)
    await expect(thread.nth(2)).toHaveAttribute('data-kind', 'note')
    await expect(thread.nth(2)).toContainText(c.note)
    const response = page.locator('[data-slot="ticket-response"]')
    await expect(response).toContainText(c.left)
    await expect(response).toContainText(c.ends)
    await expect(response).toContainText(c.escalatesTo)
    const trail = page.locator('[data-slot="ticket-trail"] li')
    await expect(trail).toHaveCount(5)
    await expect(trail.nth(3)).toHaveAttribute('data-state', 'current')
    await expect(trail.nth(3)).toContainText(c.left)
    await expect(trail.nth(4)).toHaveAttribute('data-state', 'future')
    await expect(page.locator('[data-slot="ticket-linked"] a[href*="/bookings/orders/OR-11846"]')).toBeVisible()
  })

  test(`${locale}: a reply adds a bubble, then Resolve closes the ticket`, async ({ page }) => {
    await page.goto(`${locale}/bookings/tickets/NB-T-2304/`, { waitUntil: 'networkidle' })
    const thread = page.locator('[data-slot="ticket-messages"] [data-slot="ticket-message"]')
    await page.getByPlaceholder(c.placeholder).fill(locale === 'ar' ? 'هلا نورة، نتابع مع الصيدلية' : 'Hi Noura, we are on it')
    await page.locator('[data-slot="reply-composer"]').getByRole('button', { name: c.send }).click()
    await expect(toast(page, c.replyToast)).toBeVisible()
    await expect(thread).toHaveCount(5)
    await expect(thread.nth(4)).toHaveAttribute('data-kind', 'staff')

    await primary(page).click()
    const dialog = page.getByTestId('resolve-ticket-dialog')
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: c.resolveSubmit }).click()
    await expect(toast(page, c.resolveToast)).toBeVisible()
    await expect(page.locator('[data-slot="ticket-detail"]')).toHaveAttribute('data-status', 'resolved')
    await expect(page.locator('[data-slot="ticket-header"] [data-status="resolved"]')).toHaveText(c.resolved)
    await expect(page.locator('[data-slot="ticket-closed"]')).toBeVisible()
    await expect(page.locator('[data-slot="reply-composer"]')).toHaveCount(0)
    await expect(thread).toHaveCount(6)

    const state = JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))
    const t = state.data.tickets.find((x) => x.id === 'NB-T-2304')
    expect(t.status).toBe('resolved')
    expect(state.log.find((e) => e.type === 'ticketResolve').channels).toEqual(['sms', 'whatsapp', 'app'])
  })

  test(`${locale}: NB-T-2309 shows the automatic escalation alert`, async ({ page }) => {
    await page.goto(`${locale}/bookings/tickets/NB-T-2309/`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="ticket-header"]')).toContainText(c.escalated)
    await expect(page.locator('[data-slot="ticket-escalation-alert"]')).toContainText(c.alert)
    const trail = page.locator('[data-slot="ticket-trail"] li')
    await expect(trail).toHaveCount(5)
    await expect(trail.last()).toHaveAttribute('data-state', 'current')
    await expect(page.locator('[data-slot="ticket-linked"] [data-slot="ticket-request-refund"]')).toHaveCount(0)
  })

  test(`${locale}: New ticket from the Tickets tab gets the next free id`, async ({ page }) => {
    test.skip(!desktop(), 'Selects open as Radix menus at 1440 (Bottom Sheets below 768); id rule covered by the unit test')
    await page.goto(`${locale}/bookings/?tab=tickets`, { waitUntil: 'networkidle' })
    await primary(page).click()
    const dialog = page.getByTestId('new-ticket-dialog')
    await expect(dialog).toBeVisible()
    await dialog.getByLabel(c.user, { exact: true }).click()
    await page.getByRole('option', { name: new RegExp(c.userOption) }).click()
    await dialog.getByLabel(c.details, { exact: true }).fill(locale === 'ar' ? 'الدفع انخصم مرتين' : 'Charged twice')
    // Class: pick the first option (no linked record → nothing is suggested).
    await dialog.getByLabel(c.category, { exact: true }).click()
    await page.getByRole('option').first().click()
    await dialog.getByRole('button', { name: c.newSubmit, exact: true }).click()
    await expect(toast(page, c.newToast)).toBeVisible()
    const state = JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))
    const t = state.data.tickets.find((x) => x.id === 'NB-T-2327')
    expect(t.userId).toBe('U-17320')
    expect(t.status).toBe('open')
  })

  test(`${locale}: ?as=finance sees the ticket actions disabled with the role tooltip`, async ({ page }) => {
    await page.goto(`${locale}/bookings/tickets/NB-T-2304/?as=finance`, { waitUntil: 'networkidle' })
    await expect(primary(page)).toHaveAttribute('aria-disabled', 'true')
    await expect(primary(page)).toHaveAttribute('data-disabled-reason', c.deny)
    if (desktop()) {
      await expect(page.locator('[data-tour="page-secondary"]:visible').first()).toHaveAttribute('data-disabled-reason', c.deny)
      await expect(page.locator('[data-tour="page-export"]:visible').first()).toHaveAttribute('data-disabled-reason', c.deny)
    }
    await expect(page.locator('[data-slot="reply-composer"]')).toHaveAttribute('data-blocked', 'true')
    await expect(page.locator(`[data-slot="reply-composer"] [data-disabled-reason="${c.deny}"]:visible`)).toHaveCount(2)
    // The same fields, read-only: the textarea and the channel rows show, disabled.
    await expect(page.locator('[data-slot="reply-composer"] textarea')).toBeDisabled()
    await expect(page.locator('[data-slot="reply-composer"] [data-slot="channel-choice"]')).toHaveCount(4)
    await expect(page.locator('[data-slot="reply-composer"] [data-slot="channel-choice"][data-disabled]')).toHaveCount(4)
  })

  test(`${locale}: NB-T-2310 (opened by a provider) resolves to the provider by portal · email · SMS`, async ({ page }) => {
    await page.goto(`${locale}/bookings/tickets/NB-T-2310/`, { waitUntil: 'networkidle' })
    const composer = page.locator('[data-slot="reply-composer"]')
    await expect(composer.locator('[data-slot="channel-choice"]')).toHaveCount(3)
    await expect(composer.locator('[data-channel="portal"]')).toBeVisible()
    test.skip(!desktop(), 'Selects open as Radix menus at 1440; the rows are the same below')
    await primary(page).click()
    const dialog = page.getByTestId('resolve-ticket-dialog')
    await expect(dialog).toContainText(c.providerMessage)
    await expect(dialog.locator('[data-slot="channel-choice"]')).toHaveCount(3)
    await expect(dialog.locator('[data-channel="app"]')).toHaveCount(0)
    await expect(dialog).not.toContainText(c.survey)
    await dialog.getByRole('combobox').first().click()
    await page.getByRole('option').first().click()
    await dialog.getByRole('button', { name: c.providerSubmit }).click()
    const state = JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))
    expect(state.log.find((e) => e.type === 'ticketResolve').channels).toEqual(['portal', 'email', 'sms'])
  })
}
