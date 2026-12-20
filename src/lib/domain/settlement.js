// Money rules (brief §6c). All amounts in halalas; every percentage line rounds half up on its own.
import { vat, withVat } from '@/lib/money'

/** Commission rates (fractions). Charity commission is set per charity (off by default). */
export const COMMISSION_RATES = { centre: 0.1, pharmacy: 0.05, firstBooking: 0.15, addOn: 0.05, supply: 0.04 }
/** Payment fees 2.5% (+ VAT on the fee). */
export const PAYMENT_FEE_RATE = 0.025
/** Referral window, months. */
export const REFERRAL_MONTHS = 6

/** rate × amount, half up, in halalas (basis points keep it integer-exact). */
export function percentOf(halalas, rate) {
  const bp = Math.round(rate * 10000)
  return Math.sign(halalas) * Math.round((Math.abs(halalas) * bp) / 10000) || 0
}

/**
 * One provider's weekly statement. gross = payments taken for the provider; rate = its commission;
 * fees default to 2.5% of gross unless given (Figma states the fee line); refunds = refunds charged to the provider.
 * → { gross, commission, commissionVat, fees, feesVat, refunds, net }
 */
export function providerStatement({ gross, rate = COMMISSION_RATES.centre, fees, refunds = 0 }) {
  const commission = percentOf(gross, rate)
  const fee = fees ?? percentOf(gross, PAYMENT_FEE_RATE)
  const commissionVat = vat(commission)
  const feesVat = vat(fee)
  return { gross, commission, commissionVat, fees: fee, feesVat, refunds, net: gross - commission - commissionVat - fee - feesVat - refunds }
}

/**
 * A weekly run's totals (ST-1448-28 shape). payments / commission / fees / refunds are the week's sums;
 * held = amounts held back (e.g. an IBAN under review); carried = negative balances carried to next week (positive number).
 * → { payments, commission, commissionVat, fees, feesVat, refunds, net, held, carried, transfer }
 */
export function settlementTotals({ payments, commission, fees, refunds = 0, held = 0, carried = 0 }) {
  const net = payments - withVat(commission) - withVat(fees) - refunds
  return {
    payments,
    commission,
    commissionVat: vat(commission),
    fees,
    feesVat: vat(fees),
    refunds,
    net,
    held,
    carried,
    transfer: net - held + carried,
  }
}

/** Week Sun–Sat, closes Sat 11:59 pm, transfer Sunday (ISO dates). */
export function settlementWeek(iso) {
  const d = new Date(`${iso}T12:00:00Z`)
  const start = new Date(d)
  start.setUTCDate(d.getUTCDate() - d.getUTCDay())
  const end = new Date(start)
  end.setUTCDate(start.getUTCDate() + 6)
  const transfer = new Date(start)
  transfer.setUTCDate(start.getUTCDate() + 7)
  const f = (x) => x.toISOString().slice(0, 10)
  return { start: f(start), end: f(end), transfer: f(transfer) }
}
