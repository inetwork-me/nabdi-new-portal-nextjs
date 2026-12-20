import { beforeEach, describe, expect, it } from 'vitest'

// Charity requests (brief §6d; WAVE3_MAP §4 CHR-0031, §9.2 approve, §9.3 reject): the seed moment as drawn, approve
// (stage, settings saved, audit, the Charities badge 1 → 0), reject (reason + note, audit), role gates.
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
const { navCounts } = await import('@/lib/domain/counts')
const R = await import('@/lib/domain/charity-requests')
const { activitySteps, approveBodyKey, whenText } = await import('@/components/modules/charities/request/request-copy')

const charity = (id) => getState().data.charities.find((c) => c.id === id)
const asRole = (role) => write((s) => void (s.session.asRole = role))
const t = (k, v = {}) => [k, ...Object.values(v)].join('|')

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('seed moment (A 34:9391)', () => {
  it('CHR-0031 Balsam is ready: 4 of 4 verified, step Approval, the drawn request data', () => {
    const c = charity('CHR-0031')
    expect(R.requestPhase(c)).toBe('ready')
    expect(R.stepOf(c)).toBe(2)
    expect(R.docSummary(c)).toMatchObject({ done: 4, total: 4, allVerified: true })
    expect(c.request.documents.map((d) => d.key)).toEqual(R.DOC_KEYS)
    expect(c.licenceNo).toBe('1447-NCNP-2218')
    expect(c.request.applicant).toMatchObject({ mobile: '0554 210 377', email: 'reem@balsam.org.sa' })
    expect(c.request.applicant.name.en).toBe('Reem Al-Ghamdi')
    expect(c.request.bank.iban).toBe('SA03 1000 0000 0000 0000 3127')
    expect(R.requestSettings(c)).toEqual({ commission: false, hold: true, caseLimit: 5000000 })
    expect(navCounts(getState()).charities).toBe(1)
  })
  it('the activity reads as drawn, ending with «بانتظار الاعتماد» (clock dot, no meta)', () => {
    const steps = activitySteps(charity('CHR-0031'), t, 'ar')
    expect(steps.map((s) => s.state)).toEqual(['done', 'done', 'done', 'current'])
    expect(steps[0].desc).toBe('activity.receivedVia|7 رجب · 11:40 ص')
    expect(steps[1].desc).toBe('activity.automatic|7 رجب · 11:42 ص')
    expect(steps[2].desc).toBe('activity.byWho|8 رجب · 10:05 ص|سارة العنزي')
    expect(steps[3].title).toBe('activity.waiting')
    expect(steps[3].desc).toBeUndefined()
    expect(activitySteps(charity('CHR-0031'), t, 'en')[2].desc).toBe('activity.byWho|8 Rajab · 10:05 am|Sara Al-Anazi')
  })
  it('CHR-0028 opens rejected in the same shape; CHR-0010 (suspended) has its request too', () => {
    const r = charity('CHR-0028')
    expect(R.requestPhase(r)).toBe('rejected')
    expect(R.stepOf(r)).toBe(1)
    expect(R.isOpenRequest(r)).toBe(false)
    expect(R.docSummary(r)).toMatchObject({ done: 3, total: 4 })
    expect(r.rejection.auditId).toBe('AU-20855')
    expect(R.requestPhase(charity('CHR-0010'))).toBe('suspended')
    expect(charity('CHR-0010').request.documents).toHaveLength(4)
    expect(whenText(charity('CHR-0010').request.events[0].at, 'ar')).toBe('14 ربيع الأول 1447 · 10:05 ص')
  })
  it('the approve body follows the switches (drawn: commission off · hold on)', () => {
    expect(approveBodyKey({ commission: false, hold: true })).toBe('offOn')
    expect(approveBodyKey({ commission: true, hold: false })).toBe('onOff')
  })
})

describe('approve (A 40:12622)', () => {
  it('stage approved from today, no cases or held money, settings saved, audit entry, badge 1 → 0', () => {
    const auditId = R.approveCharity('CHR-0031', { commission: false, hold: true })
    expect(auditId).toMatch(/^AU-\d+$/)
    const c = charity('CHR-0031')
    expect(c).toMatchObject({ stage: 'approved', status: 'approved', approvedOn: '2026-12-17', activeCases: 0, held: 0 })
    expect(c.settings).toMatchObject({ commission: null, hold: true, caseLimit: 5000000 })
    expect(R.requestPhase(c)).toBe('approved')
    expect(R.stepOf(c)).toBe(3)
    expect(c.request.events.at(-1)).toMatchObject({ type: 'approved' })
    expect(c.request.events.at(-1).by.en).toBe('Reem Al-Harbi')
    expect(navCounts(getState()).charities).toBe(0)

    const a = getState().data.audit[0]
    expect(a).toMatchObject({ id: auditId, action: 'charity.approve', section: 'charities', area: 'providers' })
    expect(a.target).toMatchObject({ type: 'charity', id: 'CHR-0031' })
    expect(a.after.ar).toBe('معتمدة')
    expect(a.note.ar).toBe('العمولة: تنخصم من المزود · حجز المبلغ في نبضي: شغّال · سقف الحالة الواحدة: 50,000 ر.س')
    expect(a.by).toMatchObject({ id: 'AD-01', role: 'super' })
    expect(getState().log[0]).toMatchObject({ type: 'charityApproved', charityId: 'CHR-0031', channels: ['email', 'sms'] })
  })
  it('the switches chosen on the request are the ones saved', () => {
    R.approveCharity('CHR-0031', { commission: true, hold: false })
    const c = charity('CHR-0031')
    expect(c.settings).toMatchObject({ commission: R.CHARITY_COMMISSION_RATE, hold: false })
    expect(R.requestSettings(c)).toMatchObject({ commission: true, hold: false })
    expect(getState().data.audit[0].settings).toMatchObject({ commission: 0.1, hold: false })
  })
  it('only once, and never on a rejected request', () => {
    expect(R.approveCharity('CHR-0031')).toBeTruthy()
    expect(R.approveCharity('CHR-0031')).toBe(false)
    expect(R.approveCharity('CHR-0028')).toBe(false)
  })
})

describe('reject (A 40:12704)', () => {
  it('needs a known reason and a note; stage rejected, audit, badge 1 → 0', () => {
    expect(R.rejectCharityRequest('CHR-0031', { reason: 'licenceExpired', note: '  ' })).toBe(false)
    expect(R.rejectCharityRequest('CHR-0031', { reason: 'nope', note: 'x' })).toBe(false)
    expect(charity('CHR-0031').stage).toBe('new')
    const note = 'جدّدوا الترخيص من منصة المركز الوطني وقدّموا الطلب من جديد.'
    const auditId = R.rejectCharityRequest('CHR-0031', { reason: 'licenceExpired', note })
    expect(auditId).toMatch(/^AU-\d+$/)
    const c = charity('CHR-0031')
    expect(c).toMatchObject({ stage: 'rejected', status: 'rejected', decidedOn: '2026-12-17' })
    expect(c.reason).toEqual({ ar: 'ترخيص المركز الوطني منتهي', en: 'NCNP licence expired' })
    expect(c.rejection).toMatchObject({ reason: 'licenceExpired', step: 2, auditId })
    expect(R.requestPhase(c)).toBe('rejected')
    expect(navCounts(getState()).charities).toBe(0)
    const a = getState().data.audit[0]
    expect(a).toMatchObject({ id: auditId, action: 'charity.reject', section: 'charities' })
    expect(a.reason.en).toBe('NCNP licence expired')
    expect(a.note.ar).toBe(note)
    expect(getState().log[0]).toMatchObject({ type: 'charityRejected', reason: 'licenceExpired', channels: ['email', 'sms'] })
  })
})

describe('role gates (charity.review = super, operations)', () => {
  it('operations can approve; support, finance and the auditor change nothing', () => {
    for (const role of ['support', 'finance', 'auditor']) {
      asRole(role)
      expect(R.approveCharity('CHR-0031'), role).toBe(false)
      expect(R.rejectCharityRequest('CHR-0031', { reason: 'other', note: 'x' }), role).toBe(false)
      expect(charity('CHR-0031').stage, role).toBe('new')
    }
    asRole('operations')
    expect(R.approveCharity('CHR-0031')).toBeTruthy()
    expect(getState().data.audit[0].by.name.en).toBe('Fahad Al-Shammari')
    expect(getState().data.audit[0].timeline[0].text.ar).toBe('اعتمدها فهد الشمري')
  })
})
