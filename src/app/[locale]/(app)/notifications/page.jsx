import { setRequestLocale } from 'next-intl/server'
import { NotificationsPage } from '@/components/modules/notifications/shell'

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <NotificationsPage />
}
