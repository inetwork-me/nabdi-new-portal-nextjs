import { setRequestLocale } from 'next-intl/server'
import { CampaignWizardPage } from '@/components/modules/notifications/campaigns'

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <CampaignWizardPage />
}
