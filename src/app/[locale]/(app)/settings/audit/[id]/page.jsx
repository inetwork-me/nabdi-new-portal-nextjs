import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { AuditEntryPage } from '@/components/modules/settings/audit'

export const dynamicParams = false
export const generateStaticParams = () => staticIds('audit')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <AuditEntryPage />
}
