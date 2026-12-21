// Focus return for overlays whose trigger remounts (WAVE10_MAP §3.3b).
// Radix gives focus back to the element focused before an overlay opened. When that element is gone (a page action
// rebuilt as Link ⇄ Button, the compact ⋯ menu row, the header avatar re-rendered after «شوف البوابة كـ…») focus falls
// to <body>. Page actions remember the data-tour id that was pressed; the overlay claims it when it opens and, on
// close, focuses the first VISIBLE element with that id (or the fallback) only if focus really got lost.

import * as React from 'react'

let last = null // { ids: [string], at: number }

/** Remember the pressed control by its data-tour id(s), most specific first. */
export function rememberTrigger(...ids) {
  const list = ids.filter(Boolean)
  last = list.length ? { ids: list, at: Date.now() } : null
}

/** Take the remembered trigger if it was pressed just now (the overlay opens on the same press). */
export function claimTrigger(maxAge = 1500) {
  const l = last
  last = null
  return l && Date.now() - l.at <= maxAge ? l.ids : null
}

const visible = (el) => el instanceof HTMLElement && el.isConnected && el.getClientRects().length > 0

/** The first visible element for each selector in turn (data-tour ids are matched by attribute). */
export function firstVisible(targets, root = typeof document === 'undefined' ? null : document) {
  if (!root) return null
  for (const t of targets) {
    const selector = /^[\w-]+$/.test(t) ? `[data-tour="${t}"]` : t
    for (const el of root.querySelectorAll(selector)) if (visible(el)) return el
  }
  return null
}

const lost = () => {
  const a = document.activeElement
  return !a || a === document.body || !a.isConnected
}

/**
 * After an overlay closed: if focus is lost, move it to the first visible target. Checks once after Radix's own
 * return (next frame) and once more after a re-render settles (a role switch remounts the header).
 */
export function restoreFocus(targets) {
  if (!targets?.length || typeof window === 'undefined') return
  const tryFocus = () => {
    if (!lost()) return
    firstVisible(targets)?.focus({ preventScroll: true })
  }
  requestAnimationFrame(tryFocus)
  setTimeout(tryFocus, 200)
}

/**
 * Handlers for an overlay Content: wraps the caller's onOpenAutoFocus / onCloseAutoFocus. The trigger remembered by a
 * page action at open time is the one focus goes back to when the original trigger no longer exists.
 */
export function useFocusReturn({ onOpenAutoFocus, onCloseAutoFocus } = {}) {
  const claimed = React.useRef(null)
  return {
    onOpenAutoFocus: (e) => {
      claimed.current = claimTrigger()
      onOpenAutoFocus?.(e)
    },
    onCloseAutoFocus: (e) => {
      onCloseAutoFocus?.(e)
      const targets = claimed.current
      claimed.current = null
      if (!e.defaultPrevented && targets) restoreFocus(targets)
    },
  }
}
