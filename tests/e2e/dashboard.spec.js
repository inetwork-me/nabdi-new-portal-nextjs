// Dashboard `/` (Wave 10; A 58:10873 / 768 58:11552 / Auditor 58:12149 / Loading 58:12695; WAVE10_MAP §1, lead
// decisions §6), AR + EN, 1440 + 768: greeting row + actions (768: round ⋯ + user-add), live numbers (stat cards,
// needs attention = sidebar badges, ST-1448-28, Tamara warning, trend foot, recent sensitive changes), every link,
// the auditor and marketing views, the 1.5 s Loading after sign-in, the first-visit tours Alert, the tour anchors.
// V1.5: the late home visit row «زيارة منزلية متأخرة» after complaints (A 89:12739 / EN 91:12727) → count 5; the
// auditor's row keeps the lateness but never the ETA (brief §6d).
// Runs against the static build (serve:pages): `:visible` filters only.
import { test, expect } from '@playwright/test'

const stored = async (page) => JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))
const wide = (page) => (page.viewportSize()?.width ?? 0) >= 1024

const COPY = {
  ar: {
    crumb: 'لوحة التحكم',
    greeting: 'مساء الخير، ريم',
    auditorGreeting: 'مساء الخير، عبدالعزيز',
    date: 'الخميس 8 رجب 1448 · 17 ديسمبر 2026',
    reports: 'التقارير',
    invite: 'ادعُ مزود',
    inviteDeny: 'التشغيل والمشرف العام بس يدعون مزودين',
    auditDeny: 'المدير المالي والمدقق والمشرف العام بس يفتحون سجل التدقيق',
    stats: ['612', '1,638,900 ر.س', '186', '4.7 من 5'],
    cities: 'في 14 مدينة',
    attention: 'يحتاج انتباهك',
    rows: {
      providers: ['4 مزودين ينتظرون الاعتماد', 'ثنين منها ناقصهم مستندات، وواحد جاهز للعقد.', 'أقدم طلب من يومين', 'راجع الطلبات'],
      bookings: ['3 شكاوى مفتوحة', 'أقرب موعد بعد 3 س 32 د', 'افتح الشكاوى'],
      homeVisits: ['زيارة منزلية متأخرة', 'HC-3316 · مختبرات دقة الطبية، والمريض فتح تذكرة يسأل عنها.', 'متأخرة 20 دقيقة · يوصل 4:50 م تقريبًا', 'تابعها'],
      noof: ['12 محادثة نوف محوّلة لواتساب', '8 منها تنتظر موظف يرد عليها.', 'أقدمها من 18 دقيقة', 'افتح المحوّلة'],
      finance: ['التسوية الأسبوعية', 'ST-1448-28', 'تقفل السبت، والتحويل الأحد لـ 24 مزود.', '1,378,462.57 ر.س', 'فيها 3 استثناءات', 'جهّز التسوية'],
    },
    view: 'شوف التسوية',
    auditorLate: 'متأخرة 20 دقيقة',
    eta: 'يوصل 4:50 م',
    tamara: ['تمارا · قسّمها', 'المفتاح ينتهي بعد 12 يوم', 'المفتاح ينتهي قريب'],
    metas: ['آخر دفعة قبل دقيقتين', 'آخر قيد الأحد 4 رجب', 'آخر مزامنة 9:41 ص', 'آخر رسالة قبل دقيقة', 'الرصيد 48,200 رسالة'],
    trend: ['الحجوزات آخر 12 يوم', 'من 26 جمادى الآخرة إلى 8 رجب 1448 · اليوم لين الحين', 'الجمعة أهدأ يوم، والذروة الأربعاء 7 رجب بـ 629 حجز.'],
    changes: 'آخر التغييرات الحساسة',
    change: 'شغّلنا قاعدة الأعراض الطارئة',
    audit: 'افتح سجل التدقيق',
    empty: 'ما فيه شي ينتظرك الحين',
    later: 'مو الحين',
    firstVisitSuper: 'نمشي معك خطوة بخطوة: أرقام اليوم، وش يحتاج انتباهك، حالة الربط، حركة الحجوزات، وآخر التغييرات الحساسة. تاخذ دقايق بس.',
    firstVisitMarketing: 'نمشي معك خطوة بخطوة: حالة الربط، وحركة الحجوزات. تاخذ دقايق بس.',
    start: 'ابدأ الجولة',
  },
  en: {
    crumb: 'Dashboard',
    greeting: 'Good evening, Reem',
    auditorGreeting: 'Good evening, Abdulaziz',
    date: 'Thursday 8 Rajab 1448 · 17 December 2026',
    reports: 'Reports',
    invite: 'Invite a provider',
    stats: ['612', 'SAR 1,638,900', '186', '4.7 of 5'],
    cities: 'In 14 cities',
    attention: 'Needs attention',
    rows: {
      providers: ['4 providers are waiting for approval', '2 missing documents, 1 ready for contract.', 'Oldest request 2 days ago', 'Review requests'],
      bookings: ['3 open complaints', 'Nearest deadline in 3 h 32 min', 'Open complaints'],
      homeVisits: ['Late home visit', 'HC-3316 · Diqqa Medical Labs, and the patient opened a ticket asking about it.', '20 min late · arrives about 4:50 PM', 'Track it'],
      noof: ['12 Noof chats handed over to WhatsApp', '8 are waiting for a staff member to reply.', 'Oldest 18 minutes ago', 'Open handovers'],
      finance: ['Weekly settlement', 'ST-1448-28', 'Closes Saturday; transfer to 24 providers on Sunday.', 'SAR 1,378,462.57', '3 exceptions to clear', 'Prepare settlement'],
    },
    view: 'View settlement',
    auditorLate: '20 min late',
    eta: 'arrives about 4:50 PM',
    tamara: ['Tamara · Pay later', 'Key expires in 12 days', 'Key expires soon'],
    metas: ['Last payment 2 min ago', 'Last entry Sun 4 Rajab', 'Last sync 9:41 am', 'Last message 1 min ago', 'Balance 48,200 messages'],
    trend: ['Bookings in the last 12 days', '26 Jumada II to 8 Rajab 1448 · today so far', 'Friday is the quietest day; the peak was Wednesday 7 Rajab with 629 bookings.'],
    changes: 'Recent sensitive changes',
    change: 'Turned on the emergency rule',
    audit: 'Open the audit log',
    inviteDeny: 'Only operations and the super admin can invite providers',
    auditDeny: 'Only the finance manager, auditors and the super admin can open the audit log',
    empty: 'Nothing waiting for you right now',
    later: 'Not now',
    firstVisitSuper: 'We walk you through it step by step: today’s numbers, what needs your attention, the integrations, bookings activity and the recent sensitive changes. It only takes a few minutes.',
    firstVisitMarketing: 'We walk you through it step by step: the integrations and bookings activity. It only takes a few minutes.',
    start: 'Start the tour',
  },
}

const ready = (page) => expect(page.locator('[data-slot="module-page"][data-module="dashboard"]')).toHaveAttribute('data-state', 'ready')

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: greeting row, stat cards, needs attention, integrations, trend, recent changes`, async ({ page }) => {
    await page.goto(`${locale}/`, { waitUntil: 'networkidle' })
    await ready(page)
    await expect(page.locator('[data-slot="breadcrumb-page"]').last()).toHaveText(c.crumb)
    const greeting = page.locator('[data-slot="greeting-row"]')
    await expect(greeting.locator('h1')).toHaveText(c.greeting)
    await expect(greeting).toContainText(c.date)
    if (wide(page)) {
      await expect(page.locator('[data-tour="greeting-secondary"]:visible')).toHaveText(c.reports)
      await expect(page.locator('[data-tour="greeting-primary"]:visible')).toHaveText(c.invite)
    } else {
      // 768: round Outline ⋯ (holding «التقارير») + round user-add.
      await expect(page.locator('[data-tour="greeting-more"]:visible')).toBeVisible()
      await expect(page.locator('[data-tour="greeting-primary"]:visible')).toHaveAttribute('aria-label', c.invite)
    }

    const stats = page.locator('[data-tour="dashboard-stats"] [data-slot="stat-card"]')
    await expect(stats).toHaveCount(4)
    for (const [i, v] of c.stats.entries()) await expect(stats.nth(i)).toContainText(v)
    await expect(stats.nth(0)).toHaveAttribute('data-trend', 'up')
    await expect(stats.nth(2)).toContainText(c.cities)

    const card = page.locator('[data-tour="needs-attention"]')
    await expect(card).toContainText(c.attention)
    await expect(card.locator('[data-slot="attention-count"]')).toHaveText('5')
    const rows = card.locator('[data-slot="attention-row"]')
    await expect(rows).toHaveCount(5)
    for (const [i, key] of ['providers', 'bookings', 'homeVisits', 'noof', 'finance'].entries()) {
      await expect(rows.nth(i)).toHaveAttribute('data-row', key)
      for (const text of c.rows[key]) await expect(rows.nth(i)).toContainText(text)
    }

    const ints = page.locator('[data-tour="dashboard-integrations"] [data-slot="integration-row"]')
    await expect(ints).toHaveCount(6)
    const tamara = page.locator('[data-slot="integration-row"][data-row="tamara"]')
    for (const text of c.tamara) await expect(tamara).toContainText(text)
    for (const text of c.metas) await expect(page.locator('[data-tour="dashboard-integrations"]')).toContainText(text)

    for (const text of c.trend) await expect(page.locator('[data-tour="dashboard-trend"]')).toContainText(text)

    const changes = page.locator('[data-tour="dashboard-changes"]')
    await expect(changes).toContainText(c.changes)
    await expect(changes.locator('[data-slot="change-row"]')).toHaveCount(3)
    await expect(changes.locator('[data-slot="change-row"]').first()).toContainText(c.change)
    await expect(changes.locator('[data-slot="audit-link"]')).toHaveText(c.audit)
  })

  test(`${locale}: equal-height rows (1440) and the 768 single column order`, async ({ page }) => {
    await page.goto(`${locale}/`, { waitUntil: 'networkidle' })
    await ready(page)
    const box = async (tour) => page.locator(`[data-tour="${tour}"]`).boundingBox()
    const [att, ints, trend, ch] = [await box('needs-attention'), await box('dashboard-integrations'), await box('dashboard-trend'), await box('dashboard-changes')]
    if (wide(page)) {
      expect(Math.abs(att.height - ints.height)).toBeLessThan(2)
      expect(Math.abs(trend.height - ch.height)).toBeLessThan(2)
      expect(Math.abs(att.y - ints.y)).toBeLessThan(2)
    } else {
      expect(ints.y).toBeGreaterThan(att.y + att.height - 1)
      expect(trend.y).toBeGreaterThan(ints.y + ints.height - 1)
      expect(ch.y).toBeGreaterThan(trend.y + trend.height - 1)
    }
  })

  test(`${locale}: links — rows, settlement run, Tamara renew, change entry, audit log, invite`, async ({ page }) => {
    const go = async () => {
      await page.goto(`${locale}/`, { waitUntil: 'networkidle' })
      await ready(page)
    }
    await go()
    await page.locator('[data-tour="attention-providers"]').click()
    await expect(page).toHaveURL(/\/providers\/?\?tab=new/)
    await go()
    await page.locator('[data-tour="attention-bookings"]').click()
    await expect(page).toHaveURL(/\/bookings\/?\?tab=tickets/)
    await go()
    await page.locator('[data-tour="attention-homeVisits"]').click()
    await expect(page).toHaveURL(/\/bookings\/?\?tab=home-visits&filter=late/)
    await go()
    await page.locator('[data-tour="attention-noof"]').click()
    await expect(page).toHaveURL(/\/noof\/?\?tab=handed-over/)
    await go()
    await page.locator('[data-tour="attention-finance"]').click()
    await expect(page).toHaveURL(/\/finance\/settlements\/ST-1448-28\/?$/)
    await go()
    await page.locator('[data-slot="integration-row"][data-row="tamara"]').click()
    await expect(page).toHaveURL(/\/settings\/integrations/)
    await expect(page.getByRole('dialog')).toBeVisible()
    await go()
    await page.locator('[data-slot="change-row"]').first().click()
    await expect(page).toHaveURL(/\/settings\/audit\/AU-20884\/?$/)
    await go()
    await page.locator('[data-tour="dashboard-changes"] [data-slot="audit-link"]').click()
    await expect(page).toHaveURL(/\/settings\/audit\/?$/)
    await go()
    await page.locator('[data-tour="greeting-primary"]:visible').click()
    await expect(page).toHaveURL(/\/providers/)
    await expect(page.getByRole('dialog')).toBeVisible()
  })

  test(`${locale}: auditor view — «شوف التسوية» → Finance › Weekly, invite disabled with the role tooltip`, async ({ page }) => {
    await page.goto(`${locale}/?as=auditor`, { waitUntil: 'networkidle' })
    await ready(page)
    await expect(page.locator('[data-slot="greeting-row"] h1')).toHaveText(c.auditorGreeting)
    await expect(page.locator('[data-tour="needs-attention"] [data-slot="attention-row"]')).toHaveCount(5)
    const late = page.locator('[data-slot="attention-row"][data-row="homeVisits"]')
    await expect(late).toContainText(c.auditorLate)
    await expect(late).not.toContainText(c.eta)
    const invite = page.locator('[data-tour="greeting-primary"]:visible')
    await expect(invite).toHaveAttribute('aria-disabled', 'true')
    if (c.inviteDeny) await expect(invite).toHaveAttribute('data-disabled-reason', c.inviteDeny)
    await expect(page.locator('[data-tour="dashboard-changes"] [data-slot="change-row"]')).toHaveCount(3)
    const st = page.locator('[data-tour="attention-finance"]')
    await expect(st).toHaveText(c.view)
    await st.click()
    await expect(page).toHaveURL(/\/finance\/?\?tab=weekly/)
  })

  test(`${locale}: marketing view — needs attention Empty, recent changes locked, audit link disabled`, async ({ page }) => {
    await page.goto(`${locale}/?as=marketing`, { waitUntil: 'networkidle' })
    await ready(page)
    await expect(page.locator('[data-slot="attention-empty"]')).toContainText(c.empty)
    await expect(page.locator('[data-slot="attention-row"]')).toHaveCount(0)
    await expect(page.locator('[data-slot="change-row"]')).toHaveCount(0)
    const link = page.locator('[data-tour="dashboard-changes"] [data-slot="audit-link"]')
    await expect(link).toHaveAttribute('aria-disabled', 'true')
    await expect(link).toHaveAttribute('data-disabled-reason', c.auditDeny)
    await expect(page.locator('[data-tour="dashboard-integrations"] a')).toHaveCount(0)
    // m7: the first-visit Alert promises only what marketing sees (no stat cards, no rows, no recent-changes rows).
    await expect(page.locator('[data-slot="dashboard-first-visit"]')).toContainText(c.firstVisitMarketing)
  })

  test(`${locale}: Loading — 1.5 s right after sign-in, then the page; a plain reload goes straight in`, async ({ page }) => {
    await page.goto(`${locale}/`, { waitUntil: 'networkidle' })
    await page.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('nabdi-admin:v1'))
      d.log.unshift({ type: 'signIn', at: '2026-12-17T16:30:00+03:00' })
      localStorage.setItem('nabdi-admin:v1', JSON.stringify(d))
    })
    await page.reload()
    await expect(page.locator('[data-slot="dashboard-loading"]')).toBeVisible()
    await ready(page)
    expect((await stored(page)).log[0].dashboardShown).toBe(true)
    await page.reload({ waitUntil: 'networkidle' })
    await ready(page)
    await expect(page.locator('[data-slot="dashboard-loading"]')).toHaveCount(0)
  })

  test(`${locale}: first-visit tours Alert — «مو الحين» dismisses it for this admin`, async ({ page }) => {
    await page.goto(`${locale}/`, { waitUntil: 'networkidle' })
    await ready(page)
    const alert = page.locator('[data-slot="dashboard-first-visit"]')
    await expect(alert).toBeVisible()
    await expect(alert).toContainText(c.firstVisitSuper)
    await expect(alert.getByRole('button', { name: c.start })).toBeVisible()
    await alert.getByRole('button', { name: c.later }).click()
    await expect(alert).toHaveCount(0)
    const s = await stored(page)
    expect(Object.values(s.tours).some((t) => t.dismissed?.dashboard)).toBe(true)
    await page.reload({ waitUntil: 'networkidle' })
    await ready(page)
    await expect(page.locator('[data-slot="dashboard-first-visit"]')).toHaveCount(0)
  })
}
