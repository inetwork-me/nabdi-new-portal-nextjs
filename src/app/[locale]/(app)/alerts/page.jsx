import { setRequestLocale } from 'next-intl/server'
import { AlertsPage } from '@/components/modules/alerts'

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <AlertsPage />
}
