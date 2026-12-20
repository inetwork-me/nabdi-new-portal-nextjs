'use client'

// Supplier score display (WAVE6_MAP §4, §12.5): the weighted score (30/25/20/15/10, one decimal half up) as the DS
// Rating Stars (amber, never gold) with the value, or as plain text «4.8». Takes a supplier (scores) or a number.
import { useTranslations } from 'next-intl'
import { supplierScore } from '@/lib/domain/supply'
import { RatingStars } from '@/components/nabdi/rating-stars'
import { scoreText } from './text'

const valueOf = (s) => (typeof s === 'number' ? s : supplierScore(s))

/** Stars + value. size 12 (lists) · 16 (cards) · 20 (summary). Renders «—» without scores (a new supplier). */
export function ScoreStars({ supplier, value, size = 16, showValue = true, className }) {
  const t = useTranslations('supply.score')
  const v = value ?? valueOf(supplier)
  if (v == null) return <span className={className}>—</span>
  return <RatingStars value={v} size={size} showValue={showValue} label={t('aria', { value: scoreText(v) })} className={className} />
}

/** «4.8» as text (LTR inside Arabic). */
export function ScoreValue({ supplier, value, className }) {
  const v = value ?? valueOf(supplier)
  return (
    <bdi dir="ltr" className={className}>
      {scoreText(v)}
    </bdi>
  )
}
