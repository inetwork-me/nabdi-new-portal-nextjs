import { setRequestLocale } from 'next-intl/server'
import { statementParams } from '@/data/static-ids'
import { StatementPage } from '@/components/modules/finance/statement'

export const dynamicParams = false
export const generateStaticParams = statementParams

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <StatementPage />
}
