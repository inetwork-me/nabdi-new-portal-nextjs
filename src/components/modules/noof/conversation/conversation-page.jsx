'use client'

// Noof conversation `/noof/[id]` (NF-88213 waiting AR C 1022:1877 · EN 1025:12103 → taken over 1022:2271 / 1025:12763;
// WAVE8_MAP §5, §14.12–14.13, §15, lead decisions 2–4). Crumbs «الرئيسية › نوف (→ the owning tab) › NF-88213»; no record
// header. Actions (AR reading order): Primary «خذ المحادثة» profile-2-user (→ Take over alert) or, once this admin holds
// it, «رجّعها لنوف» refresh (→ Hand back alert) · Outline «سوّ تذكرة» message-text (→ Create ticket). EN: Create a
// ticket · Take over. Role-only (noof.takeOver / handBack / ticket): visible, disabled with the reason; another admin
// holding it → Take over disabled «سارة ماسكة المحادثة».
// Main 736 (start): the state Alert (waiting Warning per rule · taken Info · held by someone else Info · back with Noof
// Info · emergency Destructive · solved none) + «المحادثة» card: transcript bubbles (user muted at the start, Noof accent
// and staff primary at the end; they mirror in EN) and, once taken over, the composer (DS Textarea + «أرسل», always
// WhatsApp). Side 360 (end): «المستخدم» (name · masked mobile from the user store · booking · channel) and «التحويل»
// (reason · rule · waiting → «مع مين» once taken · ticket links, head link «افتح التذكرة»). One column below 1024.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link, usePathname } from '@/i18n/navigation'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { useHydrated, useStore } from '@/lib/store/use-store'
import { useCurrentUser } from '@/lib/domain/session'
import { ticketHref, isOpenTicket } from '@/lib/domain/tickets'
import { conversationById, conversationTickets, holderId, isOpenHandover, replyError, replyToConversation, transcriptOf, waitMinutes } from '@/lib/domain/noof'
import { notify } from '@/components/nabdi/notify'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { PageCrumbs, compactTrail } from '@/components/portal/app-shell/page-crumbs'
import { ActionsRow } from '@/components/portal/page-top'
import { InfoCard } from '@/components/portal/compositions/flow'
import { NoofTranscript } from '@/components/portal/compositions/ops'
import { detailParent, matchDetail } from '@/components/modules/placeholder/routes'
import { LoadingCard, RecordNotFound } from '@/components/modules/placeholder/placeholder-parts'
import { Ltr, useNoofAccess, useNoofText, useSettled } from '../shared'
import { CreateTicketDialog, HandBackAlert, TakeOverAlert } from './dialogs'

const LINK = 'text-primary underline-offset-4 hover:underline focus-visible:underline'

export function ConversationPage() {
  const tc = useTranslations('common')
  const tp = useTranslations('pages.noof')
  const pathname = usePathname()
  const hydrated = useHydrated()
  const [id] = matchDetail('conversation', pathname) ?? []
  const c = useStore((s) => (id ? conversationById(s, id) : null))
  const settled = useSettled(id === PLACEHOLDER, pathname)
  const back = detailParent('conversation', c)
  const crumbs = [{ label: tc('home'), href: '/' }, { label: tp('title'), href: back }, { label: c?.id ?? id ?? '' }]

  let body
  if (!hydrated || !settled) body = <LoadingCard />
  else if (!c) body = <RecordNotFound id={id} back="/noof?tab=conversations" />
  else body = <ConversationView c={c} />

  return (
    <div data-slot="conversation-page" data-conversation={c?.id} data-status={c?.status} data-handover={c?.handover?.state ?? 'none'} className="flex flex-col gap-6 max-lg:gap-4">
      <PageCrumbs items={compactTrail(crumbs)} />
      {body}
    </div>
  )
}

const selAdmins = (s) => s.data.admins
const selTickets = (s) => s.data.tickets
const selBookings = (s) => s.data.bookings

function ConversationView({ c }) {
  const t = useTranslations('noof.conversations.detail')
  const tn = useTranslations('noof.actions')
  const x = useNoofText()
  const me = useCurrentUser()
  const access = useNoofAccess()
  const admins = useStore(selAdmins)
  const allTickets = useStore(selTickets)
  const bookings = useStore(selBookings)
  const user = useStore((s) => (s.data.users ?? []).find((u) => u.id === c.userId) ?? null)
  const [dialog, setDialog] = React.useState(null)
  const close = (o) => !o && setDialog(null)

  const tickets = React.useMemo(() => conversationTickets({ data: { tickets: allTickets } }, c), [allTickets, c])
  const booking = c.bookingId ? (bookings ?? []).find((b) => b.id === c.bookingId) : null
  const adminById = (aid) => (admins ?? []).find((a) => a.id === aid) ?? null

  const holder = holderId(c)
  const mine = Boolean(holder) && holder === me?.id
  const holderName = c.handover?.withName ? x.pick(c.handover.withName) : x.pick(adminById(holder)?.name)
  const heldReason = holder && !mine ? t('deny.heldByOther', { name: x.first(c.handover?.withName ?? adminById(holder)?.name), sex: x.adminSex(holder) }) : undefined
  const userFirst = x.first(user?.name)

  const actions = {
    secondary: { tour: 'noof-ticket', label: tn('createTicket'), icon: 'message-text', onClick: () => setDialog('ticket'), disabledReason: access.reason('noof.ticket') },
    primary: mine
      ? { tour: 'noof-hand-back', label: tn('handBack'), icon: 'refresh', compactIcon: 'refresh', onClick: () => setDialog('handBack'), disabledReason: access.reason('noof.handBack') }
      : { tour: 'noof-take-over', label: tn('takeOver'), icon: 'profile-2-user', compactIcon: 'profile-2-user', onClick: () => setDialog('takeOver'), disabledReason: access.reason('noof.takeOver') ?? heldReason },
  }

  // State alert
  const minutes = x.minutes(waitMinutes(c))
  let alert = null
  if (c.status === 'emergency') alert = { variant: 'destructive', text: t('alert.emergency') }
  else if (mine) alert = { variant: 'info', text: t('alert.taken', { sex: x.adminSex(me?.id), name: userFirst }) }
  else if (holder) alert = { variant: 'info', text: t('alert.heldByOther', { admin: holderName, sex: x.adminSex(holder) }) }
  else if (isOpenHandover(c)) {
    const rule = ['payment', 'askPerson', 'failTwice'].includes(c.handover?.rule) ? c.handover.rule : 'other'
    alert = { variant: 'warning', text: t(`alert.${rule}`, { time: minutes, sex: x.userSex(user) }) }
  } else if (c.handover?.state === 'backWithNoof') alert = { variant: 'info', text: t('alert.backWithNoof') }

  const messages = transcriptOf(c).map((m) => {
    const who = m.from === 'user' ? userFirst : m.from === 'noof' ? t('noof') : x.first(adminById(m.by)?.name)
    return { id: m.id, from: m.from, body: <span dir="auto">{x.pick(m.body)}</span>, meta: `${who} · ${x.clock(m.at)}` }
  })

  const ticketLink = (tk) => (
    <Link key={tk.id} href={ticketHref(tk)} className={LINK}>
      <Ltr>{tk.id}</Ltr> · {x.ticketClass(tk.category)}
    </Link>
  )
  const ticketValue = tickets.length ? (
    <span className="inline-flex flex-wrap justify-end gap-x-2 gap-y-1">
      {tickets.map((tk, i) => (
        <React.Fragment key={tk.id}>
          {i > 0 && <span aria-hidden="true">،</span>}
          {ticketLink(tk)}
        </React.Fragment>
      ))}
    </span>
  ) : null
  const openTicket = tickets.find(isOpenTicket) ?? tickets[0] ?? null

  const userRows = [
    { key: 'name', label: t('user.name'), value: x.pick(user?.name) || c.userId },
    user?.mobile && { key: 'mobile', label: t('user.mobile'), value: <Ltr>{user.mobile}</Ltr> },
    booking && {
      key: 'booking',
      label: t('user.booking'),
      value: (
        <Link href={`/bookings/${encodeURIComponent(booking.id)}`} className={LINK}>
          {x.locale === 'ar' ? (
            <>
              {x.money(booking.amount)} · <Ltr>{booking.id}</Ltr>
            </>
          ) : (
            `${booking.id} · ${x.money(booking.amount)}`
          )}
        </Link>
      ),
    },
    { key: 'channel', label: t('user.channel'), value: x.channel(c.channel) },
    !c.handover && ticketValue && { key: 'ticket', label: t('user.ticket'), value: ticketValue },
  ].filter(Boolean)

  const h = c.handover
  const stateRow = !h
    ? null
    : h.state === 'waiting'
      ? { key: 'waiting', label: t('handover.waiting'), value: minutes }
      : h.state === 'withStaff'
        ? { key: 'with', label: t('handover.with'), value: holderName }
        : { key: 'status', label: t('handover.status'), value: x.handoverState(h.state) }
  const handoverRows = h
    ? [
        { key: 'reason', label: t('handover.reason'), value: x.pick(h.reason) || t('handover.stepIn') },
        h.rule && { key: 'rule', label: t('handover.rule'), value: x.rule(h.rule) },
        stateRow,
        ticketValue && { key: 'ticket', label: t('handover.ticket'), value: ticketValue },
      ].filter(Boolean)
    : null

  return (
    <>
      <ActionsRow actions={actions} />
      <div className="grid min-w-0 items-start gap-6 max-lg:gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
          {alert && (
            <Alert variant={alert.variant} data-slot="conversation-alert" data-variant={alert.variant}>
              <AlertDescription>{alert.text}</AlertDescription>
            </Alert>
          )}
          <Card data-slot="noof-conversation" className="gap-4 shadow-none">
            <CardTitle as="h3">{t('conversation')}</CardTitle>
            <NoofTranscript messages={messages} label={t('conversation')} />
            {mine && (
              <>
                <Separator />
                <Composer c={c} disabledReason={access.reason('noof.reply')} />
              </>
            )}
          </Card>
        </div>
        <div className="flex min-w-0 flex-col gap-6 max-lg:gap-4">
          <InfoCard title={t('user.title')} rows={userRows} className="shadow-none" data-testid="conversation-user" />
          {handoverRows && (
            <InfoCard
              title={t('handover.title')}
              rows={handoverRows}
              className="shadow-none"
              data-testid="conversation-handover"
              action={
                openTicket ? (
                  <Button variant="link" size="sm" asChild>
                    <Link href={ticketHref(openTicket)}>{t('handover.openTicket')}</Link>
                  </Button>
                ) : null
              }
            />
          )}
        </div>
      </div>
      <TakeOverAlert conversation={c} open={dialog === 'takeOver'} onOpenChange={close} onDone={() => setDialog(null)} />
      <HandBackAlert conversation={c} open={dialog === 'handBack'} onOpenChange={close} />
      <CreateTicketDialog conversation={c} open={dialog === 'ticket'} onOpenChange={close} />
    </>
  )
}

/** The taken-over composer (C 1022:2271): DS Textarea + Primary «أرسل» send-2 at the end, caption below. */
function Composer({ c, disabledReason }) {
  const t = useTranslations('noof.conversations.detail.composer')
  const tt = useTranslations('noof.conversations.toasts')
  const x = useNoofText()
  const me = useCurrentUser()
  const id = React.useId()
  const [text, setText] = React.useState('')
  const send = () => {
    if (replyError({ text })) return
    const res = replyToConversation({ conversationId: c.id, text })
    if (!res) return notify.error(tt('error'))
    setText('')
    notify.success(tt('reply'), { description: tt('replyBody') })
  }
  return (
    <div data-slot="take-over-composer" data-tour="take-over-composer" className="flex flex-col gap-2">
      <div className="flex items-end gap-2">
        <Textarea
          id={id}
          aria-label={t('label')}
          aria-describedby={`${id}-c`}
          value={text}
          placeholder={t('placeholder', { sex: x.adminSex(me?.id) })}
          onChange={(e) => setText(e.target.value)}
          disabled={Boolean(disabledReason)}
          className="min-h-24 flex-1"
        />
        <Button onClick={send} disabled={Boolean(disabledReason) || Boolean(replyError({ text }))} data-testid="noof-reply-send">
          <Icon name="send-2" />
          {t('send')}
        </Button>
      </div>
      <p id={`${id}-c`} className="type-caption text-muted-foreground">
        {t('caption')}
      </p>
    </div>
  )
}
