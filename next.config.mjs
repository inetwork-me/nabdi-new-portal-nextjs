import createNextIntlPlugin from 'next-intl/plugin'

const withNextIntl = createNextIntlPlugin('./src/i18n/request.js')

// Browser-only app (brief §3): the dev build and the GitHub Pages build are the same static export.
// No route handlers, no cookies, no next/headers; data lives in a localStorage store (src/lib/store).
// NEXT_PUBLIC_BASE_PATH = the Pages sub-folder (/nabdi-new-portal-nextjs); empty in dev.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || undefined

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  basePath,
  assetPrefix: basePath,
  // /ar/cases/ → /ar/cases/index.html (GitHub Pages serves a folder's index.html)
  trailingSlash: true,
  images: { unoptimized: true },
  devIndicators: false,
  // app/global-not-found.jsx = 404.html (two root layouts; the id fallback lives there, src/lib/id-fallback.js)
  experimental: { globalNotFound: true },
  turbopack: {
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' },
    },
  },
}

export default withNextIntl(nextConfig)
