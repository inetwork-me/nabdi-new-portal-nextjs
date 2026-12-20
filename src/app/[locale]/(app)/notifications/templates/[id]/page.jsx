import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { TemplatePage } from '@/components/modules/notifications/templates'

export const dynamicParams = false
export const generateStaticParams = () => staticIds('templates')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <TemplatePage mode="edit" />
}
