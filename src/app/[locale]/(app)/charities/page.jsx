import { setRequestLocale } from 'next-intl/server'
import { CharitiesListPage } from '@/components/modules/charities/list/charities-list'

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <CharitiesListPage />
}
