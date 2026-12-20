'use client'

// Shared Notifications list parts: the 4 message stat cards (Matrix + Templates, C 1007:55 / 1007:957: delivery ·
// messages this week · failed · cost this month — platform aggregates), a DS Empty in a card, loading skeletons.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { AGGREGATES } from '@/data/seed'
import { StatCard } from '@/components/nabdi/stat-card'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { FlowAction } from '@/components/portal/compositions/flow'
import { useNotifyText } from './text'

const STAT_ICONS = { deliveryRate: 'tick-circle', messagesThisWeek: 'sms', failed: 'danger', costThisMonth: 'wallet-money' }

/** The 4 message stats (equal height; 2 per row below 1024, 1 below sm). Captions are the aggregates' own copy. */
export function MessageStats() {
  const t = useTranslations('notifications.tabs.stats')
  const x = useNotifyText()
  const stats = AGGREGATES.notifications?.stats ?? []
  const value = (s) => (s.unit === 'percent' ? x.pct(s.value) : s.unit === 'money' ? x.money(s.value) : x.num(s.value))
  return (
    <section aria-label={t('label')} data-slot="notify-stats" className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 lg:grid-cols-4 lg:gap-6">
      {stats.map((s) => (
        <StatCard key={s.key} data-stat={s.key} label={t(s.key)} icon={STAT_ICONS[s.key]} value={value(s)} caption={x.pick(s.caption)} className="h-full" />
      ))}
    </section>
  )
}

/** A DS Empty in a card (Empty / Error / No results). action: { label, icon, onClick } → Outline. */
export function NotifyStateCard({ slot = 'notify-empty', icon, title, body, action, className }) {
  const button = action ? <FlowAction action={{ ...action, variant: 'outline' }} /> : null
  return (
    <Card data-slot={slot} className={cn('items-center justify-center py-12 shadow-none', className)}>
      <Empty icon={icon} title={title} description={body} action={button} />
    </Card>
  )
}

export function NotifyLoading({ stats = true }) {
  const t = useTranslations('notifications.tabs')
  return (
    <>
      {stats && (
        <div aria-hidden="true" className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 lg:grid-cols-4 lg:gap-6">
          {[0, 1, 2, 3].map((i) => (
            <Card key={i} className="h-full min-h-[166px] gap-3 shadow-none">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-7 w-16" />
              <Skeleton className="h-3 w-32" />
            </Card>
          ))}
        </div>
      )}
      <Card role="status" data-slot="notify-loading" className="gap-0 p-0 shadow-none md:p-0">
        <span className="sr-only">{t('loading')}</span>
        {[0, 1, 2, 3, 4].map((r) => (
          <div key={r} className={cn('flex items-center gap-6 px-5 py-4', r > 0 && 'border-t border-border')}>
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3 w-48 max-w-full" />
              <Skeleton className="h-3 w-32 max-w-full" />
            </div>
            {[0, 1, 2].map((c) => (
              <Skeleton key={c} className={cn('h-3 w-20', c > 0 && 'max-lg:hidden')} />
            ))}
          </div>
        ))}
      </Card>
    </>
  )
}

/** Error card with «جرّب مرة ثانية». */
export function NotifyError({ onRetry }) {
  const t = useTranslations('notifications.tabs.error')
  return <NotifyStateCard slot="notify-error" icon="danger" title={t('title')} body={t('body')} action={{ label: t('action'), icon: 'refresh', onClick: onRetry }} />
}

/** Wait one short beat on a `_` URL so <RestorePath> can put the real id back before we say Not found. */
export function useSettled(waiting, pathname) {
  const [waited, setWaited] = React.useState(null)
  React.useEffect(() => {
    if (!waiting) return
    const id = setTimeout(() => setWaited(pathname), 300)
    return () => clearTimeout(id)
  }, [waiting, pathname])
  return !waiting || waited === pathname
}
