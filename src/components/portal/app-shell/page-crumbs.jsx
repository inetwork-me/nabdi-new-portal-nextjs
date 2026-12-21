'use client'

// Page → header breadcrumb bridge (compact page top: the last crumb is the page title, WAVE1_MAP §2).
// The (app) layout renders the header once; each page declares its crumbs with <PageCrumbs items={...} />.
// items = the FULL trail incl. Home: [{ label: 'الرئيسية', href: '/' }, { label: 'الحجوزات', href: '/bookings' }, { label: 'الطلبات الجديدة' }].
// A page that renders no <PageCrumbs> gets the header's route fallback (Home › module from nav-config).
import * as React from 'react'

const CrumbsContext = React.createContext({ crumbs: null, setCrumbs: () => {}, countsHidden: false, setCountsHidden: () => {}, navHref: null, setNavHref: () => {} })

export function CrumbsProvider({ children }) {
  const [crumbs, setCrumbs] = React.useState(null)
  const [countsHidden, setCountsHidden] = React.useState(false)
  const [navHref, setNavHref] = React.useState(null)
  const value = React.useMemo(() => ({ crumbs, setCrumbs, countsHidden, setCountsHidden, navHref, setNavHref }), [crumbs, countsHidden, navHref])
  return <CrumbsContext.Provider value={value}>{children}</CrumbsContext.Provider>
}

/**
 * 768 trail of Supply, file C (Banners, Notifications, Shipping, Noof) and Settings (WAVE10 §3.3d): below 1024 only the
 * last `keep` crumbs show, without «الرئيسية» («نبضي للتوريد › المزوّدون», «المزوّدون › مؤسسة سنا»). `tab` = the list's
 * current tab, shown as the last crumb below 1024 only («نوف › المحوّلة»); `href` = the module's own route, so the module
 * crumb links there when the tab follows it. Files A/B pages pass their full trail as is.
 */
export function compactTrail(items, { keep = 2, tab, href } = {}) {
  // The tab crumb counts in the narrow trail, so the keep logic runs after it is appended: a 2-item list trail
  // (Home, module) + tab drops Home below 1024 («نوف › المحوّلة», C 1022:2671; WAVE10_REVIEW M2).
  const last = items.length - 1
  const full = tab ? [...items.map((c, i) => (i === last && href ? { ...c, href } : c)), { label: tab, narrow: true }] : items
  return full.map((c, i) => (i < full.length - keep ? { ...c, wide: true } : c))
}

/** The crumbs the current page declared (null = use the route fallback). */
export function usePageCrumbs() {
  return React.useContext(CrumbsContext).crumbs
}

/** Declare this page's crumbs. Renders nothing; clears them when the page unmounts. */
export function PageCrumbs({ items }) {
  const { setCrumbs } = React.useContext(CrumbsContext)
  const key = JSON.stringify(items ?? null)
  React.useEffect(() => {
    // Each declaration is its own array; on unmount clear only if the header still shows OURS, so a loading
    // fallback unmounting after the page has set its crumbs cannot wipe them.
    const mine = JSON.parse(key)
    setCrumbs(mine)
    return () => setCrumbs((current) => (current === mine ? null : current))
  }, [key, setCrumbs])
  return null
}

/** True while a page asks the shell to hide the sidebar / rail counters (Dashboard Empty: a new account, A 59:6342). */
export function useNavCountsHidden() {
  return React.useContext(CrumbsContext).countsHidden
}

/**
 * Hide the sidebar / rail counters while this is mounted. Renders nothing.
 * only = nav keys to hide (e.g. ['offers'] — Pending offers Empty, B 2017:4253); omit = every counter.
 */
export function HideNavCounts({ only }) {
  const { setCountsHidden } = React.useContext(CrumbsContext)
  const key = only ? only.join(',') : ''
  React.useEffect(() => {
    setCountsHidden(key ? key.split(',') : true)
    return () => setCountsHidden(false)
  }, [setCountsHidden, key])
  return null
}

/** The sidebar item the shell marks active (null = by pathname). */
export function useNavHref() {
  return React.useContext(CrumbsContext).navHref
}

/** Mark another sidebar item active while this is mounted (case Offers tab opened → «عروض بانتظار القرار», B 2015:2106). */
export function NavActive({ href }) {
  const { setNavHref } = React.useContext(CrumbsContext)
  React.useEffect(() => {
    setNavHref(href)
    return () => setNavHref(null)
  }, [setNavHref, href])
  return null
}
