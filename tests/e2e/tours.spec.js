// Wave 10 guided tours (brief §6j, docs/WAVE10_MAP.md §2): the Help card lists each role's tours (super vs auditor, ?as=
// views), «جولة سريعة» and /help?tour=start start the quick tour, and four tours run end to end with the real controls on
// the static build: sign-in (AR 1440 · EN 768; it never signs the admin out, lead decision 6), provider-request (super),
// ticket (support) and settlement-approve as the finance manager. Each checks the done card + the progress in the store.
import { test, expect } from '@playwright/test'

const KEY = 'nabdi-admin:v1'
const UI = {
  ar: { next: 'التالي', finish: 'خلّصنا', close: 'سكّر', doneTitle: 'كفو! خلّصت الجولة', all: /كل الجولات/ },
  en: { next: 'Next', finish: 'Finish', close: 'Close', doneTitle: 'Nice! Tour finished', all: /All tours/ },
}

function watchErrors(page) {
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => m.type() === 'error' && !/status of 404/.test(m.text()) && errors.push(m.text()))
  return errors
}
const stored = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY)
const desktop = (info) => info.project.name === 'desktop'
const card = (page) => page.locator('[data-tour-card]')
const vis = (page, sel) => page.locator(`${sel}:visible`).first()

async function atStep(page, tour, step) {
  await expect(page.locator(`[data-tour-step="${tour}:${step}"]`)).toBeVisible({ timeout: 20000 })
}
async function next(page, loc = 'ar') {
  await card(page).getByRole('button', { name: UI[loc].next, exact: true }).click()
}
/** Help › the tour's «ابدأ» (a suggested row, else «كل الجولات (N)» → the Sheet). as = a ?as= role view. */
async function startFromHelp(page, tour, { loc = 'ar', as } = {}) {
  await page.goto(`${loc}/help/${as ? `?as=${as}` : ''}`, { waitUntil: 'networkidle' })
  const help = page.locator('[data-tour="help-tour"]')
  const row = help.locator(`[data-testid="tour-start-${tour}"]`)
  if (await row.count()) await row.click()
  else {
    await help.getByTestId('help-all-tours').click()
    await page.locator(`[role=dialog] [data-testid="tour-start-${tour}"]`).click()
  }
}
async function finish(page, tour, loc = 'ar') {
  const done = page.locator('[data-tour-card="done"]')
  await expect(done).toBeVisible({ timeout: 20000 })
  await expect(done).toContainText(UI[loc].doneTitle)
  await expect.poll(async () => Object.values((await stored(page)).tours ?? {}).some((p) => p.done?.[tour])).toBe(true)
  await done.getByRole('button', { name: UI[loc].close, exact: true }).click()
  await expect(card(page)).toHaveCount(0)
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
  await expect.poll(() => page.evaluate((k) => Boolean(localStorage.getItem(k)), KEY)).toBe(true)
})

test.describe('Help › tours card', () => {
  test('super sees its 4 suggested tours, 24 in all (V1.5 tour 27), with role badges; auditor sees its read list', async ({ page }) => {
    const errors = watchErrors(page)
    await page.goto('ar/help/', { waitUntil: 'networkidle' })
    const help = page.locator('[data-tour="help-tour"]')
    await expect(help).toContainText('جولات تعرّفك على البوابة')
    await expect(help.locator('[data-slot="help-tour-suggested"] [data-tour-row]')).toHaveCount(4)
    for (const k of ['dashboard', 'provider-request', 'rules', 'team']) await expect(help.locator(`[data-tour-row="${k}"]`)).toBeVisible()
    await expect(help.locator('[data-tour-row="team"]')).toContainText('مدقق / مطّلع · قراءة')
    await expect(help.getByTestId('help-all-tours')).toHaveText(/كل الجولات \(24\)/)
    await help.getByTestId('help-all-tours').click()
    const sheet = page.getByRole('dialog')
    await expect(sheet.locator('[data-tour-row]')).toHaveCount(24)
    await expect(sheet.locator('[data-tour-row="home-visit"]')).toBeVisible()
    await expect(sheet.locator('[data-tour-row="settlement-approve"]')).toHaveCount(0)
    await page.keyboard.press('Escape')

    await page.goto('ar/help/?as=auditor', { waitUntil: 'networkidle' })
    await expect(help.getByTestId('help-all-tours')).toHaveText(/كل الجولات \(5\)/)
    await expect(help.locator('[data-tour-row="provider-request"]')).toHaveCount(0)
    await expect(help.locator('[data-tour-row="reports"]')).toBeVisible()
    await help.getByTestId('help-all-tours').click()
    await expect(page.getByRole('dialog').locator('[data-tour-row]')).toHaveCount(5)
    await expect(page.getByRole('dialog').locator('[data-tour-row="provider-commission"]')).toHaveCount(0) // flow 4: finance manager, super
    await expect(page.getByRole('dialog').locator('[data-tour-row="team"]')).toBeVisible()
    await expect(page.getByRole('dialog').locator('[data-tour-row="home-visit"]')).toHaveCount(0) // V1.5: no tour 27 for the auditor
    expect(errors).toEqual([])
  })

  test('«جولة سريعة» and /help?tour=start start the role’s quick tour', async ({ page }) => {
    await page.goto('ar/help/', { waitUntil: 'networkidle' })
    await page.getByTestId('help-quick-tour').click()
    await expect(card(page)).toHaveAttribute('data-tour-step', /^dashboard:/, { timeout: 15000 })
    await page.keyboard.press('Escape')
    await expect(card(page)).toHaveCount(0)
    await page.goto('ar/help/?tour=start&as=support', { waitUntil: 'networkidle' })
    await expect(card(page)).toHaveAttribute('data-tour-step', /^dashboard:/, { timeout: 15000 })
  })
})

test('T1 sign-in: over the live session, code → Dashboard (AR 1440 · EN 768)', async ({ page }, info) => {
  const loc = desktop(info) ? 'ar' : 'en'
  const errors = watchErrors(page)
  await startFromHelp(page, 'sign-in', { loc })
  await expect(page).toHaveURL(new RegExp(`/${loc}/sign-in/?$`), { timeout: 15000 })
  await atStep(page, 'sign-in', 'form')
  await next(page, loc)
  await atStep(page, 'sign-in', 'forgot')
  await next(page, loc)
  await atStep(page, 'sign-in', 'submit')
  await page.locator('[data-tour="sign-in-submit"]').click()
  await expect(page).toHaveURL(/\/sign-in\/verify/, { timeout: 15000 })
  await atStep(page, 'sign-in', 'code')
  await page.locator('[data-tour="verify-code-otp"]').fill('123456')
  await next(page, loc)
  await atStep(page, 'sign-in', 'verify')
  await page.locator('[data-tour="verify-submit"]').click()
  await expect(page).toHaveURL(new RegExp(`/${loc}/?$`), { timeout: 15000 })
  await atStep(page, 'sign-in', 'dashboard')
  await next(page, loc)
  await atStep(page, 'sign-in', 'session')
  await card(page).getByRole('button', { name: UI[loc].finish, exact: true }).click()
  await finish(page, 'sign-in', loc)
  expect((await stored(page)).session.signedIn).toBe(true)
  expect(errors).toEqual([])
})

test('T2 provider-request (super): invite, open a request, reminder, verify a document', async ({ page }, info) => {
  const errors = watchErrors(page)
  await startFromHelp(page, 'provider-request')
  await atStep(page, 'provider-request', 'newTab')
  await next(page)
  await atStep(page, 'provider-request', 'invite')
  await vis(page, '[data-tour="page-primary"]').click()
  await atStep(page, 'provider-request', 'inviteSend')
  await page.getByTestId('invite-provider-dialog').locator('[data-tour="dialog-confirm"]').click()
  await atStep(page, 'provider-request', 'openRow')
  await vis(page, '[data-tour="provider-row"]').locator('a').first().click()
  await expect(page).toHaveURL(/\/providers\/requests\/PR-0142/)
  await atStep(page, 'provider-request', 'missing')
  await next(page)
  await atStep(page, 'provider-request', 'remind')
  if (desktop(info)) await vis(page, '[data-tour="page-secondary"]').click()
  else {
    await vis(page, '[data-tour="page-more"]').click()
    await page.locator('[role=menu] [data-tour="request-reminder"]').click()
  }
  await atStep(page, 'provider-request', 'remindSend')
  await page.getByRole('dialog').locator('[data-tour="dialog-confirm"]').click()
  await atStep(page, 'provider-request', 'review')
  await expect(page).toHaveURL(/\/providers\/requests\/PR-0146/, { timeout: 15000 })
  await vis(page, '[data-tour="request-doc"]').getByRole('button').first().click()
  await atStep(page, 'provider-request', 'verify')
  await page.getByRole('dialog').locator('[data-tour="doc-verify"]').click()
  await atStep(page, 'provider-request', 'reject')
  await card(page).getByRole('button', { name: UI.ar.finish, exact: true }).click()
  await finish(page, 'provider-request')
  expect(errors).toEqual([])
})

test('T10 ticket (support): reply, reassign, escalate, resolve and tell the person', async ({ page }, info) => {
  const errors = watchErrors(page)
  await startFromHelp(page, 'ticket', { as: 'support' })
  await atStep(page, 'ticket', 'list')
  await next(page)
  await atStep(page, 'ticket', 'open')
  await vis(page, '[data-row="NB-T-2304"]').locator('a').first().click()
  await expect(page).toHaveURL(/\/bookings\/tickets\/NB-T-2304/)
  await atStep(page, 'ticket', 'reply')
  await vis(page, 'textarea[data-tour="ticket-composer"]').fill('شكرًا، نتابع طلبك')
  await next(page)
  await atStep(page, 'ticket', 'send')
  await vis(page, '[data-tour="ticket-send"]').click()
  const fromMore = async (name) => {
    await vis(page, '[data-tour="page-more"]').click()
    await page.getByRole('menuitem', { name }).click()
  }
  await atStep(page, 'ticket', 'reassign')
  if (desktop(info)) await vis(page, '[data-tour="page-export"]').click()
  else await fromMore('غيّر المسؤول')
  await atStep(page, 'ticket', 'reassignConfirm')
  await page.locator('[data-testid="reassign-ticket-dialog"] [data-tour="dialog-confirm"]').click()
  await atStep(page, 'ticket', 'escalate')
  if (desktop(info)) await vis(page, '[data-tour="page-secondary"]').click()
  else await fromMore('صعّد')
  await atStep(page, 'ticket', 'escalateConfirm')
  await page.locator('[data-testid="escalate-ticket-dialog"] [data-tour="dialog-confirm"]').click()
  await atStep(page, 'ticket', 'resolve')
  await vis(page, '[data-tour="page-primary"]').click()
  await atStep(page, 'ticket', 'channels')
  await next(page)
  await atStep(page, 'ticket', 'resolveConfirm')
  await page.locator('[data-testid="resolve-ticket-dialog"] [data-tour="dialog-confirm"]').click()
  await finish(page, 'ticket')
  const s = await stored(page)
  expect(s.data.tickets.find((t) => t.id === 'NB-T-2304').status).toBe('resolved')
  expect(errors).toEqual([])
})

test('T13 settlement-approve (finance manager): the run’s remaining stages, then approve & transfer', async ({ page }) => {
  test.setTimeout(90000)
  const errors = watchErrors(page)
  await startFromHelp(page, 'settlement-approve', { as: 'financeManager' })
  await expect(page).toHaveURL(/\/finance\/settlements\/ST-1448-28/, { timeout: 15000 })
  await atStep(page, 'settlement-approve', 'open')
  await next(page)
  await atStep(page, 'settlement-approve', 'start')
  await vis(page, '[data-tour="page-primary"]').click()
  await atStep(page, 'settlement-approve', 'post')
  await vis(page, '[data-tour-fallback~="run-post-wafeq"]').click()
  await atStep(page, 'settlement-approve', 'postConfirm')
  await page.getByRole('dialog').locator('[data-tour="dialog-confirm"]').click()
  await atStep(page, 'settlement-approve', 'bankFile')
  await vis(page, '[data-tour="run-bank-file"]').click()
  await atStep(page, 'settlement-approve', 'bankConfirm')
  await page.getByTestId('bank-file-confirm').click()
  await atStep(page, 'settlement-approve', 'statements')
  await vis(page, '[data-tour="run-statements"]').click()
  await atStep(page, 'settlement-approve', 'statementsConfirm')
  await page.getByTestId('send-statements-confirm').click()
  await atStep(page, 'settlement-approve', 'approve')
  await vis(page, '[data-tour-fallback~="run-approve"]').click()
  await atStep(page, 'settlement-approve', 'confirm')
  await page.getByTestId('approve-transfer-confirm').click()
  await atStep(page, 'settlement-approve', 'transferred')
  await expect(vis(page, '[data-tour="run-transferred"]')).toBeVisible()
  await card(page).getByRole('button', { name: UI.ar.finish, exact: true }).click()
  await finish(page, 'settlement-approve')
  const s = await stored(page)
  expect(s.data.settlements.find((x) => x.id === 'ST-1448-28').status).toBe('transferred')
  expect(errors).toEqual([])
})

test('T13 as finance: a read walk-through (approve is the finance manager’s)', async ({ page }, info) => {
  test.skip(!desktop(info), 'walked at 1440')
  await startFromHelp(page, 'settlement-approve', { as: 'finance' })
  await atStep(page, 'settlement-approve', 'open')
  await next(page)
  // Read walk-through: the locked approve button is explained (approveRead), never «اضغط» (WAVE10_REVIEW m8). Not sent for
  // approval yet, so the step explains where the button shows; Next carries on.
  await atStep(page, 'settlement-approve', 'approveRead')
  await expect(card(page)).not.toContainText('راجع المبلغ وعدد المزودين، واضغط')
  await next(page)
  await atStep(page, 'settlement-approve', 'waiting')
  await card(page).getByRole('button', { name: UI.ar.finish, exact: true }).click()
  // The done card says what a read run did (m1), not «اعتمدت التسوية».
  const done = page.locator('[data-tour-card="done"]')
  await expect(done).toContainText('مشيت على خطوات التسوية')
  await expect(done).not.toContainText('اعتمدت التسوية')
  await finish(page, 'settlement-approve')
})

test('T24 reports (auditor): year, custom period (never stuck), Esc steps back, export (AR 1440 · EN 768)', async ({ page }, info) => {
  test.setTimeout(90000)
  const loc = desktop(info) ? 'ar' : 'en'
  const errors = watchErrors(page)
  await startFromHelp(page, 'reports', { loc, as: 'auditor' })
  await atStep(page, 'reports', 'period')
  await next(page, loc)
  await atStep(page, 'reports', 'year')
  await vis(page, '[data-tour="tab-1447"]').click()
  await expect(page).toHaveURL(/period=1447/)
  await atStep(page, 'reports', 'custom')
  await vis(page, '[data-tour="tab-custom"]').click()
  // B1: the dialog opening completes the step (Radix tabs activate on mousedown; no click lands on the tab).
  await expect(page.getByTestId('reports-choose')).toBeVisible()
  await atStep(page, 'reports', 'dates')
  // m2: Esc inside the dialog steps the tour back to the step that opened it; pressing the active tab reopens it.
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('reports-choose')).toHaveCount(0)
  await atStep(page, 'reports', 'custom')
  await vis(page, '[data-tour="tab-custom"]').click()
  await expect(page.getByTestId('reports-choose')).toBeVisible()
  await atStep(page, 'reports', 'dates')
  await next(page, loc)
  await atStep(page, 'reports', 'show')
  await page.getByTestId('reports-choose').locator('[data-tour="dialog-confirm"]').click()
  await atStep(page, 'reports', 'export')
  // The tour exports from the 1447 tab (the drawn sample range, Muharram–Safar 1448, would export too).
  await vis(page, '[data-tour="tab-1447"]').click()
  await expect(page).toHaveURL(/period=1447/)
  await atStep(page, 'reports', 'export')
  await vis(page, '[data-tour="page-primary"]').click()
  await atStep(page, 'reports', 'format')
  await next(page, loc)
  await atStep(page, 'reports', 'download')
  await page.getByTestId('reports-export').locator('[data-tour="dialog-confirm"]').click()
  await finish(page, 'reports', loc)
  expect(errors).toEqual([])
})
