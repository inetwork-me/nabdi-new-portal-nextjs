'use client'

// Dashboard Loading (A 58:12695 / EN 59:14140): the page actions only, 4 stat skeleton cards, then the Needs attention
// (wide) + Integrations (narrow) list skeletons. Shown 1.5 s right after sign-in, and on a cold load until the store
// hydrates (lead decision 8). First-visit tours Alert (brief §6j; copy not in Figma, new): «ابدأ الجولة» starts the
// Dashboard tour for the signed-in role, «مو الحين» dismisses it for good (endTour 'closed').
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { primaryRightmost } from '@/lib/reading-order'
import { endTour } from '@/lib/domain/tour-actions'
import { seenTour, tourAccess } from '@/lib/domain/tours'
import { firstVisitParts } from '@/lib/domain/dashboard'
import { useStore } from '@/lib/store/use-store'
import { useCurrentUser, useRoleMatrix } from '@/lib/domain/session'
import { useTourStart } from '@/components/portal/tours/use-tour-start'
import { useTours } from '@/components/portal/tours/context'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

function SkeletonStat() {
  return (
    <div className="flex h-full flex-col gap-2 rounded-xl border border-border bg-card p-4">
      <Skeleton className="h-[84px] w-full rounded-lg" />
      <Skeleton className="h-3 w-full max-w-[140px]" />
      <Skeleton className="h-3 w-full max-w-[96px]" />
    </div>
  )
}

function SkeletonList({ rows = 5 }) {
  return (
    <div className="flex h-full flex-col gap-5 rounded-xl border border-border bg-card p-6">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-2.5 w-16" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function DashboardSkeleton() {
  const t = useTranslations('dashboard')
  return (
    <div data-slot="dashboard-loading" role="status" className="flex flex-col gap-6">
      <span className="sr-only">{t('loading.label')}</span>
      <div className="grid grid-cols-2 gap-6 max-xl:gap-4 max-sm:grid-cols-1 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <SkeletonStat key={i} />
        ))}
      </div>
      <div className="grid gap-6 max-xl:gap-4 xl:grid-cols-[minmax(0,736fr)_minmax(0,360fr)]">
        <SkeletonList />
        <SkeletonList />
      </div>
    </div>
  )
}

const selSeen = (s) => seenTour(s, 'dashboard')

/** «أ، ب، وج» / "a, b and c". */
const listText = (items, sep, and) => (items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(sep)}${and}${items[items.length - 1]}`)

/** «ابدأ الجولة» Alert: while this admin (and ?as= view) hasn't finished or dismissed the Dashboard tour. */
export function FirstVisitAlert() {
  const t = useTranslations('dashboard.firstVisit')
  const locale = useLocale()
  const seen = useStore(selSeen)
  const user = useCurrentUser()
  const matrix = useRoleMatrix()
  const start = useTourStart()
  const tours = useTours()
  const parts = useStore((st) => firstVisitParts(st, user?.role, matrix).join(','))
  if (seen || !start || !user || tours?.active) return null
  if (tourAccess(user, 'dashboard', matrix) === 'none') return null
  const buttons = primaryRightmost(
    [
      <Button key="later" variant="outline" size="sm" data-slot="first-visit-later" onClick={() => endTour('dashboard', 'closed')}>
        {t('later')}
      </Button>,
      <Button key="start" size="sm" data-slot="first-visit-start" data-tour="first-visit-start" onClick={() => start('dashboard')}>
        {t('start')}
      </Button>,
    ],
    locale,
  )
  return (
    <Alert variant="info" icon="routing-2" data-slot="dashboard-first-visit">
      <AlertTitle>{t('title')}</AlertTitle>
      <AlertDescription>{t('body', { parts: listText(parts.split(',').map((p) => t(`parts.${p}`)), t('sep'), t('and')) })}</AlertDescription>
      <div className="mt-2 flex flex-wrap items-center gap-2">{buttons}</div>
    </Alert>
  )
}
