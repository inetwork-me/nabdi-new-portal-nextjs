import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { AdminPage } from '@/components/modules/settings/team'

// Admin page /settings/team/<id> (A 48:6936) and «ملفي الشخصي» (/settings/team/<me>, every role). Flow-made ids (AD-11)
// open through the 404 fallback (id from the pathname, id-fallback.js).
export const dynamicParams = false
export const generateStaticParams = () => staticIds('admins')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <AdminPage />
}
