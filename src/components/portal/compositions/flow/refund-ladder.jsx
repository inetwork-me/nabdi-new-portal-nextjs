'use client'

// Refund ladder (WAVE0_MAP §11; B 1008:4583 AR / 1014:16436 EN; support view 1008:5045 / 1014:17166).
// Card «سلّم الموافقات» / "Approval ladder": 4-step indicator تلقائي · الدعم · المالية · المدير المالي (current = the
// level the refund sits at) + 4 info rows («المستوى 3 · المالية» → «لين 2,000 ر.س · هنا الحين»). No row highlight is
// drawn: the current level shows only through the stepper and the row's own copy.
// Ladder (brief §6c): 1 automatic · 2 Support ≤ 500 SAR · 3 Finance ≤ 2,000 SAR · 4 Finance manager above that.
// The support view (both actions disabled + tooltip + Info alert) is composed on the page with ActionGroup + Alert.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { InfoRows } from './info-rows'
import { StepsCard } from './request-stepper'

export const REFUND_LEVELS = ['auto', 'support', 'finance', 'financeManager']

/** Ladder level (0-based) for an amount in halalas: ≤ 500 SAR support, ≤ 2,000 SAR finance, above that finance manager. */
export function refundLevel(halalas, { automatic = false } = {}) {
  if (automatic) return 0
  if (halalas <= 50000) return 1
  if (halalas <= 200000) return 2
  return 3
}

/**
 * RefundLadderCard. level: 0-based current level (or a key of REFUND_LEVELS). rows: [{ key, label, value }] — the four
 * level rows (data copy from Figma). title: defaults to «سلّم الموافقات».
 */
export function RefundLadderCard({ level = 2, rows = [], title, compactLabels = false, ...props }) {
  const t = useTranslations('portal.flow.refund')
  const current = typeof level === 'number' ? level : Math.max(0, REFUND_LEVELS.indexOf(level))
  const steps = REFUND_LEVELS.map((key) => ({ key, label: t(`steps.${key}`) }))
  return (
    <StepsCard data-slot="refund-ladder" title={title ?? t('title')} steps={steps} current={current} compactLabels={compactLabels} {...props}>
      <InfoRows rows={rows} />
    </StepsCard>
  )
}
