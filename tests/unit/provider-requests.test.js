import { beforeEach, describe, expect, it } from 'vitest'

// Provider requests (brief §6d, WAVE2_MAP §4–§5): document states, the 6-of-6 contract gate, contract → sign & stamp →
// activate (the Providers badge 4 → 3), reject. Runs on the real store with an in-memory localStorage.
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
const R = await import('@/lib/domain/provider-requests')
const { activitySteps } = await import('@/components/modules/providers/request/request-activity')
const { whenText, joinList, firstName, longDayText } = await import('@/components/modules/providers/request/request-copy')

const provider = (id) => getState().data.providers.find((p) => p.id === id)
const asRole = (role) => write((s) => void (s.session.asRole = role))

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('seed moment', () => {
  it('PR-0142 is missing the IBAN certificate and the signatory ID (4 of 6), PR-0143 is 6 of 6 verified', () => {
    const a = provider('PR-0142')
    expect(R.requestPhase(a)).toBe('docs')
    expect(R.docSummary(a)).toMatchObject({ in: 4, verified: 4, missing: ['iban', 'signatory'] })
    expect(R.canIssueContract(a)).toBe(false)
    const b = provider('PR-0143')
    expect(R.requestPhase(b)).toBe('ready')
    expect(R.canIssueContract(b)).toBe(true)
    expect(R.stepOf(b)).toBe(2)
  })
  it('the waiting-for-contract rows open in their contract state', () => {
    expect(R.requestPhase(provider('PR-0131'))).toBe('contract')
    expect(provider('PR-0131').contract.status).toBe('awaitingSignature')
    expect(provider('PR-0128').contract.status).toBe('awaitingStamp')
    expect(R.stepOf(provider('PR-0128'))).toBe(3)
  })
  it('every request row has its applicant, 6 documents and an activity', () => {
    for (const id of ['PR-0142', 'PR-0143', 'PR-0145', 'PR-0146', 'PR-0131', 'PR-0128']) {
      const p = provider(id)
      expect(p.applicant?.name?.ar, id).toBeTruthy()
      expect(p.documents.map((d) => d.key), id).toEqual(R.DOC_KEYS)
      expect(p.events.length, id).toBeGreaterThan(0)
      expect(p.docs.done, id).toBe(R.docSummary(p).in) // the list's «4 من 6» matches the card
    }
  })
})

describe('document states', () => {
  it('verify a received document; the last one completes the documents', () => {
    expect(R.verifyDocument('PR-0146', 'iban')).toBe(true)
    let p = provider('PR-0146')
    expect(p.documents.find((d) => d.key === 'iban').state).toBe('verified')
    expect(p.status).toBe('inReview')
    expect(R.verifyDocument('PR-0146', 'signatory')).toBe(true)
    p = provider('PR-0146')
    expect(p.status).toBe('readyForContract')
    expect(R.canIssueContract(p)).toBe(true)
    expect(p.events.at(-1).type).toBe('docsComplete')
    expect(p.events.at(-1).by.en).toBe('Reem Al-Harbi')
  })
  it('a missing document cannot be verified', () => {
    expect(R.verifyDocument('PR-0142', 'iban')).toBe(false)
  })
  it('return with a note: needs the note, makes it «returned» and the request goes back to missing documents', () => {
    expect(R.returnDocument('PR-0143', 'cr', '   ')).toBe(false)
    expect(R.returnDocument('PR-0143', 'cr', 'الصورة مو واضحة')).toBe(true)
    const p = provider('PR-0143')
    expect(p.documents[0]).toMatchObject({ state: 'returned', note: 'الصورة مو واضحة' })
    expect(p.status).toBe('missingDocs')
    expect(p.docs).toMatchObject({ done: 5, missing: ['cr'] })
    expect(R.canIssueContract(p)).toBe(false)
    expect(p.events.some((e) => e.type === 'docsComplete')).toBe(false)
    expect(getState().log[0]).toMatchObject({ type: 'providerDocReturned', channels: ['email', 'sms'] })
  })
  it('a WhatsApp reminder is logged and becomes the current activity line', () => {
    expect(R.sendReminder('PR-0142', { kind: 'docs', channels: ['whatsapp', 'email'], text: 'هلا فيصل' })).toBe(true)
    expect(getState().log[0]).toMatchObject({ type: 'providerReminder', providerId: 'PR-0142', channels: ['whatsapp', 'email'] })
    const t = (k, v) => `${k}${v?.when ? `|${v.when}` : ''}`
    const current = activitySteps(provider('PR-0142'), t, 'ar').find((s) => s.state === 'current')
    expect(current.desc).toBe('activity.reminderWhatsapp|8 رجب · 4:30 م')
  })
})

describe('contract gate and the flow to activation', () => {
  const terms = { template: 'pharmacies', percent: '5', starts: 'activation', term: '2y', signatory: 'منصور الغامدي', email: 'mansour@daraldawa.sa', nafath: true, stamped: true }

  it('issue contract is shut until 6 of 6 are verified', () => {
    expect(R.issueContract('PR-0142', { ...terms, template: 'medicalComplexes', percent: '10' })).toBe(false)
    expect(provider('PR-0142').contract).toBeNull()
  })
  it('issue → approve → activate: stage active today, the Providers badge 4 → 3', () => {
    expect(navCounts(getState()).providers).toBe(4)
    expect(R.issueContract('PR-0143', terms)).toBe('NB-CT-1448-0412')
    let p = provider('PR-0143')
    expect(p.stage).toBe('contract')
    expect(p.status).toBe('awaitingSignature')
    expect(p.contract).toMatchObject({ no: 'NB-CT-1448-0412', commission: 0.05, term: '2y', starts: 'activation', nafath: true, stamped: true, sentOn: '2026-12-17' })
    expect(R.stepOf(p)).toBe(3)
    expect(navCounts(getState()).providers).toBe(4) // still in review (Figma 20:6972)
    expect(R.activateProvider('PR-0143')).toBe(false) // not signed yet

    expect(R.approveSignature('PR-0143')).toBe(true)
    expect(navCounts(getState()).providers).toBe(4) // Figma 20:8275
    p = provider('PR-0143')
    expect(R.requestPhase(p)).toBe('signed')
    expect(p.status).toBe('readyToActivate')

    expect(R.activateProvider('PR-0143')).toBe(true)
    p = provider('PR-0143')
    expect(p).toMatchObject({ stage: 'active', status: 'activatedToday', activeSince: '2026-12-17', firstSettlement: R.firstSettlementDate() })
    expect(navCounts(getState()).providers).toBe(3)
    expect(p.events.map((e) => e.type)).toEqual(['received', 'docsComplete', 'contractIssued', 'signed', 'activated'])
  })
  it('first settlement after activating on Thu 8 Rajab is Sun 18 Rajab 1448', () => {
    expect(R.firstSettlementDate('2026-12-17')).toBe('2026-12-27')
    expect(longDayText('2026-12-27', 'ar')).toBe('الأحد 18 رجب 1448')
    expect(longDayText('2026-12-27', 'en')).toBe('Sunday 18 Rajab 1448')
  })
  it('a commission above the template needs the finance manager (provider.commission)', () => {
    expect(R.isAboveTemplate('pharmacies', '5')).toBe(false)
    expect(R.isAboveTemplate('pharmacies', '6')).toBe(true)
    expect(R.canSendContract('operations', 'pharmacies', '6')).toBe(false)
    expect(R.canSendContract('operations', 'pharmacies', '4')).toBe(true)
    expect(R.canSendContract('super', 'pharmacies', '6')).toBe(true)
    expect(R.canSendContract('support', 'pharmacies', '5')).toBe(false)
  })
  it('contract numbers continue after the highest one', () => {
    R.issueContract('PR-0143', terms)
    expect(R.nextContractNo(getState().data.providers)).toBe('NB-CT-1448-0413')
  })
  it('actions record who did them (the role view’s admin)', () => {
    asRole('operations')
    R.issueContract('PR-0143', terms)
    expect(provider('PR-0143').contract.sentBy.en).toBe('Fahad Al-Shammari')
  })
})

describe('reject', () => {
  it('needs a reason and a note; the request leaves New requests and can re-apply after 30 days', () => {
    expect(R.rejectRequest('PR-0142', { reason: 'docsIncomplete', note: '' })).toBe(false)
    expect(R.rejectRequest('PR-0142', { reason: 'nope', note: 'x' })).toBe(false)
    expect(R.rejectRequest('PR-0142', { reason: 'docsIncomplete', note: 'ذكّرناكم مرتين' })).toBe(true)
    const p = provider('PR-0142')
    expect(p).toMatchObject({ stage: 'rejected', status: 'rejected' })
    expect(p.rejection).toMatchObject({ reason: 'docsIncomplete', step: 1, reapplyFrom: '2027-01-16' })
    expect(R.requestPhase(p)).toBe('rejected')
    expect(R.isOpenRequest(p)).toBe(false)
    expect(navCounts(getState()).providers).toBe(3)
    expect(getState().log[0]).toMatchObject({ type: 'providerRejected', channels: ['email', 'sms'] })
  })
})

describe('copy helpers', () => {
  it('formats moments and lists as Figma writes them', () => {
    expect(whenText('2026-12-16T10:12:00+03:00', 'ar')).toBe('7 رجب · 10:12 ص')
    expect(whenText('2026-12-16T10:12:00+03:00', 'en')).toBe('7 Rajab · 10:12 am')
    expect(whenText('2026-12-15T16:40:00+03:00', 'en')).toBe('6 Rajab · 4:40 pm')
    expect(joinList(['شهادة الآيبان', 'هوية المفوّض بالتوقيع'], 'ar')).toBe('شهادة الآيبان وهوية المفوّض بالتوقيع')
    expect(joinList(['the IBAN certificate', 'the signatory’s ID'], 'en')).toBe('the IBAN certificate and the signatory’s ID')
    expect(joinList(['a', 'b', 'c'], 'en')).toBe('a, b and c')
    expect(firstName({ ar: 'د. خالد الجهني', en: 'Dr. Khalid Al-Juhani' }, 'en')).toBe('Khalid')
    expect(firstName({ ar: 'فيصل الشمري' }, 'ar')).toBe('فيصل')
  })
  it('PR-0142 activity reads as drawn (19:13331)', () => {
    const t = (k, v = {}) => [k, ...Object.values(v)].join('|')
    const steps = activitySteps(provider('PR-0142'), t, 'ar')
    expect(steps.map((s) => s.state)).toEqual(['done', 'done', 'current', 'future'])
    expect(steps[0].desc).toBe('activity.receivedVia|7 رجب · 10:12 ص')
    expect(steps[2].title).toBe('activity.waiting|2|2')
    expect(steps[2].desc).toBe('activity.reminderSms|8 رجب · 9:00 ص')
  })
})
