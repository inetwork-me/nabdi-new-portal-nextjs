import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { UserProfilePage } from '@/components/modules/users/profile/profile-page'

export const dynamicParams = false
export const generateStaticParams = () => staticIds('users')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <UserProfilePage />
}
