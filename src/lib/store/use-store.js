'use client'

// useStore(selector?, isEqual?): the store document (or a slice of it) for client components. During hydration React
// uses the seed (getServerState), then switches to the browser's document.
// The selection is cached per document: a selector that builds a new object/array (counts, filtered lists) is only
// re-run when the document changes, and isEqual (e.g. shallowEqual) keeps the previous result when it matches, so
// useSyncExternalStore never sees a fresh value for the same snapshot.
import * as React from 'react'
import { useSyncExternalStore } from 'react'
import { getServerState, getState, subscribe } from './store'

const identity = (s) => s

export function shallowEqual(a, b) {
  if (Object.is(a, b)) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  const ka = Object.keys(a)
  return ka.length === Object.keys(b).length && ka.every((k) => Object.is(a[k], b[k]))
}

export function useStore(selector = identity, isEqual = Object.is) {
  const cache = React.useRef({ doc: undefined, value: undefined, selector: undefined })
  const select = (doc) => {
    const c = cache.current
    if (c.doc === doc && c.selector === selector) return c.value
    const next = selector(doc)
    const value = c.doc !== undefined && isEqual(c.value, next) ? c.value : next
    cache.current = { doc, value, selector }
    return value
  }
  return useSyncExternalStore(subscribe, () => select(getState()), () => select(getServerState()))
}

/** True once the browser document is in use (after hydration). Use it to avoid flashing seed-only values. */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}
