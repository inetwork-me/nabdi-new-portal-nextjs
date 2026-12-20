import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { MessagePage } from '@/components/modules/notifications/log'

export const dynamicParams = false
export const generateStaticParams = () => staticIds('messages')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <MessagePage />
}
