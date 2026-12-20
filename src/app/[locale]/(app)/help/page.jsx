import { setRequestLocale } from 'next-intl/server'
import { HelpPage } from '@/components/modules/help'

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <HelpPage />
}
