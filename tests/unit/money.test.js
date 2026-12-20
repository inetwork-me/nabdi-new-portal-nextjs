// Brief §6c money rules: halalas, VAT 15%, round half up per line. The worked examples tie to the Figma numbers.
// Wave 1 adds src/lib/domain/settlement.js (+ refund ladder, commission, points) and moves these onto it.
import { describe, expect, it } from 'vitest'
import { sar, vat, withVat, formatMoney } from '@/lib/money'

describe('VAT rounds half up per line', () => {
  it('payment fees VAT 41,059.50 × 15% = 6,158.925 → 6,158.93', () => {
    expect(vat(sar(41059.5))).toBe(sar(6158.93))
  })
  it('symmetric for negatives', () => {
    expect(vat(-sar(41059.5))).toBe(-sar(6158.93))
    expect(vat(0)).toBe(0)
  })
})

describe('ST-1448-28 (brief §6c)', () => {
  const payments = sar(1642380)
  const commission = sar(151860)
  const fees = sar(41059.5)
  const refunds = sar(9420)
  it('commission + VAT = 174,639.00', () => expect(withVat(commission)).toBe(sar(174639)))
  it('fees + VAT = 47,218.43', () => expect(withVat(fees)).toBe(sar(47218.43)))
  it('net 1,411,102.57', () => {
    expect(payments - withVat(commission) - withVat(fees) - refunds).toBe(sar(1411102.57))
  })
  it('transfer 1,378,462.57 after Tawazun 32,880.00 held and Dar Al-Dawa −240.00 carried', () => {
    const net = payments - withVat(commission) - withVat(fees) - refunds
    expect(net - sar(32880) + sar(240)).toBe(sar(1378462.57))
  })
})

describe('Taiba statement, ST-1448-28 (brief §6c)', () => {
  it('214,600 − 10% − VAT − fees − VAT − RF-0912 = 181,951.25', () => {
    const gross = sar(214600)
    const commission = Math.round(gross * 0.1)
    const fees = sar(5365)
    expect(commission).toBe(sar(21460))
    expect(vat(commission)).toBe(sar(3219))
    expect(vat(fees)).toBe(sar(804.75))
    expect(gross - withVat(commission) - withVat(fees) - sar(1800)).toBe(sar(181951.25))
  })
})

describe('formatMoney', () => {
  it('Arabic reads number then ر.س; English SAR first', () => {
    expect(formatMoney(sar(8900), 'ar', { decimals: false })).toBe('8,900 ر.س')
    expect(formatMoney(sar(1411102.57), 'en')).toBe('SAR 1,411,102.57')
  })
})
