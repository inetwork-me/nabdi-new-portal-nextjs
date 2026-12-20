import { setRequestLocale } from 'next-intl/server'
import { SectionPage } from '@/components/modules/placeholder/module-page'

// The sidebar's /settings shows the first section.
export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <SectionPage module="settings" />
}
