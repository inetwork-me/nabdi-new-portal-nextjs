'use client'

// Settings › Admin team `/settings` = `/settings/team` (A 46:4376 / EN 53:9242; 768 48:7937 / 53:17026; auditor view
// 48:7359; WAVE9_MAP §2.1, §8.1, §8.4, §12.1, §15, lead decision 9).
// Page action Primary «ادعُ مشرف» `user-add` (768: round icon-only) → Invite admin; role-only: disabled + «المشرف العام
// بس يدعو مشرفين». Body (848): 4 Stat Cards computed (teamStats: «في 8 أدوار», «آخر دخول قبل 5 دقائق», «تنتهي بعد
// 5 أيام», «ما يقدر يدخل») → Alert Info → Table (المشرف + email · الدور · آخر دخول · الوضع · ⋯), rows → the admin page.
// Below 1024: no stats, no alert; cards (tile, name, «‏AD-xx · role», badge under it, one icon line) — 4 shown covering
// every state (teamCardOrder: others first, actives, then a pending invite and a paused admin), «اعرض الكل».
// Row ⋯ menu (§15): active «افتح الملف · غيّر الدور · أرسل رابط كلمة المرور · — · أوقف الحساب» (Destructive); paused
// «افتح الملف · رجّع الحساب»; invited «افتح الملف · أرسلها مرة ثانية · — · ألغِ الدعوة». Role-only / self rows disabled
// with the reason under the label.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { useHydrated, useStore, shallowEqual } from '@/lib/store/use-store'
import { ADMIN_STATUS, adminStatus, inviteDaysLeft, teamCardOrder, teamStats } from '@/lib/domain/settings-team'
import { useCurrentUser } from '@/lib/domain/session'
import { Icon } from '@/components/icons'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { StatCard } from '@/components/nabdi/stat-card'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Separator } from '@/components/ui/separator'
import { IconTile } from '@/components/portal/icon-tile'
import { RowMenuTrigger } from '@/components/portal/row-menu-trigger'
import { LoadingCard } from '@/components/modules/placeholder/placeholder-parts'
import { SettingsFrame } from './frame'
import { useAdminActions } from './dialogs'
import { useTeamAccess, useTeamText } from './text'

const NONE = []
const adminsOf = (s) => s.data.admins ?? NONE
const statsOf = (s) => teamStats(s)
const RLM = '‏'
export const adminHref = (a) => `/settings/team/${encodeURIComponent(a.id)}`
/** 768 shows the first cards, then «اعرض الكل» (A 48:7937: «4 من 10 مشرفين · اعرض الكل»). */
const CARDS_SHOWN = 4

export function AdminStatusBadge({ admin }) {
  const x = useTeamText()
  const s = ADMIN_STATUS[adminStatus(admin)]
  return (
    <Badge variant={s.variant} data-status={adminStatus(admin)} className="shrink-0">
      {x.pick(s.label)}
    </Badge>
  )
}

/** The Invite page action (Primary, role admin.invite). */
export function useInviteAction(open) {
  const t = useTranslations('pages.settings.actions')
  const access = useTeamAccess()
  return { label: t('inviteAdmin'), icon: 'user-add', onClick: () => open('invite'), disabledReason: access.reason('admin.invite') ?? undefined }
}

export function TeamSection({ section = 'team', sections }) {
  const access = useTeamAccess()
  const acts = useAdminActions()
  const invite = useInviteAction(acts.open)
  return (
    <SettingsFrame section={section} sections={sections ?? access.sections} slot="settings-team" actions={{ primary: invite }}>
      <TeamBody acts={acts} />
      {acts.dialogs}
    </SettingsFrame>
  )
}

function TeamBody({ acts }) {
  const t = useTranslations('settings.team')
  const hydrated = useHydrated()
  const rows = useStore(adminsOf)
  if (!hydrated) return <LoadingCard />
  if (!rows.length)
    return (
      <Card className="items-center justify-center py-12 shadow-none">
        <Empty icon="profile-2-user" title={t('empty.title')} description={t('empty.body')} />
      </Card>
    )
  return (
    <>
      <Stats />
      <Alert variant="info" data-slot="team-alert" className="max-lg:hidden">
        <AlertDescription>{t('alert')}</AlertDescription>
      </Alert>
      <TeamTable rows={rows} acts={acts} />
      <TeamCards rows={rows} />
    </>
  )
}

function Stats() {
  const t = useTranslations('settings.team.stats')
  const x = useTeamText()
  const s = useStore(statsOf, shallowEqual)
  const lastIso = useStore((st) => (s.lastSignIn ? (st.data.admins ?? []).find((a) => a.id === s.lastSignIn.adminId)?.lastActive : null))
  const last = lastIso ? x.when(lastIso) : null
  return (
    <section aria-label={t('label')} data-slot="team-stats" className="grid grid-cols-4 gap-4 max-lg:hidden">
      <StatCard label={t('admins')} icon="profile-2-user" value={s.admins} caption={t('adminsCaption', { n: s.roles })} data-stat="admins" />
      <StatCard label={t('online')} icon="tick-circle" value={s.online} caption={last ? t('onlineCaption', { when: last }) : t('onlineNone')} data-stat="online" />
      <StatCard label={t('pending')} icon="send-2" value={s.pending} caption={s.pendingExpiresInDays == null ? t('pendingNone') : t('pendingCaption', { n: s.pendingExpiresInDays })} data-stat="pending" />
      <StatCard label={t('paused')} icon="lock" value={s.paused} caption={t('pausedCaption')} data-stat="paused" />
    </section>
  )
}

/** The row ⋯ menu (§15 gap). */
export function AdminRowMenu({ admin, acts }) {
  const t = useTranslations('settings.team.menu')
  const x = useTeamText()
  const access = useTeamAccess()
  const router = useRouter()
  const status = adminStatus(admin)
  const item = (key, label, icon, action, onSelect, extra = {}) => {
    const reason = action ? access.block(admin, action) : null
    return {
      key,
      icon,
      label: reason ? (
        <span className="flex flex-col">
          <span>{label}</span>
          <span className="type-caption text-muted-foreground">{reason}</span>
        </span>
      ) : (
        label
      ),
      disabled: Boolean(reason),
      onSelect,
      ...(reason ? { separatorBefore: extra.separatorBefore } : extra),
    }
  }
  const open = item('open', t('open'), 'eye', null, () => router.push(adminHref(admin)))
  const items =
    status === 'invited'
      ? [open, item('resend', t('resend'), 'send-2', 'admin.resend', () => acts.resend(admin)), item('cancel', t('cancelInvite'), 'close-circle', 'admin.cancelInvite', () => acts.open('cancel', admin.id), { variant: 'destructive', separatorBefore: true })]
      : status === 'paused'
        ? [open, item('resume', t('resume'), 'unlock', 'admin.resume', () => acts.open('resume', admin.id))]
        : [
            open,
            item('role', t('role'), 'edit-2', 'admin.role', () => acts.open('role', admin.id)),
            item('password', t('password'), 'key', 'admin.password', () => acts.password(admin)),
            item('pause', t('pause'), 'lock', 'admin.pause', () => acts.open('pause', admin.id), { variant: 'destructive', separatorBefore: true }),
          ]
  const label = t('options', { name: x.name(admin) })
  return <ResponsiveMenu title={label} trigger={<RowMenuTrigger label={label} data-testid={`menu-${admin.id}`} />} items={items} />
}

function TeamTable({ rows, acts }) {
  const t = useTranslations('settings.team')
  const x = useTeamText()
  const columns = [
    { key: 'name', header: t('cols.admin'), mobile: 'title', cell: (a) => <TwoLine value={x.name(a)} caption={<bdi dir="ltr">{a.email}</bdi>} /> },
    { key: 'role', header: t('cols.role'), width: 190, cell: (a) => x.title(a) },
    { key: 'last', header: t('cols.lastActive'), width: 150, cell: (a) => <span data-last={a.id}>{x.lastActive(a)}</span> },
    { key: 'status', header: t('cols.status'), width: 130, mobile: 'status', cell: (a) => <AdminStatusBadge admin={a} /> },
  ]
  return (
    <div data-slot="team-table" className="max-lg:hidden">
      <DataTable columns={columns} rows={rows} rowTour="admin-row" rowHref={adminHref} rowLabel={(a) => x.name(a)} actionsHeader={t('cols.actions')} rowActions={(a) => <AdminRowMenu admin={a} acts={acts} />} caption={t('label')} />
    </div>
  )
}

function CardLine({ icon, children }) {
  return (
    <p className="flex items-center gap-2 type-body-sm text-foreground">
      <Icon name={icon} size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
      <span className="min-w-0">{children}</span>
    </p>
  )
}

function TeamCards({ rows }) {
  const t = useTranslations('settings.team')
  const x = useTeamText()
  const me = useCurrentUser()
  const [all, setAll] = React.useState(false)
  // The 4 drawn cards cover every state (active · invite pending · paused), yourself after the others (A 48:7937).
  const ordered = React.useMemo(() => teamCardOrder(rows, me?.id, CARDS_SHOWN), [rows, me?.id])
  const shown = all ? ordered : ordered.slice(0, CARDS_SHOWN)
  const line = (a) => {
    const st = adminStatus(a)
    if (st === 'invited') return <CardLine icon="send-2">{t('card.invite', { n: inviteDaysLeft(a) ?? 0 })}</CardLine>
    if (st === 'paused') return <CardLine icon="lock">{t('card.paused', { she: x.she(a), date: x.hijri(a.pausedAt ?? a.lastActive, { year: false }) })}</CardLine>
    return <CardLine icon="clock">{t('card.lastActive', { when: x.lastActive(a) })}</CardLine>
  }
  return (
    <div data-slot="team-cards" className="flex flex-col gap-4 lg:hidden">
      <ul className="grid gap-4" aria-label={t('label')}>
        {shown.map((a, i) => (
          <li key={a.id} data-row={a.id} data-tour={i === 0 ? 'admin-row' : undefined}>
            <Card className="relative h-full gap-4 p-4 shadow-none hover:bg-muted/50 md:p-5">
              <div className="flex items-start gap-3">
                <IconTile icon="profile-2-user" />
                <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                  <Link
                    href={adminHref(a)}
                    className="type-label text-foreground no-underline outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
                  >
                    {x.name(a)}
                  </Link>
                  <span className="type-caption text-muted-foreground">
                    {x.locale === 'ar' ? RLM : ''}
                    <bdi dir="ltr">{a.id}</bdi> · {x.title(a)}
                  </span>
                  {/* The badge sits under the meta line, at the start (A 48:7937). */}
                  <AdminStatusBadge admin={a} />
                </div>
              </div>
              <Separator />
              {line(a)}
            </Card>
          </li>
        ))}
      </ul>
      {rows.length > CARDS_SHOWN && (
        <div className="flex items-center justify-between gap-3">
          <span className="type-body-sm text-muted-foreground">{t('card.foot', { shown: shown.length, total: rows.length })}</span>
          {!all && (
            <Button variant="outline" onClick={() => setAll(true)} className="max-lg:h-11">
              {t('card.showAll')}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
