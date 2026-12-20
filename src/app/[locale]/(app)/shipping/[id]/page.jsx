import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { ShipmentPage } from '@/components/modules/shipping/detail'

export const dynamicParams = false
export const generateStaticParams = () => staticIds('shipments')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <ShipmentPage />
}
