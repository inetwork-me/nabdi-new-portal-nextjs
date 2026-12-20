import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { ConversationPage } from '@/components/modules/noof/conversation'

export const dynamicParams = false
export const generateStaticParams = () => staticIds('conversations')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <ConversationPage />
}
