import { setRequestLocale } from 'next-intl/server'
import { DetailPage } from '@/components/modules/placeholder/detail-page'

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <DetailPage kind="campaignNew" />
}
