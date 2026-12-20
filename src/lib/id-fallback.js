// 404.html id fallback (brief §8 Wave 1). The static export only pre-renders the seeded ids; a record created in the
// browser (a new ticket, banner, zone, invite…) has no HTML file, so GitHub Pages (and `next dev`) serves 404.html.
// The 404 page's inline script matches the URL against DETAIL_ROUTES, saves the real URL in sessionStorage and opens
// the route's `_` placeholder page (pre-rendered for every detail route); <RestorePath> there puts the real URL back
// with history.replaceState, and the page reads its ids from the pathname.
export const RESTORE_KEY = 'nabdi-admin:restore'
export const PLACEHOLDER = '_'

/** [pattern source, placeholder path] — most specific first. Paths are after /<locale>. */
export const DETAIL_ROUTES = [
  ['^/providers/requests/[^/]+$', '/providers/requests/_'],
  ['^/providers/[^/]+$', '/providers/_'],
  ['^/users/[^/]+$', '/users/_'],
  ['^/charities/requests/[^/]+$', '/charities/requests/_'],
  ['^/charities/[^/]+$', '/charities/_'],
  ['^/bookings/orders/[^/]+$', '/bookings/orders/_'],
  ['^/bookings/tickets/[^/]+$', '/bookings/tickets/_'],
  ['^/bookings/refunds/[^/]+$', '/bookings/refunds/_'],
  ['^/bookings/[^/]+$', '/bookings/_'],
  ['^/finance/settlements/[^/]+/statements/[^/]+$', '/finance/settlements/_/statements/_'],
  ['^/finance/settlements/[^/]+$', '/finance/settlements/_'],
  ['^/supply/suppliers/requests/[^/]+$', '/supply/suppliers/requests/_'],
  ['^/supply/suppliers/[^/]+$', '/supply/suppliers/_'],
  ['^/supply/facilities/[^/]+$', '/supply/facilities/_'],
  ['^/supply/orders/[^/]+$', '/supply/orders/_'],
  ['^/supply/disputes/[^/]+$', '/supply/disputes/_'],
  ['^/banners/[^/]+/edit$', '/banners/_/edit'],
  ['^/notifications/templates/[^/]+$', '/notifications/templates/_'],
  ['^/notifications/messages/[^/]+$', '/notifications/messages/_'],
  ['^/notifications/campaigns/[^/]+$', '/notifications/campaigns/_'],
  ['^/shipping/[^/]+$', '/shipping/_'],
  ['^/noof/[^/]+$', '/noof/_'],
  ['^/settings/audit/[^/]+$', '/settings/audit/_'],
  ['^/settings/team/[^/]+$', '/settings/team/_'],
]

/** Where the 404 page sends a URL (null = a real 404). Pure, unit-tested; inlined into the 404 script. */
export function placeholderFor(pathname, base = '') {
  let path = pathname
  if (base && path.indexOf(base) === 0) path = path.slice(base.length)
  const m = path.match(/^\/(ar|en)(\/.*?)\/?$/)
  if (!m) return null
  const rest = m[2]
  for (const [src, target] of DETAIL_ROUTES) {
    if (new RegExp(src).test(rest)) {
      if (rest === target) return null // the placeholder itself: never loop
      return `${base}/${m[1]}${target}/`
    }
  }
  return null
}

/** The inline script for 404.html (ES5, no imports). */
export function fallbackScript(base = '') {
  return `(function(){try{var base=${JSON.stringify(base)};var R=${JSON.stringify(DETAIL_ROUTES)};var p=location.pathname;var path=p;if(base&&path.indexOf(base)===0)path=path.slice(base.length);var m=path.match(/^\\/(ar|en)(\\/.*?)\\/?$/);if(m){document.documentElement.lang=m[1];document.documentElement.dir=m[1]==='en'?'ltr':'rtl';for(var i=0;i<R.length;i++){if(new RegExp(R[i][0]).test(m[2])){if(m[2]!==R[i][1]){sessionStorage.setItem(${JSON.stringify(RESTORE_KEY)},p+location.search+location.hash);location.replace(base+'/'+m[1]+R[i][1]+'/');return}break}}}else if(/^\\/en(\\/|$)/.test(path)){document.documentElement.lang='en';document.documentElement.dir='ltr'}}catch(e){}})();`
}
