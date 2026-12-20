'use client'

// Dispute deadline lapse (WAVE6 review S9). The reads are pure: supply.js openDisputes() already leaves a lapsed dispute
// out (Overview «يحتاج انتباهك», the week card, the side nav badge, facility status), so nothing shows a lapsed hold as
// open. The write — closing it as a refund to the facility with its supply charge — runs once after hydration in an
// effect (never during render), from the Supply shell and the dispute page. A no-op under the fixed demo clock.
import * as React from 'react'
import { getState } from '@/lib/store/store'
import { useHydrated } from '@/lib/store/use-store'
import { hasLapsed, settleLapsedDisputes } from '@/lib/domain/supply-disputes'

export function useSettleLapsed() {
  const hydrated = useHydrated()
  React.useEffect(() => {
    if (hydrated && hasLapsed(getState())) settleLapsedDisputes({})
  }, [hydrated])
}
