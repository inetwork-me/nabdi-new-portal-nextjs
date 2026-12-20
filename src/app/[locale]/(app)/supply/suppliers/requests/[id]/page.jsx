import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { SupplierRequestPage } from '@/components/modules/supply/suppliers/request-page'

export const dynamicParams = false
export const generateStaticParams = () => staticIds('supplierRequests')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <SupplierRequestPage />
}
