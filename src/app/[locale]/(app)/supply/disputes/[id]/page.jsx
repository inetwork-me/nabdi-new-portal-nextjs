import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { DisputePage } from '@/components/modules/supply/disputes'

export const dynamicParams = false
export const generateStaticParams = () => staticIds('disputes')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <DisputePage />
}
