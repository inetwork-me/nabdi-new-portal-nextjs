import { setRequestLocale } from 'next-intl/server'
import { TemplatePage } from '@/components/modules/notifications/templates'

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <TemplatePage mode="new" />
}
