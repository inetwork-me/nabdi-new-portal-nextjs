'use client'

// One memoised store document for the Supply section reads (the slices they use), so the pure read model
// (lib/domain/supply*.js) gets `{ data }` without re-running on unrelated store changes.
import * as React from 'react'
import { useStore } from '@/lib/store/use-store'

const sel = {
  suppliers: (s) => s.data.suppliers,
  facilities: (s) => s.data.facilities,
  supplyOrders: (s) => s.data.supplyOrders,
  disputes: (s) => s.data.disputes,
  catalogue: (s) => s.data.catalogue,
  supplySettlements: (s) => s.data.supplySettlements,
  supplyCharges: (s) => s.data.supplyCharges,
  supplyNoof: (s) => s.data.supplyNoof,
  rules: (s) => s.data.rules,
}

export function useSupplyState() {
  const suppliers = useStore(sel.suppliers)
  const facilities = useStore(sel.facilities)
  const supplyOrders = useStore(sel.supplyOrders)
  const disputes = useStore(sel.disputes)
  const catalogue = useStore(sel.catalogue)
  const supplySettlements = useStore(sel.supplySettlements)
  const supplyCharges = useStore(sel.supplyCharges)
  const supplyNoof = useStore(sel.supplyNoof)
  const rules = useStore(sel.rules)
  return React.useMemo(
    () => ({ data: { suppliers, facilities, supplyOrders, disputes, catalogue, supplySettlements, supplyCharges, supplyNoof, rules } }),
    [suppliers, facilities, supplyOrders, disputes, catalogue, supplySettlements, supplyCharges, supplyNoof, rules],
  )
}
