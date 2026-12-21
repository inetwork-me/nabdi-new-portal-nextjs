// Wave 1 routes (brief §8 Wave 1): every sidebar item and every tab / section URL loads in AR and EN with its page
// crumb; AR ↔ EN keeps the page (and the tab); a seeded detail id renders; an unknown id goes through 404.html to the
// route's `_` placeholder, gets its real URL back and shows Not found. Runs against `serve:pages` (static export).
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test, expect } from '@playwright/test'

const MSG = {
  ar: JSON.parse(readFileSync(join(process.cwd(), 'messages/ar/pages.json'), 'utf8')),
  en: JSON.parse(readFileSync(join(process.cwd(), 'messages/en/pages.json'), 'utf8')),
}
// Built section pages name themselves from their own namespace crumbs (Supply's EN crumb says «Commissions &
// settlements» where the nav keeps «Commissions»); unbuilt sections fall back to pages.json.
const SECTION_CRUMBS = {
  ar: { supply: JSON.parse(readFileSync(join(process.cwd(), 'messages/ar/supply.json'), 'utf8')).crumbs },
  en: { supply: JSON.parse(readFileSync(join(process.cwd(), 'messages/en/supply.json'), 'utf8')).crumbs },
}

// Mirrors src/components/modules/placeholder/routes.js (kept literal so a renamed tab fails here).
const TABBED = {
  providers: ['new', 'waiting', 'active', 'suspended'],
  users: ['all', 'active', 'blocked'],
  charities: ['new', 'approved', 'rejected'],
  bookings: ['bookings', 'home-visits', 'pharmacy', 'tickets'],
  finance: ['weekly', 'history', 'refunds', 'rules'],
  banners: ['all', 'active', 'scheduled', 'ended'],
  notifications: ['matrix', 'templates', 'campaigns', 'log'],
  shipping: ['shipments', 'late', 'zones', 'settings'],
  noof: ['conversations', 'handed-over', 'follow-ups', 'settings'],
  reports: ['1448', '1447', 'custom'],
  alerts: ['all', 'unread', 'action'],
}
const PARAM = { reports: 'period' }
const SECTIONS = {
  supply: ['overview', 'facilities', 'suppliers', 'orders', 'disputes', 'commissions', 'catalogue', 'noof'],
  settings: ['team', 'roles', 'audit', 'cities', 'vat', 'integrations'],
}
// Sidebar (nav-config) + the two pages outside it (bell → My alerts, user menu → Help).
const SIDEBAR = ['', 'users', 'providers', 'charities', 'bookings', 'finance', 'banners', 'notifications', 'shipping', 'noof', 'supply', 'reports', 'settings', 'alerts', 'help']

const BUILT = ['', 'providers', 'users', 'charities', 'bookings', 'finance', 'supply', 'banners', 'notifications', 'shipping', 'noof', 'settings', 'alerts', 'help', 'reports']
// The current page = the last VISIBLE crumb (WAVE10 §3.3d: below 1024 file C lists end on their tab, «نوف › المحوّلة»).
const crumb = (page) => page.locator('[data-slot="breadcrumb-page"]:visible').last()
const TAB_TAIL = ['banners', 'notifications', 'shipping', 'noof']
const tablet = () => test.info().project.name === 'tablet'
/** The module crumb at 1440; at 768 the tab for the file C lists (default = their first tab). */
const moduleCrumb = (locale, mod, tab) => (tablet() && TAB_TAIL.includes(mod) ? MSG[locale][mod].tabs[tab ?? TABBED[mod][0]] : MSG[locale][mod].title)
const lastCrumb = (locale, mod) => {
  const m = MSG[locale]
  if (mod === '') return m.dashboard.title
  if (SECTIONS[mod]) return m[mod].sections[SECTIONS[mod][0]]
  return moduleCrumb(locale, mod)
}

for (const locale of ['ar', 'en']) {
  test.describe(`routes /${locale}`, () => {
    test('every sidebar item loads with its crumb', async ({ page }) => {
      for (const mod of SIDEBAR) {
        await page.goto(`${locale}/${mod ? `${mod}/` : ''}`)
        await expect(crumb(page)).toHaveText(lastCrumb(locale, mod))
        // Real pages from Wave 2 on (Providers); the rest are still wave placeholders.
        if (!BUILT.includes(mod)) await expect(page.locator('[data-slot="wave-placeholder"]')).toBeVisible()
      }
    })

    test('every tab URL loads with the module crumb and the tab selected', async ({ page }) => {
      for (const [mod, tabs] of Object.entries(TABBED)) {
        for (const tab of tabs) {
          await page.goto(`${locale}/${mod}/?${PARAM[mod] ?? 'tab'}=${tab}`)
          await expect(crumb(page)).toHaveText(moduleCrumb(locale, mod, tab))
          await expect(page.locator('[role="tab"][data-state="active"]')).toContainText(MSG[locale][mod].tabs[tab]) // a tab may also hold its short 768 label (hidden)
        }
      }
    })

    test('every section URL loads with its crumb', async ({ page }) => {
      for (const [mod, keys] of Object.entries(SECTIONS)) {
        for (const key of keys) {
          await page.goto(`${locale}/${mod}/${key}/`)
          await expect(crumb(page)).toHaveText(SECTION_CRUMBS[locale][mod]?.[key] ?? MSG[locale][mod].sections[key])
        }
      }
    })
  })
}

test('AR ↔ EN keeps the page and the tab', async ({ page }) => {
  await page.goto('ar/shipping/?tab=late')
  await expect(crumb(page)).toHaveText(moduleCrumb('ar', 'shipping', 'late'))
  await page.locator('[data-slot="language-switch"]').click()
  await expect(page).toHaveURL(/\/en\/shipping\/?\?tab=late$/)
  await expect(crumb(page)).toHaveText(moduleCrumb('en', 'shipping', 'late'))
  await expect(page.locator('[role="tab"][data-state="active"]')).toContainText(MSG.en.shipping.tabs.late)
  await page.locator('[data-slot="language-switch"]').click()
  await expect(page).toHaveURL(/\/ar\/shipping\/?\?tab=late$/)
  await expect(crumb(page)).toHaveText(moduleCrumb('ar', 'shipping', 'late'))
})

test('AR ↔ EN keeps a section page', async ({ page }) => {
  await page.goto('en/settings/audit/')
  await page.locator('[data-slot="language-switch"]').click()
  await expect(page).toHaveURL(/\/ar\/settings\/audit\/?$/)
  await expect(crumb(page)).toHaveText(MSG.ar.settings.sections.audit)
})

test('a seeded detail id renders', async ({ page }) => {
  // Sara Al-Anazi = AD-07 (WAVE1_SCHEMA admins, Figma 48:6936).
  // Wave 9: the admin page is real now (no more placeholder detail page).
  await page.goto('ar/settings/team/AD-07/')
  await expect(page.locator('[data-slot="admin-card"]:visible')).toBeVisible()
  await expect(crumb(page)).toHaveText('سارة العنزي')
  await expect(page.locator('[data-slot="record-not-found"]')).toHaveCount(0)
})

test('an unknown id lands on the placeholder and shows Not found', async ({ page }) => {
  await page.goto('ar/providers/PR-9999/')
  // 404.html → /ar/providers/_/ → <RestorePath> puts the real URL back.
  await expect(page).toHaveURL(/\/ar\/providers\/PR-9999\/?$/)
  await expect(page.locator('[data-slot="record-not-found"]')).toBeVisible()
  await expect(page.getByText(MSG.ar.notFound.title)).toBeVisible()
  await expect(crumb(page)).toHaveText('PR-9999')
})

test('an unknown statement pair shows Not found', async ({ page }) => {
  await page.goto('en/finance/settlements/ST-0000/statements/PR-0000/')
  await expect(page).toHaveURL(/\/en\/finance\/settlements\/ST-0000\/statements\/PR-0000\/?$/)
  await expect(page.locator('[data-slot="record-not-found"]')).toBeVisible()
})

test('a fixed route renders: new banner', async ({ page }) => {
  await page.goto('en/banners/new/')
  await expect(crumb(page)).toHaveText(MSG.en.banners.actions.new)
})

test('role-only actions stay visible, disabled with the role tooltip', async ({ page }) => {
  await page.goto('ar/settings/team/?as=auditor')
  const blocked = page.locator('[data-disabled-reason="المشرف العام بس يدعو مشرفين"]').filter({ visible: true })
  await expect(blocked).toBeVisible()
})

test('sign-in enters the demo and goes to ?next=', async ({ page }) => {
  await page.goto('en/sign-in/?next=/en/help/')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.locator('input#verify-code').fill('482916')
  await page.getByRole('button', { name: 'Verify and sign in' }).click()
  await expect(page).toHaveURL(/\/en\/help\/?$/, { timeout: 15000 })
  await expect(crumb(page)).toHaveText(MSG.en.help.title)
})

// WAVE10_REVIEW M2: the file C list trails drop «الرئيسية» below 1024 (C 1022:2671 «نوف › المحوّلة»); A/B keep their full trail.
test('768 crumbs: file C lists = module › tab, no Home; A/B lists keep Home', async ({ page }, info) => {
  test.skip(info.project.name !== 'tablet', '768 only')
  const trailText = async () => (await page.locator('[data-slot="dashboard-header"] [data-slot="breadcrumb"]').innerText()).replace(/\s+/g, ' ')
  for (const [url, trail] of [
    ['ar/noof/?tab=handed-over', ['نوف', 'المحوّلة']],
    ['ar/banners/', ['البانرات والعروض', 'الكل']],
  ]) {
    await page.goto(url, { waitUntil: 'networkidle' })
    await expect(crumb(page)).toHaveText(trail[1])
    const text = await trailText()
    expect(text, url).not.toContain('الرئيسية')
    expect(text, url).toContain(trail[0])
  }
  await page.goto('ar/providers/', { waitUntil: 'networkidle' })
  expect(await trailText()).toContain('الرئيسية')
})
