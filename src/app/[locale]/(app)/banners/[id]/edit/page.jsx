import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { BannerFormPage } from '@/components/modules/banners'

export const dynamicParams = false
export const generateStaticParams = () => staticIds('banners')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <BannerFormPage mode="edit" />
}
