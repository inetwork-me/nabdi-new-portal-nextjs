import { setRequestLocale, getTranslations } from 'next-intl/server'
import { ForgotPage } from '@/components/modules/auth/forgot-flow'

export async function generateMetadata({ params }) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'auth.forgot.email' })
  return { title: t('title') }
}

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <ForgotPage />
}
