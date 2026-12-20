import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { SupplierProfilePage } from '@/components/modules/supply/suppliers/profile-page'

export const dynamicParams = false
export const generateStaticParams = () => staticIds('suppliers')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <SupplierProfilePage />
}
