import { beforeEach, describe, expect, it } from 'vitest'

// Help: Contact support (WAVE9_MAP §9.9, §10 toast «support», §15): NB-S-0412 first, then +1; form rules; no audit.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, write, __resetForTests } = await import('@/lib/store/store')
const H = await import('@/lib/domain/help')

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

const drawn = { subject: 'integration', text: 'اختبار الاتصال مع تمارا يطلع خطأ 401 من الصبح.', channels: ['whatsapp', 'email'] }

describe('contact support', () => {
  it('the drawn request → NB-S-0412, then NB-S-0413; no audit entry', () => {
    const audit = getState().data.audit.length
    const a = H.contactSupport(drawn)
    expect(a).toMatchObject({ id: 'NB-S-0412', subject: 'integration', channels: ['whatsapp', 'email'], by: 'AD-01', status: 'open' })
    expect(H.contactSupport({ ...drawn, channels: ['email'] }).id).toBe('NB-S-0413')
    expect(getState().data.supportRequests.map((r) => r.id)).toEqual(['NB-S-0413', 'NB-S-0412'])
    expect(getState().data.audit.length).toBe(audit)
  })
  it('invalid forms are refused (no subject / empty text / no channel)', () => {
    expect(H.contactSupport({ ...drawn, subject: 'x' })).toBeNull()
    expect(H.contactSupport({ ...drawn, text: '   ' })).toBeNull()
    expect(H.contactSupport({ ...drawn, channels: [] })).toBeNull()
    expect(getState().data.supportRequests).toHaveLength(0)
  })
  it('every role may write to support (help.contact)', () => {
    write((s) => void (s.session.asRole = 'auditor'))
    expect(H.contactSupport(drawn)?.id).toBe('NB-S-0412')
  })
})

describe('topic lists and search', () => {
  it('each topic lists exactly its card count (41 in all); search finds titles to come', () => {
    for (const t of H.HELP_TOPICS) expect(H.topicList(t.key), t.key).toHaveLength(t.articles)
    expect(H.HELP_TOPICS.reduce((n, t) => n + H.topicList(t.key).length, 0)).toBe(41)
    expect(H.searchAllHelp('نفاذ').articles.map((a) => a.id)).toEqual(['providers-6'])
    expect(H.searchAllHelp('wafeq').articles.some((a) => a.soon)).toBe(true)
    expect(H.searchAllHelp('')).toEqual(H.searchHelp(''))
  })
})
