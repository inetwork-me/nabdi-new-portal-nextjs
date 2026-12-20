// Auth pages have no shell (brief §5c, A 2:2): one centred card on the page background.
export default function AuthLayout({ children }) {
  return <main className="flex min-h-svh items-center justify-center bg-background p-6">{children}</main>
}
