'use client'

// Shared Supply list parts (same DS parts as the Wave 4–5 lists): the stat row (3 per row, 4 on Overview; equal height,
// 2 per row below 1024, 1 below sm), Show more, a DS Empty in a card (Empty / Error / No results) and the loading
// skeletons.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { StatCard } from '@/components/nabdi/stat-card'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'

const COLS = { 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4' }

/** stats: [{ key, label, icon, value (node), caption (node), trend }]. */
export function SupplyStatsRow({ stats = [], label, className }) {
  const cols = stats.length >= 4 ? 4 : 3
  return (
    <section aria-label={label} data-slot="supply-stats" className={cn('grid grid-cols-2 gap-4 max-sm:grid-cols-1', COLS[cols], className)}>
      {stats.map((s) => (
        <StatCard key={s.key} data-stat={s.key} label={s.label} icon={s.icon} value={s.value} caption={s.caption} trend={s.trend ?? 'neutral'} className="h-full" />
      ))}
    </section>
  )
}

export function SupplyStatsSkeleton({ n = 3 }) {
  return (
    <div aria-hidden="true" className={cn('grid grid-cols-2 gap-4 max-sm:grid-cols-1', COLS[n >= 4 ? 4 : 3])}>
      {Array.from({ length: n }, (_, i) => (
        <Card key={i} className="h-full min-h-[166px] gap-3 shadow-none">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-16" />
          <Skeleton className="h-3 w-32" />
        </Card>
      ))}
    </div>
  )
}

export function SupplyTableSkeleton({ label }) {
  return (
    <Card role="status" data-slot="supply-loading" className="gap-0 p-0 shadow-none md:p-0">
      <span className="sr-only">{label}</span>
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
  )
}

/** Outline «اعرض N … زيادة» centred under a list (44 px below 1024). */
export function SupplyShowMore({ label, onClick, className }) {
  return (
    <div data-slot="supply-show-more" className={cn('flex justify-center', className)}>
      <Button variant="outline" onClick={onClick} className="max-lg:h-11">
        <Icon name="arrow-down-2" size={16} />
        {label}
      </Button>
    </div>
  )
}

/** A DS Empty in a card. action: { label, icon, onClick } → Outline button. */
export function SupplyStateCard({ slot = 'supply-empty', icon, title, body, action, className }) {
  const button = action ? (
    <Button variant={action.variant ?? 'outline'} onClick={action.onClick} className="max-lg:h-11">
      {action.icon && <Icon name={action.icon} size={16} />}
      {action.label}
    </Button>
  ) : null
  return (
    <Card data-slot={slot} className={cn('items-center justify-center py-12 shadow-none', className)}>
      <Empty icon={icon} title={title} description={body} action={button} />
    </Card>
  )
}

/** The Supply loading state (stats + table skeletons). */
export function SupplyLoading({ stats = 3 }) {
  const t = useTranslations('supply.states')
  return (
    <>
      {stats > 0 && <SupplyStatsSkeleton n={stats} />}
      <SupplyTableSkeleton label={t('loading')} />
    </>
  )
}
