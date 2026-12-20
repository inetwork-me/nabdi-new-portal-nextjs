import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { CharityProfilePage } from '@/components/modules/charities/profile/profile-page'

export const dynamicParams = false
export const generateStaticParams = () => staticIds('charities')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <CharityProfilePage />
}
