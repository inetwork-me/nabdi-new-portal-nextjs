// Nabdi Supply shell + sections (WAVE6_MAP §1, §2.1, §2.4, §2.6, §2.8, §6, §9.6–9.7, §10.6, §10.9, §17): the 8 sections
// by side nav (1440) and by the «القسم» Select (768) in AR and EN, the side nav counts [2] [1] [3], the Overview numbers,
// SO-20488's amounts, change commission → confirm → toast (+ scheduled rule + audit in the store), Noof's locked
// auto-send, and the auditor's read-only view. Runs against the static build (serve:pages on 3601) at 1440 and 768:
// `:visible` filters only.
import { test, expect } from '@playwright/test'

const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text })
const stored = async (page) => JSON.parse(await page.evaluate(() => localStorage.getItem('nabdi-admin:v1')))
const shell = (page) => page.locator('[data-slot="supply-page"]:visible').first()
const primary = (page) => page.locator('[data-tour="page-primary"]:visible').first()
const exportBtn = (page) => page.locator('[data-tour="page-export"]:visible').first()
const isDesktop = () => test.info().project.name === 'desktop'

const SECTIONS = ['overview', 'facilities', 'suppliers', 'orders', 'disputes', 'commissions', 'catalogue', 'noof']

const COPY = {
  ar: {
    section: 'القسم',
    nav: { overview: 'نظرة عامة', facilities: 'المنشآت', suppliers: 'المزوّدون', orders: 'الطلبات', disputes: 'النزاعات والمرتجعات', commissions: 'العمولات والتسويات', catalogue: 'الكتالوج الموحّد', noof: 'نوف للتوريد' },
    crumbCommissions: 'العمولات والتسويات',
    approved: '46',
    newRequests: 'وطلبين جديدة',
    shipping: '38 منها في الشحن',
    weekSales: '486,300 ر.س',
    weekCommission: '19,452 ر.س',
    average: '1,180.34 ر.س',
    delivery: 'يومين بالمتوسط',
    attention: ['مؤسسة سنا للمستلزمات الطبية تنتظر الاعتماد', 'مستندين من 3 متأكَّدة', 'نزاع على قفازات وصلت تالفة', 'باقي يومين', '3 منتجات مكررة في الكتالوج'],
    amounts: ['16,043.48 ر.س', '2,406.52 ر.س', '18,450 ر.س', '641.74 ر.س', '17,808.26 ر.س'],
    items: 'الأصناف · 24',
    moreItems: 'فيه 20 صنف ثاني · شوفها كلها',
    path: 'في الشحن',
    reason: 'نواكب السوق',
    continue: 'كمّل',
    confirmTitle: 'متأكد تغيّر العمولة؟',
    confirmBody: 'المزوّدين الـ 46',
    confirm: 'إيه، غيّرها',
    toast: 'العمولة الجديدة تبدأ 1 شعبان',
    toastBody: 'انحفظت في سجل التدقيق',
    upcoming: 'من 1 شعبان:',
    transfer: '464,448 ر.س',
    partOnHold: 'جزء معلّق',
    noofLocked: 'مقفلة لكل المنشآت وما يقدر أحد يشغّلها',
    noofToast: 'حفظنا إعدادات نوف',
    noofToastBody: 'تبدأ من فحص بكرة الصبح',
    denyCommission: 'إدارة التوريد والمشرف العام بس يغيّرون عمولة التوريد',
    denyNoof: 'إدارة التوريد والمشرف العام بس يغيّرون إعدادات نوف للتوريد',
    denyMessage: 'إدارة التوريد والمشرف العام بس يراسلون المزوّدين',
  },
  en: {
    section: 'Section',
    nav: { overview: 'Overview', facilities: 'Facilities', suppliers: 'Suppliers', orders: 'Orders', disputes: 'Disputes & returns', commissions: 'Commissions', catalogue: 'Unified catalogue', noof: 'Noof for Supply' },
    crumbCommissions: 'Commissions & settlements',
    approved: '46',
    newRequests: '2 new requests',
    shipping: '38 being shipped',
    weekSales: 'SAR 486,300',
    weekCommission: 'SAR 19,452',
    average: 'SAR 1,180.34',
    delivery: '2 days on average',
    attention: ['Sana Medical Supplies is waiting for approval', '2 of 3 documents verified', 'Dispute over gloves that arrived damaged', '2 days left', '3 duplicate products in the catalogue'],
    amounts: ['SAR 16,043.48', 'SAR 2,406.52', 'SAR 18,450', 'SAR 641.74', 'SAR 17,808.26'],
    items: 'Items · 24',
    moreItems: '20 more items · see all',
    path: 'Shipped',
    reason: 'Keep up with the market',
    continue: 'Continue',
    confirmTitle: 'Change the commission?',
    confirmBody: 'all 46 suppliers',
    confirm: 'Yes, change it',
    toast: /New commission starts 1 Sha.?ban/,
    toastBody: 'Saved in the audit log',
    upcoming: /From 1 Sha.?ban:/,
    transfer: 'SAR 464,448',
    partOnHold: 'Part on hold',
    noofLocked: 'Locked for every facility and no one can switch it on',
    noofToast: 'Noof settings saved',
    noofToastBody: "From tomorrow morning's check",
    denyCommission: 'Only supply admins and the super admin can change the Supply commission',
    denyNoof: 'Only supply admins and the super admin can change Noof for Supply settings',
    denyMessage: 'Only supply admins and the super admin can message suppliers',
  },
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: the 8 sections open from the side nav (1440) or the «القسم» Select (768), with counts [2] [1] [3]`, async ({ page }) => {
    await page.goto(`${locale}/supply/`, { waitUntil: 'networkidle' })
    await expect(shell(page)).toHaveAttribute('data-section', 'overview')
    if (isDesktop()) {
      const nav = page.locator('[data-slot="section-nav"] nav:visible').first()
      await expect(nav.locator('[data-slot="section-nav-item"]')).toHaveCount(8)
      await expect(nav.locator('a[href$="/supply/suppliers/"]')).toContainText('2')
      await expect(nav.locator('a[href$="/supply/disputes/"]')).toContainText('1')
      await expect(nav.locator('a[href$="/supply/catalogue/"]')).toContainText('3')
      for (const key of SECTIONS) {
        await nav.locator(`a[href$="/supply/${key}/"]`).click()
        await expect(page).toHaveURL(new RegExp(`/${locale}/supply/${key}/?$`))
        await expect(shell(page)).toHaveAttribute('data-section', key)
        await expect(nav.locator(`a[href$="/supply/${key}/"]`)).toHaveAttribute('aria-current', 'page')
      }
      // Review M5: a long active label wraps instead of truncating (EN «Unified / catalogue» on two lines).
      const label = nav.locator('a[href$="/supply/catalogue/"] span').first()
      await nav.locator('a[href$="/supply/catalogue/"]').click()
      expect(await label.evaluate((el) => el.scrollWidth <= el.clientWidth && getComputedStyle(el).textOverflow !== 'ellipsis')).toBe(true)
    } else {
      for (const key of SECTIONS) {
        const picker = page.getByRole('combobox', { name: c.section }).locator('visible=true').first()
        await picker.click()
        await page.getByRole('option', { name: new RegExp(`^${c.nav[key].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) }).click()
        // /supply/ already shows Overview, so picking Overview first keeps the landing URL.
        await expect(page).toHaveURL(new RegExp(key === 'overview' ? `/${locale}/supply/(overview/?)?$` : `/${locale}/supply/${key}/?$`))
        await expect(shell(page)).toHaveAttribute('data-section', key)
      }
    }
    // The EN crumb names Commissions in full («Commissions & settlements»), the nav keeps it short.
    await page.goto(`${locale}/supply/commissions/`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="breadcrumb-page"]:visible').last()).toContainText(c.crumbCommissions)
  })

  test(`${locale}: Overview numbers (platform totals + computed captions and week)`, async ({ page }) => {
    await page.goto(`${locale}/supply/overview/`, { waitUntil: 'networkidle' })
    const stats = page.locator('[data-slot="supply-stats"]:visible').first()
    await expect(stats.locator('[data-stat="approvedSuppliers"]')).toContainText(c.approved)
    await expect(stats.locator('[data-stat="approvedSuppliers"]')).toContainText(c.newRequests)
    await expect(stats.locator('[data-stat="ordersThisWeek"]')).toContainText('412')
    await expect(stats.locator('[data-stat="ordersThisWeek"]')).toContainText(c.shipping)
    await expect(stats.locator('[data-stat="buyingFacilities"]')).toContainText('218')
    const week = page.locator('[data-slot="supply-this-week"]:visible').first()
    for (const v of [c.weekSales, c.weekCommission, c.average, c.delivery]) await expect(week).toContainText(v)
    const attention = page.locator('[data-slot="supply-attention"]:visible').first()
    for (const v of c.attention) await expect(attention).toContainText(v)
    // Equal height: the two cards share the row.
    if (isDesktop()) {
      const a = await attention.boundingBox()
      const b = await week.boundingBox()
      expect(Math.abs(a.height - b.height)).toBeLessThan(2)
    }
  })

  test(`${locale}: Orders → SO-20488 shows the computed amounts, the items and the path`, async ({ page }) => {
    await page.goto(`${locale}/supply/orders/`, { waitUntil: 'networkidle' })
    await page.locator('a[href$="/supply/orders/SO-20488/"]:visible').first().click()
    await expect(page).toHaveURL(/\/supply\/orders\/SO-20488\/?$/)
    const root = page.locator('[data-slot="supply-order-page"]:visible').first()
    const amounts = root.getByTestId('supply-order-amounts')
    for (const v of c.amounts) await expect(amounts).toContainText(v)
    const items = root.locator('[data-slot="supply-order-items"]')
    await expect(items).toContainText(c.items)
    await expect(items.locator('tbody tr')).toHaveCount(4)
    await items.getByTestId('supply-order-more-items').click()
    await expect(items.locator('tbody tr')).toHaveCount(5)
    await expect(root.getByTestId('supply-order-path').locator('li[data-state="current"]')).toContainText(c.path)
  })

  test(`${locale}: SO-20470 links to its dispute; an unknown order is Not found`, async ({ page }) => {
    await page.goto(`${locale}/supply/orders/SO-20470/`, { waitUntil: 'networkidle' })
    await expect(page.getByTestId('supply-order-case').locator('a[href$="/supply/disputes/DR-0142/"]')).toBeVisible()
    await page.goto(`${locale}/supply/orders/SO-00000/`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-slot="supply-order-page"][data-state="not-found"], [data-slot="record-not-found"]').first()).toBeVisible()
  })

  test(`${locale}: change commission → confirm → toast; the rule is scheduled with an audit entry`, async ({ page }) => {
    await page.goto(`${locale}/supply/commissions/`, { waitUntil: 'networkidle' })
    const stats = page.locator('[data-slot="supply-stats"]:visible').first()
    await expect(stats.locator('[data-stat="weekSettlement"]')).toContainText(c.transfer)
    await expect(page.locator('[data-slot="supply-status"][data-status="partOnHold"]:visible').first()).toHaveText(c.partOnHold)
    await primary(page).click()
    const dialog = page.getByTestId('supply-commission-edit')
    await expect(dialog).toBeVisible()
    // Prefilled 3.5% from 1 Sha'ban; the reason is required.
    await dialog.getByRole('button', { name: c.continue }).click()
    await expect(dialog).toBeVisible()
    await dialog.getByTestId('supply-commission-reason').click()
    await page.getByRole('option', { name: c.reason }).click()
    await dialog.getByRole('button', { name: c.continue }).click()
    const confirm = page.getByTestId('supply-commission-confirm')
    await expect(confirm).toContainText(c.confirmTitle)
    await expect(confirm).toContainText(c.confirmBody)
    await confirm.getByRole('button', { name: c.confirm }).click()
    await expect(toast(page, c.toast)).toContainText(c.toastBody)
    await expect(page.getByTestId('supply-commission-upcoming').locator('visible=true').first()).toContainText(c.upcoming)

    const state = await stored(page)
    const sched = state.data.rules.scheduled.find((s) => s.group === 'supply')
    expect(sched.changes).toEqual([{ rule: 'commissions.supply', before: 0.04, after: 0.035 }])
    expect(state.data.audit.find((a) => a.id === sched.auditId)).toMatchObject({ area: 'supply', action: 'supply.commission' })
    // Still 4% today.
    expect(state.data.rules.commissions.supply).toBe(0.04)
  })

  test(`${locale}: Noof auto-send is off, disabled, with its tooltip; Save → toast`, async ({ page }) => {
    await page.goto(`${locale}/supply/noof/`, { waitUntil: 'networkidle' })
    const locked = page.getByTestId('supply-noof-autosend').locator('visible=true').first()
    await expect(locked).toHaveAttribute('data-disabled-reason', new RegExp(c.noofLocked))
    await expect(locked.getByRole('switch')).toBeDisabled()
    await expect(locked.getByRole('switch')).not.toBeChecked()
    // Save stays disabled until something changes.
    await expect(primary(page)).toBeDisabled()
    await page.locator('[data-setting="priceCompare"]:visible').getByRole('switch').click()
    await primary(page).click()
    await expect(toast(page, c.noofToast)).toContainText(c.noofToastBody)
    const state = await stored(page)
    expect(state.data.supplyNoof).toMatchObject({ priceCompare: { on: false }, autoSend: false })
    expect(state.data.audit.find((a) => a.id === state.data.supplyNoof.auditId)?.action).toBe('supply.noof')
  })

  test(`${locale}: ?as=auditor reads Supply: actions disabled with the who-can tooltip, export stays open`, async ({ page }) => {
    await page.goto(`${locale}/supply/commissions/?as=auditor`, { waitUntil: 'networkidle' })
    await expect(primary(page)).toHaveAttribute('aria-disabled', 'true')
    await expect(primary(page)).toHaveAttribute('data-disabled-reason', c.denyCommission)
    if (isDesktop()) await expect(exportBtn(page)).not.toHaveAttribute('aria-disabled', 'true')
    await page.goto(`${locale}/supply/noof/?as=auditor`, { waitUntil: 'networkidle' })
    await expect(primary(page)).toHaveAttribute('data-disabled-reason', c.denyNoof)
    await expect(page.locator('[data-setting="refillSuggestions"]:visible').getByRole('switch')).toBeDisabled()
    await page.goto(`${locale}/supply/orders/SO-20488/?as=auditor`, { waitUntil: 'networkidle' })
    await expect(page.locator('[data-tour="page-secondary"]:visible').first()).toHaveAttribute('data-disabled-reason', c.denyMessage)
  })
}
