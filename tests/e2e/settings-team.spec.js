// Settings › Admin team + Roles (WAVE9_MAP §2.1–2.2, §3.2, §8.1, §8.4, §9.1–9.5, §10, §15, §17), AR + EN, 1440 + 768:
// team: stats computed («في 8 أدوار», «آخر دخول قبل 5 دقائق», «تنتهي بعد 5 أيام»), rows / 768 cards, Invite → AD-11 +
// toast + audit; Turki's page: resend (no audit) · cancel; Sara AD-07: Change role → Confirm → toast → signed out + audit;
// password link toast; sign out everywhere → toast + audit; Pause → toast → Admin team, tickets → AD-03; Badr: restore;
// Roles: Marketing · Reports — → View → Save → sentence → toast → store matrix + audit; ?as=auditor read-only with the
// tooltips; «ملفي الشخصي» for support (?as=support → own page, no pause card, change role disabled).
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

const COPY = {
  ar: {
    crumb: 'فريق الإدارة',
    roles8: 'في 8 أدوار',
    lastSignIn: 'آخر دخول قبل 5 دقائق',
    expires: 'تنتهي بعد 5 أيام',
    alert: 'التحقق بخطوتين إجباري لكل المشرفين. أي تغيير في الدور ينحفظ في سجل التدقيق.',
    fahadLast: 'قبل 5 دقائق',
    nawalLast: 'اليوم 8:40 ص',
    turkiLast: 'ما دخل للحين',
    invite: 'ادعُ مشرف',
    send: 'أرسل الدعوة',
    inviteToast: 'انرسلت الدعوة',
    inviteBody: 'سلطان الدوسري · الدعم',
    resend: 'أرسلها مرة ثانية',
    turkiToast: 'تركي العتيبي · إدارة التوريد',
    changeRole: 'غيّر الدور',
    newRole: 'المالية',
    continue: 'كمّل',
    confirmBody: 'من الدعم إلى المالية. يطبّق الحين، وتطلع من أجهزتها، وينحفظ في سجل التدقيق.',
    roleToast: 'تغيّر الدور',
    roleBody: 'سارة العنزي · المالية',
    password: 'أرسل رابط كلمة المرور',
    passwordToast: 'انرسل رابط كلمة المرور',
    sessionsToast: 'طلعت من كل الأجهزة',
    sessionsBody: 'سارة العنزي · جهازين',
    canTitle: 'وش تقدر تسوي',
    refunds: 'لين 500 ر.س',
    pause: 'أوقف الحساب',
    pausedToast: 'انوقف الحساب',
    pausedBody: 'سارة العنزي طلعت من كل الأجهزة',
    restore: 'رجّع الحساب',
    restoreToast: 'رجع الحساب',
    save: 'احفظ التغييرات',
    cell: 'التقارير · التسويق: ما يظهر له',
    view: 'عرض',
    matrixBody: 'التسويق صار يشوف التقارير. يطبّق الحين على لمى القحطاني، وينحفظ في سجل التدقيق.',
    saveConfirm: 'احفظ',
    matrixToast: 'انحفظت الصلاحيات',
    // The auditor's role tooltip everywhere (WAVE10 §3.3e).
    denyInvite: 'المشرف العام بس يدعو مشرفين',
    denyMatrix: 'المشرف العام بس يغيّر الصلاحيات',
    self: 'ما تقدر تغيّر دورك أو توقف حسابك بنفسك',
    myProfile: 'ملفي الشخصي',
    showAll: 'اعرض الكل',
  },
  en: {
    crumb: 'Admin team',
    roles8: 'Across 8 roles',
    lastSignIn: 'Last sign-in 5 min ago',
    expires: 'Expires in 5 days',
    alert: 'Two-step verification is required for every admin. Any role change is saved in the audit log.',
    fahadLast: '5 min ago',
    nawalLast: 'Today 8:40 am',
    turkiLast: 'Not signed in yet',
    invite: 'Invite an admin',
    send: 'Send invite',
    inviteToast: 'Invite sent',
    inviteBody: 'Sultan Al-Dosari · Support',
    resend: 'Resend invite',
    turkiToast: 'Turki Al-Otaibi · Supply admin',
    changeRole: 'Change role',
    newRole: 'Finance',
    continue: 'Continue',
    confirmBody: 'From Support to Finance. It applies now, she is signed out, and it is saved in the audit log.',
    roleToast: 'Role changed',
    roleBody: 'Sara Al-Anazi · Finance',
    password: 'Send password link',
    passwordToast: 'Password link sent',
    sessionsToast: 'Signed out everywhere',
    sessionsBody: 'Sara Al-Anazi · 2 devices',
    canTitle: 'What she can do',
    refunds: 'Up to SAR 500',
    pause: 'Pause account',
    pausedToast: 'Account paused',
    pausedBody: 'Sara Al-Anazi is signed out everywhere',
    restore: 'Restore account',
    restoreToast: 'Account restored',
    save: 'Save changes',
    cell: 'Reports · Marketing: Hidden',
    view: 'View',
    matrixBody: 'Marketing can now view reports. It applies now to Lama Al-Qahtani, and is saved in the audit log.',
    saveConfirm: 'Save',
    matrixToast: 'Permissions saved',
    denyInvite: 'Only the super admin can invite admins',
    denyMatrix: 'Only the super admin can change permissions',
    self: 'You can’t change your own role or pause your own account',
    myProfile: 'My profile',
    showAll: 'Show all',
  },
}

test.beforeEach(async ({ page }) => {
  await page.goto('ar/?reset=1&as=me', { waitUntil: 'networkidle' })
})

for (const locale of ['ar', 'en']) {
  const c = COPY[locale]

  test(`${locale}: Admin team — stats, rows / cards, Invite → AD-11 + toast + audit`, async ({ page }) => {
    await page.goto(`${locale}/settings/team/`, { waitUntil: 'networkidle' })
    const root = page.locator('[data-slot="settings-team"]:visible').first()
    await expect(root).toBeVisible()
    if (isWide(page)) {
      await expect(root.locator('[data-stat="admins"]')).toContainText('10')
      await expect(root.locator('[data-stat="admins"]')).toContainText(c.roles8)
      await expect(root.locator('[data-stat="online"]')).toContainText(c.lastSignIn)
      await expect(root.locator('[data-stat="pending"]')).toContainText(c.expires)
      await expect(root.getByText(c.alert)).toBeVisible()
      await expect(root.locator('[data-last="AD-02"]')).toHaveText(c.fahadLast)
      await expect(root.locator('[data-last="AD-03"]')).toHaveText(c.nawalLast)
      await expect(root.locator('[data-last="AD-09"]')).toHaveText(c.turkiLast)
    } else {
      const cards = root.locator('[data-slot="team-cards"] li[data-row]')
      await expect(cards).toHaveCount(4)
      // A 48:7937: Fahad · Sara (active) · Turki (invite pending) · Badr (paused) — every state, Reem (self) not first.
      expect(await cards.evaluateAll((els) => els.map((e) => e.getAttribute('data-row')))).toEqual(['AD-02', 'AD-07', 'AD-09', 'AD-10'])
      await root.getByRole('button', { name: c.showAll }).click()
      await expect(cards).toHaveCount(10)
    }
    await pageAction(page, 'primary', c.invite)
    const dlg = page.locator('[data-testid="invite-admin"]:visible')
    await expect(dlg).toBeVisible()
    await dlg.getByRole('button', { name: c.send }).click()
    await expect(toast(page, c.inviteToast)).toContainText(c.inviteBody)
    const s = await stored(page)
    const a = s.data.admins.find((x) => x.id === 'AD-11')
    expect(a).toMatchObject({ status: 'invited', email: 'sultan.d@nabdi.sa', role: 'support' })
    expect(s.data.audit[0]).toMatchObject({ action: 'admin.invite', target: { id: 'AD-11' } })
  })

  test(`${locale}: Turki — resend invite (no audit)`, async ({ page }) => {
    await page.goto(`${locale}/settings/team/AD-09/`, { waitUntil: 'networkidle' })
    const before = (await stored(page)).data.audit.length
    await pageAction(page, 'primary', c.resend)
    await expect(toast(page, c.inviteToast)).toContainText(c.turkiToast)
    expect((await stored(page)).data.audit.length).toBe(before)
  })

  test(`${locale}: Sara — what she can do, password link, sign out everywhere, Change role → Confirm → toast + audit`, async ({ page }) => {
    await page.goto(`${locale}/settings/team/AD-07/`, { waitUntil: 'networkidle' })
    const root = page.locator('[data-slot="settings-admin"]:visible').first()
    await expect(root.locator('[data-slot="admin-can"]')).toContainText(c.canTitle)
    await expect(root.locator('[data-slot="admin-can"]')).toContainText(c.refunds)
    await pageAction(page, 'secondary', c.password)
    await expect(toast(page, c.passwordToast)).toBeVisible()
    await root.locator('[data-testid="sign-out-everywhere"]:visible').click()
    await expect(toast(page, c.sessionsToast)).toContainText(c.sessionsBody)
    let s = await stored(page)
    expect(s.data.admins.find((x) => x.id === 'AD-07').sessions).toEqual([])
    expect(s.data.audit[0].action).toBe('admin.signOut')

    await pageAction(page, 'primary', c.changeRole)
    const dlg = page.locator('[data-testid="change-role"]:visible')
    await expect(dlg).toBeVisible()
    await dlg.getByRole('button', { name: c.continue }).click()
    const confirm = page.locator('[data-testid="confirm-role"]:visible')
    await expect(confirm).toContainText(c.confirmBody)
    await confirm.getByRole('button', { name: c.changeRole }).click()
    await expect(toast(page, c.roleToast)).toContainText(c.roleBody)
    s = await stored(page)
    expect(s.data.admins.find((x) => x.id === 'AD-07')).toMatchObject({ role: 'finance', online: false })
    expect(s.data.audit[0]).toMatchObject({ action: 'admin.role', target: { id: 'AD-07' } })
  })

  test(`${locale}: Sara — Pause → toast → Admin team, tickets to the team lead; Badr — restore`, async ({ page }) => {
    await page.goto(`${locale}/settings/team/AD-07/`, { waitUntil: 'networkidle' })
    await page.locator('[data-testid="pause-account"]:visible').click()
    const dlg = page.locator('[data-testid="pause-admin"]:visible')
    await expect(dlg).toBeVisible()
    await dlg.getByRole('button', { name: c.pause }).click()
    await expect(toast(page, c.pausedToast)).toContainText(c.pausedBody)
    await expect(page).toHaveURL(/\/settings\/team\/?$/)
    const s = await stored(page)
    expect(s.data.admins.find((x) => x.id === 'AD-07').status).toBe('paused')
    expect(s.data.tickets.find((t) => t.id === 'NB-T-2304').ownerId).toBe('AD-03')

    await page.goto(`${locale}/settings/team/AD-10/`, { waitUntil: 'networkidle' })
    await pageAction(page, 'primary', c.restore)
    await page.locator('[data-testid="resume-admin"]:visible').getByRole('button', { name: c.restore }).click()
    await expect(toast(page, c.restoreToast)).toBeVisible()
    expect((await stored(page)).data.admins.find((x) => x.id === 'AD-10').status).toBe('active')
  })

  test(`${locale}: Roles — Marketing · Reports → View → Save → sentence → toast, applies now + audit`, async ({ page }) => {
    await page.goto(`${locale}/settings/roles/`, { waitUntil: 'networkidle' })
    const root = page.locator('[data-slot="settings-roles"]:visible').first()
    await expect(root.locator('[data-slot="roles-matrix"]')).toBeVisible()
    await root.getByRole('button', { name: c.cell }).click()
    await page.getByRole('menuitemradio', { name: c.view, exact: true }).click()
    await expect(root.locator('[data-slot="roles-dirty"]')).toBeVisible()
    await pageAction(page, 'primary', c.save)
    const alert = page.locator('[data-testid="save-matrix"]:visible')
    await expect(alert).toContainText(c.matrixBody)
    await alert.getByRole('button', { name: c.saveConfirm, exact: true }).click()
    await expect(toast(page, c.matrixToast)).toBeVisible()
    const s = await stored(page)
    expect(s.data.roleMatrix.reports.marketing).toBe('view')
    expect(s.data.audit[0]).toMatchObject({ action: 'roles.matrix', section: 'roles' })
  })

  test(`${locale}: ?as=auditor — Invite and Save disabled with the tooltips, matrix read-only`, async ({ page }) => {
    await page.goto(`${locale}/settings/team/?as=auditor`, { waitUntil: 'networkidle' })
    await expect(page.locator(`[data-disabled-reason="${c.denyInvite}"]:visible`).first()).toBeVisible()
    await page.goto(`${locale}/settings/roles/?as=auditor`, { waitUntil: 'networkidle' })
    await expect(page.locator(`[data-disabled-reason="${c.denyMatrix}"]:visible`).first()).toBeVisible()
    await expect(page.locator('[data-slot="roles-matrix"]:visible').getByRole('button', { name: c.cell })).toHaveCount(0)
  })

  test(`${locale}: «ملفي الشخصي» — support opens her own page; no pause card; Change role disabled (self)`, async ({ page }) => {
    await page.goto(`${locale}/settings/team/AD-07/?as=support`, { waitUntil: 'networkidle' })
    const root = page.locator('[data-slot="settings-admin"]:visible').first()
    await expect(root).toBeVisible()
    await expect(page.getByText(c.myProfile).first()).toBeVisible()
    await expect(root.locator('[data-slot="admin-pause"]')).toHaveCount(0)
    await expect(root.locator('[data-testid="settings-section-nav"]')).toHaveCount(0)
    await page.goto(`${locale}/settings/team/AD-01/?as=me`, { waitUntil: 'networkidle' })
    await expect(page.locator(`[data-disabled-reason="${c.self}"]:visible`).first()).toBeVisible()
  })
}
