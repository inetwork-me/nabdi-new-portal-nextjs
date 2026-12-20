import { setRequestLocale } from 'next-intl/server'
import { ProvidersListPage } from '@/components/modules/providers/list/providers-list'

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <ProvidersListPage />
}
