'use client'

// Admin page `/settings/team/<id>` (Sara AD-07: A 48:6936 / EN 53:15182; WAVE9_MAP §3.2, §15, lead decisions 4, 6, 8) and
// «ملفي الشخصي» (= /settings/team/<me>, every role; the shell's access rule lets each admin open only their own page
// unless their role opens Admin team).
// Crumbs «الرئيسية › الإعدادات › فريق الإدارة › سارة العنزي» (own page without the team area: «الرئيسية › ملفي الشخصي»).
// Actions (AR reading order): Primary «غيّر الدور» `edit-2` · Outline «أرسل رابط كلمة المرور» `key` (toast, no audit).
//   Paused: Primary «رجّع الحساب». Invited: Primary «أرسلها مرة ثانية» + Destructive «ألغِ الدعوة».
//   Role-only: disabled with settings.deny.*; on your own page / the last super admin: «ما تقدر تغيّر دورك…» /
//   «لازم يبقى مشرف عام واحد على الأقل».
// Body (848, side nav at the reading start when the role opens Settings):
//   Card · admin: tile + name + «‏AD-07 · sara.a@nabdi.sa» + status Badge; Info rows الدور · الجوال · التحقق بخطوتين ·
//     انضمت (gender from isShe). Paused → Alert Warning «الحساب موقوف من {date} · {reason}» above it.
//   Invited → Card «الدعوة» (sent · expires · invited by) instead of sessions / pause.
//   Card «وش تقدر تسوي» + Link «شوف الأدوار»: the role's Full + limited cells from the store matrix (auditor: one line).
//   Card «الجلسات» + Outline sm «اطلعها من كل الأجهزة» (audited) — not on your own page.
//   Card «إيقاف الحساب» + Destructive sm «أوقف الحساب» — active admins only, never on your own page.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link, usePathname } from '@/i18n/navigation'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { isLimited } from '@/lib/domain/roles'
import { PAUSE_REASONS, adminById, adminPermissions, adminStatus, inviteDaysLeft } from '@/lib/domain/settings-team'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { DETAILS, matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { FlowCardHead, InfoRows, FLOW_CARD } from '@/components/portal/compositions/flow/info-rows'
import { IconTile } from '@/components/portal/icon-tile'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { SettingsFrame } from './frame'
import { AdminStatusBadge } from './team-section'
import { useAdminActions } from './dialogs'
import { useTeamAccess, useTeamText } from './text'

const RLM = '‏'
/** This browser on your own page (the demo device, audit.js DEMO_DEVICE). */
const THIS_DEVICE = { device: { ar: 'Chrome على Windows', en: 'Chrome on Windows' }, city: { ar: 'الرياض', en: 'Riyadh' }, current: true }

/** Wait one short beat on a `_` URL so <RestorePath> can put the real id back before we say Not found. */
function useSettled(waiting, pathname) {
  const [waited, setWaited] = React.useState(null)
  React.useEffect(() => {
    if (!waiting) return
    const id = setTimeout(() => setWaited(pathname), 300)
    return () => clearTimeout(id)
  }, [waiting, pathname])
  return !waiting || waited === pathname
}

export function AdminPage() {
  const t = useTranslations('settings.team')
  const tp = useTranslations('pages')
  const tc = useTranslations('common')
  const x = useTeamText()
  const access = useTeamAccess()
  const pathname = usePathname()
  const hydrated = useHydrated()
  const [id] = matchDetail('admin', pathname) ?? []
  const admin = useStore((s) => (id ? adminById(s, id) : null))
  const settled = useSettled(id === PLACEHOLDER, pathname)
  const acts = useAdminActions({ afterPause: 'team', afterCancel: 'team' })
  const self = Boolean(admin && admin.id === access.selfId)
  const teamOpen = access.canOpenSection('team')

  const name = admin ? x.name(admin) : id
  const ownCrumbs = !teamOpen && self ? [{ label: tc('home'), href: '/' }, { label: t('myProfile') }] : null
  const sections = teamOpen ? access.sections : []
  const actions = admin && hydrated ? pageActions() : null

  function pageActions() {
    const status = adminStatus(admin)
    const reason = (action, opts) => access.block(admin, action, opts) ?? undefined
    if (status === 'invited')
      return {
        primary: { label: t('page.resendButton'), icon: 'send-2', onClick: () => acts.resend(admin), disabledReason: reason('admin.resend') },
        after: { label: t('page.cancelButton'), icon: 'close-circle', variant: 'destructive', onClick: () => acts.open('cancel', admin.id), disabledReason: reason('admin.cancelInvite') },
      }
    if (status === 'paused') return { primary: { label: t('page.resumeButton'), icon: 'unlock', onClick: () => acts.open('resume', admin.id), disabledReason: reason('admin.resume') } }
    return {
      primary: { label: t('page.changeRole'), icon: 'edit-2', onClick: () => acts.open('role', admin.id), disabledReason: reason('admin.role') },
      secondary: { label: t('page.sendPassword'), icon: 'key', onClick: () => acts.password(admin), disabledReason: reason('admin.password') },
    }
  }

  let body
  if (!hydrated || !settled) body = <LoadingCard />
  else if (!admin) body = <RecordNotFound id={id} back={DETAILS.admin.parent} />
  else
    body = (
      <>
        {adminStatus(admin) === 'paused' && <PausedAlert admin={admin} />}
        <ProfileCard admin={admin} />
        {adminStatus(admin) === 'invited' && <InviteCard admin={admin} />}
        <CanDoCard admin={admin} self={self} />
        {adminStatus(admin) !== 'invited' && <SessionsCard admin={admin} self={self} acts={acts} />}
        {adminStatus(admin) === 'active' && !self && <PauseCard admin={admin} acts={acts} />}
      </>
    )

  return (
    <SettingsFrame
      section="team"
      sections={sections}
      slot="settings-admin"
      data-admin={admin?.id}
      data-state={hydrated && settled && !admin ? 'not-found' : undefined}
      ownCrumbs={ownCrumbs}
      crumbs={[{ label: name || tp('settings.sections.team') }]}
      actions={actions}
    >
      {body}
      {acts.dialogs}
    </SettingsFrame>
  )
}

function PausedAlert({ admin }) {
  const t = useTranslations('settings.team.page')
  const x = useTeamText()
  const reason = PAUSE_REASONS[admin.pauseReason?.key]
  const note = admin.pauseReason?.note
  return (
    <Alert variant="warning" data-slot="admin-paused">
      <AlertDescription>
        {t('pausedAlert', { date: x.hijri(admin.pausedAt), reason: reason ? x.pick(reason) : '—' })}
        {note ? ` — ${note}` : ''}
      </AlertDescription>
    </Alert>
  )
}

function ProfileCard({ admin }) {
  const t = useTranslations('settings.team.page')
  const x = useTeamText()
  const she = x.she(admin)
  const tf = admin.twoFactor
  const twoStep = tf?.on ? t(tf.method === 'sms' ? 'twoStepSms' : 'twoStepApp') : t('twoStepOff', { she })
  return (
    <Card data-slot="admin-card" className={FLOW_CARD}>
      <div className="flex items-start gap-3">
        <IconTile icon="profile-2-user" />
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="type-title text-foreground">{x.name(admin)}</h2>
          <p className="type-body-sm text-muted-foreground">
            {x.locale === 'ar' ? RLM : ''}
            <bdi dir="ltr">{admin.id}</bdi> · <bdi dir="ltr">{admin.email}</bdi>
          </p>
        </div>
        <AdminStatusBadge admin={admin} />
      </div>
      <InfoRows
        rows={[
          { key: 'role', label: t('role'), value: x.title(admin) },
          { key: 'mobile', label: t('mobile'), value: admin.mobile ?? '—', ltr: true },
          { key: 'twoStep', label: t('twoStep'), value: twoStep },
          { key: 'joined', label: t('joined', { she }), value: admin.joined ? x.hijri(admin.joined) : t('notJoined', { she }) },
        ]}
      />
    </Card>
  )
}

function InviteCard({ admin }) {
  const t = useTranslations('settings.team')
  const x = useTeamText()
  const by = useStore((s) => adminById(s, admin.invitedBy))
  const left = inviteDaysLeft(admin) ?? 0
  return (
    <Card data-slot="admin-invite" className={FLOW_CARD}>
      <FlowCardHead title={t('page.invite')} />
      <InfoRows
        rows={[
          { key: 'sent', label: t('page.invitedAt'), value: `${x.hijri(admin.invitedAt)} · ${x.time(admin.invitedAt)}` },
          admin.resentAt && { key: 'resent', label: t('page.resentAt'), value: `${x.hijri(admin.resentAt)} · ${x.time(admin.resentAt)}` },
          { key: 'expires', label: t('page.expires'), value: t('page.expiresLine', { date: x.hijri(admin.inviteExpiresOn), left: t('stats.pendingCaption', { n: left }) }) },
          by && { key: 'by', label: t('page.invitedByLabel', { she: x.she(admin) }), value: x.name(by) },
        ].filter(Boolean)}
      />
    </Card>
  )
}

/** Limited cell text on the admin page: refunds limits read «لين 500 ر.س» / "Up to SAR 500" (A 48:6936). */
function cellText(area, cell, x, t) {
  if (cell === 'full') return t('full')
  if (!isLimited(cell)) return '—'
  const v = x.pick(cell)
  if (area !== 'refunds' || !/\d/.test(v)) return v
  return x.locale === 'ar' ? `${v} ${t('sar')}` : v.replace(/(\d[\d,]*)/, `${t('sar')} $1`)
}

function CanDoCard({ admin, self }) {
  const t = useTranslations('settings.team.page')
  const x = useTeamText()
  const access = useTeamAccess()
  const rows = adminPermissions(admin.role, access.matrix)
  const rolesOpen = access.canOpenSection('roles')
  return (
    <Card data-slot="admin-can" className={FLOW_CARD}>
      <FlowCardHead
        title={self ? t('canSelf') : t('can', { she: x.she(admin) })}
        action={
          rolesOpen && (
            <Button variant="link" size="sm" asChild className="px-0">
              <Link href="/settings/roles">{t('viewRoles')}</Link>
            </Button>
          )
        }
      />
      {rows.length ? (
        <InfoRows rows={rows.map((r) => ({ key: r.area, label: x.pick(r.label), value: cellText(r.area, r.cell, x, t) }))} />
      ) : (
        <p className="type-body-sm text-muted-foreground">{admin.role === 'auditor' ? t('viewOnly', { she: x.she(admin) }) : t('nothing')}</p>
      )}
    </Card>
  )
}

function SessionsCard({ admin, self, acts }) {
  const t = useTranslations('settings.team.sessions')
  const x = useTeamText()
  const access = useTeamAccess()
  const she = x.she(admin)
  // Your own page always lists this browser (the demo device) as the current session.
  const list = admin.sessions?.length ? admin.sessions : self ? [THIS_DEVICE] : []
  const reason = self ? null : (access.reason('admin.signOut') ?? (list.length ? null : t('noneDisabled')))
  const button = !self && (
    <SignOutButton label={t('signOut', { she })} reason={reason} onClick={() => acts.signOut(admin)} />
  )
  return (
    <Card data-slot="admin-sessions" className={FLOW_CARD}>
      <FlowCardHead title={t('title')} action={button} />
      {list.length ? (
        <InfoRows rows={list.map((s, i) => ({ key: i, label: `${x.pick(s.device)} · ${x.pick(s.city)}`, value: s.current ? t('now') : s.lastSeen ? x.when(s.lastSeen) : '—' }))} />
      ) : (
        <p className="type-body-sm text-muted-foreground">{self ? t('noneSelf') : t('none', { she })}</p>
      )}
    </Card>
  )
}

/** Outline sm «اطلعها من كل الأجهزة» `logout`; disabled with its reason as a tooltip on a focusable wrapper. */
function SignOutButton({ label, reason, onClick }) {
  const btn = (
    <Button variant="outline" size="sm" onClick={reason ? undefined : onClick} disabled={Boolean(reason)} tabIndex={reason ? -1 : undefined} aria-hidden={reason ? 'true' : undefined} data-testid="sign-out-everywhere" className="max-lg:h-11">
      <Icon name="logout" size={16} />
      {label}
    </Button>
  )
  if (!reason) return btn
  return (
    <SimpleTooltip label={reason}>
      <span tabIndex={0} role="button" aria-disabled="true" aria-label={`${label}. ${reason}`} data-disabled-reason={reason} className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {btn}
      </span>
    </SimpleTooltip>
  )
}

function PauseCard({ admin, acts }) {
  const t = useTranslations('settings.team.page')
  const x = useTeamText()
  const access = useTeamAccess()
  const reason = access.block(admin, 'admin.pause')
  const btn = (
    <Button variant="destructive" size="sm" onClick={reason ? undefined : () => acts.open('pause', admin.id)} disabled={Boolean(reason)} tabIndex={reason ? -1 : undefined} aria-hidden={reason ? 'true' : undefined} data-testid="pause-account" className="max-lg:h-11">
      <Icon name="lock" size={16} />
      {t('pauseButton')}
    </Button>
  )
  return (
    <Card data-slot="admin-pause" className={FLOW_CARD}>
      <CardTitle as="h3">{t('pauseTitle')}</CardTitle>
      <p className="type-body-sm text-muted-foreground">{t('pauseBody', { she: x.she(admin) })}</p>
      <div className="flex">
        {reason ? (
          <SimpleTooltip label={reason}>
            <span tabIndex={0} role="button" aria-disabled="true" aria-label={`${t('pauseButton')}. ${reason}`} data-disabled-reason={reason} className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {btn}
            </span>
          </SimpleTooltip>
        ) : (
          btn
        )}
      </div>
    </Card>
  )
}
