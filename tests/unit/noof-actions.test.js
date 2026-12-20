import { beforeEach, describe, expect, it } from 'vitest'

// Noof conversation actions (WAVE8_MAP §5, §9.7–9.8, §9.11, §10, §12.4–12.5, §15, lead decisions 2–4): take over (intro
// bubble, Noof paused, WhatsApp logged), reply (holder only, never empty), hand back (badge 12 → 11, tickets stay open),
// create ticket (NB-T-2327, owner team, conversation attached), export (no names / topics, audit). Real store.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, write, __resetForTests } = await import('@/lib/store/store')
const N = await import('@/lib/domain/noof')
const { navCounts } = await import('@/lib/domain/counts')
const { DEMO_NOW } = await import('@/lib/clock')

const asRole = (role) => write((s) => void (s.session.asRole = role))
const conv = (id) => getState().data.conversations.find((c) => c.id === id)
const ticket = (id) => getState().data.tickets.find((t) => t.id === id)

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('take over (C 1022:3650 → 1022:2271)', () => {
  it('NF-88213: with Reem, Noof paused, intro bubble «معك ريم من فريق نبضي» at the demo now, sent by WhatsApp', () => {
    const before = getState().data.messages.length
    const res = N.takeOver({ conversationId: 'NF-88213' })
    expect(res).toMatchObject({ conversationId: 'NF-88213', messageId: 'M5' })
    const c = conv('NF-88213')
    expect(c.handover).toMatchObject({ state: 'withStaff', withId: 'AD-01', takenAt: DEMO_NOW, rule: 'payment' })
    expect(c.status).toBe('withStaff')
    expect(c.noofPaused).toBe(true)
    const last = N.transcriptOf(c).at(-1)
    expect(last).toMatchObject({ from: 'staff', by: 'AD-01', at: DEMO_NOW })
    expect(last.body.ar).toBe('هلا منيرة، معك ريم من فريق نبضي.')
    expect(last.body.en).toBe('Hi Munira, this is Reem from the Nabdi team.')
    const log = getState().data.messages
    expect(log.length).toBe(before + 1)
    expect(log[0]).toMatchObject({ id: res.logId, channel: 'whatsapp', conversationId: 'NF-88213', userId: 'U-15207' })
    expect(log[0].id).not.toBe('MS-7731955')
    // still an open handover: the badge stays 12
    expect(navCounts(getState()).noof).toBe(12)
  })

  it('blocked when another admin holds it, and for roles without noof.takeOver', () => {
    expect(N.takeOverError(conv('NF-88166'), 'AD-01')).toBe('heldByOther')
    expect(N.takeOver({ conversationId: 'NF-88166' })).toBeNull()
    asRole('auditor')
    expect(N.takeOver({ conversationId: 'NF-88213' })).toBeNull()
    asRole('financeManager')
    expect(N.takeOver({ conversationId: 'NF-88213' })).toBeNull()
    expect(conv('NF-88213').handover.state).toBe('waiting')
  })

  it('support may take over (Sara), the intro carries her first name', () => {
    asRole('support')
    const res = N.takeOver({ conversationId: 'NF-88190' })
    expect(res).not.toBeNull()
    expect(N.transcriptOf(conv('NF-88190')).at(-1).body.ar).toMatch(/معك سارة من فريق نبضي\.$/)
  })

  it('stepping into a solved conversation makes it a handover held by the admin', () => {
    N.takeOver({ conversationId: 'NF-88207' })
    const c = conv('NF-88207')
    expect(c.handedOver).toBe(true)
    expect(c.handover).toMatchObject({ state: 'withStaff', withId: 'AD-01', rule: null })
    expect(navCounts(getState()).noof).toBe(13)
  })
})

describe('reply (toast «انرسل ردك · على واتساب»)', () => {
  it('only the holder replies; empty text is refused; the bubble and the Send log row are added', () => {
    expect(N.replyToConversation({ conversationId: 'NF-88213', text: 'هلا' })).toBeNull()
    N.takeOver({ conversationId: 'NF-88213' })
    expect(N.replyError({ text: '   ' })).toBe('text')
    expect(N.replyToConversation({ conversationId: 'NF-88213', text: '  ' })).toBeNull()
    const res = N.replyToConversation({ conversationId: 'NF-88213', text: '  شيّكت مع البنك  ' })
    expect(res).toMatchObject({ messageId: 'M6', channel: 'whatsapp' })
    const c = conv('NF-88213')
    expect(N.transcriptOf(c).at(-1).body).toEqual({ ar: 'شيّكت مع البنك', en: 'شيّكت مع البنك' })
    expect(c.messages).toBe(11)
    expect(getState().data.messages[0]).toMatchObject({ id: res.logId, text: { ar: 'شيّكت مع البنك', en: 'شيّكت مع البنك' } })
  })
})

describe('hand back (C 1022:4128)', () => {
  it('back with Noof: leaves Handed over (12 → 11), status withNoof, NB-T-2287 stays open', () => {
    expect(N.handBack({ conversationId: 'NF-88213' })).toBeNull() // not held yet
    N.takeOver({ conversationId: 'NF-88213' })
    const res = N.handBack({ conversationId: 'NF-88213' })
    expect(res).toEqual({ conversationId: 'NF-88213', ticketIds: ['NB-T-2287'] })
    const c = conv('NF-88213')
    expect(c).toMatchObject({ handedOver: false, status: 'withNoof', noofPaused: false })
    expect(c.handover).toMatchObject({ state: 'backWithNoof', handedBackAt: DEMO_NOW })
    expect(N.handoverRows(getState()).some((x) => x.id === 'NF-88213')).toBe(false)
    expect(navCounts(getState()).noof).toBe(11)
    expect(ticket('NB-T-2287').status).toBe('open')
  })
})

describe('create ticket (C 1022:3867)', () => {
  it('payment → Finance team (Majed AD-04), NB-T-2327 linked to NF-88213 + BK-48390, conversation attached', () => {
    const c = conv('NF-88213')
    expect(N.ticketClassFor(c)).toBe('payment')
    expect(N.TEAM_OF_CATEGORY.payment).toBe('finance')
    const res = N.createNoofTicket({ conversationId: 'NF-88213', category: 'payment', team: 'finance', note: 'المستخدمة تقول المبلغ انخصم مرتين. البنك يقول الثانية معلّقة.' })
    expect(res).toEqual({ id: 'NB-T-2327', ownerId: 'AD-04', team: 'finance' })
    const t = ticket('NB-T-2327')
    expect(t).toMatchObject({ conversationId: 'NF-88213', source: 'noof', bookingId: 'BK-48390', category: 'payment', userId: 'U-15207', status: 'open' })
    // M2: the note is an internal staff note; the subject comes from the conversation.
    expect(t.subject).toEqual({ ar: 'شكوى دفع من نوف · NF-88213', en: 'Payment complaint from Noof · NF-88213' })
    expect(t.detail.messages[0]).toMatchObject({ kind: 'note', body: { ar: 'المستخدمة تقول المبلغ انخصم مرتين. البنك يقول الثانية معلّقة.' } })
    const att = t.detail.messages.at(-1)
    expect(att.kind).toBe('noof')
    expect(att.attachment.transcript).toHaveLength(4)
    expect(N.conversationTickets(getState(), conv('NF-88213')).map((x) => x.id)).toEqual(['NB-T-2287', 'NB-T-2327'])
    // hand back now names both
    N.takeOver({ conversationId: 'NF-88213' })
    expect(N.handBack({ conversationId: 'NF-88213' }).ticketIds).toEqual(['NB-T-2287', 'NB-T-2327'])
  })

  it('validation and role', () => {
    expect(N.noofTicketError({ category: 'payment', team: 'finance', note: ' ' })).toBe('note')
    expect(N.noofTicketError({ category: 'x', team: 'finance', note: 'a' })).toBe('category')
    expect(N.ticketClassFor(conv('NF-88190'))).toBe('noof')
    asRole('auditor')
    expect(N.createNoofTicket({ conversationId: 'NF-88213', category: 'noof', team: 'support', note: 'a' })).toBeNull()
  })
})

describe('export (no patient details)', () => {
  it('rows carry no name, mobile or topic; the audit entry is written', () => {
    const rows = N.conversationsExportRows(N.conversationRows(getState()))
    expect(rows).toHaveLength(16)
    expect(Object.keys(rows[0]).sort()).toEqual(['at', 'channel', 'id', 'messages', 'status'])
    expect(N.conversationsExportFileName({ year: 1448, month: 7, day: 8 })).toBe('conversations-1448-07-08.xlsx')
    const a = N.exportConversations({ file: 'conversations-1448-07-08.xlsx', rows: 16 })
    expect(a).toMatchObject({ area: 'shipping', section: 'noof', action: 'conversations.export', rows: 16 })
    asRole('support')
    expect(N.exportConversations({ file: 'f.csv', rows: 1 })).not.toBeNull()
    asRole('marketing')
    expect(N.exportConversations({ file: 'f.csv', rows: 1 })).toBeNull()
  })
})
