import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { FacilityProfilePage } from '@/components/modules/supply/facilities/facility-page'

export const dynamicParams = false
export const generateStaticParams = () => staticIds('facilities')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <FacilityProfilePage />
}
