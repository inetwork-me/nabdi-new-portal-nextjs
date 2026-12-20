// Post-process ./out after `next build` (static export) so GitHub Pages serves it like a Next server would.
//  · Next writes client-navigation payloads as nested folders (__next.$d$locale/…/__PAGE__.txt) but the browser asks
//    for the dot-joined name (__next.$d$locale.….__PAGE__.txt). A server maps that; static hosting can't. Write a flat
//    copy next to each nested file so in-app navigation stays a soft one (ported from provider-portal-web bed17b4).
//  · .nojekyll keeps GitHub Pages from hiding the _next folder.
import { copyFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

let flat = 0
function flatten(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (!e.isDirectory()) continue
    const p = join(dir, e.name)
    if (e.name.startsWith('__next.')) {
      const inner = (d, prefix) => {
        for (const x of readdirSync(d, { withFileTypes: true })) {
          const q = join(d, x.name)
          if (x.isDirectory()) inner(q, `${prefix}.${x.name}`)
          else {
            copyFileSync(q, join(dir, `${prefix}.${x.name}`))
            flat++
          }
        }
      }
      inner(p, e.name)
    } else flatten(p)
  }
}
flatten('out')
writeFileSync('out/.nojekyll', '')
console.log(`postbuild: flattened ${flat} navigation payloads, wrote .nojekyll`)
