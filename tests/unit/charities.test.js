import { beforeEach, describe, expect, it } from 'vitest'

// Charities list + profile (brief §6b–§6d, WAVE3_MAP §3, §5, §9–§11): the settings change (scheduled log rows, current
// values unchanged until 1 Shaaban, AU-20905 only for the drawn values, the alert), suspend / reactivate with their audit
// entries and list moves, message validation (never the portal alone), list tabs, stats and filters, seed profiles.
// Runs on the real store with an in-memory localStorage.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, write, __resetForTests } = await import('@/lib/store/store')
const C = await import('@/lib/domain/charities')
const { fromHijri } = await import('@/lib/dates')
const { navCounts } = await import('@/lib/domain/counts')
const { can } = await import('@/lib/domain/roles')

const charity = (id) => getState().data.charities.find((c) => c.id === id)
const asRole = (role) => write((s) => void (s.session.asRole = role))
const SHAABAN_1 = fromHijri(1448, 8, 1)
const SAR = (r) => r * 100
const DRAWN = { charityId: 'CHR-0007', commission: false, hold: true, caseLimit: SAR(75000), appliesFrom: SHAABAN_1, reason: 'الجمعية تغطي عمليات قلب' }

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('seed profiles', () => {
  it('Wasl is drawn: contact, stats, 18 cases (4 drawn first), 2 change-log rows, settings 50,000 / hold on / commission off', () => {
    const w = charity('CHR-0007')
    const p = C.profileOf(w)
    expect(p.contact.email).toBe('cases@wasl.org.sa')
    expect(p.stats).toMatchObject({ inTreatment: 5, completed: 96, paidToProviders: SAR(1842000), paidDelta: 12 })
    expect(p.cases).toHaveLength(18)
    expect(p.cases.slice(0, 4).map((k) => k.id)).toEqual(['CH-0318', 'CH-0321', 'CH-0322', 'CH-0309'])
    expect(p.cases.filter((k) => k.status !== 'completed')).toHaveLength(w.activeCases)
    expect(p.cases.filter((k) => k.status === 'held' || k.status === 'inTreatment')).toHaveLength(p.stats.inTreatment)
    expect(p.cases.every((k) => typeof k.beneficiary === 'number')).toBe(true)
    expect(C.settingsAt(w)).toMatchObject({ commission: null, hold: true, caseLimit: SAR(50000) })
    const log = C.settingsLog(w)
    expect(log.map((h) => [h.key, h.by.id, h.scheduled])).toEqual([
      ['caseLimit', 'AD-01', false],
      ['hold', 'AD-07', false],
    ])
    expect(log[0]).toMatchObject({ from: SAR(30000), to: SAR(50000), appliesFrom: fromHijri(1448, 6, 1) })
  })

  it('every approved or suspended charity has a profile of the same shape; case ids are unique', () => {
    const all = getState().data.charities.filter(C.hasProfile)
    expect(all.length).toBeGreaterThanOrEqual(6)
    const ids = []
    for (const c of all) {
      const p = c.profile
      expect(p, c.id).toBeTruthy()
      expect(p.shortName?.ar).toBeTruthy()
      expect(p.contact?.name?.ar).toBeTruthy()
      expect(Array.isArray(p.cases)).toBe(true)
      expect(p.cases.filter((k) => k.status !== 'completed')).toHaveLength(c.activeCases ?? 0)
      ids.push(...p.cases.map((k) => k.id))
    }
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('a charity approved in this browser gets an empty profile from its request (short name, applicant)', () => {
    write((d) => {
      const b = d.data.charities.find((c) => c.id === 'CHR-0031')
      Object.assign(b, { stage: 'approved', status: 'approved', approvedOn: '2026-12-17', activeCases: 0, held: 0 })
    })
    const b = charity('CHR-0031')
    const p = C.profileOf(b)
    expect(p.cases).toEqual([])
    expect(p.shortName.ar).toBe('جمعية بلسم')
    expect(p.contact.email).toBe('reem@balsam.org.sa')
    expect(C.charityStats(getState())).toMatchObject({ new: 0, approved: 24 })
    expect(C.charityHref(b)).toBe('/charities/CHR-0031')
    const res = C.changeSettings({ charityId: 'CHR-0031', commission: false, hold: true, caseLimit: SAR(40000), appliesFrom: '2027-01-09', reason: 'x' })
    expect(res.auditId).not.toBe('AU-20905')
    expect(C.settingsLog(charity('CHR-0031'))[0]).toMatchObject({ key: 'caseLimit', scheduled: true })
  })
})

describe('settings change', () => {
  it('1 Shaaban 1448 is 2027-01-09', () => {
    expect(SHAABAN_1).toBe('2027-01-09')
  })

  it('the drawn change schedules 75,000, keeps 50,000 until 1 Shaaban, writes AU-20905 + an alert in one write', () => {
    asRole('financeManager')
    const before = getState()
    expect(before.data.audit.some((a) => a.id === 'AU-20905')).toBe(false)
    const res = C.changeSettings(DRAWN)
    expect(res.auditId).toBe('AU-20905')
    expect(res.changes).toEqual([{ key: 'caseLimit', from: SAR(50000), to: SAR(75000) }])

    const s = getState()
    const audit = s.data.audit.find((a) => a.id === 'AU-20905')
    expect(audit).toMatchObject({ area: 'commissions', section: 'charities', kind: 'limit', appliesFrom: SHAABAN_1, href: '/charities/CHR-0007?tab=commission' })
    expect(audit.change.ar).toBe('حد حالات جمعية وصل من 50,000 إلى 75,000')
    expect(audit.at).toBe('2026-12-15T11:30:00+03:00')
    expect(audit.by.role).toBe('financeManager')
    const alert = s.data.alerts.find((a) => a.id === res.alertId)
    expect(alert.href).toBe('/settings/audit/AU-20905')
    expect(alert.text.ar).toContain('إعدادات جمعية وصل')

    const w = charity('CHR-0007')
    expect(C.settingsAt(w).caseLimit).toBe(SAR(50000))
    expect(w.settings.caseLimit).toBe(SAR(50000))
    expect(C.settingsAt(w, fromHijri(1448, 7, 30)).caseLimit).toBe(SAR(50000))
    expect(C.settingsAt(w, SHAABAN_1).caseLimit).toBe(SAR(75000))
    const log = C.settingsLog(w)
    expect(log[0]).toMatchObject({ key: 'caseLimit', from: SAR(50000), to: SAR(75000), appliesFrom: SHAABAN_1, scheduled: true, auditId: 'AU-20905' })
    expect(log.slice(1).every((h) => !h.scheduled)).toBe(true)
  })

  it('any other values get a fresh audit id (not AU-20905), one entry for several changes', () => {
    const res = C.changeSettings({ ...DRAWN, caseLimit: SAR(80000) })
    expect(res.auditId).not.toBe('AU-20905')
    expect(Number(res.auditId.slice(3))).toBeGreaterThanOrEqual(20932)

    const two = C.changeSettings({ ...DRAWN, caseLimit: SAR(80000), hold: false, appliesFrom: fromHijri(1448, 9, 1) })
    expect(two.changes.map((x) => x.key).sort()).toEqual(['hold'])
    const entry = getState().data.audit.find((a) => a.id === two.auditId)
    expect(entry.kind).toBe('rule')
    expect(C.settingsLog(charity('CHR-0007')).filter((h) => h.scheduled)).toHaveLength(2)
  })

  it('the drawn id is used once: a second identical change gets the next id', () => {
    C.changeSettings(DRAWN)
    // Against the scheduled 75,000 the same values change nothing → refused.
    expect(C.changeSettings(DRAWN)).toBeNull()
    const res = C.changeSettings({ ...DRAWN, caseLimit: SAR(60000), appliesFrom: fromHijri(1448, 7, 20) })
    expect(res.auditId).not.toBe('AU-20905')
  })

  it('validates: limit > 0, a date from today, a reason, and at least one change', () => {
    const w = charity('CHR-0007')
    expect(C.settingsErrors(w, { ...DRAWN, caseLimit: 0 })).toHaveProperty('caseLimit')
    expect(C.settingsErrors(w, { ...DRAWN, caseLimit: NaN })).toHaveProperty('caseLimit')
    expect(C.settingsErrors(w, { ...DRAWN, appliesFrom: '' })).toHaveProperty('appliesFrom')
    expect(C.settingsErrors(w, { ...DRAWN, appliesFrom: '2026-12-01' })).toHaveProperty('appliesFrom')
    expect(C.settingsErrors(w, { ...DRAWN, reason: '  ' })).toHaveProperty('reason')
    expect(C.settingsErrors(w, { ...DRAWN, caseLimit: SAR(50000) })).toHaveProperty('unchanged')
    expect(C.settingsErrors(w, DRAWN)).toEqual({})
    expect(C.changeSettings({ ...DRAWN, caseLimit: -5 })).toBeNull()
    expect(getState().data.audit.some((a) => a.action === 'charity.settings')).toBe(false)
  })

  it('a change from today applies at once (settings updated)', () => {
    C.changeSettings({ ...DRAWN, caseLimit: SAR(60000), appliesFrom: '2026-12-17' })
    const w = charity('CHR-0007')
    expect(C.settingsAt(w).caseLimit).toBe(SAR(60000))
    expect(w.settings.caseLimit).toBe(SAR(60000))
  })

  it('commission turned on today is stored as the rate (same shape as approve), never `true`', () => {
    C.changeSettings({ ...DRAWN, commission: true, caseLimit: SAR(50000), appliesFrom: '2026-12-17' })
    expect(charity('CHR-0007').settings.commission).toBe(0.1)
  })

  it('role: only super and the finance manager edit charity settings', () => {
    expect(can('super', 'charity.commission')).toBe(true)
    expect(can('financeManager', 'charity.commission')).toBe(true)
    for (const r of ['operations', 'support', 'finance', 'marketing', 'supply', 'auditor']) expect(can(r, 'charity.commission')).toBe(false)
  })
})

describe('suspend / reactivate', () => {
  it('suspend moves Wasl to Rejected & suspended with its reason; cases stay; audit area providers', () => {
    const before = C.charityStats(getState()).approved
    const res = C.suspendCharity({ charityId: 'CHR-0007', reason: 'licenceExpired', note: 'ارفعوا الترخيص' })
    expect(res.auditId).toBeTruthy()
    const w = charity('CHR-0007')
    expect(w).toMatchObject({ stage: 'suspended', status: 'suspended', decidedOn: '2026-12-17' })
    expect(w.reason.ar).toBe('ترخيص المركز الوطني منتهي')
    expect(w.activeCases).toBe(14)
    expect(C.tabOf(w)).toBe('rejected')
    expect(C.tabRows(getState(), 'rejected')[0].id).toBe('CHR-0007')
    expect(C.tabRows(getState(), 'approved').some((c) => c.id === 'CHR-0007')).toBe(false)
    expect(C.charityStats(getState()).approved).toBe(before - 1)
    const audit = getState().data.audit.find((a) => a.id === res.auditId)
    expect(audit).toMatchObject({ area: 'providers', section: 'charities', action: 'charity.suspend' })
    expect(C.charityHref(w)).toBe('/charities/CHR-0007')
  })

  it('suspend needs a known reason, and a note for «other»; only approved charities', () => {
    expect(C.suspendCharity({ charityId: 'CHR-0007', reason: '' })).toBeNull()
    expect(C.suspendCharity({ charityId: 'CHR-0007', reason: 'other', note: ' ' })).toBeNull()
    expect(C.suspendCharity({ charityId: 'CHR-0010', reason: 'licenceExpired' })).toBeNull()
    expect(charity('CHR-0007').stage).toBe('approved')
  })

  it('reactivate brings a suspended charity back to Approved with an audit entry', () => {
    C.suspendCharity({ charityId: 'CHR-0007', reason: 'licenceExpired' })
    const res = C.reactivateCharity({ charityId: 'CHR-0007' })
    const w = charity('CHR-0007')
    expect(w).toMatchObject({ stage: 'approved', status: 'approved' })
    expect(w.reason).toBeUndefined()
    expect(w.lastSuspension.reason).toBe('licenceExpired')
    expect(getState().data.audit.find((a) => a.id === res.auditId).action).toBe('charity.reactivate')
    // The seeded suspended Namaa too.
    expect(C.reactivateCharity({ charityId: 'CHR-0010' })).toBeTruthy()
    expect(charity('CHR-0010').stage).toBe('approved')
    expect(C.reactivateCharity({ charityId: 'CHR-0010' })).toBeNull()
  })
})

describe('message + invite', () => {
  it('needs a subject, a body and an external channel (never the portal alone)', () => {
    const ok = { subject: 'تأكيد', body: 'هلا', channels: ['portal', 'email'] }
    expect(C.isMessageValid(ok)).toBe(true)
    expect(C.messageErrors({ ...ok, channels: ['portal'] })).toEqual({ external: true })
    expect(C.messageErrors({ ...ok, channels: [] })).toEqual({ channels: true })
    expect(C.messageErrors({ ...ok, subject: ' ' })).toHaveProperty('subject')
    expect(C.messageErrors({ ...ok, body: '' })).toHaveProperty('body')
    expect(C.isMessageValid({ ...ok, channels: ['sms'] })).toBe(true)
  })

  it('messageCharity logs only valid messages', () => {
    expect(C.messageCharity({ charityId: 'CHR-0007', subject: 's', body: 'b', channels: ['portal'] })).toBeNull()
    expect(C.messageCharity({ charityId: 'CHR-0007', subject: 's', body: 'b', channels: ['portal', 'email'] })).toEqual({ channels: ['portal', 'email'] })
    expect(getState().log[0]).toMatchObject({ type: 'charityMessage', charityId: 'CHR-0007', channels: ['portal', 'email'] })
  })

  it('invite logs an event with the ticked channels', () => {
    expect(C.inviteCharity({ name: ' ', channels: ['sms'] })).toBeNull()
    C.inviteCharity({ name: 'جمعية رفق الصحية', contact: 'منيرة الدوسري', mobile: '55 670 2914', email: 'info@rifq.org.sa', channels: ['sms', 'whatsapp', 'email'] })
    expect(getState().log[0]).toMatchObject({ type: 'charityInvite', name: 'جمعية رفق الصحية', validDays: 7 })
  })

  it('joinChannels writes the drawn invite toast line', () => {
    const words = { sms: { ar: 'الرسائل النصية', en: 'SMS' }, whatsapp: { ar: 'واتساب', en: 'WhatsApp' }, email: { ar: 'البريد', en: 'email' } }
    expect(C.joinChannels(['sms', 'whatsapp', 'email'], words, 'ar')).toBe('بالرسائل النصية وواتساب والبريد')
    expect(C.joinChannels(['sms', 'whatsapp', 'email'], words, 'en')).toBe('By SMS, WhatsApp and email')
  })
})

describe('list', () => {
  it('tabs hold the drawn rows; stats follow Figma on first load', () => {
    const s = getState()
    expect(C.tabRows(s, 'new').map((c) => c.id)).toEqual(['CHR-0031'])
    expect(C.tabRows(s, 'approved').map((c) => c.id).slice(0, 5)).toEqual(['CHR-0007', 'CHR-0012', 'CHR-0015', 'CHR-0019', 'CHR-0024'])
    expect(C.tabRows(s, 'approved')).toHaveLength(23) // 5 drawn + 18 fictional behind «اعرض 18 جمعية زيادة»
    expect(C.tabRows(s, 'rejected').map((c) => c.id)).toEqual(['CHR-0028', 'CHR-0010'])
    expect(C.charityStats(s)).toMatchObject({ new: 1, ready: 1, approved: 23, activeCases: 41, held: SAR(1284500) })
    expect(C.tabTotal(s, 'approved', 5, false)).toBe(23)
    expect(C.tabTotal(s, 'approved', 2, true)).toBe(2)
    expect(navCounts(s).charities).toBe(1)
  })

  it('rows open the request page (new / rejected) or the profile (approved / suspended)', () => {
    expect(C.charityHref(charity('CHR-0031'))).toBe('/charities/requests/CHR-0031')
    expect(C.charityHref(charity('CHR-0028'))).toBe('/charities/requests/CHR-0028')
    expect(C.charityHref(charity('CHR-0007'))).toBe('/charities/CHR-0007')
    expect(C.charityHref(charity('CHR-0010'))).toBe('/charities/CHR-0010')
  })

  it('filters by name (AR / EN), id, city and status', () => {
    const rows = C.tabRows(getState(), 'approved')
    expect(C.filterCharities(rows, { q: 'وصل' }).map((c) => c.id)).toEqual(['CHR-0007'])
    expect(C.filterCharities(rows, { q: 'inaya' }).map((c) => c.id)).toEqual(['CHR-0012'])
    expect(C.filterCharities(rows, { q: 'chr-0015' }).map((c) => c.id)).toEqual(['CHR-0015'])
    expect(C.filterCharities(rows, { city: 'riyadh' }).map((c) => c.id).slice(0, 2)).toEqual(['CHR-0007', 'CHR-0024'])
    expect(C.filterCharities(rows, { city: 'riyadh' }).every((c) => c.city === 'riyadh')).toBe(true)
    const rejected = C.tabRows(getState(), 'rejected')
    expect(C.filterCharities(rejected, { status: 'suspended' }).map((c) => c.id)).toEqual(['CHR-0010'])
    expect(C.filterCharities(rows, { q: 'zzzz' })).toHaveLength(0)
  })

  it('case filters: case no., provider, status', () => {
    const cases = C.profileOf(charity('CHR-0007')).cases
    expect(C.filterCases(cases, { q: 'ch-0318' }).map((k) => k.id)).toEqual(['CH-0318'])
    expect(C.filterCases(cases, { q: 'Samaa' }).map((k) => k.id)).toEqual(['CH-0322', 'CH-0290'])
    expect(C.filterCases(cases, { status: 'completed' })).toHaveLength(4)
  })
})
