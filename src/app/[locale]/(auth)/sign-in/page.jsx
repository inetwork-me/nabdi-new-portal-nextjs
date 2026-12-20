import { setRequestLocale, getTranslations } from 'next-intl/server'
import { SignInPage } from '@/components/modules/auth/sign-in-form'

export async function generateMetadata({ params }) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'auth.signIn' })
  return { title: t('title') }
}

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <SignInPage />
}
