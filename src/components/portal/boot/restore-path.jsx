'use client'

// Puts the real URL back after the 404 id fallback opened a `_` placeholder page (src/lib/id-fallback.js).
// Next keeps usePathname in step with history.replaceState once its router has mounted; our effect runs before the
// router's own (child effects first), so the restore waits a tick. The page then reads the real ids from the pathname.
import * as React from 'react'
import { RESTORE_KEY, PLACEHOLDER } from '@/lib/id-fallback'

export function RestorePath() {
  React.useEffect(() => {
    const saved = sessionStorage.getItem(RESTORE_KEY)
    if (!saved) return
    sessionStorage.removeItem(RESTORE_KEY)
    if (!window.location.pathname.split('/').includes(PLACEHOLDER)) return
    const id = setTimeout(() => window.history.replaceState(null, '', saved) /* null: Next syncs only non-internal state */, 0)
    return () => clearTimeout(id)
  }, [])
  return null
}
