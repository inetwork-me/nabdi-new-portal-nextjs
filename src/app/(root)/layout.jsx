// Root of the site (/ → /ar/). A second root layout (route group), so [locale]/layout.jsx keeps its own <html lang dir>.
// A static export has no proxy / redirects (brief §3), so the redirect runs in the browser.
export const metadata = { title: 'Nabdi' }

export default function RootRedirectLayout({ children }) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  )
}
