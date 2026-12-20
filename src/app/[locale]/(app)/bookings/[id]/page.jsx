import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { BookingDetailPage } from '@/components/modules/bookings/detail/booking-page'

export const dynamicParams = false
export const generateStaticParams = () => staticIds('bookings')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <BookingDetailPage />
}
