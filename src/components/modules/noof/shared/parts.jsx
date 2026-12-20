'use client'

// Shared Noof list parts: a DS Empty in a card (Empty / Error / No results), the list loading skeleton, the Error card
// with «جرّب مرة ثانية», a 768 card line, and the short wait before Not found on a `_` URL.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { FlowAction } from '@/components/portal/compositions/flow'

/** action: { label, icon, onClick | href, variant } (Primary by default, as drawn on the empty states). */
export function NoofStateCard({ slot = 'noof-empty', icon, title, body, action, className }) {
  const button = action ? <FlowAction action={{ variant: 'default', ...action }} /> : null
  return (
    <Card data-slot={slot} className={cn('items-center justify-center py-12 shadow-none', className)}>
      <Empty icon={icon} title={title} description={body} action={button} />
    </Card>
  )
}

export function NoofLoading({ stats = true }) {
  const t = useTranslations('noof.conversations')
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
      <Card role="status" data-slot="noof-loading" className="gap-0 p-0 shadow-none md:p-0">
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

export function NoofError({ onRetry }) {
  const t = useTranslations('noof.conversations.error')
  return <NoofStateCard slot="noof-error" icon="danger" title={t('title')} body={t('body')} action={{ label: t('action'), icon: 'refresh', variant: 'outline', onClick: onRetry }} />
}

/** One icon line of a 768 card (icon 16 + text). */
export function CardLine({ icon, children }) {
  return (
    <li className="flex items-center gap-2">
      <Icon name={icon} size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
      <span className="min-w-0">{children}</span>
    </li>
  )
}

export const CARD_LINK =
  "type-label text-foreground no-underline outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"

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
