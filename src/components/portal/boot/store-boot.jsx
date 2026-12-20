'use client'

// URL switches read once on load (brief §8 Wave 1, §6h): `?reset=1` reseeds the demo, `?as=<role>` (dev) views the
// portal as another role (`?as=` empty or `?as=me` clears it). Both are stripped from the URL afterwards.
import * as React from 'react'
import { reset, setAsRole } from '@/lib/store/actions'
import { roleOverride } from '@/lib/domain/roles'

export function StoreBoot() {
  React.useEffect(() => {
    const url = new URL(window.location.href)
    const p = url.searchParams
    let changed = false
    if (p.get('reset') === '1') {
      reset()
      p.delete('reset')
      changed = true
    }
    if (p.has('as')) {
      const as = p.get('as')
      // Unknown values clear the override (roles.js roleOverride).
      setAsRole(roleOverride(as) ? as : null)
      p.delete('as')
      changed = true
    }
    if (changed) window.history.replaceState(null, '', url.pathname + (p.size ? `?${p}` : '') + url.hash)
  }, [])
  return null
}
