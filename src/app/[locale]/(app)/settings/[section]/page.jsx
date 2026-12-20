import { setRequestLocale } from 'next-intl/server'
import { SectionPage } from '@/components/modules/placeholder/module-page'
import { sectionKeys } from '@/components/modules/placeholder/routes'

export const dynamicParams = false
export const generateStaticParams = () => sectionKeys('settings').map((section) => ({ section }))

export default async function Page({ params }) {
  const { locale, section } = await params
  setRequestLocale(locale)
  return <SectionPage module="settings" section={section} />
}
