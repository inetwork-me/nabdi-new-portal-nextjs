/**
 * Build flags shared by every module (browser-only app, brief §3).
 * - BASE_PATH: the GitHub Pages sub-folder (/nabdi-new-portal-nextjs); '' in dev.
 * - isDemo(): demo aids (fixed demo clock, `?as=<role>`, `?reset=1`) are always on: the portal only exists as a demo.
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || ''
export const isDemo = () => true

/** A same-site path for places Next can't prefix itself (window.open, raw hrefs, public/ files, downloads). */
export const withBase = (path) => (BASE_PATH && path?.startsWith('/') && !path.startsWith(`${BASE_PATH}/`) ? `${BASE_PATH}${path}` : path)
