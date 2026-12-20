// Brief §6c money rules: halalas, VAT 15%, round half up per line. The worked examples tie to the Figma numbers.
// Wave 1 adds src/lib/domain/settlement.js (+ refund ladder, commission, points) and moves these onto it.
import { describe, expect, it } from 'vitest'
import { sar, vat, withVat, formatMoney, compactAmount } from '@/lib/money'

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

describe('formatMoney negatives and compact amounts (Wave 5 S4, S5)', () => {
  it('English puts the sign after the currency: "SAR −240"; Arabic keeps «−240 ر.س» (LTR isolate)', () => {
    expect(formatMoney(sar(-240), 'en', { decimals: false })).toBe('SAR \u2212240')
    expect(formatMoney(sar(-240), 'ar', { decimals: false })).toBe('\u2066\u2212240\u2069 ر.س')
    expect(formatMoney(sar(240), 'en', { decimals: false, sign: 'always' })).toBe('SAR +240')
  })
  it('millions under 10 keep 2 decimals: 1.30M / «1.30 مليون»; 32.4M; 342K', () => {
    expect(compactAmount(sar(1296415.8), 'en')).toBe('1.30M')
    expect(compactAmount(sar(1296415.8), 'ar')).toBe('1.30 مليون')
    expect(compactAmount(sar(1411102.57), 'en')).toBe('1.41M')
    expect(compactAmount(sar(32400000), 'en')).toBe('32.4M')
    expect(compactAmount(sar(342180), 'en')).toBe('342K')
    expect(formatMoney(sar(1296415.8), 'en', { compact: true })).toBe('SAR 1.30M')
  })
})
