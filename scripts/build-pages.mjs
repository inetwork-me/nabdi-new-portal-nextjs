// npm run build:pages → the static export with the GitHub Pages base path (/nabdi-new-portal-nextjs), as CI builds it.
// Sets NEXT_PUBLIC_BASE_PATH here so it works the same from any shell (Git Bash would rewrite a leading "/" path).
// `npm run build` (no base path) is the same export for a root-served preview.
import { spawnSync } from 'node:child_process'

const env = { ...process.env, NEXT_PUBLIC_BASE_PATH: process.env.NEXT_PUBLIC_BASE_PATH || '/nabdi-new-portal-nextjs', NEXT_TELEMETRY_DISABLED: '1' }
const r = spawnSync('npx', ['next', 'build'], { stdio: 'inherit', env, shell: true })
if (r.status !== 0) process.exit(r.status ?? 1)
const p = spawnSync('node', ['scripts/postbuild.mjs'], { stdio: 'inherit', env })
process.exit(p.status ?? 1)
