'use client'

import * as React from 'react'
import { withBase } from '@/lib/demo'

/** / → /ar/ (default locale). The noscript link covers a browser without JS. */
export function RootRedirect() {
  React.useEffect(() => {
    window.location.replace(withBase('/ar/') + window.location.search)
  }, [])
  return (
    <noscript>
      <a href={withBase('/ar/')}>لوحة إدارة نبضي</a>
    </noscript>
  )
}
