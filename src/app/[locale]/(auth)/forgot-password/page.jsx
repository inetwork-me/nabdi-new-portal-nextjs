import { setRequestLocale } from 'next-intl/server'
import { AuthPlaceholder } from '@/components/modules/placeholder/auth-page'

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <AuthPlaceholder page="forgot" />
}
