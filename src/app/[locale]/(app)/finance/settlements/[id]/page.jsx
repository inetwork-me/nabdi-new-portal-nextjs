import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { SettlementPage } from '@/components/modules/finance/run'

export const dynamicParams = false
export const generateStaticParams = () => staticIds('settlements')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <SettlementPage />
}
