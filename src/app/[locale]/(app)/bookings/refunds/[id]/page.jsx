import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { RefundPage } from '@/components/modules/bookings/refunds'

export const dynamicParams = false
export const generateStaticParams = () => staticIds('refunds')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <RefundPage />
}
