import { setRequestLocale, getTranslations } from 'next-intl/server'
import { VerifyPage } from '@/components/modules/auth/verify-form'

export async function generateMetadata({ params }) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'auth.verify' })
  return { title: t('title') }
}

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <VerifyPage />
}
