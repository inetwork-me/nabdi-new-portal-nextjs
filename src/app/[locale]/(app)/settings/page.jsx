import { setRequestLocale } from 'next-intl/server'
import { SettingsPage } from '@/components/modules/settings/shell'

// The sidebar's /settings shows the role's first section (Admin team; the finance manager: Audit log).
export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <SettingsPage />
}
