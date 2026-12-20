import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { SupplyOrderPage } from '@/components/modules/supply/orders'

export const dynamicParams = false
export const generateStaticParams = () => staticIds('supplyOrders')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <SupplyOrderPage />
}
