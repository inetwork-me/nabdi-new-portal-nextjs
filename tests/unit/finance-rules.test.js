import { beforeEach, describe, expect, it } from 'vitest'

// Finance › Points & commissions (WAVE5_MAP §5, §10.7–§10.11, §17 #2 #5 #6): point value, the Edit points impact line,
// rule-edit validation (range, minimum date, reason), confirm → scheduled + history + audit, role guards, and the
// off-Nabdi decisions (charge record 36.80 + audit · dismiss · contact the patient). Real store, in-memory localStorage.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, write, __resetForTests } = await import('@/lib/store/store')
const R = await import('@/lib/domain/finance-rules')
const { pointsValue, POINT_VALUE_HALALAS } = await import('@/lib/domain/points')

const SAR = (r) => Math.round(r * 100)
const asRole = (role) => write((s) => void (s.session.asRole = role))
const D18 = R.DRAWN_APPLIES_FROM // Sun 18 Rajab 1448
const run = (fn) => {
  let out
  write((d) => {
    out = fn(d)
  })
  return out
}

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('points', () => {
  it('1 point = 5 halalas («نقطة = 5 هللات», B 1017:2544 patched 2026-12-21); liability 386,240 points = 19,312 SAR', () => {
    expect(POINT_VALUE_HALALAS).toBe(5)
    expect(R.rulesAt(getState()).points.pointValueHalalas).toBe(5)
    expect(pointsValue(1)).toBe(5)
    expect(R.valueText('points.pointValueHalalas', 5)).toEqual({ ar: '5 هللات', en: '5 halalas' })
    expect(R.valueText('points.pointValueHalalas', 1)).toEqual({ ar: '1 هللة', en: '1 halala' })
    expect(R.valueText('points.pointValueHalalas', 2)).toEqual({ ar: 'هللتين', en: '2 halalas' })
    expect(R.valueText('points.pointValueHalalas', 12)).toEqual({ ar: '12 هللة', en: '12 halalas' })
    expect(R.changeLine({ rule: 'points.pointValueHalalas', before: 5, after: 6 })).toEqual({ ar: 'قيمة النقطة من 5 إلى 6 هللات', en: 'Point value 5 → 6 halalas' })
    expect(R.pointsLiability(getState())).toMatchObject({ points: 386240, halalas: SAR(19312), holders: 41280 })
  })

  it('impact = Δ earn × this week’s payments, nearest 100 SAR: 2% → 2.5% ≈ 8,200; 2% → 3% ≈ 16,400; down is negative', () => {
    const s = getState()
    expect(R.weekPayments(s)).toBe(SAR(1642380))
    expect(R.pointsImpact(s, { from: 0.02, to: 0.025 })).toBe(SAR(8200))
    expect(R.pointsImpact(s, { from: 0.02, to: 0.03 })).toBe(SAR(16400))
    expect(R.pointsImpact(s, { from: 0.02, to: 0.015 })).toBe(-SAR(8200))
    expect(R.pointsImpact(s, { from: 0.02, to: 0.02 })).toBe(0)
  })

  it('commission this week = 151,860 before VAT (live)', () => {
    expect(R.weekCommission(getState())).toBe(SAR(151860))
  })

  it('after posting, the stat and the impact read the Weekly week (ST-1448-28, frozen), not the empty ST-1448-29', async () => {
    const run = await import('@/lib/domain/settlement-run')
    asRole('financeManager')
    run.startRun({ settlementId: 'ST-1448-28' })
    expect(run.postWafeq({ settlementId: 'ST-1448-28' })).toMatchObject({ ok: true })
    const s = getState()
    expect(R.weekCommission(s)).toBe(SAR(151860))
    expect(R.pointsImpact(s, { from: 0.02, to: 0.025 })).toBe(SAR(8200))
  })
})

describe('rule edit validation', () => {
  const base = { group: 'commissions', values: { addOn: 0.06 }, appliesFrom: D18, reason: 'market' }

  it('the drawn change is valid', () => {
    expect(R.rulesErrors(getState(), base)).toEqual({})
  })

  it('range: rates above 0 and up to the max, at most 2 decimals of a percent; months from the list; point value 1–100 halalas', () => {
    const s = getState()
    expect(R.rulesErrors(s, { ...base, values: { addOn: 0 } }).addOn).toBe('range')
    expect(R.rulesErrors(s, { ...base, values: { addOn: 0.51 } }).addOn).toBe('range')
    expect(R.rulesErrors(s, { ...base, values: { addOn: 0.06125 } }).addOn).toBe('range')
    expect(R.rulesErrors(s, { ...base, values: { referralMonths: 7 } }).referralMonths).toBe('range')
    expect(R.rulesErrors(s, { ...base, group: 'points', values: { earnRate: 0.11 } }).earnRate).toBe('range')
    expect(R.rulesErrors(s, { ...base, group: 'points', values: { validityMonths: 5 } }).validityMonths).toBe('range')
    expect(R.rulesErrors(s, { ...base, group: 'points', values: { pointValueHalalas: 0 } }).pointValueHalalas).toBe('range')
    expect(R.rulesErrors(s, { ...base, group: 'points', values: { earnRate: 0.025 } })).toEqual({})
  })

  it('applies-from: required, and at least today + 7 days (24 Dec 2026 = 15 Rajab)', () => {
    expect(R.minAppliesFrom()).toBe('2026-12-24')
    expect(R.rulesErrors(getState(), { ...base, appliesFrom: '' }).appliesFrom).toBe('required')
    expect(R.rulesErrors(getState(), { ...base, appliesFrom: '2026-12-23' }).appliesFrom).toBe('min')
    expect(R.rulesErrors(getState(), { ...base, appliesFrom: '2026-12-24' }).appliesFrom).toBeUndefined()
  })

  it('reason Select required; nothing changed is refused', () => {
    expect(R.rulesErrors(getState(), { ...base, reason: '' }).reason).toBe(true)
    expect(R.rulesErrors(getState(), { ...base, values: { addOn: 0.05 } }).unchanged).toBe(true)
  })
})

describe('confirm → scheduled + history + audit', () => {
  it('add-on 5% → 6% from 18 Rajab: scheduled, history on top, audit area commissions; still 5% today', () => {
    const before = getState().data.audit.length
    const res = run((d) => R.applyRulesChange(d, { group: 'commissions', values: { centre: 0.1, addOn: 0.06 }, appliesFrom: D18, reason: 'market', note: 'نواكب المنصات الثانية' }))
    expect(res).toMatchObject({ id: 'RC-0004', historyIds: ['RC-0004'] })
    expect(res.changes).toEqual([{ rule: 'commissions.addOn', before: 0.05, after: 0.06 }])
    const s = getState()
    expect(s.data.rules.scheduled).toHaveLength(1)
    expect(s.data.rules.scheduled[0]).toMatchObject({ group: 'commissions', appliesFrom: D18, reason: 'market', by: 'AD-01', auditId: res.auditId })
    expect(s.data.rules.history[0]).toMatchObject({ id: 'RC-0004', rule: 'commissions.addOn', before: 0.05, after: 0.06, appliesFrom: D18 })
    expect(s.data.audit.length).toBe(before + 1)
    const a = s.data.audit[0]
    expect(a).toMatchObject({ id: res.auditId, area: 'commissions', appliesFrom: D18, appliesTo: { ar: 'الدفعات الجديدة بس', en: 'New payments only' } })
    expect(a.before.en).toBe('Add-on services commission: 5%')
    expect(a.after.en).toBe('Add-on services commission: 6%')
    expect(a.change.en).toBe('Add-on services commission 5% → 6%')
    // Not in force until 18 Rajab by the demo clock.
    expect(R.rulesAt(s).commissions.addOn).toBe(0.05)
    expect(R.rulesAt(s, D18).commissions.addOn).toBe(0.06)
    expect(R.upcomingValue(s, 'commissions.addOn')).toEqual({ after: 0.06, appliesFrom: D18 })
    // Change log: the scheduled step first, then the three drawn rows.
    const log = R.changeLog(s)
    expect(log.map((h) => [h.id, h.scheduled])).toEqual([
      ['RC-0004', true],
      ['RC-0003', false],
      ['RC-0002', false],
      ['RC-0001', false],
    ])
  })

  it('points: several fields → one scheduled record, one history row each, confirm title lists them all', () => {
    const res = run((d) => R.applyRulesChange(d, { group: 'points', values: { earnRate: 0.025, pointValueHalalas: 5, validityMonths: 6 }, appliesFrom: D18, reason: 'growth' }))
    expect(res.historyIds).toEqual(['RC-0004', 'RC-0005'])
    expect(getState().data.rules.history.slice(0, 2).map((h) => h.rule)).toEqual(['points.earnRate', 'points.validityMonths'])
    expect(R.confirmTitle(res.changes).en).toBe('Change points earning from 2% to 2.5% and points validity from 12 to 6 months?')
    expect(R.confirmTitle(res.changes).ar).toBe('تغيّر كسب النقاط من ‪2%‬ إلى ‪2.5%‬ وصلاحية النقاط من 12 إلى 6 شهور؟')
  })

  it('the drawn history lines read as Figma', () => {
    const [pharmacy, validity, referral] = getState().data.rules.history
    expect(R.changeLine(pharmacy).en).toBe('Pharmacy commission 4% → 5%')
    expect(R.changeLine(validity)).toEqual({ ar: 'صلاحية النقاط من 6 إلى 12 شهر', en: 'Points validity 6 → 12 months' })
    expect(R.changeLine(referral)).toEqual({ ar: 'نافذة الإحالة من 3 إلى 6 شهور', en: 'Referral window 3 → 6 months' })
  })
})

describe('role guards', () => {
  const args = { group: 'commissions', values: { addOn: 0.06 }, appliesFrom: D18, reason: 'market' }

  it('rules.edit: finance, auditor and marketing refused; finance manager allowed', () => {
    for (const role of ['finance', 'auditor', 'marketing']) {
      asRole(role)
      expect(run((d) => R.applyRulesChange(d, args)), role).toBeNull()
    }
    expect(getState().data.rules.scheduled).toHaveLength(0)
    asRole('financeManager')
    expect(run((d) => R.applyRulesChange(d, args))?.id).toBe('RC-0004')
  })

  it('offNabdi.decide: auditor and marketing refused; finance allowed', () => {
    for (const role of ['auditor', 'marketing']) {
      asRole(role)
      expect(run((d) => R.applyReportDecision(d, { reportId: 'FU-30377', decision: 'charge' })), role).toBeNull()
    }
    asRole('finance')
    expect(run((d) => R.applyReportDecision(d, { reportId: 'FU-30377', decision: 'dismiss' }))?.decision).toBe('dismiss')
  })
})

describe('off-Nabdi decisions', () => {
  it('three new reports this week, newest first: Fahad, Munira, Salman', () => {
    const s = getState()
    expect(R.newReports(s).map((f) => f.id)).toEqual(['FU-30377', 'FU-30361', 'FU-30352'])
    expect(R.isChargeable(R.reportById(s, 'FU-30377'))).toBe(true)
    expect(R.isChargeable(R.reportById(s, 'FU-30361'))).toBe(false)
    expect(R.isChargeable(R.reportById(s, 'FU-30352'))).toBe(false)
  })

  it('charge Fahad: 32 + 4.80 VAT = 36.80 pending on Tawazun ST-1448-29 + audit; report closed', () => {
    const before = getState().data.audit.length
    const res = run((d) => R.applyReportDecision(d, { reportId: 'FU-30377', decision: 'charge', note: 'ثاني بلاغ عن نفس المركز هالشهر.' }))
    expect(res).toMatchObject({ decision: 'charge', chargeId: 'SC-0001', settlementId: 'ST-1448-29' })
    const s = getState()
    expect(s.data.settlementCharges).toEqual([
      expect.objectContaining({
        id: 'SC-0001',
        kind: 'offNabdiCommission',
        status: 'pending',
        providerId: 'PR-0128',
        settlementId: 'ST-1448-29',
        raisedIn: 'ST-1448-28',
        source: { type: 'followUp', id: 'FU-30377', userId: 'U-21352' },
        amount: SAR(32),
        vat: SAR(4.8),
        total: SAR(36.8),
        auditId: res.auditId,
      }),
    ])
    expect(s.data.audit.length).toBe(before + 1)
    expect(s.data.audit[0]).toMatchObject({ id: res.auditId, area: 'settlements', amount: SAR(36.8), target: { type: 'provider', id: 'PR-0128' } })
    // No patient details in the audit entry (it is exported): the follow-up id only.
    expect(s.data.audit[0].reason).toEqual({ ar: 'بلاغ برّا نبضي FU-30377', en: 'Off-Nabdi report FU-30377' })
    expect(JSON.stringify(s.data.audit[0])).not.toMatch(/فهد|Fahad|U-21352/)
    const f = R.reportById(s, 'FU-30377')
    expect(R.reportDecision(f)).toMatchObject({ decision: 'charge', total: SAR(36.8), chargeId: 'SC-0001' })
    expect(R.isDecided(f)).toBe(true)
    expect(f.finance).toBe('reviewed')
    expect(R.newReports(s).map((x) => x.id)).toEqual(['FU-30361', 'FU-30352'])
    // A decided report can't be decided again.
    expect(run((d) => R.applyReportDecision(d, { reportId: 'FU-30377', decision: 'dismiss' }))).toBeNull()
  })

  it('charge refused when the amount or provider is unknown (Munira, Salman)', () => {
    expect(run((d) => R.applyReportDecision(d, { reportId: 'FU-30361', decision: 'charge' }))).toBeNull()
    expect(run((d) => R.applyReportDecision(d, { reportId: 'FU-30352', decision: 'charge' }))).toBeNull()
    expect(getState().data.settlementCharges ?? []).toHaveLength(0)
  })

  it('dismiss: no charge, no audit, report closed', () => {
    const before = getState().data.audit.length
    const res = run((d) => R.applyReportDecision(d, { reportId: 'FU-30352', decision: 'dismiss' }))
    expect(res).toMatchObject({ decision: 'dismiss', chargeId: null, auditId: null })
    expect(getState().data.audit.length).toBe(before)
    expect(R.isDecided(R.reportById(getState(), 'FU-30352'))).toBe(true)
  })

  it('contact the patient: logged, the report stays open for a later decision', () => {
    const res = run((d) => R.applyReportDecision(d, { reportId: 'FU-30361', decision: 'contactPatient' }))
    expect(res.decision).toBe('contactPatient')
    const s = getState()
    expect(s.log.some((e) => e.type === 'offNabdiContact' && e.followUpId === 'FU-30361')).toBe(true)
    const f = R.reportById(s, 'FU-30361')
    expect(R.isDecided(f)).toBe(false)
    expect(R.reportDecision(f).decision).toBe('contactPatient')
    expect(run((d) => R.applyReportDecision(d, { reportId: 'FU-30361', decision: 'dismiss' }))?.decision).toBe('dismiss')
  })

  it('provider names: short and core', () => {
    expect(R.providerNames({ ar: 'مركز توازن للعلاج الطبيعي', en: 'Tawazun Physiotherapy Centre' })).toMatchObject({ short: { ar: 'مركز توازن', en: 'Tawazun' }, core: { ar: 'توازن', en: 'Tawazun' } })
    expect(R.providerNames({ ar: 'مستشفى طيبة', en: 'Taiba Hospital' })).toMatchObject({ short: { ar: 'مستشفى طيبة', en: 'Taiba Hospital' }, core: { ar: 'طيبة', en: 'Taiba' } })
  })
})
