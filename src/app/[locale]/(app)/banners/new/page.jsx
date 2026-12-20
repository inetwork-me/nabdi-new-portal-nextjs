import { setRequestLocale } from 'next-intl/server'
import { BannerFormPage } from '@/components/modules/banners'

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <BannerFormPage mode="new" />
}
