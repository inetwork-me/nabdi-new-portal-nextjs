// Refund ladder (brief §6c): 1 automatic (provider rejected / no-show) · 2 support ≤ 500 SAR · 3 finance ≤ 2,000 SAR ·
// 4 finance manager above that or exceptions.
export const REFUND_LEVELS = ['auto', 'support', 'finance', 'financeManager']
export const SUPPORT_CEILING = 50000
export const FINANCE_CEILING = 200000

/** Ladder level (0-based) for an amount in halalas. */
export function refundLevel(halalas, { automatic = false, exception = false } = {}) {
  if (automatic) return 0
  if (exception) return 3
  if (halalas <= SUPPORT_CEILING) return 1
  if (halalas <= FINANCE_CEILING) return 2
  return 3
}

/** Roles that may approve a refund of this amount (super admin always). */
export function refundApprovers(halalas, opts) {
  const level = refundLevel(halalas, opts)
  return level === 0 ? [] : ['super', ...REFUND_LEVELS.slice(level)]
}
