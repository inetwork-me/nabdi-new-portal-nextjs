import { setRequestLocale } from 'next-intl/server'
import { DashboardPage } from '@/components/modules/dashboard/dashboard-page'

// Dashboard (A 57:10239, Wave 10): greeting row, stats, needs attention, integrations, trend, recent changes.
export default async function HomePage({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <DashboardPage />
}
