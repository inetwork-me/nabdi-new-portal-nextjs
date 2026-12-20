import { setRequestLocale } from 'next-intl/server'
import { BannersListPage } from '@/components/modules/banners'

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <BannersListPage />
}
