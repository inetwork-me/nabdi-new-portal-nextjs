import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { OrderDetailPage } from '@/components/modules/bookings/detail/order-page'

export const dynamicParams = false
export const generateStaticParams = () => staticIds('orders')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <OrderDetailPage />
}
