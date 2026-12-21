'use client'

// Noof › Handed over `?tab=handed-over` (AR C 1021:1168 · EN 1025:9670; 768 1022:2671 / 1025:13444; empty 1022:3203 /
// 1025:13980; WAVE8_MAP §4.2, §8.3–8.4, §14.4, §17.13). No page actions. Alert Warning «12 محادثة تنتظر موظف. أقدمها
// من 18 دقيقة، والهدف أقل من 15 دقيقة.» (all open handovers = the sidebar badge; oldest from the waiting rows only).
// Table ≥ 1024 (reading order): المستخدم · ليش تحوّلت · تنتظر من · الوضع · مع مين · ⋯ (open · take over → the Take
// over alert → the conversation page). Longest wait first; waits from the demo clock. Below 1024: cards (no alert),
// reason line (icon per rule) + «تنتظر من 18 دقيقة» or «مع سارة العنزي». No handovers → Empty «ما فيه محادثات تنتظر».
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { useCurrentUser } from '@/lib/domain/session'
import { conversationHref, handoverRows, handoverSummary, takeOverBlock, waitMinutes } from '@/lib/domain/noof'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { RowMenuTrigger } from '@/components/portal/row-menu-trigger'
import { IconTile } from '@/components/portal/icon-tile'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { TakeOverAlert } from '../conversation/dialogs'
import { CARD_LINK, CardLine, HandoverBadge, NoofError, NoofLoading, NoofStateCard, useNoofAccess, useNoofText } from '../shared'
import { NoofTabsRow } from '../shell/tabs-row'
import { IdChannel, useNoofState, useUserOf } from './conversations-tab'

const RULE_ICON = { askPerson: 'profile-2-user', payment: 'wallet-money', failTwice: 'danger' }
const selSettings = (s) => s.data.noofSettings

/** Who holds it: the stored name (as drawn, «سارة العنزي» / "Sarah Al-Anazi"), else «ما أحد». */
function useWithName() {
  const t = useTranslations('noof')
  const x = useNoofText()
  return (c) => (c.handover?.state === 'withStaff' && c.handover?.withName ? x.pick(c.handover.withName) : t('nobody'))
}

export function HandedOverTab({ forced } = {}) {
  const t = useTranslations('noof.conversations.handed')
  const router = useRouter()
  const hydrated = useHydrated()
  const x = useNoofText()
  const base = useNoofState()
  const noofSettings = useStore(selSettings)
  const state = React.useMemo(() => ({ data: { ...base.data, noofSettings } }), [base, noofSettings])
  const rows = React.useMemo(() => handoverRows(state), [state])
  const sum = handoverSummary(state)
  const [taking, setTaking] = React.useState(null)

  let body
  if (forced === 'loading' || !hydrated) body = <NoofLoading stats={false} />
  else if (forced === 'error') body = <NoofError onRetry={() => router.replace('/noof?tab=handed-over')} />
  else if (rows.length === 0)
    body = <NoofStateCard slot="handed-over-empty" icon="message-text" title={t('empty.title')} body={t('empty.body')} action={{ label: t('empty.action'), href: '/noof?tab=conversations' }} />
  else
    body = (
      <>
        <Alert variant="warning" data-slot="handed-over-alert" className="max-lg:hidden">
          <AlertDescription>
            {sum.waiting > 0
              ? t('alert', { count: sum.count, num: x.num(sum.count), oldest: x.minutes(sum.oldestWaitMin), target: x.minutes(sum.targetMin) })
              : t('alertAllWithStaff', { count: sum.count, num: x.num(sum.count) })}
          </AlertDescription>
        </Alert>
        <HandoverTable rows={rows} state={state} onTakeOver={setTaking} />
        <HandoverCards rows={rows} state={state} />
      </>
    )

  return (
    <div data-slot="noof-handed-over" className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
      <NoofTabsRow tab="handed-over" actions={null} />
      {body}
      <TakeOverAlert conversation={taking} open={Boolean(taking)} onOpenChange={(o) => !o && setTaking(null)} onDone={(c) => router.push(conversationHref(c))} />
    </div>
  )
}

function HandoverTable({ rows, state, onTakeOver }) {
  const t = useTranslations('noof.conversations.handed')
  const tl = useTranslations('noof.conversations.list')
  const td = useTranslations('noof.conversations.detail.deny')
  const tn = useTranslations('noof.actions')
  const router = useRouter()
  const x = useNoofText()
  const me = useCurrentUser()
  const access = useNoofAccess()
  const userOf = useUserOf(state)
  const withName = useWithName()
  const columns = [
    { key: 'user', header: t('cols.user'), cell: (c) => <TwoLine value={x.pick(userOf(c)?.name) || c.userId} caption={<IdChannel c={c} />} /> },
    { key: 'why', header: t('cols.why'), width: 260, cell: (c) => x.pick(c.handover?.reason) },
    { key: 'waiting', header: t('cols.waiting'), width: 120, cell: (c) => <span className="whitespace-nowrap">{x.minutes(waitMinutes(c))}</span> },
    { key: 'status', header: t('cols.status'), width: 120, cell: (c) => <HandoverBadge state={c.handover?.state} /> },
    { key: 'with', header: t('cols.with'), width: 170, cell: (c) => withName(c) },
  ]
  const menu = (c) => {
    const label = tn('options', { name: c.id })
    const block = takeOverBlock(c, me?.id)
    const reason = access.reason('noof.takeOver') ?? (block ? td('heldByOther', { name: withName(c), sex: x.adminSex(c.handover?.withId) }) : undefined)
    const items = [
      { key: 'open', label: tl('menu.open'), icon: 'eye', onSelect: () => router.push(conversationHref(c)) },
      block?.reason === 'mine'
        ? null
        : { key: 'takeOver', label: reason ? <MenuReason label={tl('menu.takeOver')} reason={reason} /> : tl('menu.takeOver'), icon: 'profile-2-user', disabled: Boolean(reason), onSelect: () => onTakeOver(c) },
    ].filter(Boolean)
    return <ResponsiveMenu title={label} trigger={<RowMenuTrigger label={label} />} items={items} />
  }
  return (
    <DataTable
      className="max-lg:hidden"
      columns={columns}
      rows={rows}
      rowTour="handover-row"
      rowHref={conversationHref}
      rowLabel={(c) => `${x.pick(userOf(c)?.name)} · ${x.pick(c.handover?.reason)} · ${c.id}`}
      rowActions={menu}
      actionsHeader={t('cols.actions')}
      caption={t('caption')}
    />
  )
}

function MenuReason({ label, reason }) {
  return (
    <span className="flex flex-col">
      <span>{label}</span>
      <span className="type-caption text-muted-foreground">{reason}</span>
    </span>
  )
}

/** 768 (C 1022:2671): tile message-text, name, «‏NF-… · channel», Badge; reason line; wait or «مع …» line. */
function HandoverCards({ rows, state }) {
  const t = useTranslations('noof.conversations.handed')
  const tn = useTranslations('noof')
  const x = useNoofText()
  const userOf = useUserOf(state)
  const withName = useWithName()
  return (
    <ul className="grid grid-cols-1 gap-4 lg:hidden" aria-label={t('caption')}>
      {rows.map((c, i) => {
        const held = c.handover?.state === 'withStaff'
        return (
          <li key={c.id} data-row={c.id} data-tour={i === 0 ? 'handover-row' : undefined}>
            <Card className="relative h-full gap-4 p-4 shadow-none hover:bg-muted/50 md:p-5">
              <div className="flex items-start gap-3">
                <IconTile icon="message-text" />
                <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                  <Link href={conversationHref(c)} className={CARD_LINK}>
                    {x.pick(userOf(c)?.name) || c.userId}
                  </Link>
                  <span className="type-caption text-muted-foreground">
                    <IdChannel c={c} />
                  </span>
                </div>
                <HandoverBadge state={c.handover?.state} />
              </div>
              <Separator />
              <ul className="flex flex-col gap-3 type-body-sm text-foreground">
                <CardLine icon={RULE_ICON[c.handover?.rule] ?? 'profile-2-user'}>{x.pick(c.handover?.reason)}</CardLine>
                {held ? (
                  <CardLine icon="profile-2-user">{tn('with', { name: withName(c) })}</CardLine>
                ) : (
                  <CardLine icon="timer-1">{t('waitingFor', { time: x.minutes(waitMinutes(c)) })}</CardLine>
                )}
              </ul>
            </Card>
          </li>
        )
      })}
    </ul>
  )
}
