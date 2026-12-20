import { beforeEach, describe, expect, it } from 'vitest'

// Refund flow (brief §6b, §6c; WAVE4_MAP §7, §9.5–§9.7, §11.3, §12 #4 #5): the ladder level by amount and role, request
// (≤ 500 approved at once · ≤ 2,000 to finance · above to the finance manager), the cap at what is left to refund, the next
// free RF id, approve / decline (status, audit, settlement flag), role gates, the activity trail, the RF-0912 seed detail.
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
const F = await import('@/lib/domain/refund-flow')
const { refundLevel } = await import('@/lib/domain/refunds')
const { DEMO_NOW } = await import('@/lib/clock')

const SAR = (r) => Math.round(r * 100)
const refund = (id) => getState().data.refunds.find((r) => r.id === id)
const asRole = (role) => write((s) => void (s.session.asRole = role))

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('seed detail', () => {
  it('RF-0912 reads as drawn: 1,800 of 4,500 for HC-3307, NB-T-2296, mada, waiting for Majed, Taiba off ST-1448-28', () => {
    const r = refund('RF-0912')
    const s = getState()
    expect(r).toMatchObject({ status: 'waitingFinance', level: 2, amount: SAR(1800), bookingId: 'HC-3307', ticketId: 'NB-T-2296', settlementId: 'ST-1448-28', requestedBy: 'AD-07' })
    expect(r.detail.reasonDetail.ar).toBe('الفريق وصل متأخر ساعتين وما كمّل الفحص')
    expect(r.detail.method).toBe('mada')
    expect(F.refundTitle(s, r).ar).toBe('استرداد جزئي لزيارة منزلية')
    expect(F.refundOf(s, r)).toBe(SAR(4500))
    expect(F.approverOf(s, r).id).toBe('AD-04')
    expect(F.settlementOf(s, r).transferOn).toBe('2026-12-20') // Sun 11 Rajab 1448
    expect(F.patientSex(F.userOf(s, r))).toBe('female')
  })

  it('every seeded refund has a detail and a status the badge knows', () => {
    for (const r of getState().data.refunds) {
      expect(r.detail, r.id).toBeTruthy()
      expect(F.REFUND_TONE[F.statusKey(r)], r.id).toBeTruthy()
    }
  })

  it('activity of RF-0912 = requested ✓ · above support ✓ · waiting finance (current, Majed) · payback (future)', () => {
    const trail = F.refundTrail(getState(), refund('RF-0912'))
    expect(trail.map((s) => [s.key, s.state])).toEqual([
      ['requested', 'done'],
      ['aboveSupport', 'done'],
      ['waitingFinance', 'current'],
      ['payback', 'future'],
    ])
    expect(trail[0].by).toBe('AD-07')
    expect(trail[2].by).toBe('AD-04')
  })

  it('ladder state: RF-0912 current = finance with «here now»; RF-0908 / RF-0915 all done; RF-0906 declined at finance', () => {
    expect(F.ladderState(refund('RF-0912'))).toEqual({ current: 2, here: 2 })
    expect(F.ladderState(refund('RF-0914'))).toEqual({ current: 3, here: 3 })
    expect(F.ladderState(refund('RF-0908'))).toEqual({ current: 4, here: null })
    expect(F.ladderState(refund('RF-0915'))).toEqual({ current: 4, here: null })
    expect(F.ladderState(refund('RF-0906'))).toEqual({ current: 2, here: null })
  })
})

describe('ladder by amount and role', () => {
  it('levels: ≤ 500 support · ≤ 2,000 finance · above finance manager', () => {
    expect(refundLevel(SAR(500))).toBe(1)
    expect(refundLevel(SAR(500.01))).toBe(2)
    expect(refundLevel(SAR(2000))).toBe(2)
    expect(refundLevel(SAR(2000.01))).toBe(3)
    expect(F.requestOutcome(getState(), SAR(40))).toMatchObject({ level: 1, status: 'approved', approver: null })
    expect(F.requestOutcome(getState(), SAR(900))).toMatchObject({ level: 2, status: 'waitingFinance' })
    expect(F.requestOutcome(getState(), SAR(900)).approver.id).toBe('AD-04')
    expect(F.requestOutcome(getState(), SAR(2600)).approver.id).toBe('AD-05')
  })

  it('who decides RF-0912 (finance level): super, finance, finance manager — not support, operations or the auditor', () => {
    const r = refund('RF-0912')
    expect(['super', 'finance', 'financeManager'].every((role) => F.canDecide(role, r))).toBe(true)
    expect(['support', 'operations', 'auditor', 'marketing'].some((role) => F.canDecide(role, r))).toBe(false)
    expect(F.denyKey('support', r)).toBe('finance')
    // Roles off the ladder get the role reason, not the amount one (S9).
    expect(['auditor', 'operations', 'marketing', 'supply'].map((role) => F.denyKey(role, r))).toEqual(['role', 'role', 'role', 'role'])
    expect(F.denyKey('finance', r)).toBe(null)
  })

  it('RF-0914 (2,600, above finance): only the finance manager and super', () => {
    const r = refund('RF-0914')
    expect(F.canDecide('financeManager', r)).toBe(true)
    expect(F.canDecide('super', r)).toBe(true)
    expect(F.canDecide('finance', r)).toBe(false)
    expect(F.denyKey('finance', r)).toBe('manager')
  })

  it('decided refunds have nothing to decide', () => {
    expect(F.canDecide('super', refund('RF-0915'))).toBe(false)
    expect(F.canDecide('super', refund('RF-0908'))).toBe(false)
    expect(F.denyKey('support', refund('RF-0915'))).toBe(null)
  })
})

describe('request refund', () => {
  it('OR-11846: RF-0915 (62) already refunded → 124 left; 40 SAR is approved at once with the next free id RF-0917', () => {
    const s = getState()
    expect(F.refundedSoFar(s, 'OR-11846')).toBe(SAR(62))
    expect(F.refundableLeft(s, 'OR-11846')).toBe(SAR(124))
    asRole('support')
    const res = F.requestRefund({ bookingId: 'OR-11846', ticketId: 'NB-T-2304', amount: SAR(40), reason: 'itemMissing', providerFault: true })
    expect(res).toMatchObject({ id: 'RF-0917', level: 1, status: 'approved' })
    const r = refund('RF-0917')
    expect(r).toMatchObject({ userId: 'U-20417', chargedTo: 'provider', providerId: 'PR-0040', settlementId: 'ST-1448-28', requestedBy: 'AD-07', decidedBy: 'AD-07', decidedAt: DEMO_NOW, ticketId: 'NB-T-2304' })
    expect(r.providerName.ar).toBe('صيدليات الريحان')
    expect(F.refundTitle(getState(), r).ar).toBe('استرداد جزئي لطلب صيدلية')
    expect(F.refundableLeft(getState(), 'OR-11846')).toBe(SAR(84))
    expect(getState().log.some((e) => e.type === 'refundNotice' && e.refundId === 'RF-0917')).toBe(true)
    expect(F.ladderState(r)).toEqual({ current: 4, here: null })
    expect(F.refundTrail(getState(), r).map((x) => x.key)).toEqual(['requested', 'underSupport', 'notified'])
    // Approved at once at the support level → audit entry (S5).
    const audit = getState().data.audit.find((a) => a.target?.id === 'RF-0917')
    expect(audit).toMatchObject({ area: 'refunds', action: 'refund.approve', before: { ar: 'طلب جديد' }, after: { ar: 'اعتمده الدعم', en: 'Approved by support' } })
    expect(audit.appliesTo.ar).toBe('تسوية ST-1448-28')
    expect(audit.by.id).toBe('AD-07')
    expect(r.auditId).toBe(audit.id)
  })

  it('a request that waits for finance writes no audit entry yet', () => {
    asRole('support')
    const before = getState().data.audit?.length ?? 0
    expect(F.requestRefund({ bookingId: 'HC-3307', amount: SAR(900), reason: 'late' }).status).toBe('waitingFinance')
    expect(getState().data.audit?.length ?? 0).toBe(before)
  })

  it('ids keep counting: a second request is RF-0918', () => {
    F.requestRefund({ bookingId: 'OR-11846', amount: SAR(10), reason: 'damaged' })
    expect(F.requestRefund({ bookingId: 'OR-11846', amount: SAR(10), reason: 'damaged' }).id).toBe('RF-0918')
  })

  it('caps at what is left: 125 on OR-11846 is refused, 124 passes; 0 / empty / no reason fail', () => {
    const s = getState()
    expect(F.requestErrors(s, { bookingId: 'OR-11846', amount: SAR(125), reason: 'itemMissing' })).toEqual({ amount: 'max' })
    expect(F.requestErrors(s, { bookingId: 'OR-11846', amount: SAR(124), reason: 'itemMissing' })).toEqual({})
    expect(F.requestErrors(s, { bookingId: 'OR-11846', amount: 0, reason: 'itemMissing' })).toEqual({ amount: 'required' })
    expect(F.requestErrors(s, { bookingId: 'OR-11846', amount: NaN, reason: '' })).toEqual({ amount: 'required', reason: true })
    expect(F.requestRefund({ bookingId: 'OR-11846', amount: SAR(125), reason: 'itemMissing' })).toBe(null)
    expect(getState().data.refunds).toHaveLength(17) // 6 + the 11 Wave 5 settlement refunds
  })

  it('a fully refunded booking has nothing left (BK-48172, RF-0908 1,350 of 1,350)', () => {
    expect(F.refundableLeft(getState(), 'BK-48172')).toBe(0)
    expect(F.requestErrors(getState(), { bookingId: 'BK-48172', amount: SAR(10), reason: 'other' }).none).toBe(true)
  })

  it('declined refunds don’t count against the cap', () => {
    write((s) => void (s.data.refunds.find((r) => r.id === 'RF-0915').status = 'declined'))
    expect(F.refundableLeft(getState(), 'OR-11846')).toBe(SAR(186))
  })

  it('≤ 2,000 goes to finance (waiting for Majed); above goes to the finance manager (Hind)', () => {
    const a = F.requestRefund({ bookingId: 'HC-3307', amount: SAR(900), reason: 'late' })
    expect(a).toMatchObject({ level: 2, status: 'waitingFinance' })
    expect(refund(a.id).detail.approverId).toBe('AD-04')
    expect(refund(a.id).decidedAt).toBeUndefined()
    // HC-3307: 4,500 − 1,800 (RF-0912) − 900 = 1,800 left; a bigger booking for the manager case:
    write((s) => void (s.data.bookings.find((b) => b.id === 'HC-3307').amount = SAR(9000)))
    const b = F.requestRefund({ bookingId: 'HC-3307', amount: SAR(2500), reason: 'incomplete' })
    expect(b).toMatchObject({ level: 3, status: 'waitingManager' })
    expect(refund(b.id).detail.approverId).toBe('AD-05')
    expect(F.refundTrail(getState(), refund(b.id)).map((x) => x.key)).toEqual(['requested', 'aboveFinance', 'waitingManager', 'payback'])
  })

  it('provider fault off → Nabdi pays, no settlement', () => {
    const r = F.requestRefund({ bookingId: 'OR-11846', amount: SAR(20), reason: 'other', providerFault: false })
    expect(refund(r.id)).toMatchObject({ chargedTo: 'nabdi', providerId: null, settlementId: null })
    expect(refund(r.id).providerName.en).toBe('Nabdi')
  })

  it('role gate: operations, marketing and the auditor can’t request', () => {
    for (const role of ['operations', 'marketing', 'auditor']) {
      asRole(role)
      expect(F.requestRefund({ bookingId: 'OR-11846', amount: SAR(40), reason: 'itemMissing' }), role).toBe(null)
    }
    asRole('finance')
    expect(F.requestRefund({ bookingId: 'OR-11846', amount: SAR(40), reason: 'itemMissing' })).not.toBe(null)
  })
})

describe('approve', () => {
  it('super admin (drawn view) approves RF-0912: approved, ladder done, audit entry, settlement unchanged, patient told', () => {
    const before = JSON.stringify(getState().data.settlements)
    const res = F.approveRefund({ refundId: 'RF-0912' })
    expect(res).toBeTruthy()
    const r = refund('RF-0912')
    expect(r).toMatchObject({ status: 'approved', decidedBy: 'AD-01', decidedAt: DEMO_NOW, auditId: res.auditId })
    expect(F.statusKey(r)).toBe('approvedByFinance')
    expect(F.ladderState(r)).toEqual({ current: 4, here: null })
    const a = getState().data.audit.find((x) => x.id === res.auditId)
    expect(a).toMatchObject({ area: 'refunds', section: 'finance', action: 'refund.approve', target: { type: 'refund', id: 'RF-0912' } })
    expect(a.by.id).toBe('AD-01')
    expect(JSON.stringify(getState().data.settlements)).toBe(before)
    expect(getState().log.some((e) => e.type === 'refundNotice' && e.refundId === 'RF-0912')).toBe(true)
    expect(F.refundTrail(getState(), r).map((x) => [x.key, x.state])).toEqual([
      ['requested', 'done'],
      ['aboveSupport', 'done'],
      ['approved', 'done'],
      ['notified', 'done'],
    ])
    // Twice does nothing.
    expect(F.approveRefund({ refundId: 'RF-0912' })).toBe(null)
  })

  it('finance (Majed) approves RF-0912 under his name', () => {
    asRole('finance')
    const res = F.approveRefund({ refundId: 'RF-0912' })
    expect(refund('RF-0912').decidedBy).toBe('AD-04')
    expect(getState().data.audit.find((x) => x.id === res.auditId).by.id).toBe('AD-04')
  })

  it('support and the auditor can’t; finance can’t approve RF-0914 (2,600), the finance manager can', () => {
    for (const role of ['support', 'auditor', 'operations']) {
      asRole(role)
      expect(F.approveRefund({ refundId: 'RF-0912' }), role).toBe(null)
    }
    expect(refund('RF-0912').status).toBe('waitingFinance')
    asRole('finance')
    expect(F.approveRefund({ refundId: 'RF-0914' })).toBe(null)
    asRole('financeManager')
    expect(F.approveRefund({ refundId: 'RF-0914' })).toBeTruthy()
    expect(F.statusKey(refund('RF-0914'))).toBe('approvedByManager')
  })
})

describe('decline', () => {
  const DRAWN = { refundId: 'RF-0912', reason: 'visitCompleted', note: 'التقرير فيه الفحص كامل مع توقيع المريضة. اعرضوا عليها 200 نقطة تعويض عن التأخير.' }

  it('needs a reason and a note to support', () => {
    expect(F.declineErrors({ reason: '', note: '' })).toEqual({ reason: true, note: true })
    expect(F.declineRefund({ ...DRAWN, note: '  ' })).toBe(null)
    expect(refund('RF-0912').status).toBe('waitingFinance')
  })

  it('declines RF-0912: «مرفوض», reason + note, audit, Sara told, release flag for Taiba (+1,800) — settlements untouched', () => {
    const before = JSON.stringify(getState().data.settlements)
    const res = F.declineRefund(DRAWN)
    const r = refund('RF-0912')
    expect(r).toMatchObject({ status: 'declined', declineReasonKey: 'visitCompleted', declineNote: DRAWN.note, decidedBy: 'AD-01' })
    expect(r.declineReason.ar).toBe('الزيارة اكتملت حسب تقرير الفريق')
    expect(r.settlementRelease).toEqual({ settlementId: 'ST-1448-28', providerId: 'PR-0009', amount: SAR(1800) })
    expect(res.release).toEqual(r.settlementRelease)
    expect(F.statusKey(r)).toBe('declined')
    expect(F.REFUND_TONE.declined).toBe('destructive')
    expect(getState().data.audit.find((x) => x.id === res.auditId)).toMatchObject({ action: 'refund.decline', area: 'refunds' })
    expect(getState().log.some((e) => e.type === 'refundDeclinedNotice' && e.to === 'AD-07')).toBe(true)
    expect(JSON.stringify(getState().data.settlements)).toBe(before)
    expect(F.refundTrail(getState(), r).map((x) => x.key)).toEqual(['requested', 'aboveSupport', 'declined', 'toldRequester'])
    // The amount is refundable again.
    expect(F.refundableLeft(getState(), 'HC-3307')).toBe(SAR(4500))
  })

  it('support can’t decline', () => {
    asRole('support')
    expect(F.declineRefund(DRAWN)).toBe(null)
  })
})

describe('provider fault switch', () => {
  it('off on RF-0912 → Nabdi pays (no settlement); on again → back on ST-1448-28; support is blocked', () => {
    expect(F.setProviderFault({ refundId: 'RF-0912', providerFault: false })).toMatchObject({ chargedTo: 'nabdi', settlementId: 'ST-1448-28' })
    expect(refund('RF-0912')).toMatchObject({ chargedTo: 'nabdi', settlementId: null })
    expect(F.setProviderFault({ refundId: 'RF-0912', providerFault: true })).toMatchObject({ chargedTo: 'provider', settlementId: 'ST-1448-28' })
    expect(refund('RF-0912')).toMatchObject({ chargedTo: 'provider', settlementId: 'ST-1448-28', providerId: 'PR-0009' })
    asRole('support')
    expect(F.setProviderFault({ refundId: 'RF-0912', providerFault: false })).toBe(null)
  })

  it('every switch writes an audit entry (area refunds, «على المزود» → «على نبضي», the settlement id) (S4)', () => {
    const res = F.setProviderFault({ refundId: 'RF-0912', providerFault: false })
    const audit = getState().data.audit.find((a) => a.id === res.auditId)
    expect(audit).toMatchObject({ area: 'refunds', action: 'refund.chargedTo', before: { ar: 'على المزود' }, after: { ar: 'على نبضي' }, settlementId: 'ST-1448-28' })
    expect(audit.target.id).toBe('RF-0912')
    const back = F.setProviderFault({ refundId: 'RF-0912', providerFault: true })
    expect(getState().data.audit.find((a) => a.id === back.auditId)).toMatchObject({ before: { ar: 'على نبضي' }, after: { ar: 'على المزود' } })
  })

  it('the auditor can’t switch it', () => {
    asRole('auditor')
    expect(F.setProviderFault({ refundId: 'RF-0912', providerFault: false })).toBe(null)
  })
})

describe('activity', () => {
  it('RF-0908: «المزود ألغى الموعد» at the booking’s cancellation time (2:10 pm), auto-approved at 2:11 pm (Nit 8)', () => {
    const trail = F.refundTrail(getState(), refund('RF-0908'))
    expect(trail[0]).toMatchObject({ key: 'providerCancelled', at: refund('RF-0908').requestedAt.replace('14:11', '14:10') })
    expect(trail[1].at).toBe(refund('RF-0908').requestedAt)
  })
})
