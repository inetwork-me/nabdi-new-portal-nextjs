// A toast that must survive the next page load. A case made in the browser has no prebuilt page, so opening it goes
// through the 404 id fallback, which reloads the app; a plain toast would be lost. queueToast keeps it in
// sessionStorage; the shell shows it once the next page is up (ShellRoot → useFlushToasts).
import * as React from 'react'
import { usePathname } from 'next/navigation'
import { notify } from '@/components/nabdi/notify'

const KEY = 'nabdi-admin:toasts'

export function queueToast(kind, title, opts) {
  try {
    const list = JSON.parse(sessionStorage.getItem(KEY) ?? '[]')
    sessionStorage.setItem(KEY, JSON.stringify([...list, { kind, title, opts }]))
  } catch {
    notify[kind]?.(title, opts)
  }
}

export function useFlushToasts(ready) {
  const pathname = usePathname()
  React.useEffect(() => {
    if (!ready) return
    let list = []
    try {
      list = JSON.parse(sessionStorage.getItem(KEY) ?? '[]')
      sessionStorage.removeItem(KEY)
    } catch {
      return
    }
    for (const { kind, title, opts } of list) notify[kind]?.(title, opts)
  }, [ready, pathname])
}
