import { beforeEach, describe, expect, it } from 'vitest'

// Settlement run (WAVE5_MAP §6, §9.1, §10.1–10.5, §10.12, §12.4, §17 #8 #9 #10; brief §6c): the 5 steps in order, each gated
// on the previous; Wafeq fail + retry; the snapshot freeze and ST-1448-29; a refund after posting goes to ST-29; approve is
// finance-manager-only in the domain; 1,378,462.57 to 24; RF-0912 declined → Taiba 183,751.25 / transfer 1,380,262.57;
// statement channels; audit entries and alerts. Runs on the real store with an in-memory localStorage.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, write, __resetForTests } = await import('@/lib/store/store')
const R = await import('@/lib/domain/settlement-run')
const F = await import('@/lib/domain/finance')
const RF = await import('@/lib/domain/refund-flow')

const SAR = (r) => Math.round(r * 100)
const ST = 'ST-1448-28'
const st = (id = ST) => F.settlementById(getState(), id)
const asRole = (role) => write((s) => void (s.session.asRole = role))
const args = { settlementId: ST }

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

/** Run every step up to (not including) `until`, as the finance manager. */
function runTo(until) {
  asRole('financeManager')
  const order = ['startRun', 'postWafeq', 'exportBankFile', 'sendStatements']
  for (const k of order) {
    if (k === until) return
    expect(R[k](args), k).toBeTruthy()
  }
}

describe('run order', () => {
  it('starts at exceptions; every step needs the one before it', () => {
    asRole('finance')
    expect(R.stepOf(st())).toBe('exceptions')
    expect(R.postWafeq(args)).toBeNull()
    expect(R.exportBankFile(args)).toBeNull()
    expect(R.sendStatements(args)).toBeNull()
    expect(R.sendForApproval(args)).toBeNull()

    expect(R.startRun(args)).toEqual({ step: 'wafeq' })
    expect(R.startRun(args)).toBeNull() // once
    expect(R.exportBankFile(args)).toBeNull()

    expect(R.postWafeq(args)).toMatchObject({ ok: true, entry: 'JV-1448-0928' })
    expect(R.stepOf(st())).toBe('bankFile')
    expect(R.sendStatements(args)).toBeNull() // bank file first
    expect(R.sendForApproval(args)).toBeNull()

    expect(R.exportBankFile(args)).toMatchObject({ file: 'NB-BF-1448-28', name: 'NB-BF-1448-28.xml', count: 24, amount: SAR(1378462.57) })
    expect(st().bankFile).toBe('NB-BF-1448-28')
    expect(R.stepOf(st())).toBe('statements')

    expect(R.sendStatements(args)).toEqual({ count: 26, channels: ['portal', 'email'] })
    expect(R.stepOf(st())).toBe('approve')
    expect(R.headerStatus(st())).toBe('waiting')
  })

  it('events carry the drawn run-day stamps (Sun 11 Rajab), not the demo clock', () => {
    runTo()
    const ev = Object.fromEntries(st().run.events.map((e) => [e.key, e]))
    expect(ev.closed.at).toBe('2026-12-19T23:59:00+03:00')
    expect(ev.exceptions).toMatchObject({ by: 'AD-05', held: 1, carried: 1 })
    expect(ev.wafeq.at).toBe('2026-12-20T06:42:00+03:00')
    expect(ev.bankFile.at).toBe('2026-12-20T07:05:00+03:00')
    expect(ev.statements.at).toBe('2026-12-20T07:10:00+03:00')
  })
})

describe('Wafeq', () => {
  it('?fail=wafeq: the first attempt fails and posts nothing; the retry posts', () => {
    runTo('postWafeq')
    const fail = R.postWafeq({ ...args, fail: true })
    expect(fail).toEqual({ ok: false, failed: true })
    expect(R.isFailed(st())).toBe(true)
    expect(R.headerStatus(st())).toBe('notPosted')
    expect(st().run.snapshot).toBeNull()
    expect(st().status).toBe('open')
    expect(F.settlementById(getState(), 'ST-1448-29')).toBeNull()

    const ok = R.postWafeq({ ...args, fail: true })
    expect(ok.ok).toBe(true)
    expect(R.isFailed(st())).toBe(false)
    expect(st().run.retried).toBe(true)
    expect(R.stepOf(st())).toBe('bankFile')
  })

  it('posting freezes the totals, sets ST-1448-28 running and opens ST-1448-29 (11–17 Rajab, transfer 18 Rajab)', () => {
    runTo('postWafeq')
    R.postWafeq(args)
    const s = st()
    expect(s.status).toBe('running')
    expect(s.run.snapshot).toMatchObject({ payments: SAR(1642380), net: SAR(1411102.57), transfer: SAR(1378462.57), paidProviders: 24 })
    const j = F.journal(F.weekTotals(getState(), s))
    expect(j.reduce((x, l) => x + l.debit, 0)).toBe(SAR(1642380))
    expect(j.reduce((x, l) => x + l.credit, 0)).toBe(SAR(1642380))

    const next = F.settlementById(getState(), 'ST-1448-29')
    expect(next).toMatchObject({ status: 'open', weekStart: '2026-12-20', weekEnd: '2026-12-26', transferOn: '2026-12-27', lines: [] })
    expect(next.run.step).toBe('exceptions')
    expect(F.openSettlementOf(getState()).id).toBe('ST-1448-29')
    expect(F.weekTotals(getState(), next)).toMatchObject({ payments: 0, net: 0, transfer: 0 })
  })

  it('a refund after posting goes to ST-1448-29 and the frozen run does not move', () => {
    runTo('postWafeq')
    R.postWafeq(args)
    asRole('super')
    const res = RF.requestRefund({ bookingId: 'OR-11846', amount: SAR(40), reason: 'itemMissing', providerFault: true })
    expect(res.refund.settlementId).toBe('ST-1448-29')
    expect(F.weekTotals(getState(), st())).toMatchObject({ net: SAR(1411102.57), transfer: SAR(1378462.57) })
  })
})

describe('approve & transfer', () => {
  it('finance, super and the auditor are refused in the domain; the finance manager transfers 1,378,462.57 to 24', () => {
    runTo()
    for (const role of ['finance', 'super', 'auditor']) {
      asRole(role)
      expect(R.approveTransfer(args), role).toBeNull()
    }
    expect(R.denyOf('finance', st(), 'approveTransfer')).toBe('manager')
    expect(R.denyOf('super', st(), 'approveTransfer')).toBe('manager')
    expect(R.denyOf('auditor', st(), 'approveTransfer')).toBe('auditor')
    expect(st().status).toBe('running')

    asRole('financeManager')
    const res = R.approveTransfer(args)
    expect(res).toMatchObject({ bankRef: 'TRF-1448-28-0091', amount: SAR(1378462.57), count: 24 })
    const s = st()
    expect(s).toMatchObject({ status: 'transferred', bankRef: 'TRF-1448-28-0091', transferredAt: '2026-12-20T10:05:00+03:00', approvedBy: 'AD-05' })
    expect(R.stepOf(s)).toBe('transferred')
    const audit = getState().data.audit.find((a) => a.id === res.auditId)
    expect(audit).toMatchObject({ area: 'settlements', action: 'settlement.transfer', bankRef: 'TRF-1448-28-0091', amount: SAR(1378462.57), at: '2026-12-20T10:05:00+03:00' })
    expect(audit.by.id).toBe('AD-05')
    expect(R.approveTransfer(args)).toBeNull() // once
  })

  it('finance sends for approval → a My alerts item for Hind; after the transfer Majed is told', () => {
    runTo()
    asRole('finance')
    const sent = R.sendForApproval(args)
    expect(sent.to).toBe('AD-05')
    const alert = getState().data.alerts.find((a) => a.id === sent.alertId)
    expect(alert).toMatchObject({ source: 'finance', to: 'AD-05', settlementId: ST, read: false, needsAction: true, href: '/finance/settlements/ST-1448-28' })
    expect(alert.text.ar).toContain('ماجد القرني')
    expect(R.sendForApproval(args)).toBeNull() // once
    expect(R.denyOf('finance', st(), 'sendForApproval')).toBe('sent')

    asRole('financeManager')
    R.approveTransfer(args)
    expect(getState().data.alerts.some((a) => a.to === 'AD-04' && a.settlementId === ST)).toBe(true)
  })

  it('RF-0912 declined before posting: Taiba 183,751.25 and 1,380,262.57 transferred', () => {
    asRole('finance')
    expect(RF.declineRefund({ refundId: 'RF-0912', reason: 'visitCompleted', note: 'x' })).toBeTruthy()
    expect(F.statementOf(getState(), ST, 'PR-0009').line.net).toBe(SAR(183751.25))
    runTo()
    asRole('financeManager')
    expect(R.approveTransfer(args)).toMatchObject({ amount: SAR(1380262.57), count: 24 })
  })

  it('the finance manager running alone: approving is the hand-off (self-approval, no alert, statements first)', () => {
    runTo('sendStatements')
    asRole('financeManager')
    expect(R.denyOf('financeManager', st(), 'approveTransfer')).toBe('statementsFirst')
    expect(R.approveTransfer(args)).toBeNull()
    R.sendStatements(args)
    expect(st().run.sentForApprovalAt).toBeNull()
    expect(R.denyOf('financeManager', st(), 'approveTransfer')).toBeNull()
    const alertsBefore = getState().data.alerts.length
    expect(R.approveTransfer(args)).toMatchObject({ amount: SAR(1378462.57), count: 24 })
    expect(st().run).toMatchObject({ sentForApprovalAt: '2026-12-20T10:05:00+03:00', sentForApprovalBy: 'AD-05', selfApproved: true })
    expect(getState().data.alerts.length).toBe(alertsBefore) // nobody to tell
    expect(getState().log.find((e) => e.type === 'settlementTransfer')).toMatchObject({ selfApproved: true })
  })

  it('after a hand-off, approving is not a self-approval', () => {
    runTo()
    asRole('finance')
    R.sendForApproval(args)
    asRole('financeManager')
    R.approveTransfer(args)
    expect(st().run.selfApproved).toBeFalsy()
    expect(st().run.sentForApprovalAt).toBe('2026-12-20T07:15:00+03:00')
  })

  it('the auditor and support act on nothing', () => {
    for (const role of ['auditor', 'support']) {
      asRole(role)
      expect(R.startRun(args), role).toBeNull()
    }
    expect(R.denyOf('auditor', st(), 'startRun')).toBe('auditor')
    expect(R.denyOf('support', st(), 'startRun')).toBe('role')
  })
})

describe('a frozen week stays frozen (M1)', () => {
  const taiba = (id = ST) => F.statementOf(getState(), id, 'PR-0009')?.line

  it('RF-0912 declined after posting: ST-1448-28 stays 1,378,462.57 / Taiba 181,951.25; ST-1448-29 Taiba +1,800', () => {
    runTo('exportBankFile')
    asRole('super')
    const res = RF.declineRefund({ refundId: 'RF-0912', reason: 'visitCompleted', note: 'x' })
    expect(res.release).toMatchObject({ settlementId: 'ST-1448-29', frozenIn: ST, amount: SAR(1800) })
    // The frozen week: totals, Taiba's line + statement, the Weekly rows and the bank file list all keep the posting.
    expect(F.weekTotals(getState(), st())).toMatchObject({ net: SAR(1411102.57), transfer: SAR(1378462.57), refunds: SAR(9420) })
    expect(taiba().net).toBe(SAR(181951.25))
    expect(taiba().refundIds).toContain('RF-0912')
    const paid = R.paidLines(getState(), st())
    expect(paid).toHaveLength(24)
    expect(paid.reduce((x, l) => x + l.net, 0)).toBe(SAR(1378462.57))
    // The next open week credits it (a refundRelease charge, not commission).
    const credit = getState().data.settlementCharges.find((c) => c.kind === 'refundRelease')
    expect(credit).toMatchObject({ settlementId: 'ST-1448-29', providerId: 'PR-0009', amount: -SAR(1800), vat: 0, total: -SAR(1800), raisedIn: ST, source: { type: 'refund', id: 'RF-0912' }, status: 'pending' })
    const line = taiba('ST-1448-29')
    expect(line).toMatchObject({ payments: 0, net: SAR(1800) })
    expect(line.parts).toMatchObject({ commission: 0, commissionVat: 0, adjustments: SAR(1800) })
    expect(line.credits.map((c) => c.id)).toEqual([credit.id])
    expect(line.charges).toEqual([])
    const t29 = F.weekTotals(getState(), st('ST-1448-29'))
    expect(t29).toMatchObject({ commission: 0, adjustments: SAR(1800), net: SAR(1800), transfer: SAR(1800), paidProviders: 1 })
    const j = F.journal(t29)
    expect(j.reduce((x, l) => x + l.debit, 0)).toBe(j.reduce((x, l) => x + l.credit, 0))
    // The rest of the run keeps the frozen money: the bank file, then the transfer.
    expect(R.exportBankFile(args)).toMatchObject({ count: 24, amount: SAR(1378462.57) })
    R.sendStatements(args)
    asRole('financeManager')
    expect(R.approveTransfer(args)).toMatchObject({ amount: SAR(1378462.57), count: 24 })
  })

  it('RF-0912 declined before posting still gives Taiba 183,751.25 in ST-1448-28 (no credit)', () => {
    asRole('super')
    expect(RF.declineRefund({ refundId: 'RF-0912', reason: 'visitCompleted', note: 'x' }).release).toEqual({ settlementId: ST, providerId: 'PR-0009', amount: SAR(1800) })
    expect(taiba().net).toBe(SAR(183751.25))
    runTo('exportBankFile')
    expect(taiba().net).toBe(SAR(183751.25))
    expect(getState().data.settlementCharges ?? []).toEqual([])
  })

  it('the provider-fault switch after posting: off → credit on ST-1448-29; on again → the credit is dropped', () => {
    runTo('exportBankFile')
    asRole('super')
    const off = RF.setProviderFault({ refundId: 'RF-0912', providerFault: false })
    expect(off).toMatchObject({ chargedTo: 'nabdi', settlementId: 'ST-1448-29' })
    expect(off.creditId).toBeTruthy()
    expect(taiba().net).toBe(SAR(181951.25))
    expect(taiba('ST-1448-29').net).toBe(SAR(1800))
    const on = RF.setProviderFault({ refundId: 'RF-0912', providerFault: true })
    expect(on).toMatchObject({ chargedTo: 'provider', settlementId: ST })
    expect(getState().data.settlementCharges.find((c) => c.id === off.creditId).status).toBe('cancelled')
    expect(taiba('ST-1448-29').net).toBe(0)
    expect(F.weekTotals(getState(), st())).toMatchObject({ transfer: SAR(1378462.57) })
  })

  it('an old snapshot without lines still reads live (stored before this fix)', () => {
    runTo('exportBankFile')
    write((d) => void delete d.data.settlements.find((x) => x.id === ST).run.snapshot.lines)
    expect(taiba().net).toBe(SAR(181951.25))
  })
})

describe('statements', () => {
  it('channels: never one alone; unknown keys ignored', () => {
    expect(R.channelsError(['portal'])).toBe('channels')
    expect(R.channelsError(['portal', 'fax'])).toBe('channels')
    expect(R.channelsError(['portal', 'email'])).toBeNull()
    runTo('sendStatements')
    expect(R.sendStatements({ ...args, channels: ['portal'] })).toBeNull()
    expect(R.sendStatements({ ...args, channels: ['whatsapp', 'portal', 'sms'] })).toEqual({ count: 26, channels: ['portal', 'sms', 'whatsapp'] })
  })

  it('one statement (Taiba) can go any time before the transfer, by prepare roles only', () => {
    asRole('auditor')
    expect(R.sendStatement({ ...args, providerId: 'PR-0009' })).toBeNull()
    asRole('finance')
    expect(R.sendStatement({ ...args, providerId: 'PR-0009', channels: ['email'] })).toBeNull()
    expect(R.sendStatement({ ...args, providerId: 'PR-9999' })).toBeNull()
    expect(R.sendStatement({ ...args, providerId: 'PR-0009' })).toEqual({ channels: ['portal', 'email'] })
    const sends = R.statementSends(st(), 'PR-0009')
    expect(sends).toHaveLength(1)
    expect(sends[0]).toMatchObject({ by: 'AD-04', draft: true })
    expect(getState().log[0]).toMatchObject({ type: 'statementSent', providerId: 'PR-0009' })
  })

  it('exports write an audit entry (area settlements); the auditor may export, support may not', () => {
    asRole('auditor')
    const a = R.logSettlementExport({ settlementId: ST, providerId: 'PR-0009', file: 'ST-1448-28-taiba.xlsx', kind: 'statement', rows: 12 })
    expect(a).toMatchObject({ area: 'settlements', kind: 'export', file: 'ST-1448-28-taiba.xlsx' })
    expect(R.logSettlementExport({ settlementId: ST, file: 'NB-BF-1448-28.xml', kind: 'bankFile' })).toBeNull()
    asRole('support')
    expect(R.logSettlementExport({ settlementId: ST, file: 'x.xlsx' })).toBeNull()
  })
})

describe('settlement charges (off-Nabdi «نطالب المزود»)', () => {
  const charge = { id: 'SC-0001', kind: 'offNabdiCommission', status: 'pending', providerId: 'PR-0128', providerName: { ar: 'مركز توازن للعلاج الطبيعي', en: 'Tawazun Physiotherapy Centre' }, settlementId: 'ST-1448-29', raisedIn: 'ST-1448-28', amount: 3200, vat: 480, total: 3680 }

  it('ST-1448-29 is created with a line for each provider with a pending charge; its freeze applies them', () => {
    write((s) => void (s.data.settlementCharges = [{ ...charge }]))
    runTo('postWafeq')
    expect(R.postWafeq(args).charges).toEqual([]) // ST-28 has none of its own
    const next = st('ST-1448-29')
    expect(next.lines.map((l) => [l.providerId, l.payments])).toEqual([['PR-0128', 0]])
    expect(R.chargesOf(getState(), 'ST-1448-29').map((c) => c.id)).toEqual(['SC-0001'])

    expect(R.startRun({ settlementId: 'ST-1448-29' })).toBeTruthy()
    expect(R.postWafeq({ settlementId: 'ST-1448-29' }).charges).toEqual(['SC-0001'])
    expect(getState().data.settlementCharges[0]).toMatchObject({ status: 'applied', appliedIn: 'ST-1448-29' })
    expect(st('ST-1448-30')).toBeTruthy()
  })

  it('ensureChargeLines is idempotent and skips frozen weeks', () => {
    write((s) => {
      s.data.settlementCharges = [{ ...charge, settlementId: 'ST-1448-28' }]
      const w = s.data.settlements.find((x) => x.id === 'ST-1448-28')
      expect(R.ensureChargeLines(s, w)).toEqual([]) // PR-0128 already has a line
    })
  })
})

describe('past weeks', () => {
  it('ST-1448-27 reads as drawn: 1,528,940 · 162,587 · 43,957.03 · 25,980.17 · 1,296,415.80', () => {
    const s = st('ST-1448-27')
    expect(R.stepOf(s)).toBe('transferred')
    expect(R.hasRun(s)).toBe(false)
    const t = F.weekTotals(getState(), s)
    expect(t.payments).toBe(SAR(1528940))
    expect(t.commission + t.commissionVat).toBe(SAR(162587))
    expect(t.fees + t.feesVat).toBe(SAR(43957.03))
    expect(t.refunds).toBe(SAR(25980.17))
    expect(t.net).toBe(SAR(1296415.8))
    expect(t.payments - t.commission - t.commissionVat - t.fees - t.feesVat - t.refunds).toBe(t.net)
    expect(R.eventOf(s, 'wafeq').at).toBe('2026-12-13T06:38:00+03:00')
  })

  it('ST-26 / 25 / 24 tie from their stored parts', () => {
    for (const id of ['ST-1448-26', 'ST-1448-25', 'ST-1448-24']) {
      const t = F.weekTotals(getState(), st(id))
      expect(t.payments - t.commission - t.commissionVat - t.fees - t.feesVat - t.refunds, id).toBe(t.net)
    }
  })
})
