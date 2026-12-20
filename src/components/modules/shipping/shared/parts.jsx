'use client'

// Shared Shipping list parts: a DS Empty in a card (Late empty C 1018:2815: Primary action; no results / error:
// Outline), loading skeletons, the 768 card line, the card link and the short-pause hook for `_` detail URLs.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { FlowAction } from '@/components/portal/compositions/flow'

export const CARD_LINK =
  "type-label text-foreground no-underline outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"

/** action: { label, icon, onClick | href, variant } (default Outline). */
export function ShipStateCard({ slot = 'shipping-empty', icon, title, body, action, className }) {
  const button = action ? <FlowAction action={{ variant: 'outline', ...action }} /> : null
  return (
    <Card data-slot={slot} className={cn('min-h-84 items-center justify-center py-12 shadow-none', className)}>
      <Empty icon={icon} title={title} description={body} action={button} />
    </Card>
  )
}

export function ShipLoading({ stats = false }) {
  const t = useTranslations('shipping.list')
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
      <Card role="status" data-slot="shipping-loading" className="gap-0 p-0 shadow-none md:p-0">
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

export function ShipError({ onRetry }) {
  const t = useTranslations('shipping.list.error')
  return <ShipStateCard slot="shipping-error" icon="danger" title={t('title')} body={t('body')} action={{ label: t('action'), icon: 'refresh', onClick: onRetry }} />
}

/** A 768 card line: icon 16 + text. */
export function CardLine({ icon, children, className }) {
  return (
    <li className={cn('flex items-center gap-2', className)}>
      <Icon name={icon} size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
      <span className="min-w-0">{children}</span>
    </li>
  )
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
