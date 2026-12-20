import { setRequestLocale } from 'next-intl/server'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'

// Wave 0 placeholder: the shell around an Empty card. The Dashboard (A 57:10239) is built in Wave 10.
export default async function HomePage({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Card className="items-center justify-center py-12">
      <Empty icon="category" title={locale === 'ar' ? 'لوحة التحكم' : 'Dashboard'} description={locale === 'ar' ? 'تنبنى في الموجة 10.' : 'Built in Wave 10.'} />
    </Card>
  )
}
