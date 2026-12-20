// Screenshots of the static build (served by `npm run serve:pages`) in AR + EN at 1440 and 768.
// Usage: node scripts/screens.mjs <route> [route…]   e.g. node scripts/screens.mjs /ds/ /cases/
// Options: --full (full page), --anchor=<id> (scroll to an element id and shoot that element).
// Output: screenshots/<route>-<locale>-<width>.png
import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

const BASE = `http://localhost:${process.env.PORT ?? 3601}${process.env.NEXT_PUBLIC_BASE_PATH ?? '/nabdi-new-portal-nextjs'}`
const args = process.argv.slice(2)
const routes = args.filter((a) => !a.startsWith('--'))
const full = args.includes('--full')
const anchors = args.filter((a) => a.startsWith('--anchor=')).map((a) => a.slice(9))
mkdirSync('screenshots', { recursive: true })

const browser = await chromium.launch()
for (const width of [1440, 768]) {
  const page = await browser.newPage({ viewport: { width, height: width === 1440 ? 900 : 1024 }, reducedMotion: 'reduce' })
  for (const locale of ['ar', 'en']) {
    for (const route of routes) {
      await page.goto(`${BASE}/${locale}${route}`, { waitUntil: 'networkidle' })
      await page.waitForTimeout(400) // charts settle (no animation under reduced motion)
      const slug = route.replace(/^\/|\/$/g, '').replace(/[/?=&]/g, '_') || 'home'
      if (anchors.length) {
        for (const id of anchors) {
          // Clip by bounding box (element screenshots wait for "stable", which live charts / tooltips never are).
          const box = await page.locator(`#${id}`).first().evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height } })
          await page.screenshot({ path: `screenshots/${slug}-${id}-${locale}-${width}.png`, fullPage: true, clip: box, animations: 'disabled' })
        }
      } else {
        await page.screenshot({ path: `screenshots/${slug}-${locale}-${width}.png`, fullPage: full })
      }
    }
  }
  await page.close()
}
await browser.close()
console.log('screenshots/ written')
