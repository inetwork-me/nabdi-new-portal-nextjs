'use client'

// Noof › Follow-ups tab body (`/noof?tab=follow-ups`; AR C 1021:1631 · EN 1025:10480; WAVE8_MAP §4.3, §12.6, §15, §17.10,
// §17.13). Rendered by the Noof page (builder B) under its tabs row; the tab has no page actions (useFollowUpsActions
// returns none) and no stats (none drawn).
//   Alert Info «نوف ترسل سؤال بعد كل زيارة أو طلب…» → table المريض ← المزود · السؤال · الرد · النتيجة · انرسلت · ⋯.
//   Rows = followUpRows (7: the 4 drawn + Finance's 3 off-Nabdi reports), newest sent first (§17.13).
//   Row link = followUpLink: an off-Nabdi report → Finance › Points & commissions `?report=FU-…`; FU-30398 → its
//   shipment; the rest → the user's profile. A role that can't open the target module sees a plain row (no link, no ⋯).
//   Below 1024 the rows are cards (Wave 6/7 768 card pattern: icon tile + names + «‏FU-… · kind» + Badge, Separator,
//   icon lines).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { useCurrentRole } from '@/lib/domain/session'
import { canOpen } from '@/lib/domain/roles'
import { FOLLOW_UP_TONE, followUpLink, followUpRows } from '@/lib/domain/noof-settings'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Separator } from '@/components/ui/separator'
import { Icon } from '@/components/icons'
import { IconTile } from '@/components/portal/icon-tile'
import { ProviderRowMenu } from '@/components/modules/providers/shared/row-menu'
import { LoadingCard } from '@/components/modules/placeholder/placeholder-parts'
import { Ltr, useNoofSettingsText } from '../settings/text'

const MENU_ICON = { finance: 'wallet-money', shipment: 'truck-fast', user: 'profile-circle' }
const CARD_LINK =
  "type-label text-foreground no-underline outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"

const selFollowUps = (s) => s.data.followUps
const selUsers = (s) => s.data.users
const selMatrix = (s) => s.data.roleMatrix

/** The tab's page actions (PageActions shape): none drawn on Follow-ups. */
export function useFollowUpsActions() {
  return {}
}

/** Rows with their names and the link the current role may open. */
function useRows() {
  const followUps = useStore(selFollowUps)
  const users = useStore(selUsers)
  const role = useCurrentRole()
  const matrix = useStore(selMatrix)
  return React.useMemo(() => {
    const byId = new Map((users ?? []).map((u) => [u.id, u]))
    return followUpRows({ data: { followUps } }).map((f) => {
      const link = followUpLink(f)
      return { ...f, user: byId.get(f.userId) ?? null, link: link && canOpen(role, link.module, matrix) ? link : null }
    })
  }, [followUps, users, role, matrix])
}

export function FollowUpsTab({ className }) {
  const t = useTranslations('noof.settings.followUps')
  const hydrated = useHydrated()
  const rows = useRows()
  return (
    <div data-slot="follow-ups-tab" className={className ?? 'flex min-w-0 flex-col gap-6 max-lg:gap-4'}>
      <Alert variant="info" className="max-lg:hidden">
        <AlertDescription>{t('alert')}</AlertDescription>
      </Alert>
      {!hydrated ? (
        <LoadingCard />
      ) : rows.length ? (
        <>
          <FollowUpsTable rows={rows} />
          <FollowUpCards rows={rows} />
        </>
      ) : (
        <Card data-slot="follow-ups-empty" className="items-center justify-center py-12 shadow-none">
          <Empty icon="message-text" title={t('empty.title')} description={t('empty.body')} />
        </Card>
      )}
    </div>
  )
}

/** «هند السالم ← عيادات نجد سمايل» / "Hind Al-Salem → Najd Smile" (provider missing → the patient alone). */
function usePair() {
  const t = useTranslations('noof.settings.followUps')
  const x = useNoofSettingsText()
  return (f) => {
    const patient = x.pick(f.user?.name) || f.userId
    const provider = x.pick(f.providerName)
    return provider ? t('pair', { patient, provider }) : patient
  }
}

/** «‏FU-30412 · بعد الزيارة». */
function FollowUpMeta({ f, className }) {
  const td = useTranslations('data')
  return (
    <span className={className}>
      <Ltr>{f.id}</Ltr>
      {f.kind ? ` · ${td(`followUpKind.${f.kind}`)}` : ''}
    </span>
  )
}

export function FollowUpBadge({ f, className }) {
  const td = useTranslations('data')
  return (
    <Badge data-slot="follow-up-result" data-status={f.result} variant={FOLLOW_UP_TONE[f.result] ?? 'secondary'} className={className}>
      {td(`status.followUps.${f.result}`, { rating: f.rating ?? '' })}
    </Badge>
  )
}

function RowMenu({ f, name }) {
  const t = useTranslations('noof.settings.followUps.menu')
  if (!f.link) return null
  return <ProviderRowMenu label={t('options', { name })} items={[{ key: f.link.kind, label: t(f.link.kind), icon: MENU_ICON[f.link.kind], href: f.link.href }]} />
}

function FollowUpsTable({ rows }) {
  const t = useTranslations('noof.settings.followUps')
  const x = useNoofSettingsText()
  const pair = usePair()
  const columns = [
    { key: 'pair', header: t('cols.patient'), cell: (f) => <TwoLine value={pair(f)} caption={<FollowUpMeta f={f} />} /> },
    { key: 'question', header: t('cols.question'), width: 200, cell: (f) => <span className="type-body-sm">{x.pick(f.question)}</span> },
    { key: 'reply', header: t('cols.reply'), width: 220, cell: (f) => <span className="type-body-sm">{f.reply ? x.pick(f.reply) : t('noReply')}</span> },
    { key: 'result', header: t('cols.result'), width: 140, cell: (f) => <FollowUpBadge f={f} /> },
    { key: 'sent', header: t('cols.sent'), width: 140, cell: (f) => <span className="whitespace-nowrap type-label-sm">{x.sent(f.sentAt)}</span> },
  ]
  return (
    <DataTable
      className="max-lg:hidden"
      columns={columns}
      rows={rows}
      rowHref={(f) => f.link?.href}
      rowLabel={(f) => `${pair(f)} ${f.id}`}
      actionsHeader={t('cols.actions')}
      rowActions={(f) => <RowMenu f={f} name={pair(f)} />}
      caption={t('label')}
    />
  )
}

function CardLine({ icon, children }) {
  return (
    <li className="flex items-center gap-2">
      <Icon name={icon} size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
      <span className="min-w-0">{children}</span>
    </li>
  )
}

function FollowUpCards({ rows }) {
  const t = useTranslations('noof.settings.followUps')
  const x = useNoofSettingsText()
  const pair = usePair()
  return (
    <ul data-slot="follow-up-cards" className="grid gap-4 sm:grid-cols-2 lg:hidden" aria-label={t('label')}>
      {rows.map((f) => (
        <li key={f.id} data-row={f.id}>
          <Card className="relative h-full gap-4 p-4 shadow-none md:p-5">
            <div className="flex items-start gap-3">
              <IconTile icon="message-text" />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                {f.link ? (
                  <Link href={f.link.href} className={CARD_LINK}>
                    {pair(f)}
                  </Link>
                ) : (
                  <span className="type-label text-foreground">{pair(f)}</span>
                )}
                <FollowUpMeta f={f} className="type-caption text-muted-foreground" />
                <FollowUpBadge f={f} />
              </div>
            </div>
            <Separator />
            <ul className="flex flex-col gap-3 type-body-sm text-foreground">
              <CardLine icon="message-question">{x.pick(f.question)}</CardLine>
              <CardLine icon="message-text">{f.reply ? x.pick(f.reply) : t('noReply')}</CardLine>
              <CardLine icon="clock">
                {t('card.sent')} · {x.sent(f.sentAt)}
              </CardLine>
            </ul>
            <span aria-hidden="true" className="flex-1" />
          </Card>
        </li>
      ))}
    </ul>
  )
}
