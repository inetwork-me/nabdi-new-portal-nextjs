import { setRequestLocale } from 'next-intl/server'
import { DashboardPage } from '@/components/modules/placeholder/dashboard-page'

// Dashboard (A 57:10239): the greeting row now, the body in Wave 10.
export default async function HomePage({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <DashboardPage />
}
