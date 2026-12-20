import { setRequestLocale } from 'next-intl/server'
import { UsersListPage } from '@/components/modules/users/list/users-list'

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <UsersListPage />
}
