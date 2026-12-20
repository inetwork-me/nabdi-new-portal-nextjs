import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { ProviderProfilePage } from '@/components/modules/providers/profile/profile-page'

export const dynamicParams = false
export const generateStaticParams = () => staticIds('providers')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <ProviderProfilePage />
}
