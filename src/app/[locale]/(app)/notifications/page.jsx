import { setRequestLocale } from 'next-intl/server'
import { ModulePage } from '@/components/modules/placeholder/module-page'

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <ModulePage module="notifications" />
}
