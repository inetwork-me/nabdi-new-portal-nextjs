import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { CampaignViewPage } from '@/components/modules/notifications/campaigns'

export const dynamicParams = false
export const generateStaticParams = () => staticIds('campaigns')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <CampaignViewPage />
}
