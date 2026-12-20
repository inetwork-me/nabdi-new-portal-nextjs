'use client'

// SLA badge (WAVE0_MAP §12, tickets list C/B 1003:4640; ticket header «وقت الرد» B 1007:3656 / 1007:4890).
// A plain DS Badge (Soft), not a custom pill:
//   over (minutesLeft < 0)          → Destructive «تأخرت 40 دقيقة» / "40 min over"
//   at risk (≤ warnBelowMin, 6 h)   → Warning     «باقي 5 ساعات» / "5 h left"
//   on time                         → Secondary   «باقي 9 ساعات» · «باقي يوم» / "9 h left" · "1 day left"
// The 6 h threshold is the tickets list stat «قربت تتأخر · باقي أقل من 6 ساعات». Units: under 60 min → minutes,
// under 24 h → whole hours (rounded down), else whole days. Digits stay Latin; Arabic counted nouns via ICU plural.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Badge } from '@/components/ui/badge'

export const SLA_WARN_BELOW_MIN = 6 * 60

/** minutesLeft → { tone: 'over'|'warning'|'ok', unit: 'minutes'|'hours'|'days', n }. */
export function slaStatus(minutesLeft, { warnBelowMin = SLA_WARN_BELOW_MIN } = {}) {
  const over = minutesLeft < 0
  const m = Math.abs(Math.round(minutesLeft))
  const unit = m < 60 ? 'minutes' : m < 24 * 60 ? 'hours' : 'days'
  // Rounding rule: whole units, always floored (never promise more time than is left), minimum 1 minute.
  const n = unit === 'minutes' ? Math.max(1, m) : unit === 'hours' ? Math.floor(m / 60) : Math.floor(m / (24 * 60))
  const tone = over ? 'over' : minutesLeft <= warnBelowMin ? 'warning' : 'ok'
  return { tone, unit, n }
}

const VARIANT = { over: 'destructive', warning: 'warning', ok: 'secondary' }

/** The badge text alone («باقي 5 ساعات»), for info rows and the ticket trail. */
export function useSlaText() {
  const t = useTranslations('portal.ops.sla')
  return React.useCallback(
    (minutesLeft, opts) => {
      const s = slaStatus(minutesLeft, opts)
      return t(`${s.tone === 'over' ? 'over' : 'left'}.${s.unit}`, { n: s.n, count: String(s.n) })
    },
    [t],
  )
}

/** <SlaBadge minutesLeft={-40} /> → Destructive «تأخرت 40 دقيقة». warnBelowMin (default 360) moves the amber line. */
export function SlaBadge({ minutesLeft, warnBelowMin = SLA_WARN_BELOW_MIN, className }) {
  const text = useSlaText()
  const s = slaStatus(minutesLeft, { warnBelowMin })
  return (
    <Badge data-slot="sla-badge" data-tone={s.tone} variant={VARIANT[s.tone]} tone="soft" className={className}>
      {text(minutesLeft, { warnBelowMin })}
    </Badge>
  )
}
