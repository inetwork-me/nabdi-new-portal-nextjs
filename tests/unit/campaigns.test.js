import { beforeEach, describe, expect, it } from 'vitest'

// Notifications › Campaigns actions (WAVE7_MAP §7, §9.6, §9.8, §12.3, §15, §17.5–17.7): blank form = the drawn combo,
// validation per step (consent blocks), schedule → CP-0091 + audit, cancel CP-0088 → cancelled + audit, draft save /
// resume / schedule / delete, role guards. Runs on the real store with an in-memory localStorage.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, write, __resetForTests } = await import('@/lib/store/store')
const C = await import('@/lib/domain/notifications-campaigns')

const campaign = (id) => getState().data.campaigns.find((c) => c.id === id)
const audit = (id) => getState().data.audit.find((a) => a.id === id)
const asRole = (role) => write((s) => void (s.session.asRole = role))
const drawn = () => ({ ...C.blankCampaignForm(getState()), name: 'تذكير تطعيم الإنفلونزا' })

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('wizard form', () => {
  it('blank form: empty name, the drawn audience, TP-040, flu service, Sun 11 Rajab 10:00, one hour', () => {
    const f = C.blankCampaignForm(getState())
    expect(f).toMatchObject({ name: '', segment: 'families', city: 'riyadh', childrenAge: '6m-12y', lastActive: '6m', consent: true, skipRecent: true, templateId: 'TP-040', leadsTo: 'flu-vaccine', sendDay: '2026-12-20', time: '10:00', pace: 'hour' })
    expect(C.sendAtOf(f)).toBe('2026-12-20T10:00:00+03:00')
    expect(C.campaignReach(f)).toMatchObject({ total: 31480, whatsapp: 27940, sms: 3540, skipped: 2215 })
    expect(C.campaignExpectedCost(C.campaignReach(f)).total).toBe(168020)
  })

  it('errors per step: name, consent (blocks), no one matching, template, past send time', () => {
    const s = getState()
    expect(C.campaignErrors(s, C.blankCampaignForm(s), 0)).toEqual({ name: 'required' })
    expect(C.campaignErrors(s, drawn(), 2)).toEqual({})
    expect(C.campaignErrors(s, { ...drawn(), consent: false }, 0)).toEqual({ consent: 'required' })
    expect(C.firstInvalidStep(s, { ...drawn(), consent: false })).toBe(0)
    expect(C.campaignErrors(s, { ...drawn(), templateId: 'TP-021' }, 1)).toEqual({ template: 'required' })
    expect(C.firstInvalidStep(s, { ...drawn(), templateId: null })).toBe(1)
    // today 8 Rajab: 10:00 am is before the demo 4:30 pm; 9:00 pm is fine
    expect(C.campaignErrors(s, { ...drawn(), sendDay: '2026-12-17', time: '10:00' }, 2)).toEqual({ sendAt: 'past' })
    expect(C.campaignErrors(s, { ...drawn(), sendDay: '2026-12-17', time: '21:00' }, 2)).toEqual({})
    expect(C.firstInvalidStep(s, drawn())).toBe(-1)
  })

  it('preview fills the sample name and the destination link', () => {
    expect(C.campaignPreviewText(getState(), drawn(), 'ar')).toBe('هلا نورة، موسم الإنفلونزا بدأ. طعّموا عيالكم في أقرب مركز لكم واحجزوا من هنا: nabdi.sa/f/flu')
    expect(C.campaignPreviewText(getState(), drawn(), 'en')).toContain('Hi Noura, flu season has started.')
  })

  it('audience text: «عوائل عندهم أطفال · الرياض» / "Parents · Riyadh"; all cities → the segment', () => {
    expect(C.audienceText({ segment: 'families', city: 'riyadh' })).toEqual({ ar: 'عوائل عندهم أطفال · الرياض', en: 'Parents · Riyadh' })
    expect(C.audienceText({ segment: 'bookedDental', city: 'all' })).toEqual({ ar: 'حجزوا أسنان آخر سنة', en: 'Booked dental in the last year' })
  })

  it('CP-0090 resumes with its own audience and split, at step 1', () => {
    const f = C.campaignForm(getState(), campaign('CP-0090'))
    expect(f).toMatchObject({ name: 'خصم التحاليل نهاية الأسبوع', segment: 'labTests', city: 'jeddah', lastActive: '6m', templateId: 'TP-040' })
    expect(C.campaignReach(f)).toMatchObject({ whatsapp: 9300, sms: 3100, skipped: 640 })
    expect(campaign('CP-0090').step).toBe(1)
  })
})

describe('schedule (9.6 → toast → Campaigns)', () => {
  it('new campaign → CP-0091 scheduled, WhatsApp + SMS, drawn split, audit growth / campaign.schedule; stats 6 → 7, 1 → 2 scheduled', () => {
    expect(C.campaignStats(getState())).toMatchObject({ thisMonth: 6, scheduled: 1 })
    const res = C.scheduleCampaign({ form: drawn() })
    expect(res).toMatchObject({ id: 'CP-0091', sendAt: '2026-12-20T10:00:00+03:00' })
    const c = campaign('CP-0091')
    expect(c).toMatchObject({ status: 'scheduled', channels: ['whatsapp', 'sms'], reach: { whatsapp: 27940, sms: 3540, skipped: 2215 }, templateId: 'TP-040', pace: 'hour', demo: true, createdBy: 'AD-01', auditId: res.auditId })
    expect(c.audience).toEqual({ ar: 'عوائل عندهم أطفال · الرياض', en: 'Parents · Riyadh' })
    expect(c.leadsTo).toMatchObject({ type: 'service', ref: 'flu-vaccine' })
    const a = audit(res.auditId)
    expect(a).toMatchObject({ area: 'growth', action: 'campaign.schedule', target: { type: 'campaign', id: 'CP-0091' }, href: '/notifications/campaigns/CP-0091', appliesFrom: '2026-12-20' })
    expect(a.after.ar).toContain('الأحد 11 رجب 1448')
    expect(a.note.ar).toContain('1,680.20')
    expect(C.campaignStats(getState())).toMatchObject({ thisMonth: 7, scheduled: 2 })
    expect(C.campaignRows(getState()).map((x) => x.id)).toEqual(['CP-0090', 'CP-0091', 'CP-0088', 'CP-0086', 'CP-0084']) // same send time as CP-0088: newest first
    expect(getState().log[0]).toMatchObject({ type: 'campaignScheduled', campaignId: 'CP-0091' })
  })

  it('unticking «استبعد … 7 أيام» adds the skipped 2,215 back', () => {
    C.scheduleCampaign({ form: { ...drawn(), skipRecent: false } })
    expect(C.campaignTotal(campaign('CP-0091'))).toBe(33695)
  })

  it('refused: no consent, no name, past time, and for the auditor', () => {
    expect(C.scheduleCampaign({ form: { ...drawn(), consent: false } })).toBe(false)
    expect(C.scheduleCampaign({ form: { ...drawn(), name: ' ' } })).toBe(false)
    expect(C.scheduleCampaign({ form: { ...drawn(), sendDay: '2026-12-16' } })).toBe(false)
    asRole('auditor')
    expect(C.scheduleCampaign({ form: drawn() })).toBe(false)
    expect(campaign('CP-0091')).toBeUndefined()
  })

  it('marketing can schedule', () => {
    asRole('marketing')
    expect(C.scheduleCampaign({ form: drawn() })).toMatchObject({ id: 'CP-0091' })
  })
})

describe('cancel (9.8)', () => {
  it('CP-0088 → cancelled + audit; stats caption 0 scheduled; can’t cancel twice or a sent one', () => {
    const id = C.cancelCampaign({ campaignId: 'CP-0088' })
    expect(id).toMatch(/^AU-\d+$/)
    expect(campaign('CP-0088')).toMatchObject({ status: 'cancelled', cancelled: { byId: 'AD-01', auditId: id } })
    expect(audit(id)).toMatchObject({ area: 'growth', action: 'campaign.cancel', target: { id: 'CP-0088' }, after: { ar: 'انلغت', en: 'Cancelled' } })
    expect(C.campaignStats(getState()).scheduled).toBe(0)
    expect(C.cancelCampaign({ campaignId: 'CP-0088' })).toBe(false)
    expect(C.cancelCampaign({ campaignId: 'CP-0086' })).toBe(false)
  })
  it('the auditor can’t cancel', () => {
    asRole('auditor')
    expect(C.cancelCampaign({ campaignId: 'CP-0088' })).toBe(false)
    expect(campaign('CP-0088').status).toBe('scheduled')
  })
})

describe('drafts', () => {
  it('save a new draft → CP-0091 draft at its step; needs a name; no audit', () => {
    const before = getState().data.audit.length
    expect(C.saveCampaignDraft({ form: C.blankCampaignForm(getState()) })).toBe(false)
    expect(C.saveCampaignDraft({ form: drawn(), step: 2 })).toBe('CP-0091')
    expect(campaign('CP-0091')).toMatchObject({ status: 'draft', step: 2, sendAt: '2026-12-20T10:00:00+03:00' })
    expect(getState().data.audit.length).toBe(before)
  })
  it('S7: a draft keeps the chosen send day + time (14 Rajab 8:00 pm) and resumes with them; stats skip it', () => {
    C.saveCampaignDraft({ form: { ...drawn(), sendDay: '2026-12-23', time: '20:00' }, step: 2 })
    expect(C.campaignForm(getState(), campaign('CP-0091'))).toMatchObject({ sendDay: '2026-12-23', time: '20:00' })
    expect(C.campaignStats(getState())).toMatchObject({ thisMonth: 6, scheduled: 1 })
  })
  it('nit 6: «حملات هالشهر» counts only demo campaigns sent in Rajab 1448', () => {
    const res = C.scheduleCampaign({ form: { ...drawn(), sendDay: '2027-01-20' } })
    expect(res).toMatchObject({ id: 'CP-0091' })
    expect(C.campaignStats(getState())).toMatchObject({ thisMonth: 6, scheduled: 2 })
  })
  it('resume CP-0090 → schedule keeps its id (no CP-0091)', () => {
    const form = { ...C.campaignForm(getState(), campaign('CP-0090')), leadsTo: 'lab-tests' }
    const res = C.scheduleCampaign({ form, draftId: 'CP-0090' })
    expect(res.id).toBe('CP-0090')
    expect(campaign('CP-0090')).toMatchObject({ status: 'scheduled', reach: { whatsapp: 9300, sms: 3100, skipped: 640 } })
    expect(campaign('CP-0090').step).toBeUndefined()
    expect(audit(res.auditId).before).toEqual({ ar: 'مسودة', en: 'Draft' })
    expect(campaign('CP-0091')).toBeUndefined()
  })
  it('update and delete the draft; the auditor can do neither', () => {
    expect(C.saveCampaignDraft({ form: { ...C.campaignForm(getState(), campaign('CP-0090')), name: 'خصم التحاليل' }, draftId: 'CP-0090', step: 3 })).toBe('CP-0090')
    expect(campaign('CP-0090')).toMatchObject({ name: { ar: 'خصم التحاليل' }, step: 3 })
    asRole('auditor')
    expect(C.deleteCampaignDraft({ campaignId: 'CP-0090' })).toBe(false)
    asRole(null)
    expect(C.deleteCampaignDraft({ campaignId: 'CP-0090' })).toBe(true)
    expect(campaign('CP-0090')).toBeUndefined()
    expect(C.deleteCampaignDraft({ campaignId: 'CP-0088' })).toBe(false)
  })
})
