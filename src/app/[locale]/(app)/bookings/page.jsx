import { setRequestLocale } from 'next-intl/server'
import { BookingsListPage } from '@/components/modules/bookings/list/bookings-list'

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <BookingsListPage />
}
