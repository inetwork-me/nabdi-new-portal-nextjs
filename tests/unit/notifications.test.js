// Wave 7 Notifications read model (WAVE7_MAP §4–7, §12.3–12.6, §17): templates and their SMS counts, the matrix
// pre-state + diff, the send log order / filters / count, campaign reach and cost (1,680.20 per message).
import { describe, expect, it } from 'vitest'
import { SEED } from '@/data/seed'
import { seedState } from '@/lib/store/store'
import { smsLength, TEMPLATE_VARIABLES } from '@/components/portal/compositions/growth/rules'
import * as N from '@/lib/domain/notifications'
import * as C from '@/lib/domain/notifications-campaigns'

const d = SEED.data
const byId = (list, id) => list.find((x) => x.id === id)
const state = seedState()
const tpl = (id) => byId(d.templates, id)

describe('templates (WAVE7 §4.2, §12.4, §17.7–17.9)', () => {
  it('Templates tab: the 5 drawn event templates, then TP-040 (marketing)', () => {
    expect(N.templateRows(state).map((t) => t.id)).toEqual(['TP-012', 'TP-014', 'TP-021', 'TP-030', 'TP-033', 'TP-040'])
    expect(N.marketingTemplates(state).map((t) => t.id)).toEqual(['TP-040'])
    expect(N.nextTemplateId(state)).toBe('TP-041')
  })
  it('all bilingual; variables 4 · 5 · 4 · 3 · 4 come from the bodies; AR and EN use the same tokens', () => {
    for (const t of d.templates) {
      expect(t.bilingual, t.id).toBe(true)
      expect(N.variableCount(t), t.id).toBe(t.variables)
      expect(N.templateTokens(t.en).sort(), t.id).toEqual(N.templateTokens(t.ar).sort())
      if (t.kind === 'event') expect(N.templateTokens(t.ar).every((k) => N.EVENT_VARIABLES[t.event].includes(k)), t.id).toBe(true)
    }
    expect(d.templates.slice(0, 5).map((t) => t.variables)).toEqual([4, 5, 4, 3, 4])
    // The first 4 tokens are the editor's (rules.js) buttons.
    expect(N.TEMPLATE_TOKENS.slice(0, 4)).toEqual(TEMPLATE_VARIABLES)
  })
  it('TP-021 is the drawn text; the preview text is Figma word for word', () => {
    expect(tpl('TP-021').ar).toBe('هلا {اسم_المريض}، {اسم_المزود} اعتذر عن موعدك {الموعد}. احجز موعد ثاني من هنا: {رابط_الحجز}')
    expect(N.sampleText(tpl('TP-021'), 'ar')).toBe('هلا نورة، عيادات نجد سمايل اعتذر عن موعدك الأحد 11 رجب · 4:30 م. احجز موعد ثاني من هنا: nabdi.sa/b/7Q2')
  })
  it('SMS counter as sent: AR 102 UCS-2 units → 2 SMS, room 134 (Figma «112 من 160 · وحدة» is wrong)', () => {
    expect(N.templateSms(tpl('TP-021'), 'ar')).toEqual({ encoding: 'ucs2', units: 102, segments: 2, perSegment: 67, limit: 134 })
    expect(smsLength(tpl('TP-021').ar)).toMatchObject({ units: 91, segments: 2 }) // raw, tokens unfilled
  })
  it('EN sample with a comma stays GSM-7, one SMS (§17.8)', () => {
    expect(N.sampleText(tpl('TP-021'), 'en')).toBe('Hi Noura, Najd Smile Clinics cancelled your appointment Sun 11 Rajab, 4:30 pm. Book another one here: nabdi.sa/b/7Q2')
    expect(N.templateSms(tpl('TP-021'), 'en')).toMatchObject({ encoding: 'gsm', units: 116, segments: 1 })
  })
  it('WhatsApp status: TP-012 / TP-014 approved (gate), TP-021 pending since 7 Rajab (SMS fallback), TP-030 / 033 not needed', () => {
    expect(d.templates.map((t) => t.whatsapp.status)).toEqual(['approved', 'approved', 'pending', 'notNeeded', 'notNeeded', 'approved'])
    expect(['TP-012', 'TP-014', 'TP-021'].map((id) => N.needsApprovedGate(tpl(id)))).toEqual([true, true, false])
    expect(N.fallsBackToSms(tpl('TP-021'))).toBe(true)
    expect(tpl('TP-040').whatsapp.category).toBe('marketing')
  })
  it('channels come from the matrix: stored lists match; TP-014 still has Email until the matrix save', () => {
    for (const t of d.templates) expect(N.templateChannels(state, t), t.id).toEqual(t.channels)
    expect(N.templateChannels(state, tpl('TP-014'))).toEqual(['app', 'whatsapp', 'email'])
    expect(N.templateChannels(state, tpl('TP-040'))).toEqual(['sms', 'whatsapp'])
  })
})

describe('matrix (WAVE7 §4.1, §12.5, §17.2)', () => {
  const KEYS = ['bookingConfirmed', 'reminder', 'providerCancelled', 'orderOnTheWay', 'refundApproved', 'newBooking', 'settlementTransferred', 'newSupplyOrder']
  const DRAWN = {
    bookingConfirmed: [1, 1, 1, 0], reminder: [1, 0, 1, 0], providerCancelled: [1, 1, 1, 1], orderOnTheWay: [1, 1, 0, 0],
    refundApproved: [1, 1, 0, 1], newBooking: [1, 0, 0, 1], settlementTransferred: [0, 1, 0, 1], newSupplyOrder: [1, 0, 1, 1],
  }
  const asBits = (c) => N.NOTIFY_CHANNELS.map((k) => (c[k] ? 1 : 0))
  it('8 events in the Figma order; every cell as drawn except the reminder (Email on = the dialog pre-state)', () => {
    expect(d.notificationMatrix.map((r) => r.key)).toEqual(KEYS)
    for (const r of d.notificationMatrix) {
      const want = r.key === 'reminder' ? [1, 0, 1, 1] : DRAWN[r.key]
      expect(asBits(r.channels), r.key).toEqual(want)
    }
    expect(d.notificationMatrix.filter((r) => r.recipient === 'patient')).toHaveLength(5)
  })
  it('Figma edit (reminder Email off) → one change, removed email; not the drawn AU-20896 change', () => {
    const diff = N.matrixDiff(state, { reminder: { email: false } })
    expect(diff).toHaveLength(1)
    expect(diff[0]).toMatchObject({ key: 'reminder', removed: ['email'], added: [], templateId: 'TP-014' })
    expect(N.isDrawnMatrixChange(diff)).toBe(false)
    expect(N.matrixDiff(state, {})).toEqual([])
  })
  it('reminder → WhatsApp + SMS uses the drawn audit row AU-20896', () => {
    const diff = N.matrixDiff(state, { reminder: { sms: true, email: false } })
    expect(diff[0]).toMatchObject({ added: ['sms'], removed: ['email'] })
    expect(N.isDrawnMatrixChange(diff)).toBe(true)
    expect(N.MATRIX_DRAWN_CHANGE.id).toBe('AU-20896')
  })
  it('patient lock: the reminder keeps WhatsApp (its only text channel); a patient row with no SMS / WhatsApp breaks the rule', () => {
    expect(N.matrixRows(state).find((r) => r.key === 'reminder').locked).toBe('whatsapp')
    expect(N.matrixRows(state).find((r) => r.key === 'newBooking').locked).toBe(null)
    expect(N.matrixRuleBreaks(state, { orderOnTheWay: { sms: false } })).toEqual(['orderOnTheWay'])
  })
})

describe('send log (WAVE7 §4.4, §8.2–8.3, §12.6, §17.12)', () => {
  it('Figma order: the failed WhatsApp, its SMS fallback, then newest first', () => {
    expect(N.logRows(state).map((m) => m.id)).toEqual(['MS-7731902', 'MS-7731888', 'MS-7731840', 'MS-7731895', 'MS-7731891'])
  })
  it('«5 رسائل من 284,310»', () => expect(N.logCount(state)).toEqual({ shown: 5, total: 284310 }))
  it('filters: channel, status, search by masked digits or name; the drawn no-results search', () => {
    expect(N.logRows(state, { status: 'failed' }).map((m) => m.id)).toEqual(['MS-7731902'])
    expect(N.logRows(state, { channel: 'sms' }).map((m) => m.id)).toEqual(['MS-7731888', 'MS-7731891'])
    expect(N.logRows(state, { q: '4417' }).map((m) => m.id)).toEqual(['MS-7731902', 'MS-7731888'])
    expect(N.logRows(state, { q: 'نورة' }).map((m) => m.id)).toEqual(['MS-7731840'])
    expect(N.logRows(state, { q: '+966 59 ••• 0031', channel: 'email', status: 'failed' })).toEqual([])
  })
  it('resend: the drawn MS-7731955 first; error 131026 goes by SMS', () => {
    expect(N.nextMessageId(state)).toBe('MS-7731955')
    const after = { data: { messages: [...d.messages, { id: 'MS-7731955' }] } }
    expect(N.nextMessageId(after)).toBe('MS-7731956')
    expect(N.resendChannel(byId(d.messages, 'MS-7731902'))).toBe('sms')
    expect(N.logCount(after).total).toBe(284311)
  })
  it('timeline: stored for MS-7731902, derived for the others', () => {
    expect(N.messageTimeline(byId(d.messages, 'MS-7731902'))).toHaveLength(4)
    expect(N.messageTimeline(byId(d.messages, 'MS-7731840')).map((s) => s.key)).toEqual(['queued', 'read'])
  })
})

describe('campaigns (WAVE7 §4.3, §7, §12.3, §17.5–17.6)', () => {
  const DRAWN = { city: 'riyadh', segment: 'families', childrenAge: '6m-12y', lastActive: '6m' }
  it('the drawn audience: 31,480 = 27,940 WhatsApp + 3,540 SMS only; 2,215 skipped', () => {
    expect(C.campaignReach(DRAWN)).toEqual({ matched: 33695, total: 31480, whatsapp: 27940, sms: 3540, skipped: 2215 })
  })
  it('CP-0088 stores exactly that split; CP-0090 (draft) its own seeded combo', () => {
    const cp = byId(d.campaigns, 'CP-0088')
    const r = C.campaignReach(cp)
    expect({ whatsapp: r.whatsapp, sms: r.sms, skipped: r.skipped }).toEqual(cp.reach)
    expect(C.campaignTotal(cp)).toBe(31480)
    const draft = byId(d.campaigns, 'CP-0090')
    expect(C.campaignReach(draft)).toMatchObject({ whatsapp: 9300, sms: 3100, skipped: 640, total: 12400 })
  })
  it('unticking «استبعد … 7 أيام» adds the 2,215 back', () => {
    const r = C.campaignReach({ ...DRAWN, skipRecent: false })
    expect(r).toMatchObject({ total: 33695, skipped: 0 })
    expect(r.whatsapp + r.sms).toBe(33695)
  })
  it('other combos scale deterministically, in whole users, and never pass the platform total', () => {
    const j = C.campaignReach({ ...DRAWN, city: 'jeddah' })
    expect(j).toEqual(C.campaignReach({ ...DRAWN, city: 'jeddah' }))
    expect(j.matched).toBe(Math.floor((33695 * 55 * 2 + 100) / 200))
    for (const r of [j, C.campaignReach({ ...DRAWN, lastActive: '3m' }), C.campaignReach({ city: 'all', segment: 'all', lastActive: '12m' })]) {
      for (const v of Object.values(r)) expect(Number.isInteger(v)).toBe(true)
      expect(r.whatsapp + r.sms).toBe(r.total)
      expect(r.matched).toBeLessThanOrEqual(48210)
    }
    expect(C.campaignReach({ city: 'all', segment: 'all', lastActive: '12m' }).matched).toBe(48210)
  })
  it('expected cost per message: 27,940 × 0.05 + 3,540 × 0.08 = 1,397.00 + 283.20 = 1,680.20 ر.س (168,020 h)', () => {
    const cost = C.campaignExpectedCost(byId(d.campaigns, 'CP-0088').reach)
    expect(cost.whatsapp).toEqual({ count: 27940, rate: 5, amount: 139700 })
    expect(cost.sms).toEqual({ count: 3540, rate: 8, amount: 28320 })
    expect(cost.total).toBe(168020)
  })
  it('the Arabic campaign text is 92 UCS-2 units = 2 parts (per-part pricing would be 1,963.40; not used, §17.6)', () => {
    const text = N.sampleText(byId(d.templates, 'TP-040'), 'ar').replace('nabdi.sa/b/7Q2', 'nabdi.sa/f/flu')
    expect(text).toBe('هلا نورة، موسم الإنفلونزا بدأ. طعّموا عيالكم في أقرب مركز لكم واحجزوا من هنا: nabdi.sa/f/flu')
    expect(smsLength(text)).toMatchObject({ units: 92, segments: 2 })
    expect(27940 * 5 + 3540 * 2 * 8).toBe(196340)
  })
  it('list + stats: draft first then CP-0088 · 0086 · 0084; 1 scheduled; 6 this month; next id CP-0091', () => {
    expect(C.campaignRows(state).map((c) => c.id)).toEqual(['CP-0090', 'CP-0088', 'CP-0086', 'CP-0084'])
    expect(C.campaignStats(state)).toEqual({ thisMonth: 6, scheduled: 1, reached: 86420, openRate: 0.41 })
    expect(C.nextCampaignId(state)).toBe('CP-0091')
    expect(C.canCancelCampaign(byId(d.campaigns, 'CP-0088'))).toBe(true)
    expect(C.canCancelCampaign(byId(d.campaigns, 'CP-0086'))).toBe(false)
  })
  it('sent campaigns: delivered ≤ reach; opened ≤ delivered (CP-0086 21,940)', () => {
    for (const c of d.campaigns.filter((x) => x.status === 'sent')) {
      expect(c.delivered, c.id).toBeLessThanOrEqual(C.campaignTotal(c))
      expect(c.opened, c.id).toBeLessThanOrEqual(c.delivered)
    }
    expect(byId(d.campaigns, 'CP-0086').delivered).toBe(21940)
  })
})
