'use client'

// Dashboard top (brief §5b, WAVE1_MAP §5): the only compact greeting row. «مساء الخير، ريم» uses the signed-in admin's
// first name (role view included); the date line comes from the demo clock (Thursday 8 Rajab 1448 · 17 December 2026).
// Actions: «التقارير» (Outline → Reports) · Primary «ادعُ مزود» (Providers, role-only: provider.invite).
// The body arrives in Wave 10.
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { greetingKey, today } from '@/lib/clock'
import { formatGregorian, formatHijri, weekdayName } from '@/lib/dates'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { GreetingRow } from '@/components/portal/page-top'
import { useCurrentUser } from '@/lib/domain/session'
import { MODULES } from './routes'
import { WaveEmpty, useResolveActions } from './placeholder-parts'

export function dateLine(iso, locale) {
  return `${weekdayName(iso, locale, 'long')} ${formatHijri(iso, locale)} · ${formatGregorian(iso, locale, { month: 'long' })}`
}

export function DashboardPage() {
  const t = useTranslations('pages.dashboard')
  const locale = useLocale()
  const user = useCurrentUser()
  const resolve = useResolveActions()
  const first = pick(user?.name, locale).split(' ')[0]
  const actions = resolve({
    secondary: { label: 'dashboard.actions.reports', href: '/reports', action: 'report.open' },
    primary: { label: 'dashboard.actions.invite', icon: 'add', action: 'provider.invite', href: '/providers?invite=1' },
  })
  return (
    <div data-slot="module-page" data-module="dashboard" className="flex flex-col gap-6">
      <PageCrumbs items={[{ label: t('title') }]} />
      <GreetingRow title={t(`greeting.${greetingKey()}`, { name: first })} caption={dateLine(today(), locale)} actions={actions} />
      <WaveEmpty icon={MODULES.dashboard.icon} title={t('title')} wave={MODULES.dashboard.wave} />
    </div>
  )
}
