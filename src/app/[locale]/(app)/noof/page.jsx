import { setRequestLocale } from 'next-intl/server'
import { NoofPage } from '@/components/modules/noof/shell'

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <NoofPage />
}
