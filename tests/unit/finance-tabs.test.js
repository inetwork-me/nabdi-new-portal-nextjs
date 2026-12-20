import { beforeEach, describe, expect, it } from 'vitest'

// Finance tabs (WAVE5_MAP §2–4, §9.2, §10.6, §17): the weekly settlement and its live stats / exceptions / lines, the
// History and Refunds rows, filters and stats against the read model, export rows (no patient details), the Message
// provider validation (never portal-only) and role gates through the store.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, write, __resetForTests } = await import('@/lib/store/store')
const F = await import('@/lib/domain/finance')
const T = await import('@/lib/domain/finance-tabs')
const { sar } = await import('@/lib/money')
const { toHijri } = await import('@/lib/dates')

const asRole = (role) =>
  write((d) => {
    const a = d.data.admins.find((x) => x.role === role)
    d.session.userId = a.id
  })

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('weekly', () => {
  it('shows ST-1448-28 with its 26 lines, the six drawn first', () => {
    const s = getState()
    const st = T.weeklySettlement(s)
    expect(st.id).toBe('ST-1448-28')
    const lines = T.weeklyLines(s, st)
    expect(lines).toHaveLength(26)
    expect(lines.slice(0, 6).map((l) => l.providerId)).toEqual(['PR-0009', 'PR-0017', 'PR-0040', 'PR-0128', 'PR-0146', 'PR-0143'])
    expect(lines.length - T.WEEKLY_ROWS).toBe(20) // «اعرض 20 مزود زيادة»
    expect(lines.length - T.WEEKLY_CARDS).toBe(22) // 768 «اعرض 22 مزود زيادة»
  })

  it('stats equal the read model (net 1,411,102.57)', () => {
    const s = getState()
    const st = T.weeklySettlement(s)
    const w = F.weekTotals(s, st)
    const stats = Object.fromEntries(T.weeklyStats(s, st).map((x) => [x.key, x]))
    expect(stats.payments.value).toBe(w.payments)
    expect(stats.payments.value).toBe(sar(1642380))
    expect(stats.payments.caption.values).toMatchObject({ n: 26, day: st.weekStart })
    expect(stats.commission.value).toBe(sar(174639))
    expect(stats.commission.caption.values.vat).toBe(sar(22779))
    expect(stats.fees.value).toBe(sar(47218.43))
    expect(stats.net.value).toBe(sar(1411102.57))
    expect(stats.net.compact).toBe(true)
  })

  it('line statuses, notes and tones (Dar Al-Dawa −240 carried over)', () => {
    const lines = T.weeklyLines(getState())
    const by = Object.fromEntries(lines.map((l) => [l.providerId, l]))
    expect(T.lineStatus(by['PR-0009'])).toBe('ready')
    expect(T.lineNote(by['PR-0009'])).toEqual({ key: 'refund', id: 'RF-0912' })
    expect(T.lineNote(by['PR-0128'])).toEqual({ key: 'newIban' })
    expect(T.lineNote(by['PR-0146'])).toEqual({ key: 'disputed' })
    expect(by['PR-0143'].net).toBe(sar(-240))
    expect(T.lineStatus(by['PR-0143'])).toBe('carriedOver')
    expect(T.LINE_TONE.carriedOver).toBe('secondary')
    expect(T.lineNote(by['PR-0011'])).toEqual({ key: 'refunds', n: 2 })
  })

  it('exceptions carry live amounts and the open ticket', () => {
    const ex = T.exceptionsOf(getState())
    expect(ex.map((e) => e.kind)).toEqual(['ibanUnconfirmed', 'disputedDeduction', 'carriedOver'])
    expect(ex[0]).toMatchObject({ providerId: 'PR-0128', amount: sar(32880) })
    expect(ex[1]).toMatchObject({ providerId: 'PR-0146', amount: sar(180), ticketId: 'NB-T-2310', bookingId: 'HC-3316', ticketOpen: true })
    expect(ex[2]).toMatchObject({ providerId: 'PR-0143', amount: sar(-240) })
  })

  it('the run step drives the steps card; a running week stays on the Weekly tab', () => {
    write((d) => {
      const st = d.data.settlements.find((x) => x.id === 'ST-1448-28')
      st.run.startedAt = '2026-12-20T06:00:00+03:00'
      st.run.step = 'approve'
      st.status = 'running'
    })
    const s = getState()
    const st = T.weeklySettlement(s)
    expect(st.id).toBe('ST-1448-28')
    expect(T.runStepIndex(st)).toBe(4)
    expect(T.runStatus(st)).toBe('waiting')
  })
})

describe('weekly after the ST-1448-28 transfer (S2)', () => {
  const transfer = async ({ charge = false } = {}) => {
    const R = await import('@/lib/domain/settlement-run')
    if (charge) {
      const FR = await import('@/lib/domain/finance-rules')
      asRole('financeManager')
      expect(FR.decideReport({ reportId: 'FU-30377', decision: 'charge' })).toMatchObject({ settlementId: 'ST-1448-29' })
    }
    asRole('financeManager')
    const args = { settlementId: 'ST-1448-28' }
    for (const k of ['startRun', 'postWafeq', 'exportBankFile', 'sendStatements', 'approveTransfer']) expect(R[k](args), k).toBeTruthy()
  }

  it('while ST-1448-28 runs, Weekly stays on it', async () => {
    const R = await import('@/lib/domain/settlement-run')
    asRole('financeManager')
    R.startRun({ settlementId: 'ST-1448-28' })
    R.postWafeq({ settlementId: 'ST-1448-28' })
    expect(T.weeklySettlement(getState()).id).toBe('ST-1448-28')
  })

  it('without a charge: the open ST-1448-29, empty; History keeps ST-1448-28 as transferred', async () => {
    await transfer()
    const s = getState()
    const st = T.weeklySettlement(s)
    expect(st.id).toBe('ST-1448-29')
    expect(T.weeklyLines(s, st)).toEqual([])
    const h = T.historyRows(s)
    expect(h[0].id).toBe('ST-1448-28')
    expect(T.runStatus(h[0])).toBe('transferred')
  })

  it('with an off-Nabdi charge: the same week, ST-1448-29, with its charge line', async () => {
    await transfer({ charge: true })
    const s = getState()
    const st = T.weeklySettlement(s)
    expect(st.id).toBe('ST-1448-29')
    expect(T.weeklyLines(s, st).map((l) => [l.providerId, l.net])).toEqual([['PR-0128', -sar(36.8)]])
  })
})

describe('history', () => {
  it('newest first, the open week left out until it runs', () => {
    const s = getState()
    expect(T.historyRows(s).map((x) => x.id)).toEqual(['ST-1448-27', 'ST-1448-26', 'ST-1448-25', 'ST-1448-24'])
    expect(T.runStatus(F.settlementById(s, 'ST-1448-27'))).toBe('transferred')
  })

  it('search ST-1448-35 → no results; by id or a provider name; status filter', () => {
    const s = getState()
    const rows = T.historyRows(s)
    expect(T.filterHistory(s, rows, { q: '‏ST-1448-35' })).toHaveLength(0)
    expect(T.filterHistory(s, rows, { q: 'st-1448-26' }).map((x) => x.id)).toEqual(['ST-1448-26'])
    expect(T.filterHistory(s, rows, { status: 'running' })).toHaveLength(0)
    expect(T.filterHistory(s, rows, { year: '1447' })).toHaveLength(0)
    write((d) => {
      const st = d.data.settlements.find((x) => x.id === 'ST-1448-28')
      st.run.startedAt = '2026-12-20T06:00:00+03:00'
      st.run.step = 'wafeq'
      st.status = 'running'
    })
    const s2 = getState()
    const rows2 = T.historyRows(s2)
    expect(rows2[0].id).toBe('ST-1448-28')
    expect(T.filterHistory(s2, rows2, { q: 'طيبة' }).map((x) => x.id)).toEqual(['ST-1448-28'])
    expect(T.filterHistory(s2, rows2, { q: 'Taiba' }).map((x) => x.id)).toEqual(['ST-1448-28'])
  })

  it('stats: last transfer ST-1448-27, platform totals, and the browser transfer on top', () => {
    const s = getState()
    const by = Object.fromEntries(T.historyStats(s).map((x) => [x.key, x]))
    expect(by.lastTransfer.value).toBe(sar(1296415.8))
    expect(by.lastTransfer.caption.values.day).toBe(F.settlementById(s, 'ST-1448-27').transferOn)
    expect(by.transferredThisYear.caption.values.n).toBe(27)
    expect(by.wafeq).toMatchObject({ value: 27, of: 27 })
    write((d) => {
      const st = d.data.settlements.find((x) => x.id === 'ST-1448-28')
      st.run.startedAt = '2026-12-20T06:00:00+03:00'
      st.run.step = 'transferred'
      st.status = 'transferred'
    })
    const after = Object.fromEntries(T.historyStats(getState()).map((x) => [x.key, x]))
    expect(after.lastTransfer.value).toBe(sar(1378462.57))
    expect(after.transferredThisYear.caption.values.n).toBe(28)
    expect(after.transferredThisYear.value).toBe(by.transferredThisYear.value + sar(1378462.57))
    expect(after.wafeq).toMatchObject({ value: 28, of: 28 })
  })
})

describe('refunds', () => {
  it('the five drawn rows first in the drawn order, then waiting ones (RF-0916), then the rest', () => {
    const s = getState()
    const rows = T.refundRows(s)
    expect(rows.slice(0, 5).map((r) => r.id)).toEqual(['RF-0912', 'RF-0914', 'RF-0915', 'RF-0908', 'RF-0906'])
    expect(rows[5].id).toBe('RF-0916')
    expect(rows.slice(6).every((r) => !['waitingFinance', 'waitingManager'].includes(r.status))).toBe(true)
    // RF-0915 and RF-0906 stay on the first page (5 rows) with the default filters (this month).
    expect(T.filterRefunds(s, rows, {}).slice(0, 5).map((r) => r.id)).toEqual(['RF-0912', 'RF-0914', 'RF-0915', 'RF-0908', 'RF-0906'])
  })

  it('stats from the store: 3 waiting (2 + 1), 9,420 over 14 refunds this week = the run', () => {
    const s = getState()
    const by = Object.fromEntries(T.refundStats(s).map((x) => [x.key, x]))
    expect(by.waiting).toMatchObject({ value: 3, caption: { values: { finance: 2, manager: 1 } } })
    expect(by.refundedThisWeek.value).toBe(F.weekTotals(s, T.weeklySettlement(s)).refunds)
    expect(by.refundedThisWeek.value).toBe(sar(9420))
    expect(by.refundedThisWeek.caption.values.n).toBe(14)
    expect(by.chargedToProviders.value).toBe(sar(9420))
    expect(by.automatic.value).toBe(0.41)
  })

  it('a declined RF-0912 leaves the week (7,620 · 13)', () => {
    write((d) => {
      const r = d.data.refunds.find((x) => x.id === 'RF-0912')
      r.status = 'declined'
      r.settlementRelease = { settlementId: 'ST-1448-28', providerId: 'PR-0009', amount: r.amount }
    })
    const by = Object.fromEntries(T.refundStats(getState()).map((x) => [x.key, x]))
    expect(by.refundedThisWeek.value).toBe(sar(7620))
    expect(by.refundedThisWeek.caption.values.n).toBe(13)
    expect(by.waiting.value).toBe(2)
  })

  it('filters: id, patient name, level, period; count line total', () => {
    const s = getState()
    const rows = T.refundRows(s)
    expect(T.filterRefunds(s, rows, { q: 'rf-0915' }).map((r) => r.id)).toEqual(['RF-0915'])
    expect(T.filterRefunds(s, rows, { q: 'نورة العتيبي' }).map((r) => r.id).sort()).toEqual(['RF-0912', 'RF-0915'])
    expect(T.filterRefunds(s, rows, { level: 'financeManager' }).map((r) => r.id)).toEqual(['RF-0914'])
    expect(T.filterRefunds(s, rows, { level: 'auto' }).map((r) => r.id)).toEqual(['RF-0908'])
    expect(T.filterRefunds(s, rows, { period: 'all' })).toHaveLength(rows.length)
    expect(T.refundsTotal(s)).toBe(38)
    expect(T.refundLevelKey({ level: 2 })).toBe('finance')
  })
})

describe('export', () => {
  it('file names: finance-1448-07-08.xlsx (drawn) and one per tab', () => {
    const h = toHijri('2026-12-17')
    expect(T.exportFileName('weekly', h)).toBe('finance-1448-07-08.xlsx')
    expect(T.exportFileName('refunds', h)).toBe('finance-refunds-1448-07-08.xlsx')
  })

  it('rows carry no patient details', () => {
    const s = getState()
    const weekly = T.exportRows(s, 'weekly', T.weeklyLines(s))
    expect(weekly[0]).toMatchObject({ providerId: 'PR-0009', payments: 214600, deductions: 32648.75, net: 181951.25, status: 'ready' })
    const refunds = T.exportRows(s, 'refunds', T.refundRows(s))
    for (const r of refunds) expect(Object.keys(r).sort()).toEqual(['amount', 'chargedTo', 'id', 'level', 'reason', 'status'])
    const text = JSON.stringify(refunds)
    expect(text).not.toMatch(/U-\d+|نورة|Noura/)
    const history = T.exportRows(s, 'history', T.historyRows(s))
    expect(history[0]).toMatchObject({ id: 'ST-1448-27', net: 1296415.8, status: 'transferred' })
    expect(T.exportRows(s, 'rules').find((r) => r.rule === 'pointValue').value).toBe(0.05)
  })

  it('export writes an audit entry; any role without report.export gets nothing', () => {
    const entry = T.logFinanceExport({ file: 'finance-1448-07-08.xlsx', tab: 'weekly', rows: 26 })
    expect(entry).toMatchObject({ area: 'settlements', action: 'finance.export', file: 'finance-1448-07-08.xlsx', rows: 26 })
    expect(getState().log.some((e) => e.type === 'financeExport')).toBe(true)
    asRole('auditor')
    expect(T.logFinanceExport({ file: 'f.xlsx', tab: 'refunds', rows: 1 })).toMatchObject({ area: 'refunds' })
    asRole('support')
    expect(T.logFinanceExport({ file: 'f.xlsx', tab: 'weekly', rows: 1 })).toBeNull()
  })
})

describe('Message provider (10.6)', () => {
  it('validation: a message and never portal-only', () => {
    expect(T.providerMessageError({ body: '', channels: ['portal', 'email'] })).toBe('body')
    expect(T.providerMessageError({ body: 'هلا', channels: ['portal'] })).toBe('channels')
    expect(T.providerMessageError({ body: 'هلا', channels: [] })).toBe('channels')
    expect(T.providerMessageError({ body: 'هلا', channels: ['portal', 'email'] })).toBeNull()
    expect(T.providerMessageError({ body: 'هلا', channels: ['email'] })).toBe('channels') // never one channel alone
    expect(T.providerMessageError({ body: 'هلا', channels: ['sms'] })).toBe('channels')
    expect(T.providerMessageError({ body: 'هلا', channels: ['email', 'sms'] })).toBeNull()
    expect(T.providerMessageError({ body: 'هلا', channels: ['portal', 'whatsapp'] })).toBe('channels') // not a provider channel
    expect(T.DEFAULT_PROVIDER_CHANNELS).toEqual(['portal', 'email'])
  })

  it('sends through the store for super / finance / finance manager only', () => {
    const args = { settlementId: 'ST-1448-28', providerId: 'PR-0128', body: 'هلا', channels: ['portal', 'email'] }
    expect(T.messageSettlementProvider(args)).toMatchObject({ channels: ['portal', 'email'] })
    expect(getState().log.some((e) => e.type === 'settlementProviderMessage' && e.providerId === 'PR-0128')).toBe(true)
    expect(getState().data.settlements.find((x) => x.id === 'ST-1448-28').exceptions[0].messagedAt).toBeTruthy()
    asRole('finance')
    expect(T.messageSettlementProvider(args)).not.toBeNull()
    asRole('financeManager')
    expect(T.messageSettlementProvider(args)).not.toBeNull()
    asRole('auditor')
    expect(T.messageSettlementProvider(args)).toBeNull()
    asRole('support')
    expect(T.messageSettlementProvider(args)).toBeNull()
  })

  it('refuses a provider with no line, or a portal-only send', () => {
    expect(T.messageSettlementProvider({ settlementId: 'ST-1448-28', providerId: 'PR-9999', body: 'x', channels: ['portal', 'email'] })).toBeNull()
    expect(T.messageSettlementProvider({ settlementId: 'ST-1448-28', providerId: 'PR-0128', body: 'x', channels: ['portal'] })).toBeNull()
    expect(T.messageSettlementProvider({ settlementId: 'ST-1448-28', providerId: 'PR-0128', body: 'x', channels: ['email'] })).toBeNull()
  })
})
