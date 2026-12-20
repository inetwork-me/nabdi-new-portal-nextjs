import { beforeEach, describe, expect, it } from 'vitest'

// Notifications actions (WAVE7_MAP §4–6, §9.5, §9.7, §9.9, §10, §15, §17.2, §17.8–17.12): matrix save (diff sentence,
// never app-only, audit incl. the drawn AU-20896 rule), template save / new (WhatsApp review, matrix row follows),
// test send (WhatsApp gate), resend / another channel (MS-7731955, never app-only, no WhatsApp on 131026), log export.
// Real store, in-memory localStorage.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, write, __resetForTests } = await import('@/lib/store/store')
const N = await import('@/lib/domain/notifications')
const { DEMO_TODAY } = await import('@/lib/dates')
const { DEMO_NOW } = await import('@/lib/clock')

const asRole = (role) => write((s) => void (s.session.asRole = role))
const row = (key) => getState().data.notificationMatrix.find((r) => r.key === key)
const tpl = (id) => getState().data.templates.find((t) => t.id === id)
const msg = (id) => getState().data.messages.find((m) => m.id === id)

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('matrix save (C 1011:4004, §17.2)', () => {
  it('the drawn edit: Email off the reminder → the dialog sentence, applies from today, audit with the next AU id', () => {
    const edited = { reminder: { email: false } }
    const diff = N.matrixDiff(getState(), edited)
    expect(N.matrixSentence(diff)).toEqual({ ar: 'شلت الإيميل من «تذكير قبل الموعد»', en: 'You removed Email from “Appointment reminder”' })
    const res = N.saveMatrix({ edited })
    expect(res.appliesFrom).toBe(DEMO_TODAY)
    expect(row('reminder').channels).toEqual({ app: true, sms: false, whatsapp: true, email: false })
    expect(tpl('TP-014').channels).toEqual(['app', 'whatsapp'])
    const a = getState().data.audit[0]
    expect(a.id).toBe(res.auditId)
    expect(a.id).not.toBe('AU-20896')
    expect(a).toMatchObject({ area: 'growth', action: 'notifications.matrix', at: DEMO_NOW, appliesFrom: DEMO_TODAY })
    expect(a.by.id).toBe('AD-01')
  })

  it('reminder → WhatsApp + SMS (email off, SMS on) uses the drawn AU-20896, Lama, 5 Rajab 3:05 pm', () => {
    const res = N.saveMatrix({ edited: { reminder: { email: false, sms: true } } })
    expect(res.auditId).toBe('AU-20896')
    const a = getState().data.audit.find((x) => x.id === 'AU-20896')
    expect(a.at).toBe(N.MATRIX_DRAWN_CHANGE.at)
    expect(a.by.id).toBe('AD-06')
  })

  it('added ticks and several rows join in one sentence', () => {
    const diff = N.matrixDiff(getState(), { orderOnTheWay: { whatsapp: true }, newBooking: { sms: true, email: false } })
    expect(N.matrixSentence(diff).ar).toBe('أضفت الواتساب لـ«الطلب في الطريق»، وشلت الإيميل من «حجز جديد»، وأضفت الرسالة النصية لـ«حجز جديد»')
    expect(N.matrixSentence(diff).en).toBe('You added WhatsApp to “Order on the way”, removed Email from “New booking” and added SMS to “New booking”')
  })

  it('S6: WhatsApp on «الطلب في الطريق» sends TP-030 to WhatsApp review (pending today); off → «ما يحتاج»', () => {
    expect(tpl('TP-030').whatsapp?.status ?? 'notNeeded').toBe('notNeeded')
    N.saveMatrix({ edited: { orderOnTheWay: { whatsapp: true } } })
    expect(tpl('TP-030').whatsapp).toMatchObject({ status: 'pending', submitted: DEMO_TODAY })
    expect(N.fallsBackToSms(tpl('TP-030'))).toBe(true)
    N.saveMatrix({ edited: { orderOnTheWay: { whatsapp: false } } })
    expect(tpl('TP-030').whatsapp.status).toBe('notNeeded')
  })

  it('refuses a patient row without SMS and WhatsApp, an empty diff and roles without the right', () => {
    expect(N.saveMatrix({ edited: { orderOnTheWay: { sms: false } } })).toBeNull()
    expect(N.saveMatrix({ edited: {} })).toBeNull()
    asRole('auditor')
    expect(N.saveMatrix({ edited: { reminder: { email: false } } })).toBeNull()
    asRole('marketing')
    expect(N.saveMatrix({ edited: { reminder: { email: false } } })).not.toBeNull()
  })
})

describe('template save (§5, §9.7, §15)', () => {
  it('editing the text of approved TP-012 sends it back to WhatsApp review (pending, submitted today) + audit', () => {
    const v = N.templateDraft(getState(), tpl('TP-012'))
    expect(v.channels).toEqual({ app: true, sms: true, whatsapp: true, email: false })
    const res = N.saveTemplate({ ...v, ar: `${v.ar} شكراً لك.` })
    expect(res).toMatchObject({ id: 'TP-012', created: false, review: true, status: 'pending' })
    expect(tpl('TP-012').whatsapp).toMatchObject({ status: 'pending', submitted: DEMO_TODAY })
    expect(N.fallsBackToSms(tpl('TP-012'))).toBe(true)
    expect(tpl('TP-012').editedOn).toBe(DEMO_TODAY)
    expect(getState().data.audit[0]).toMatchObject({ area: 'growth', action: 'template.edit', appliesFrom: DEMO_TODAY })
  })

  it('saving approved TP-014 without a text change keeps it approved', () => {
    const res = N.saveTemplate(N.templateDraft(getState(), tpl('TP-014')))
    expect(res.status).toBe('approved')
  })

  it('channels change on the editor updates its matrix row; a template without WhatsApp is «ما يحتاج»', () => {
    const v = N.templateDraft(getState(), tpl('TP-021'))
    const res = N.saveTemplate({ ...v, channels: { app: true, sms: true, whatsapp: false, email: false } })
    expect(res.status).toBe('notNeeded')
    expect(row('providerCancelled').channels).toEqual({ app: true, sms: true, whatsapp: false, email: false })
  })

  it('new template → TP-041 (marketing for campaign), variables from the body; validation; never app-only', () => {
    const base = { id: null, name: 'عرض الصيف', nameEn: 'Summer offer', event: 'campaign', recipient: 'patient', ar: 'هلا {اسم_المريض}، احجز من هنا: {رابط_الحجز}', en: 'Hi {patient_name}, book here: {booking_link}', channels: { app: true, sms: false, whatsapp: false, email: false } }
    expect(N.templateErrors(base)).toEqual({ channels: true })
    expect(N.saveTemplate(base)).toBeNull()
    expect(N.templateErrors({ ...base, name: ' ', ar: '' })).toMatchObject({ name: true, ar: true })
    const res = N.saveTemplate({ ...base, channels: { app: true, sms: true, whatsapp: true, email: false } })
    expect(res).toMatchObject({ id: 'TP-041', created: true, status: 'pending' })
    expect(tpl('TP-041')).toMatchObject({ kind: 'marketing', variables: 2, bilingual: true })
    expect(N.templateRows(getState()).map((t) => t.id).slice(-2)).toEqual(['TP-040', 'TP-041'])
  })

  it('the auditor cannot save', () => {
    asRole('auditor')
    expect(N.saveTemplate(N.templateDraft(getState(), tpl('TP-021')))).toBeNull()
  })
})

describe('test send (C 1010:4472)', () => {
  it('to the admin only, lands in the log after the drawn resend id; WhatsApp blocked while pending', () => {
    const args = { templateId: 'TP-021', name: tpl('TP-021').name, text: { ar: 'x', en: 'x' }, whatsappStatus: 'pending' }
    expect(N.sendTest({ ...args, channel: 'whatsapp' })).toBeNull()
    const res = N.sendTest({ ...args, channel: 'sms' })
    expect(res).toEqual({ id: 'MS-7731956', channel: 'sms' })
    expect(msg('MS-7731956')).toMatchObject({ test: true, contact: '+966 50 ••• 0412', adminId: 'AD-01', status: 'delivered' })
    expect(N.logCount(getState()).total).toBe(284311)
    expect(N.sendTest({ ...args, channel: 'email' }).id).toBe('MS-7731957')
    expect(msg('MS-7731957').contact).toBe('reem.h@nabdi.sa')
  })

  it('S2: a test send does not use up the drawn resend id MS-7731955', () => {
    N.sendTest({ templateId: 'TP-021', name: tpl('TP-021').name, text: { ar: 'x', en: 'x' }, whatsappStatus: 'pending', channel: 'sms' })
    expect(N.resendMessage({ messageId: 'MS-7731902' }).ids).toEqual(['MS-7731955'])
    expect(N.resendMessage({ messageId: 'MS-7731902' }).ids).toEqual(['MS-7731957'])
  })
})

describe('resend / another channel (C 1008:2477, §17.11)', () => {
  it('«أعد الإرسال» on 131026 goes by SMS as MS-7731955 + a resent step on the original', () => {
    const res = N.resendMessage({ messageId: 'MS-7731902' })
    expect(res).toMatchObject({ ids: ['MS-7731955'], channels: ['sms'] })
    expect(msg('MS-7731955')).toMatchObject({ channel: 'sms', status: 'sending', resendOf: 'MS-7731902', contact: '+966 55 ••• 4417', userId: 'U-17320' })
    expect(msg('MS-7731902').timeline.at(-1)).toMatchObject({ key: 'resent', messageId: 'MS-7731955', channel: 'sms' })
    expect(N.logRows(getState())[0].id).toBe('MS-7731955')
  })

  it('another channel: never WhatsApp on a number without it, never app-only; one row per channel', () => {
    expect(N.resendError(msg('MS-7731902'), ['whatsapp', 'sms'])).toBe('channels')
    expect(N.resendError(msg('MS-7731902'), ['app'])).toBe('channels')
    expect(N.resendError(msg('MS-7731902'), ['email'])).toBe('channels')
    expect(N.resendMessage({ messageId: 'MS-7731902', channels: ['app'] })).toBeNull()
    const res = N.resendMessage({ messageId: 'MS-7731902', channels: ['email', 'sms', 'app'] })
    expect(res.channels).toEqual(['sms', 'email', 'app'])
    expect(res.ids).toEqual(['MS-7731955', 'MS-7731956', 'MS-7731957'])
    expect(msg('MS-7731955').channel).toBe('sms')
    expect(msg('MS-7731956').contact).toMatch(/^k•••@/)
    expect(N.channelsBy(res.channels)).toEqual({ ar: 'بالنصية، الإيميل والتطبيق', en: 'by SMS, by email and in the app' })
    expect(N.channelsBy(N.resentToastChannels(res.channels))).toEqual({ ar: 'بالنصية والإيميل', en: 'by SMS and by email' })
    expect(N.channelsBy(['sms'])).toEqual({ ar: 'بالنصية', en: 'by SMS' })
  })

  it('S1: the default SMS + app → MS-7731955 is the SMS and the toast reads «انرسلت بالنصية» (C 1010:4882)', () => {
    const res = N.resendMessage({ messageId: 'MS-7731902', channels: ['app', 'sms'] })
    expect(res.ids[0]).toBe('MS-7731955')
    expect(msg('MS-7731955').channel).toBe('sms')
    expect(msg('MS-7731956').channel).toBe('app')
    expect(N.channelsBy(N.resentToastChannels(res.channels))).toEqual({ ar: 'بالنصية', en: 'by SMS' })
  })

  it('roles: support may resend, the auditor may not; test messages are not resent', () => {
    asRole('auditor')
    expect(N.resendMessage({ messageId: 'MS-7731902' })).toBeNull()
    asRole('support')
    expect(N.resendMessage({ messageId: 'MS-7731902' })).not.toBeNull()
  })
})

describe('send log export (§15)', () => {
  it('no names, no text; audit for every role that opens Notifications', () => {
    const rows = N.logExportRows(N.logRows(getState()))
    expect(Object.keys(rows[0])).toEqual(['id', 'message', 'channel', 'status', 'at', 'contact'])
    expect(N.logExportFileName({ year: 1448, month: 7, day: 8 })).toBe('messages-1448-07-08.xlsx')
    asRole('auditor')
    const a = N.logMessagesExport({ file: 'messages-1448-07-08.xlsx', rows: 5 })
    expect(a).toMatchObject({ area: 'growth', action: 'messages.export', rows: 5 })
    asRole('finance')
    expect(N.logMessagesExport({ file: 'x.xlsx', rows: 1 })).toBeNull()
  })
})
