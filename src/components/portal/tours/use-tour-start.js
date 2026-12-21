'use client'

// useTourStart() → (tourKey) => void, or null when the tours runner isn't mounted (Dashboard first-visit Alert,
// Help «جولة سريعة», the tours card). A tour already running carries on where it is («كمّل»); any other starts from
// its first step. Tour keys: src/lib/domain/tour-flows.js (e.g. 'dashboard', 'ticket', 'settlement-prepare').
import * as React from 'react'
import { useTours } from './context'

export function useTourStart() {
  const tours = useTours()
  const start = React.useCallback(
    (id) => {
      if (!tours) return
      if (tours.active?.tour === id) tours.resume(id)
      else tours.start(id)
    },
    [tours],
  )
  return tours ? start : null
}
