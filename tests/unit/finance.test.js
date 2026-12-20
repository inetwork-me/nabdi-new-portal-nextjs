import { describe, it, expect } from 'vitest'
import { seedState } from '@/lib/store/store'
import { sar } from '@/lib/money'
import { weekTotals, journal, statementOf, settlementById, offNabdiReports } from '@/lib/domain/finance'

describe('finance read model (WAVE5_MAP §12)', () => {
  const s = seedState()
  const st = settlementById(s, 'ST-1448-28')
  it('ST-1448-28 live totals tie to Figma', () => {
    const t = weekTotals(s, st)
    expect(t).toMatchObject({ payments: sar(1642380), commission: sar(151860), commissionVat: sar(22779), fees: sar(41059.5), feesVat: sar(6158.93), refunds: sar(9420), refundsCount: 14, net: sar(1411102.57), held: sar(32880), carried: sar(240), transfer: sar(1378462.57), providers: 26, paidProviders: 24 })
  })
  it('the Wafeq entry balances', () => {
    const j = journal(weekTotals(s, st))
    expect(j).toHaveLength(6)
    expect(j.reduce((x, l) => x + l.debit, 0)).toBe(j.reduce((x, l) => x + l.credit, 0))
  })
  it('a declined RF-0912 gives Taiba 1,800 back', () => {
    const r = s.data.refunds.find((x) => x.id === 'RF-0912')
    r.status = 'declined'
    r.settlementRelease = { settlementId: 'ST-1448-28', providerId: 'PR-0009', amount: r.amount }
    expect(statementOf(s, 'ST-1448-28', 'PR-0009').line.net).toBe(sar(183751.25))
    expect(weekTotals(s, st)).toMatchObject({ net: sar(1412902.57), transfer: sar(1380262.57), refunds: sar(7620) })
  })
  it('three new off-Nabdi reports', () => {
    expect(offNabdiReports(s).filter((f) => f.finance === 'new').map((f) => f.userId)).toEqual(['U-21352', 'U-21118', 'U-18742'])
  })
})
