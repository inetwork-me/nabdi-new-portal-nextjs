'use client'

// Shipment list cells (C 1017:55 / 1017:1172): «صيدلية دار الدواء ← ريما الشهري» over «‏SH-90377 · OR-55844» (or
// «‏SH-90377 · أرامكس · جدة» on Late), zone «جدة · اليوم الثاني», due «أمس 8:00 م».
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useStore } from '@/lib/store/use-store'
import { TwoLine } from '@/components/nabdi/data-table'
import { Ltr, useShipText } from '../shared'

/** The route name «صيدلية دار الدواء ← ريما الشهري» / "Dar Al-Dawa Pharmacy → Reema Al-Shehri". */
export function useRouteName() {
  const t = useTranslations('shipping.list')
  const x = useShipText()
  const users = useStore((s) => s.data.users)
  return React.useCallback(
    (s) => {
      const u = (users ?? []).find((v) => v.id === s.userId)
      return t('route', { from: x.pick(s.from), to: x.pick(u?.name) })
    },
    [t, x, users],
  )
}

/** meta: 'order' («‏SH-90377 · OR-55844») | 'late' («‏SH-90377 · أرامكس · جدة»). */
export function ShipmentCell({ s, meta = 'order' }) {
  const x = useShipText()
  const name = useRouteName()
  const rest = meta === 'late' ? `${x.carrier(s.carrier)} · ${x.city(s.city)}` : s.orderRef
  return (
    <TwoLine
      value={name(s)}
      caption={
        <>
          <Ltr>{s.id}</Ltr>
          {' · '}
          {meta === 'late' ? rest : <Ltr>{rest}</Ltr>}
        </>
      }
    />
  )
}

export function useZoneLine() {
  const t = useTranslations('shipping')
  const x = useShipText()
  return React.useCallback((s) => t('zoneLine', { zone: x.city(s.city), speed: x.speed(s.speed) }), [t, x])
}
