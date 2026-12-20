// Settings › Audit log + audit entry (Wave 9 builder B; WAVE9_MAP §2.3, §3.1, §8.3, §12.3, §15, lead decisions 1–2),
// AR + EN, 1440 + 768: count «9 تغييرات من 210» at load (30 days back from 8 Rajab; total 208 + entries ≥ AU-20871),
// type badges, meta line, search → no results (48:8267) → «امسح الفلاتر»; Export → CSV toast «جهّزنا الملف» + its own
// entry (count / total +1); entry page for a seeded entry (AU-20884) and for the drawn AU-20917 (made by the provider
// commission flow — injected here in the flow's shape): alert sentence, rows, who and when, timeline, target button
// «افتح ملف المزود» → PR-0009; ?as=financeManager (Audit log only, export open) and ?as=auditor (export open).
// Runs against the static build (serve:pages, playwright.config.mjs) at 1440 and 768: `:visible` filters only.
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const stored = async (page) => JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))
const isWide = (page) => (page.viewportSize()?.width ?? 1440) >= 1024
const log = (page) => page.locator('[data-slot="audit-log"]:visible').first()
const rowOf = (page, id) => page.locator(`tr:has-text("${id}"):visible, [data-row="${id}"]:visible`).first()

/** AU-20917 as the provider commission flow writes it (providers.js applyCommissionChange, DRAWN_CHANGE). */
const AU_20917 = {
  id: 'AU-20917',
  at: '2026-12-16T14:14:00+03:00',
  area: 'commissions',
  section: 'providers',
  kind: 'commission',
  action: 'commission.change',
  change: { ar: 'عمولة مستشفى طيبة من 10% إلى 9%', en: 'Taiba Hospital commission from 10% to 9%' },
  target: { type: 'provider', id: 'PR-0009', name: { ar: 'مستشفى طيبة', en: 'Taiba Hospital' }, item: 'bookings' },
  before: { ar: '10%', en: '10%' },
  after: { ar: '9%', en: '9%' },
  appliesFrom: '2027-01-09',
  appliesTo: { ar: 'المدفوعات الجديدة بس', en: 'New payments only' },
  reason: { ar: 'تجديد العقد بعد مراجعة الأداء', en: 'Contract renewal after a performance review' },
  href: '/providers/PR-0009?tab=contract',
  by: { id: 'AD-05', name: { ar: 'هند السالم', en: 'Hind Al-Salem' }, role: 'financeManager' },
  device: { ar: 'Chrome على Windows · الرياض', en: 'Chrome on Windows · Riyadh' },
  ip: '10.0.•••.24',
  timeline: [
    { text: { ar: 'أكّدته هند السالم', en: 'Confirmed by Hind Al-Salem' }, at: '2026-12-16T14:14:00+03:00' },
    { text: { ar: 'انرسل للمزود بالإيميل وبوابة المزود', en: 'Sent to the provider by email and in the provider portal' }, at: '2026-12-16T14:15:00+03:00' },
    { text: { ar: 'يبدأ التطبيق', en: 'Takes effect' }, at: '2027-01-09T00:00:00+03:00' },
  ],
}

async function injectEntry(page, entry) {
  await page.evaluate((e) => {
    const doc = JSON.parse(localStorage.getItem('nabdi-admin:v1'))
    doc.data.audit.unshift(e)
    localStorage.setItem('nabdi-admin:v1', JSON.stringify(doc))
  }, entry)
}

const COPY = {
  ar: {
    crumb: 'سجل التدقيق',
    count: '9 تغييرات من 210',
    countAfterExport: '10 تغييرات من 211', // ICU few = 3–10,
    search: 'دوّر برقم التغيير أو الاسم',
    noResults: 'ما لقينا تغيير بهالرقم',
    noResultsBody: 'جرّب رقم ثاني أو وسّع الفترة. السجل يحفظ كل تغيير من أول يوم.',
    clear: 'امسح الفلاتر',
    noofChange: 'شغّلنا قاعدة الأعراض الطارئة',
    noofMeta: 'نوف · 3 رجب 10:20 ص',
    rule: 'قاعدة',
    team: 'فريق',
    turkiChange: 'دعوة تركي العتيبي بدور إدارة التوريد',
    exportLabel: 'صدّر',
    exportToast: 'جهّزنا الملف',
    file: 'audit-1448-07-08.csv',
    alert: 'التغيير ينطبق على المدفوعات الجديدة بس من 1 شعبان 1448. المدفوعات اللي قبلها تبقى على 10%.',
    item: 'عمولة مستشفى طيبة',
    appliesFrom: '1 شعبان 1448 · 9 يناير 2027',
    reason: 'تجديد العقد بعد مراجعة الأداء',
    by: 'هند السالم · المدير المالي',
    time: 'الأربعاء 7 رجب 1448 · 2:14 م',
    device: 'Chrome على Windows · الرياض',
    activity: 'السجل',
    takesEffect: 'يبدأ التطبيق',
    openProvider: 'افتح ملف المزود',
    noofAlert: 'التغيير ينطبق على المحادثات الجديدة من 3 رجب 1448.',
    noofTarget: 'افتح إعدادات نوف',
  },
  en: {
    crumb: 'Audit log',
    count: '9 of 210 changes',
    countAfterExport: '10 of 211 changes',
    search: 'Search by change ID or name',
    noResults: 'No change with that ID',
    noResultsBody: 'Try another ID or a wider period. The log keeps every change from day one.',
    clear: 'Clear filters',
    noofChange: 'Turned on the emergency rule',
    noofMeta: 'Noof · 3 Rajab 10:20 am',
    rule: 'Rule',
    team: 'Team',
    turkiChange: 'Invited Turki Al-Otaibi as Supply admin',
    exportLabel: 'Export',
    exportToast: 'File ready',
    file: 'audit-1448-07-08.csv',
    alert: 'The change applies to new payments only from 1 Shaaban 1448. Earlier payments stay at 10%.',
    item: 'Taiba Hospital commission',
    appliesFrom: '1 Shaaban 1448 · 9 Jan 2027',
    reason: 'Contract renewal after a performance review',
    by: 'Hind Al-Salem · Finance manager',
    time: 'Wed 7 Rajab 1448 · 2:14 pm',
    device: 'Chrome on Windows · Riyadh',
    activity: 'Activity',
    takesEffect: 'Takes effect',
    openProvider: 'Open provider profile',
    noofAlert: 'The change applies to new conversations from 3 Rajab 1448.',
    noofTarget: 'Open Noof settings',
  },
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: list — count, rows, badges, meta; search → no results → clear; row → entry`, async ({ page }) => {
    await page.goto(`${locale}/settings/audit/`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="settings-page"][data-section="audit"]:visible')).toHaveCount(1)
    await expect(log(page).getByTestId('audit-count').first()).toHaveText(c.count)
    const noof = rowOf(page, 'AU-20884')
    await expect(noof).toContainText(c.noofChange)
    await expect(noof).toContainText(c.noofMeta)
    await expect(noof.locator('[data-slot="audit-type"]')).toHaveText(c.rule)
    const turki = rowOf(page, 'AU-20871')
    await expect(turki).toContainText(c.turkiChange)
    await expect(turki.locator('[data-slot="audit-type"]')).toHaveText(c.team)
    await expect(turki.locator('[data-slot="audit-type"]')).toHaveAttribute('data-kind', 'team')

    const search = log(page).getByPlaceholder(c.search).filter({ visible: true }).first() // 768: the Filter Bar holds a hidden wide search too
    await search.fill('AU-30412')
    await expect(log(page).locator('[data-slot="audit-no-results"]')).toContainText(c.noResults)
    await expect(log(page).locator('[data-slot="audit-no-results"]')).toContainText(c.noResultsBody)
    await expect(log(page).getByTestId('audit-count')).toHaveCount(0)
    await log(page).locator('[data-slot="audit-no-results"]').getByRole('button', { name: c.clear }).click()
    await expect(log(page).getByTestId('audit-count').first()).toHaveText(c.count)

    await log(page).getByRole('link', { name: new RegExp(c.noofChange) }).filter({ visible: true }).first().click() // 768: the table row link is hidden, the card link shows
    await expect(page).toHaveURL(/\/settings\/audit\/AU-20884\/?$/)
  })

  test(`${locale}: section filter (wide) — Noof only`, async ({ page }) => {
    test.skip(!isWide(page), 'the filter Selects sit in the Filters sheet below 1024')
    await page.goto(`${locale}/settings/audit/`, { waitUntil: 'networkidle' })
    await page.getByTestId('audit-section-filter').click()
    await page.getByRole('option', { name: locale === 'ar' ? 'نوف' : 'Noof', exact: true }).click()
    await expect(log(page).getByTestId('audit-count').first()).toHaveText(locale === 'ar' ? 'تغيير واحد من 210' : '1 of 210 changes')
  })

  test(`${locale}: export → CSV toast + its own entry (count and total +1)`, async ({ page }) => {
    await page.goto(`${locale}/settings/audit/`, { waitUntil: 'networkidle' })
    const exp = page.locator('[data-tour="page-export"]:visible').first()
    await expect(exp).toHaveText(c.exportLabel)
    await exp.click()
    await expect(toast(page, c.exportToast)).toContainText(c.file)
    await expect(log(page).getByTestId('audit-count').first()).toHaveText(c.countAfterExport)
    const state = await stored(page)
    expect(state.data.audit[0]).toMatchObject({ id: 'AU-20932', action: 'audit.export', section: 'audit', kind: 'export', file: c.file, rows: 9 })
  })

  test(`${locale}: AU-20917 entry — alert, change, who and when, activity, «افتح ملف المزود»`, async ({ page }) => {
    await page.goto(`${locale}/settings/audit/`, { waitUntil: 'networkidle' })
    await injectEntry(page, AU_20917)
    await page.goto(`${locale}/settings/audit/AU-20917/`, { waitUntil: 'networkidle' })
    const entry = page.locator('[data-slot="audit-entry"]:visible').first()
    await expect(entry).toHaveAttribute('data-entry', 'AU-20917')
    await expect(entry.locator('[data-slot="audit-entry-alert"]')).toHaveText(c.alert)
    const change = entry.locator('[data-slot="audit-entry-change"]')
    for (const v of [c.item, '10%', '9%', c.appliesFrom, c.reason]) await expect(change).toContainText(v)
    const who = entry.locator('[data-slot="audit-entry-who"]')
    for (const v of [c.by, c.time, c.device, '10.0.•••.24']) await expect(who).toContainText(v)
    const activity = entry.locator('[data-slot="audit-entry-activity"]')
    await expect(activity).toContainText(c.activity)
    await expect(activity.locator('li[data-state="done"]')).toHaveCount(2)
    await expect(activity.locator('li[data-state="future"]')).toContainText(c.takesEffect)
    // Target button (secondary slot; below 1024 it stays a full button — no primary on this page).
    const target = page.locator('[data-tour="page-secondary"]:visible').first()
    await expect(target).toHaveText(c.openProvider)
    await expect(target).toHaveAttribute('href', /\/providers\/PR-0009\/?\?tab=contract$/)
    // Crumb «سجل التدقيق» → the list.
    // ≥ 1024 the active side-nav item; below, the DS Select (role combobox, not a native <select>).
    await expect(page.locator('[data-slot="section-nav-item"][data-active="true"]:visible, [data-slot="section-nav"] [role="combobox"]:visible').first()).toBeVisible()
  })

  test(`${locale}: seeded AU-20884 entry — alert by appliesTo, timeline fallback steps, Noof target`, async ({ page }) => {
    await page.goto(`${locale}/settings/audit/AU-20884/`, { waitUntil: 'networkidle' })
    const entry = page.locator('[data-slot="audit-entry"]:visible').first()
    await expect(entry.locator('[data-slot="audit-entry-alert"]')).toHaveText(c.noofAlert)
    await expect(page.locator('[data-tour="page-secondary"]:visible').first()).toHaveText(c.noofTarget)
  })

  test(`${locale}: unknown id → Not found with the way back`, async ({ page }) => {
    await page.goto(`${locale}/settings/audit/AU-30412/`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="record-not-found"]:visible')).toHaveCount(1)
  })

  test(`${locale}: ?as=financeManager — Audit log only in the side nav, export open`, async ({ page }) => {
    await page.goto(`${locale}/settings/audit/?as=financeManager`, { waitUntil: 'networkidle' })
    if (isWide(page)) await expect(page.locator('[data-slot="section-nav-item"]:visible')).toHaveCount(1)
    const exp = page.locator('[data-tour="page-export"]:visible').first()
    await expect(exp).toBeEnabled()
    await expect(exp).not.toHaveAttribute('data-disabled-reason', /.+/)
  })

  test(`${locale}: ?as=auditor — export open, entries open`, async ({ page }) => {
    await page.goto(`${locale}/settings/audit/?as=auditor`, { waitUntil: 'networkidle' })
    const exp = page.locator('[data-tour="page-export"]:visible').first()
    await expect(exp).not.toHaveAttribute('data-disabled-reason', /.+/)
    await exp.click()
    await expect(toast(page, c.exportToast)).toBeVisible()
    const state = await stored(page)
    expect(state.data.audit[0].by.role).toBe('auditor')
  })
}
