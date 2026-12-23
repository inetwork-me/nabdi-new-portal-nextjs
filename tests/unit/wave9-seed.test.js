import { beforeEach, describe, expect, it } from 'vitest'

// Wave 9 plumbing (WAVE9_MAP §12 + lead decisions §17): SCHEMA 10 and the new slices; the roles matrix in the store as
// the one access source (seed matrix = the 26-flow table for every role × action, a saved matrix applies now, the
// documented exceptions); Settings sections per area; the audit «214» rule; team stats; cities / VAT / integrations;
// alerts groups and live needs-action; help; reports periods, custom ranges and the 1447 / 1448 ties; namespaces, routes.
// Real store, in-memory localStorage.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { SCHEMA, getState, write, seedState, __resetForTests } = await import('@/lib/store/store')
const R = await import('@/lib/domain/roles')
const { addAudit } = await import('@/lib/domain/audit')
const AL = await import('@/lib/domain/audit-log')
const T = await import('@/lib/domain/settings-team')
const P = await import('@/lib/domain/settings-platform')
const A = await import('@/lib/domain/alerts')
const H = await import('@/lib/domain/help')
const RP = await import('@/lib/domain/reports')
const { canOpenPath } = await import('@/components/portal/session/access')
const { AGGREGATES } = await import('@/data/seed')
const { fromHijri } = await import('@/lib/dates')
const { NAMESPACES, PARTS } = await import('@/i18n/request')
const { MODULES, DETAILS, detailParent } = await import('@/components/modules/placeholder/routes')
const { ROUTE_IDS } = await import('@/data/static-ids')
const fs = await import('node:fs')

const json = (p) => JSON.parse(fs.readFileSync(new URL(`../../messages/${p}`, import.meta.url), 'utf8'))
const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`])).sort()
const clone = (v) => JSON.parse(JSON.stringify(v))
const Rj = (day) => fromHijri(1448, 7, day)

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('store: SCHEMA 11 (V1.5) and the Wave 9 slices', () => {
  it('roleMatrix = the Figma cells, cities, invoiceSettings, alertPrefs, supportRequests', () => {
    const d = seedState().data
    expect(SCHEMA).toBe(11)
    expect(d.roleMatrix).toEqual(R.ADMIN_ROLE_CELLS)
    expect(d.cities).toHaveLength(15)
    expect(d.invoiceSettings).toMatchObject({ prefix: 'NB-INV-', pendingPrefix: null, invoiceCycle: 'weekly', vatRate: 0.15, cr: '1010000000', vatNumber: '300000000000003', sendToProvider: true })
    expect(Object.keys(d.alertPrefs)).toHaveLength(10)
    expect(d.alertPrefs['AD-01']).toEqual({ bell: true, dailyEmail: true, urgentSms: true })
    expect(d.supportRequests).toEqual([])
  })
})

/* ------------------------------------------------------------------ roles */

/** The pre-Wave 9 rule: the listed roles (report.open = whoever opens Reports). */
const OLD_OPEN = {
  shipping: ['super', 'operations', 'financeManager', 'auditor'],
}
describe('roles: the matrix is the one access source (decision 1)', () => {
  it('with the seed matrix every role × action equals the 26-flow table (earlier waves unchanged)', () => {
    for (const [action, listed] of Object.entries(R.ACTIONS))
      for (const role of R.ROLES) {
        const old = action === 'report.open' ? R.accessLevel(role, 'reports') !== 'none' : listed.includes(role)
        expect(R.can(role, action), `${role} → ${action}`).toBe(old)
      }
  })
  it('every action has an area entry; unknown actions are refused', () => {
    for (const a of Object.keys(R.ACTIONS)) expect(a in R.ACTION_AREA, a).toBe(true)
    expect(R.can('super', 'nope.nothing')).toBe(false)
  })
  it('modules with the seed matrix: the old sidebar per role (finance manager opens Shipping = documented exception)', () => {
    expect(R.hiddenModulesFor('super')).toEqual([])
    expect(R.hiddenModulesFor('auditor')).toEqual([])
    for (const r of R.ROLES) expect(R.canOpen(r, 'shipping'), r).toBe(OLD_OPEN.shipping.includes(r))
    expect(R.canOpen('support', 'noof')).toBe(true) // limited «التحويلات» → Noof only
    expect(R.canOpen('support', 'settings')).toBe(false)
    expect(R.canOpen('financeManager', 'settings')).toBe(true) // Audit log «عرض»
    expect(R.ACCESS_EXCEPTIONS.financeManagerShipping).toMatchObject({ role: 'financeManager', module: 'shipping' })
  })
  it('Settings sections per area: finance manager → Audit log only; super → all 6; auditor → all 6', () => {
    expect(R.settingsSectionsFor('financeManager')).toEqual(['audit'])
    expect(R.settingsLanding('financeManager')).toBe('audit')
    expect(R.settingsSectionsFor('super')).toEqual(['team', 'roles', 'audit', 'cities', 'vat', 'integrations'])
    expect(R.settingsSectionsFor('auditor')).toHaveLength(6)
    expect(R.settingsSectionsFor('marketing')).toEqual([])
  })
  it('paths: «ملفي الشخصي» opens for every role; other admin pages and sections by area', () => {
    expect(canOpenPath('support', '/settings/team/AD-07', 'AD-07')).toBe(true)
    expect(canOpenPath('support', '/settings/team/AD-03', 'AD-07')).toBe(false)
    expect(canOpenPath('support', '/settings', 'AD-07')).toBe(false)
    expect(canOpenPath('financeManager', '/settings', 'AD-05')).toBe(true)
    expect(canOpenPath('financeManager', '/settings/audit', 'AD-05')).toBe(true)
    expect(canOpenPath('financeManager', '/settings/audit/AU-20917', 'AD-05')).toBe(true)
    expect(canOpenPath('financeManager', '/settings/team', 'AD-05')).toBe(false)
    expect(canOpenPath('financeManager', '/settings/roles', 'AD-05')).toBe(false)
    expect(canOpenPath('financeManager', '/settings/team/AD-05', 'AD-05')).toBe(true)
    expect(canOpenPath('auditor', '/settings/integrations', 'AD-08')).toBe(true)
    expect(canOpenPath('marketing', '/settings/team/AD-06/', 'AD-06')).toBe(true)
  })
  it('a saved matrix applies now: Marketing · Reports «—» → «عرض» opens Reports, export stays disabled', () => {
    const m = clone(R.ADMIN_ROLE_CELLS)
    m.reports.marketing = 'view'
    expect(R.canOpen('marketing', 'reports', m)).toBe(true)
    expect(R.can('marketing', 'report.open', m)).toBe(true)
    expect(R.can('marketing', 'report.export', m)).toBe(false)
    m.reports.marketing = 'full'
    expect(R.can('marketing', 'report.export', m)).toBe(true)
  })
  it('a granted Full right acts; a removed right hides; approve stays the «اعتماد» holder’s', () => {
    const m = clone(R.ADMIN_ROLE_CELLS)
    m.refunds.operations = 'full'
    expect(R.can('operations', 'refund.request', m)).toBe(true)
    m.users.support = 'none'
    expect(R.canOpen('support', 'users', m)).toBe(false)
    expect(R.can('support', 'user.block', m)).toBe(false)
    m.settlements.financeManager = 'view'
    expect(R.can('financeManager', 'settlement.approve', m)).toBe(false)
    expect(R.can('super', 'settlement.approve', m)).toBe(false) // LISTED_ONLY
    m.commissions.financeManager = 'none'
    expect(R.canOpen('financeManager', 'shipping', m)).toBe(false) // the zone-fee exception rides on commissions
    expect(R.can('financeManager', 'zone.edit', m)).toBe(false)
  })
  it('the store matrix is live: helpers without a matrix read the saved document', () => {
    expect(R.canOpen('marketing', 'reports')).toBe(false)
    write((s) => void (s.data.roleMatrix.reports.marketing = 'view'))
    expect(R.canOpen('marketing', 'reports')).toBe(true)
    expect(R.hiddenModulesFor('marketing')).not.toContain('reports')
    __resetForTests()
    localStorage.clear()
    expect(R.canOpen('marketing', 'reports')).toBe(false)
  })
  it('new action keys: settings = super; audit export = super, finance manager, auditor; own alerts / help = everyone', () => {
    for (const a of ['admin.invite', 'admin.resend', 'admin.cancelInvite', 'admin.role', 'admin.pause', 'admin.resume', 'admin.password', 'admin.signOut', 'roles.matrix', 'city.edit', 'invoice.edit', 'integration.test', 'integration.key'])
      expect(R.ROLES.filter((r) => R.can(r, a)), a).toEqual(['super'])
    expect(R.ROLES.filter((r) => R.can(r, 'audit.export'))).toEqual(['super', 'financeManager', 'auditor'])
    for (const a of ['alerts.read', 'alerts.prefs', 'help.contact']) expect(R.ROLES.every((r) => R.can(r, a)), a).toBe(true)
  })
})

/* ------------------------------------------------------------------ audit */

describe('audit log: 214 rule, filters, labels (decision 2)', () => {
  const drawn = [
    { id: 'AU-20896', area: 'growth', section: 'notifications', kind: 'rule', action: 'notifications.matrix', at: '2026-12-14T15:05:00+03:00' },
    { id: 'AU-20905', area: 'commissions', section: 'charities', kind: 'limit', action: 'charity.settings', at: '2026-12-15T11:30:00+03:00' },
    { id: 'AU-20917', area: 'commissions', section: 'providers', kind: 'commission', action: 'commission.change', at: '2026-12-16T14:14:00+03:00' },
    { id: 'AU-20931', area: 'shipping', section: 'shipping', kind: 'fee', action: 'zone.fee', at: '2026-12-17T09:12:00+03:00' },
  ]
  it('210 at load, 214 after the 4 drawn flows, +1 per later flow', () => {
    const s = seedState()
    expect(AGGREGATES.audit.olderTotal).toBe(208)
    expect(AL.auditTotal(s)).toBe(210)
    for (const e of drawn) addAudit(s, { ...e })
    expect(AL.auditTotal(s)).toBe(214)
    expect(addAudit(s, { area: 'audit', action: 'audit.export' }).id).toBe('AU-20932')
    expect(AL.auditTotal(s)).toBe(215)
  })
  it('«آخر 30 يوم» (since 17 Nov 2026 = 7 Jumada II): 9 rows at load, 13 after the flows (computed wins over «6»)', () => {
    const s = seedState()
    expect(AL.periodSince('last30')).toBe('2026-11-17')
    expect(AL.periodSince('last30')).toBe(fromHijri(1448, 6, 7))
    expect(AL.auditRows(s).count).toBe(9)
    for (const e of drawn) addAudit(s, { ...e })
    const { rows, count, total } = AL.auditRows(s)
    expect([count, total]).toEqual([13, 214])
    expect(rows.slice(0, 6).map((r) => r.id)).toEqual(['AU-20931', 'AU-20917', 'AU-20905', 'AU-20896', 'AU-20884', 'AU-20871'])
  })
  it('no results: «AU-30412» · VAT · last 7 days → 0; search by name, section filter', () => {
    const s = seedState()
    expect(AL.auditRows(s, { q: 'AU-30412', section: 'vat', period: 'last7' })).toMatchObject({ count: 0, filtered: true })
    expect(AL.auditRows(s, { q: 'تركي', period: 'all' }).rows.map((r) => r.id)).toEqual(['AU-20871'])
    expect(AL.auditRows(s, { q: 'hind', period: 'all' }).rows.map((r) => r.id)).toEqual(['AU-20808', 'AU-20815'])
    expect(AL.auditRows(s, { section: 'vat', period: 'all' }).rows.map((r) => r.id)).toEqual(['AU-20808'])
  })
  it('AU-20871 seeded (Turki invite) and AU-20808 = the VAT page «آخر تغيير»', () => {
    const s = seedState()
    expect(AL.auditEntry(s, 'AU-20871')).toMatchObject({ section: 'team', kind: 'team', action: 'admin.invite', at: '2026-12-11T13:45:00+03:00', target: { type: 'admin', id: 'AD-09' } })
    const e = AL.auditEntry(s, 'AU-20808')
    expect(e.change).toEqual({ ar: 'فاتورة العمولة صارت أسبوعية', en: 'Commission invoice now weekly' })
    expect(e).toMatchObject({ section: 'vat', by: { id: 'AD-05' }, appliesFrom: fromHijri(1448, 6, 1) })
    expect(s.data.invoiceSettings.lastChangeId).toBe('AU-20808')
  })
  it('every seeded entry has a section, a type badge and an action label; badges match Figma', () => {
    const s = seedState()
    for (const e of s.data.audit) {
      expect(AL.auditSectionLabel(e), e.id).toBeTruthy()
      expect(AL.AUDIT_KINDS[e.kind], `${e.id} ${e.kind}`).toBeTruthy()
      expect(AL.auditActionLabel(e.action), `${e.id} ${e.action}`).toBeTruthy()
    }
    expect(AL.auditTypeBadge('fee')).toEqual({ label: { ar: 'رسوم', en: 'Fee' }, variant: 'info' })
    expect(AL.auditTypeBadge('commission').variant).toBe('warning')
    expect(AL.auditTypeBadge('limit').variant).toBe('warning')
    expect(AL.auditTypeBadge('rule').variant).toBe('secondary')
    expect(AL.auditTypeBadge('team').variant).toBe('info')
    expect(AL.auditActionLabel('settlement.export.statement')).toEqual(AL.AUDIT_ACTIONS['settlement.export'])
  })
  it('action labels cover every action key the code writes (grep addAudit)', () => {
    const src = (f) => fs.readFileSync(new URL(`../../src/lib/domain/${f}`, import.meta.url), 'utf8')
    const files = fs.readdirSync(new URL('../../src/lib/domain/', import.meta.url)).filter((f) => f.endsWith('.js'))
    const found = new Set()
    for (const f of files) for (const m of src(f).matchAll(/action: (?:[^,\n]*\? )?'([a-zA-Z.]+)'(?: : '([a-zA-Z.]+)')?/g)) [m[1], m[2]].filter(Boolean).forEach((a) => found.add(a))
    for (const a of found) if (a.includes('.')) expect(AL.auditActionLabel(a), a).toBeTruthy()
  })
  it('entry page: target action by type, entry.href wins, files have none; timeline fallback', () => {
    expect(AL.auditTargetAction({ target: { type: 'provider', id: 'PR-0009' }, section: 'providers' })).toMatchObject({ module: 'providers', href: '/providers/PR-0009', label: { ar: 'افتح ملف المزود' } })
    expect(AL.auditTargetAction({ target: { type: 'zone', id: 'ZN-01' }, href: '/shipping?tab=zones' }).href).toBe('/shipping?tab=zones')
    expect(AL.auditTargetAction({ target: { type: 'file', id: 'x.csv' } })).toBeNull()
    expect(AL.auditTargetAction({ target: { type: 'rule', id: 'noof-handover' }, section: 'noof' })).toMatchObject({ module: 'noof' })
    const tl = AL.auditTimeline({ by: { name: { ar: 'ريم الحربي', en: 'Reem Al-Harbi' } }, at: '2026-12-17T10:00:00+03:00', appliesFrom: '2027-01-09' })
    expect(tl.map((x) => x.done)).toEqual([true, false])
    expect(AL.auditFileName()).toBe('audit-1448-07-08.csv')
  })
})

/* ------------------------------------------------------------------ team */

describe('team (decisions 6, 9)', () => {
  it('stats computed: 10 admins «في 8 أدوار» · 4 online, Fahad 5 min ago · 1 pending, 5 days · 1 paused', () => {
    expect(T.teamStats(seedState())).toEqual({ admins: 10, roles: 8, online: 4, lastSignIn: { adminId: 'AD-02', minutesAgo: 5 }, pending: 1, pendingExpiresInDays: 5, paused: 1 })
  })
  it('Turki: invited 2 Rajab, resent 6 Rajab, expires 13 Rajab; a new invite = AD-11 expiring in 7 days (15 Rajab)', () => {
    const s = seedState()
    expect(T.adminById(s, 'AD-09')).toMatchObject({ status: 'invited', resentAt: '2026-12-15T10:00:00+03:00', inviteExpiresOn: Rj(13) })
    expect(T.inviteDaysLeft(T.adminById(s, 'AD-09'))).toBe(5)
    expect(T.nextAdminId(s)).toBe('AD-11')
    expect(T.inviteExpiresOn()).toBe(Rj(15))
  })
  it('«وش تقدر تسوي»: Full + limited cells only (Sara / support: 5 rows with V1.5 tracking, no View); auditor none', () => {
    const p = T.adminPermissions('support')
    expect(p.map((x) => x.area)).toEqual(['users', 'bookings', 'homeVisitTracking', 'refunds', 'shipping'])
    expect(p[3].cell).toEqual({ ar: 'لين 500', en: 'Up to 500' })
    expect(T.adminPermissions('auditor')).toEqual([])
    expect(T.adminPermissions('super')).toHaveLength(13)
  })
  it('pause hands open tickets to the team lead AD-03; pausing the lead → the acting admin; guards', () => {
    const s = seedState()
    expect(T.openTicketsOf(s, 'AD-07').length).toBeGreaterThan(0)
    expect(T.pauseTicketOwner(s, 'AD-07', 'AD-01')).toBe('AD-03')
    expect(T.pauseTicketOwner(s, 'AD-03', 'AD-01')).toBe('AD-01')
    expect(T.adminChangeBlock(s, 'AD-01', 'AD-01')).toBe('self')
    expect(T.adminChangeBlock(s, 'AD-02', 'AD-01')).toBe('lastSuper')
    expect(T.adminChangeBlock(s, 'AD-01', 'AD-07')).toBeNull()
  })
  it('matrix diff sentence (9.5): «التسويق صار يشوف التقارير» · Lama', () => {
    const after = clone(R.ADMIN_ROLE_CELLS)
    after.reports.marketing = 'view'
    const diff = T.matrixDiff(R.ADMIN_ROLE_CELLS, after)
    expect(diff).toEqual([{ area: 'reports', role: 'marketing', from: 'none', to: 'view' }])
    const sum = T.matrixDiffSummary(seedState(), diff)
    expect(sum.clauses).toEqual([{ ar: 'التسويق صار يشوف التقارير', en: 'Marketing can now view reports' }])
    expect(sum.names).toEqual({ ar: 'لمى القحطاني', en: 'Lama Al-Qahtani' })
    expect(T.cellOptions('reports', 'super')).toEqual([])
    expect(T.cellOptions('refunds', 'support')).toEqual(['full', 'view', 'none', { ar: 'لين 500', en: 'Up to 500' }])
  })
})

/* ------------------------------------------------------------------ platform */

describe('cities, VAT, integrations (decisions 3, 8, 10)', () => {
  it('14 live + Hail off · 186 providers · 7 shown, «و8 مدن ثانية»; Add city Makkah region offers Taif', () => {
    const s = seedState()
    expect(P.citySummary(s)).toMatchObject({ live: 14, total: 15, providers: 186, more: 8 })
    expect(P.citySummary(s).shown.map((c) => c.key)).toEqual(['riyadh', 'jeddah', 'dammam', 'makkah', 'madinah', 'khobar', 'hail'])
    expect(P.cityByKey(s, 'hail')).toMatchObject({ live: false, joinRequests: 2 })
    expect(P.addCityOptions(s, 'makkah').map((c) => c.key)).toContain('taif')
    expect(AGGREGATES.reports['1448'].stats.find((x) => x.key === 'activeProviders').value).toBe(P.citySummary(s).providers)
    expect(P.SPECIALTIES).toHaveLength(33)
    expect(P.SPECIALTIES.slice(0, 6).map((x) => x.providers)).toEqual([42, 36, 29, 24, 21, 18])
  })
  it('VAT: a prefix change applies from 1 Shaaban 1448 (9 Jan 2027); other changes today', () => {
    const st = seedState().data.invoiceSettings
    expect(P.nextHijriMonthStart()).toBe('2027-01-09')
    const diff = P.invoiceDiff(st, { prefix: 'NB-INV-1448-' })
    expect(diff).toEqual([{ key: 'prefix', from: 'NB-INV-', to: 'NB-INV-1448-' }])
    expect(P.invoiceAppliesFrom(diff)).toBe('2027-01-09')
    expect(P.invoiceAppliesFrom(P.invoiceDiff(st, { invoiceCycle: 'monthly' }))).toBe('2026-12-17')
    expect(P.invoiceDiff(st, { prefix: 'NB-INV-', invoiceCycle: 'weekly', sendToProvider: true, eInvoicing: true })).toEqual([])
    expect(P.prefixError('NB-INV-1448-')).toBeNull()
    expect(P.prefixError('INV-1')).toBe('prefix')
    expect(P.prefixInForce({ prefix: 'NB-INV-', pendingPrefix: { value: 'NB-INV-1448-', from: '2027-01-09' } })).toBe('NB-INV-')
    expect(P.prefixInForce({ prefix: 'NB-INV-', pendingPrefix: { value: 'NB-INV-1448-', from: '2027-01-09' } }, '2027-01-09')).toBe('NB-INV-1448-')
  })
  it('integrations: Figma names and order, Tamara 40 min / 12 days → renew to 20 Rajab 1449, WhatsApp 18 · 2', () => {
    const s = seedState()
    expect(P.orderedIntegrations(s).map((i) => i.name.ar)).toEqual(['MyFatoorah · الدفع', 'تمارا · قسّمها', 'وافق · المحاسبة', 'OTO · الشحن', 'واتساب للأعمال', 'Unifonic · الرسائل النصية'])
    const tam = P.integrationByKey(s, 'tamara')
    expect(tam.lastEventAt).toBe('2026-12-17T15:50:00+03:00')
    expect(P.keyDaysLeft(tam)).toBe(12)
    expect(P.integrationBadge(tam).variant).toBe('warning')
    expect(P.renewedKeyExpiry(tam)).toBe(fromHijri(1449, 7, 20))
    expect(P.integrationBadge(P.integrationByKey(s, 'myfatoorah')).variant).toBe('success')
    expect(P.whatsappTemplateCounts(s)).toEqual({ approved: 18, review: 2 })
    expect(P.maskedKey('3f9a')).toBe('••••••••••••3f9a')
    expect(P.integrationByKey(s, 'wafeq')).toMatchObject({ lastEntry: 'JV-1448-0927' })
    expect(P.otoInfo(s)).toEqual({ carriers: 27, autoWaybill: true })
  })
})

/* ------------------------------------------------------------------ alerts */

describe('my alerts (decision 5)', () => {
  it('groups: today AL-119 (V1.5, first) · 118 · 117 · 116 · 115, yesterday AL-114 · 112; tabs 7 · 5 · 7', () => {
    const s = seedState()
    const g = A.alertGroups(s.data.alerts)
    expect(g.map((x) => [x.key, x.items.map((i) => i.id)])).toEqual([
      ['today', ['AL-119', 'AL-118', 'AL-117', 'AL-116', 'AL-115']],
      ['yesterday', ['AL-114', 'AL-112']],
    ])
    expect(A.alertCounts(s)).toEqual({ all: 7, unread: 5, action: 7 })
    expect(A.unreadIds(s)).toEqual(['AL-119', 'AL-118', 'AL-117', 'AL-116', 'AL-114'])
  })
  it('needs action is live: renewing Tamara / accepting the invite / no late shipments resolve their alert', () => {
    const s = seedState()
    const al = (id) => s.data.alerts.find((a) => a.id === id)
    expect(A.isResolved(s, al('AL-114'))).toBe(false)
    s.data.integrations.find((i) => i.key === 'tamara').keyExpiresOn = fromHijri(1449, 7, 20)
    expect(A.isResolved(s, al('AL-114'))).toBe(true)
    s.data.admins.find((a) => a.id === 'AD-09').status = 'active'
    expect(A.isResolved(s, al('AL-112'))).toBe(true)
    for (const x of s.data.shipments) if (x.status === 'late') x.status = 'delivered'
    expect(A.needsActionNow(s, al('AL-118'))).toBe(false)
    expect(A.alertCounts(s).action).toBe(4) // + V1.5 AL-119 while HC-3316 is late
    s.data.bookings.find((b) => b.id === 'HC-3316').tracking.events.push({ step: 'arrived', at: '2026-12-17T16:28:00+03:00' })
    expect(A.isResolved(s, al('AL-119'))).toBe(true)
  })
  it('role views: support sees Noof + providers (View); finance manager sees shipping + providers + finance (not integrations / team); links', () => {
    const s = seedState()
    expect(A.visibleAlerts(s, { role: 'support', selfId: 'AD-07' }).map((a) => a.id)).toEqual(['AL-119', 'AL-117', 'AL-116'])
    expect(A.visibleAlerts(s, { role: 'financeManager', selfId: 'AD-05' }).map((a) => a.id)).toEqual(['AL-119', 'AL-118', 'AL-116', 'AL-115'])
    expect(A.visibleAlerts(s, { role: 'auditor', selfId: 'AD-08' })).toHaveLength(7)
    expect(A.alertHref(s.data.alerts.find((a) => a.id === 'AL-119'))).toBe('/bookings/HC-3316')
    expect(A.alertHref(s.data.alerts.find((a) => a.id === 'AL-114'))).toBe('/settings/integrations?renew=tamara')
    expect(A.alertHref(s.data.alerts.find((a) => a.id === 'AL-116'))).toBe('/providers/requests/PR-0142')
    expect(A.alertPrefsOf(s)).toEqual({ bell: true, dailyEmail: true, urgentSms: true })
  })
})

/* ------------------------------------------------------------------ help */

describe('help', () => {
  it('6 topics · 41 articles · 5 most read; search; NB-S-0412; form rules', () => {
    expect(H.HELP_TOPICS).toHaveLength(6)
    expect(H.HELP_ARTICLE_TOTAL).toBe(41)
    expect(H.HELP_ARTICLES).toHaveLength(5)
    expect(H.helpArticle('commission-change').intro.ar).toBe('أي تغيير في العمولة يطبّق على المدفوعات الجديدة بس. المدفوعات اللي قبل تاريخ البداية تبقى على النسبة القديمة، وتطلع كذا في كشف المزود.')
    for (const a of H.HELP_ARTICLES) expect(a.steps).toHaveLength(4)
    expect(H.searchHelp('العموله').articles.map((a) => a.id)).toContain('commission-change')
    expect(H.searchHelp('zzz')).toEqual({ topics: [], articles: [] })
    expect(H.nextSupportId(seedState())).toBe('NB-S-0412')
    expect(H.nextSupportId({ data: { supportRequests: [{ id: 'NB-S-0412' }] } })).toBe('NB-S-0413')
    expect(Object.keys(H.supportErrors({}))).toEqual(['subject', 'text', 'channels'])
    expect(H.supportErrors({ subject: 'integration', text: 'x', channels: ['email'] })).toEqual({})
  })
})

/* ------------------------------------------------------------------ reports */

describe('reports: periods, ties, custom ranges (decision 7)', () => {
  const sum = (l) => l.reduce((n, x) => n + x.value, 0)
  it('Hijri edges (Umm al-Qura)', () => {
    expect(RP.yearPeriod(1448)).toEqual({ from: '2026-06-16', to: '2026-12-17' })
    expect(RP.yearPeriod(1447)).toEqual({ from: '2025-06-26', to: '2026-06-15' })
    expect(fromHijri(1446, 1, 1)).toBe('2024-07-07')
    expect(fromHijri(1446, 2, 30)).toBe('2024-09-03')
    expect(RP.LAUNCH).toBe('2025-03-01')
    expect(RP.reportPeriod('1448')).toMatchObject({ key: '1448', soFar: true })
    expect(RP.reportPeriod('1447')).toMatchObject({ key: '1447', soFar: false })
  })
  it('1448 ties: type 96,480 · city 96,480 (Riyadh 40%) · months 38.6 M ≈ 38,640,200; highest Jumada II 7.0', () => {
    const r = RP.reportFor(RP.reportPeriod('1448'))
    expect(sum(r.ordersByType)).toBe(96480)
    expect(sum(r.byCity)).toBe(96480)
    expect(r.stats).toMatchObject({ bookingsAndOrders: 96480, orderValue: 3864020000, revenue: 351240000, activeProviders: 186, pharmacyOrders: 21350 })
    expect(Math.abs(sum(r.valueByMonth) - r.stats.orderValue)).toBeLessThan(10000000)
    expect(Math.round(RP.cityShare(r.byCity) * 100)).toBe(40)
    expect(RP.highestMonth(r.valueByMonth)).toEqual({ month: 6, value: 700000000 })
  })
  it('1447 = Figma: type 142,300 · city 142,300 (Riyadh 42%) · months 51.9 M; highest Dhu al-Hijjah 5.7; quality, top 5', () => {
    const r = RP.reportFor(RP.reportPeriod('1447'))
    expect(r.ordersByType.map((x) => x.value)).toEqual([79800, 29600, 14200, 18700])
    expect(sum(r.ordersByType)).toBe(142300)
    expect(sum(r.byCity)).toBe(142300)
    expect(r.valueByMonth.map((m) => m.value / 1e8)).toEqual([3.2, 3.5, 3.7, 3.9, 4.1, 4.3, 4.4, 4.6, 5.2, 4.4, 4.9, 5.7])
    expect(sum(r.valueByMonth)).toBe(5190000000)
    expect(Math.round(RP.cityShare(r.byCity) * 100)).toBe(42)
    expect(RP.highestMonth(r.valueByMonth)).toEqual({ month: 12, value: 570000000 })
    expect(r.quality.map((q) => q.value)).toEqual([4.6, 51400, 0.91, 0.015, 0.74, 0.94])
    expect(r.topProviders.map((p) => [p.volume, p.value])).toEqual([[11420, 410530000], [8260, 331870000], [9940, 139780000], [3050, 124060000], [2610, 96840000]])
    // revenue / value consistent (9.09%)
    expect((r.stats.revenue / r.stats.orderValue).toFixed(4)).toBe('0.0909')
  })
  it('monthly figures sum exactly to each year’s stats (from 1 Ramadan 1446)', () => {
    const m = AGGREGATES.reports.monthly
    expect(m[0]).toMatchObject({ year: 1446, month: 9 })
    for (const y of ['1447', '1448']) {
      const st = AGGREGATES.reports[y].stats
      const of = (k) => m.filter((x) => x.year === Number(y)).reduce((n, x) => n + x[k], 0)
      expect(of('value')).toBe(st.find((s) => s.key === 'orderValue').value)
      expect(of('orders')).toBe(st.find((s) => s.key === 'bookingsAndOrders').value)
      expect(of('revenue')).toBe(st.find((s) => s.key === 'revenue').value)
    }
  })
  it('custom: the drawn sample (1 Muharram – 30 Safar 1448, B 1041:2942 patched 2026-12-21) has results; 1446 before launch is Empty; a whole 1447 range = the 1447 stats; partial months pro-rate', () => {
    const sample = RP.reportFor(RP.reportPeriod('custom'))
    expect(sample.empty).toBe(false)
    expect(sample.sourceYear).toBe('1448')
    expect(sample.stats).toMatchObject({ bookingsAndOrders: 26744, activeProviders: 186 })
    expect(sum(sample.ordersByType)).toBe(26744)
    expect(sample.valueByMonth.map((m) => m.month)).toEqual([1, 2])
    // the old sample, 1 Muharram – 30 Safar 1446, ends before launch (1 Ramadan 1446) → Empty
    expect(RP.reportFor(RP.reportPeriod('custom', { from: fromHijri(1446, 1, 1), to: fromHijri(1446, 2, 30) }))).toMatchObject({ empty: true })
    expect(RP.reportFor(RP.reportPeriod('custom', { from: fromHijri(1446, 1, 1), to: fromHijri(1446, 8, 29) }))).toMatchObject({ empty: true })
    const y = RP.reportFor(RP.reportPeriod('custom', RP.yearPeriod(1447)))
    expect(y.empty).toBe(false)
    expect(y.stats).toMatchObject({ bookingsAndOrders: 142300, orderValue: 5192040000, revenue: 471860000, activeProviders: 141 })
    expect(sum(y.ordersByType)).toBe(142300)
    expect(sum(y.byCity)).toBe(142300)
    // Ramadan 1446 → Dhu al-Hijjah 1446 (launch months, before 1447): end year 1446 → quality from 1447
    const launch = RP.reportFor(RP.reportPeriod('custom', { from: fromHijri(1446, 9, 1), to: fromHijri(1446, 12, 29) }))
    expect(launch.stats.orderValue).toBe(660000000)
    expect(launch.sourceYear).toBe('1447')
    // half of Muharram 1448
    const half = RP.reportFor(RP.reportPeriod('custom', { from: fromHijri(1448, 1, 1), to: fromHijri(1448, 1, 15) }))
    const muh = AGGREGATES.reports.monthly.find((x) => x.year === 1448 && x.month === 1)
    expect(half.valueByMonth).toHaveLength(1)
    expect(half.valueByMonth[0].partial).toBe(true)
    expect(Math.abs(half.stats.orderValue - muh.value / 2)).toBeLessThan(muh.value * 0.05)
  })
  it('Choose period rules, year detection, file names', () => {
    expect(RP.periodError({ from: '2026-01-02', to: '2026-01-01' })).toBe('order')
    expect(RP.periodError({ from: '2026-01-01', to: '2026-12-18' })).toBe('max')
    expect(RP.periodError({ from: '2026-01-01', to: '2026-02-01' })).toBeNull()
    expect(RP.periodYear(RP.reportPeriod('1448'))).toBe('1448')
    expect(RP.reportFileName('revenue', RP.reportPeriod('1448'))).toBe('nabdi-revenue-1448.pdf')
    expect(RP.reportFileName('orders', RP.reportPeriod('custom'), 'excel')).toBe('nabdi-orders-1448-01-01_1448-02-30.xlsx')
    expect(RP.READY_REPORTS.map((r) => r.icon)).toEqual(['money', 'task', 'wallet-money', 'receipt-2', 'hospital', 'message-text'])
  })
})

/* ------------------------------------------------------------------ messages, routes */

describe('namespaces and routes', () => {
  it('settings (parts team · roles · audit · platform), alerts, help, reports in both locales; parts wrapped in their key', () => {
    expect(NAMESPACES).toEqual(expect.arrayContaining(['settings', 'alerts', 'help', 'reports']))
    expect(PARTS.settings).toEqual(['team', 'roles', 'audit', 'platform'])
    for (const loc of ['ar', 'en']) {
      for (const part of PARTS.settings) expect(Object.keys(json(`${loc}/settings/${part}.json`))).toEqual([part])
      for (const ns of ['alerts', 'help', 'reports']) expect(json(`${loc}/${ns}.json`)).toBeTypeOf('object')
    }
    expect(keys(json('en/settings.json'))).toEqual(keys(json('ar/settings.json')))
    // Role tooltips moved to one group (WAVE10 §3.3e): pages.roleTips; settings.deny keeps the state reasons.
    expect(json('ar/pages.json').roleTips.only).toBe('{roles} بس {verb}')
    expect(json('en/settings.json').deny.lastSuper).toBeTypeOf('string')
    expect(json('ar/data.json').city.khamis).toBe('خميس مشيط')
    expect(keys(json('en/data.json').region)).toEqual(keys(json('ar/data.json').region))
  })
  it('page actions: team user-add, roles = roles.matrix, audit export, cities / VAT keys; help Outline; detail parents', () => {
    const a = MODULES.settings.actions
    expect(a('team').primary).toMatchObject({ icon: 'user-add', action: 'admin.invite' })
    expect(a('roles').primary.action).toBe('roles.matrix')
    expect(a('audit').export.action).toBe('audit.export')
    expect(a('cities').primary.action).toBe('city.edit')
    expect(a('vat').primary.action).toBe('invoice.edit')
    expect(a('integrations')).toBeNull()
    expect(MODULES.help.actions()).toEqual({ secondary: { label: 'help.actions.contactSupport', icon: 'headphone' } })
    expect(detailParent('audit')).toBe('/settings/audit')
    expect(detailParent('admin')).toBe('/settings/team')
    expect(DETAILS.admin.named).toBe(true)
    const pages = json('ar/pages.json')
    for (const k of ['roles.matrix', 'city.edit', 'invoice.edit', 'audit.export', 'admin.invite']) expect(k.split('.').reduce((o, p) => o?.[p], pages.roleTips.verbs), k).toBeTruthy()
    expect(ROUTE_IDS.audit()).toContain('AU-20871')
    expect(ROUTE_IDS.admins()).toHaveLength(10)
  })
  it('getState keeps working on the live store', () => {
    expect(getState().data.roleMatrix).toEqual(R.ADMIN_ROLE_CELLS)
  })
})
