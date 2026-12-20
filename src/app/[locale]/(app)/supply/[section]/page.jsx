import { setRequestLocale } from 'next-intl/server'
import { SupplyPage } from '@/components/modules/supply/shell'
import { sectionKeys } from '@/components/modules/placeholder/routes'

export const dynamicParams = false
export const generateStaticParams = () => sectionKeys('supply').map((section) => ({ section }))

export default async function Page({ params }) {
  const { locale, section } = await params
  setRequestLocale(locale)
  return <SupplyPage section={section} />
}
