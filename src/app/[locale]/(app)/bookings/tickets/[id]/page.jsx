import { setRequestLocale } from 'next-intl/server'
import { staticIds } from '@/data/static-ids'
import { TicketDetailPage } from '@/components/modules/bookings/tickets/ticket-page'

export const dynamicParams = false
export const generateStaticParams = () => staticIds('tickets')

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <TicketDetailPage />
}
