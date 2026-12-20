import { setRequestLocale } from 'next-intl/server'
import { ShippingPage } from '@/components/modules/shipping/shell'

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <ShippingPage />
}
