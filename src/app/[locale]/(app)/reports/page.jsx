import { setRequestLocale } from 'next-intl/server'
import { ReportsPage } from '@/components/modules/reports'

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <ReportsPage />
}
