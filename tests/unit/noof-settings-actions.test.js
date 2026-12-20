import { beforeEach, describe, expect, it } from 'vitest'

// Noof › Settings actions (WAVE8_MAP §4.4, §9.9–9.10, §10, §12.7, §12.9, §15, §17.1): rules + hours save (diff
// sentence, emergency-off flag, audit area shipping / section noof, lastChangeId, role noof.rules), knowledge add
// (KN-0149, total 149, no audit) and edit (role noof.knowledge), hour labels. Real store, in-memory localStorage.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, write, __resetForTests } = await import('@/lib/store/store')
const NS = await import('@/lib/domain/noof-settings')
const { DEMO_TODAY } = await import('@/lib/dates')
const { DEMO_NOW } = await import('@/lib/clock')

const asRole = (role) => write((s) => void (s.session.asRole = role))
const settings = () => getState().data.noofSettings
const auditCount = () => getState().data.audit.length

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('hour labels', () => {
  it('half hours, midnight = 12:00 am', () => {
    expect(NS.hourLabel('08:00', 'ar')).toBe('8:00 ص')
    expect(NS.hourLabel('24:00', 'ar')).toBe('12:00 ص')
    expect(NS.hourLabel('16:00', 'en')).toBe('4:00 pm')
    expect(NS.hourLabel('12:30', 'en')).toBe('12:30 pm')
    expect(NS.hoursRange(['08:00', '24:00'], 'ar')).toBe('8:00 ص إلى 12:00 ص')
    expect(NS.hoursRange(['16:00', '24:00'], 'en')).toBe('4:00 pm to 12:00 am')
  })
  it('hoursError: start must come before the end', () => {
    expect(NS.hoursError(settings().hours)).toBeNull()
    expect(NS.hoursError({ ...settings().hours, friSat: ['24:00', '24:00'] })).toBe('friSat')
    expect(NS.hoursError({ ...settings().hours, sunThu: ['10:00', '09:30'] })).toBe('sunThu')
  })
})

describe('save rules sentence (Alert 1022:4074, built from the diff)', () => {
  it('the drawn wording for one rule turned on', () => {
    const before = { rules: { ...settings().rules, failTwice: false }, hours: settings().hours }
    const diff = NS.noofSettingsDiff(before, settings())
    expect(NS.noofSettingsSentence(diff)).toEqual({ ar: 'شغّلت «لو ما عرفت ترد مرتين»', en: 'You turned on “When Noof cannot answer twice”' })
  })
  it('several parts join; hours read as a range', () => {
    const s = settings()
    const diff = NS.noofSettingsDiff(s, { rules: { ...s.rules, payment: false }, hours: { ...s.hours, friSat: ['14:00', '24:00'] } })
    expect(NS.noofSettingsSentence(diff)).toEqual({
      ar: 'طفّيت «شكوى دفع أو استرداد»، وغيّرت أوقات الجمعة والسبت لـ 2:00 م إلى 12:00 ص',
      en: 'You turned off “Payment or refund complaint” and changed Friday and Saturday hours to 2:00 pm to 12:00 am',
    })
  })
})

describe('applyNoofSettings / saveNoofSettings', () => {
  it('nothing changed → null, no audit', () => {
    const n = auditCount()
    expect(NS.saveNoofSettings({ rules: settings().rules, hours: settings().hours })).toBeNull()
    expect(auditCount()).toBe(n)
    expect(settings().lastChangeId).toBe('AU-20884')
  })

  it('turning the emergency rule off: stored, one audit entry, Last change points at it', () => {
    const res = NS.saveNoofSettings({ rules: { emergency: false } })
    expect(res.diff.emergencyOff).toBe(true)
    expect(settings().rules).toEqual({ askPerson: true, payment: true, failTwice: true, emergency: false })
    const a = getState().data.audit[0]
    expect(a.id).toBe(res.auditId)
    expect(a.id).not.toBe('AU-20884')
    expect(a).toMatchObject({ area: 'shipping', section: 'noof', action: 'noof.rules', at: DEMO_NOW, appliesFrom: DEMO_TODAY, reason: null })
    expect(a.change).toEqual({ ar: 'طفّينا «أعراض طارئة»', en: 'Turned off “Emergency symptoms”' })
    expect(a.before.ar).toBe('أعراض طارئة: شغّالة')
    expect(a.after.en).toBe('Emergency symptoms: Off')
    expect(a.by.id).toBe('AD-01')
    expect(settings().lastChangeId).toBe(a.id)
    expect(NS.lastRulesChange(getState()).id).toBe(a.id)
  })

  it('hours change: stored, audited; invalid hours are refused', () => {
    expect(NS.saveNoofSettings({ hours: { friSat: ['24:00', '24:00'] } })).toBeNull()
    const res = NS.saveNoofSettings({ hours: { friSat: ['14:00', '24:00'] } })
    expect(res.diff.hours).toEqual([{ group: 'friSat', from: ['16:00', '24:00'], to: ['14:00', '24:00'] }])
    expect(settings().hours).toEqual({ sunThu: ['08:00', '24:00'], friSat: ['14:00', '24:00'] })
    expect(getState().data.audit[0].after.ar).toBe('الجمعة والسبت: 2:00 م إلى 12:00 ص')
  })

  it('role guard: support and the auditor change nothing; operations may', () => {
    for (const role of ['support', 'auditor', 'finance', 'marketing']) {
      asRole(role)
      expect(NS.saveNoofSettings({ rules: { failTwice: false } })).toBeNull()
      expect(settings().rules.failTwice).toBe(true)
    }
    asRole('operations')
    expect(NS.saveNoofSettings({ rules: { failTwice: false } })).not.toBeNull()
    expect(settings().rules.failTwice).toBe(false)
  })
})

describe('knowledge add / edit (Dialog 1022:3984; no audit)', () => {
  const drawn = { question: 'متى يرجع المبلغ المعلّق من البنك؟', category: 'payments', answerAr: 'المبلغ المعلّق مو خصم. يرجع لبطاقتك خلال 3 إلى 5 أيام عمل حسب البنك.', answerEn: 'A held amount is not a charge. It returns to your card in 3 to 5 working days, depending on the bank.' }

  it('add → KN-0149 on top, total 149, edited now, no audit', () => {
    const n = auditCount()
    const res = NS.saveKnowledge({ ...drawn, locale: 'ar' })
    expect(res).toEqual({ id: 'KN-0149', created: true })
    const k = getState().data.noofKnowledge.find((x) => x.id === 'KN-0149')
    expect(k).toMatchObject({ category: 'payments', editedAt: DEMO_NOW, question: { ar: drawn.question, en: drawn.question }, answer: { ar: drawn.answerAr, en: drawn.answerEn } })
    expect(NS.knowledgeRows(getState())[0].id).toBe('KN-0149')
    expect(NS.knowledgeTotal(getState())).toBe(149)
    expect(auditCount()).toBe(n)
    expect(NS.saveKnowledge({ ...drawn, question: 'Another?', locale: 'en' }).id).toBe('KN-0150')
  })

  it('missing parts are refused', () => {
    expect(NS.saveKnowledge({ ...drawn, answerEn: '  ' })).toBeNull()
    expect(NS.saveKnowledge({ ...drawn, category: 'nope' })).toBeNull()
    expect(NS.knowledgeTotal(getState())).toBe(148)
  })

  it('edit keeps the id and the total, updates the page language question only', () => {
    const res = NS.saveKnowledge({ id: 'KN-0145', question: 'Home visit or clinic visit?', category: 'services', answerAr: 'جواب', answerEn: 'Answer', locale: 'en' })
    expect(res).toEqual({ id: 'KN-0145', created: false })
    const k = getState().data.noofKnowledge.find((x) => x.id === 'KN-0145')
    expect(k.question).toEqual({ ar: 'وش الفرق بين الزيارة المنزلية والعادية؟', en: 'Home visit or clinic visit?' })
    expect(k.answer).toEqual({ ar: 'جواب', en: 'Answer' })
    expect(k.editedAt).toBe(DEMO_NOW)
    expect(NS.knowledgeRows(getState())[0].id).toBe('KN-0145')
    expect(NS.knowledgeTotal(getState())).toBe(148)
    expect(NS.saveKnowledge({ id: 'KN-9999', ...drawn })).toBeNull()
  })

  it('role guard: noof.knowledge = super + operations', () => {
    asRole('support')
    expect(NS.saveKnowledge(drawn)).toBeNull()
    asRole('auditor')
    expect(NS.saveKnowledge(drawn)).toBeNull()
    asRole('operations')
    expect(NS.saveKnowledge(drawn).id).toBe('KN-0149')
  })
})
