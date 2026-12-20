// Add Iconsax icons to src/components/icons.jsx under their Figma names (Icon/<iconsax-name>).
// Usage: node scripts/add-icons.mjs heart-add receipt-discount profile-2user
// The kebab name maps to the iconsax-reactjs export (heart-add → HeartAdd, profile-2user → Profile2User); pass
// name=Export to force one. Fails loudly when iconsax-reactjs has no such export.
import { readFileSync, writeFileSync } from 'node:fs'
import * as iconsax from 'iconsax-reactjs'

const FILE = 'src/components/icons.jsx'
let src = readFileSync(FILE, 'utf8')
const pascal = (k) => k.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('')
const candidates = (k) => [pascal(k), pascal(k).replace(/(\d)([a-z])/g, (_, d, c) => d + c.toUpperCase())]

for (const arg of process.argv.slice(2)) {
  const [name, forced] = arg.split('=')
  if (new RegExp(`^  '${name}': `, 'm').test(src)) {
    console.log(`= ${name} (already there)`)
    continue
  }
  const exp = forced ?? candidates(name).find((c) => iconsax[c])
  if (!exp || !iconsax[exp]) throw new Error(`iconsax-reactjs has no export for "${name}" (tried ${candidates(name).join(', ')})`)
  if (!new RegExp(`^  ${exp},$`, 'm').test(src)) src = src.replace(/\n\} from 'iconsax-reactjs'/, `\n  ${exp},\n} from 'iconsax-reactjs'`)
  src = src.replace(/export const ICONS = \{\n/, `export const ICONS = {\n  '${name}': ${exp},\n`)
  console.log(`+ ${name} → ${exp}`)
}
writeFileSync(FILE, src)
