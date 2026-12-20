import { setRequestLocale } from 'next-intl/server'
import { FinancePage } from '@/components/modules/finance/tabs'

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <FinancePage />
}
