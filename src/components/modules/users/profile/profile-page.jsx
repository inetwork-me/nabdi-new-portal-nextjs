'use client'

// User profile `/users/[id]?tab=details|orders|points|complaints` (A 2:4 Noura U-20417: Details 31:6079 / 768 32:7969 ·
// Bookings & orders 31:6657 · Points 32:6849 · Complaints 32:7467; EN 42:16302 · 42:17103 · 42:18056 · 42:18921 /
// 768 42:19678; WAVE3_MAP §2). Every user opens the same layout with its own data.
// Page top: crumbs «الرئيسية › المستخدمون › <name>» · 4 tabs · Outline «احظر المستخدم» (lock; on a blocked user
// «ارفع الحظر», unlock) + Primary «راسل المستخدم» (sms). Below 1024 the Outline folds into ⋯ next to a round primary.
// Then the 4 stat cards (every tab), then the tab. Role-only actions stay visible, disabled with the role tooltip.
// Ids come from the pathname (an unknown id → Not found; the `_` fallback waits a beat for <RestorePath>).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { usePathname } from '@/i18n/navigation'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { useHydrated, useStore, shallowEqual } from '@/lib/store/use-store'
import { DEMO_TODAY } from '@/lib/dates'
import { BLOCK_REASON_TEXT, hoursLeft, isBlocked, profileStats, userById } from '@/lib/domain/users'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { StatCard } from '@/components/nabdi/stat-card'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { TabsRow } from '@/components/portal/page-top'
import { matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { BlockUserDialog, MessageUserDialog, UnblockUserDialog, num, useUserAccess, useUserText } from '../shared'
import { DetailsTab } from './details-tab'
import { OrdersTab } from './orders-tab'
import { PointsTab } from './points-tab'
import { ComplaintsTab } from './complaints-tab'

export const PROFILE_TABS = ['details', 'orders', 'points', 'complaints']

/** Waits one short beat on a `_` URL so <RestorePath> can put the real id back before we say Not found. */
function useSettled(waiting, pathname) {
  const [waited, setWaited] = React.useState(null)
  React.useEffect(() => {
    if (!waiting) return
    const id = setTimeout(() => setWaited(pathname), 300)
    return () => clearTimeout(id)
  }, [waiting, pathname])
  return !waiting || waited === pathname
}

export function UserProfilePage() {
  const tc = useTranslations('common')
  const tl = useTranslations('users.list')
  const pathname = usePathname()
  const hydrated = useHydrated()
  const [id] = matchDetail('user', pathname) ?? []
  const user = useStore((s) => (id ? userById(s, id) : null))
  const settled = useSettled(id === PLACEHOLDER, pathname)
  const x = useUserText()

  const listHref = isBlocked(user) ? '/users?tab=blocked' : '/users?tab=all'
  const crumbs = [{ label: tc('home'), href: '/' }, { label: tl('title'), href: listHref }, { label: user ? x.name(user) : id }]

  let body
  if (!hydrated || !settled) body = <LoadingCard />
  else if (!user) body = <RecordNotFound id={id} back="/users?tab=all" />
  else
    body = (
      <React.Suspense fallback={<Profile user={user} tab="details" />}>
        <TabFromQuery user={user} />
      </React.Suspense>
    )

  return (
    <div data-slot="user-profile" data-user={user?.id} data-status={user?.status} className="flex flex-col gap-6">
      <PageCrumbs items={crumbs} />
      {body}
    </div>
  )
}

function TabFromQuery({ user }) {
  const q = useSearchParams().get('tab')
  return <Profile user={user} tab={PROFILE_TABS.includes(q) ? q : 'details'} />
}

function Profile({ user, tab }) {
  const t = useTranslations('users.profile')
  const tu = useTranslations('users')
  const x = useUserText()
  const access = useUserAccess()
  const [dialog, setDialog] = React.useState(null) // message | block | unblock
  const blocked = isBlocked(user)
  const base = `/users/${encodeURIComponent(user.id)}`
  const tabs = PROFILE_TABS.map((v) => ({ value: v, label: t(`tabs.${v}`), href: `${base}?tab=${v}` }))
  const actions = {
    secondary: blocked
      ? { label: tu('actions.unblock'), icon: 'unlock', onClick: () => setDialog('unblock'), disabledReason: access.reason('block') ?? undefined, tour: 'menu-unblock' }
      : { label: tu('actions.block'), icon: 'lock', onClick: () => setDialog('block'), disabledReason: access.reason('block') ?? undefined, tour: 'menu-block' },
    primary: { label: tu('actions.message'), icon: 'sms', onClick: () => setDialog('message'), disabledReason: access.reason('message') ?? undefined },
  }
  const close = (o) => !o && setDialog(null)
  const reason = user.block?.reasonLabel ?? BLOCK_REASON_TEXT[user.blockReason]
  return (
    <>
      <TabsRow tabs={tabs} value={tab} label={t('tabsLabel')} actions={actions} />
      <ProfileStats user={user} />
      {blocked && (
        <Alert variant="destructive" data-slot="user-blocked-alert">
          <AlertDescription>{t('blockedAlert', { date: x.hijri(user.blockedOn), reason: x.pick(reason) || '—' })}</AlertDescription>
        </Alert>
      )}
      {tab === 'details' && <DetailsTab user={user} />}
      {tab === 'orders' && <OrdersTab user={user} />}
      {tab === 'points' && <PointsTab user={user} />}
      {tab === 'complaints' && <ComplaintsTab user={user} />}
      <MessageUserDialog user={user} open={dialog === 'message'} onOpenChange={close} />
      <BlockUserDialog user={user} open={dialog === 'block'} onOpenChange={close} />
      <UnblockUserDialog user={user} open={dialog === 'unblock'} onOpenChange={close} />
    </>
  )
}

const riyadhDay = (iso) => new Date(Date.parse(iso) + 3 * 3600000).toISOString().slice(0, 10)

/** The 4 stats (A 31:6079: equal height, 2×2 below 1024). */
function ProfileStats({ user }) {
  const t = useTranslations('users.profile.stats')
  const x = useUserText()
  const s = useStore((st) => profileStats(st, user), shallowEqual)
  const latest = (iso) => {
    if (!iso) return t('none')
    const day = riyadhDay(iso)
    return day === DEMO_TODAY ? t('latestToday') : t('latestOn', { date: x.hijri(day, { year: false }) })
  }
  let complaints = t('noOpen')
  if (s.openComplaints && s.soonestDueAt) {
    const h = hoursLeft(s.soonestDueAt)
    complaints = h >= 0 ? t('hoursLeft', { n: h }) : t('overdue', { n: -h })
  }
  return (
    <section aria-label={t('label')} className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 lg:grid-cols-4">
      <StatCard label={t('bookings')} icon="calendar-2" value={num(s.bookings)} caption={latest(s.lastBookingAt)} data-stat="bookings" />
      <StatCard label={t('pharmacy')} icon="box" value={num(s.pharmacy)} caption={latest(s.lastPharmacyAt)} data-stat="pharmacy" />
      <StatCard label={t('points')} icon="star-1" value={num(s.points)} caption={t('worth', { amount: x.money(s.pointsHalalas) })} data-stat="points" />
      <StatCard label={t('complaints')} icon="message-question" value={num(s.openComplaints)} caption={complaints} data-stat="complaints" />
    </section>
  )
}
