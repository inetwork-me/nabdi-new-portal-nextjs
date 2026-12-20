import { setRequestLocale } from 'next-intl/server'
import { SupplyPage } from '@/components/modules/supply/shell'

// The sidebar's /supply shows Overview (= /supply/overview).
export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <SupplyPage section="overview" />
}
