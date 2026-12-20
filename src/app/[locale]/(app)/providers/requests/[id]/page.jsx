import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { DetailPage } from '@/components/modules/placeholder/detail-page'

export const dynamicParams = false
export const generateStaticParams = () => staticIds('providerRequests')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <DetailPage kind="providerRequest" />
}
