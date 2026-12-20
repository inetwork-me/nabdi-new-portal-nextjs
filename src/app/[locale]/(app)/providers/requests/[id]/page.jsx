import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { ProviderRequestPage } from '@/components/modules/providers/request/request-page'

export const dynamicParams = false
// Seeded request ids + the `_` placeholder (404.html id fallback); the page reads the id from the pathname.
export const generateStaticParams = () => staticIds('providerRequests')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <ProviderRequestPage />
}
