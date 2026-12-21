'use client'

// Cards of the ticket page (B NB-T-2304 1007:3656 / EN 1014:14128 · 768 1007:4396; NB-T-2309 escalated 1007:4890 /
// EN 1014:15629; WAVE4_MAP §5, §6). Every ticket renders from its own store record:
//   TicketHeaderCard   icon tile `message-question` · subject (Title) · «نورة العتيبي · فتحتها 6 رجب · 8:02 م» ·
//                      Badges status (Info مفتوحة · Destructive متصعّدة · Success محلولة) + class (Secondary)
//   ResponseTimeCard   «وقت الرد» info rows: open 5 rows (owner, agreed, time left / over by, ends, then escalates to) ·
//                      escalated 4–5 rows (owner now, before, agreed, over by | time left + ends) · resolved 4 rows
//   ThreadCard         «المحادثة»: messages + Separators, then the reply composer (open) or the closed line (resolved).
//                      The composer's channel rows are the opener's (useOpenerChannels): a user's contacts (never
//                      app-only) or a provider's portal · email · SMS (+ WhatsApp where it has one).
//   LinkedRecordCard   «الطلب المرتبط»: icon tile + «طلب صيدلية · 186 ر.س» + «‏OR-11846 · صنف واحد ناقص» + Outline sm
//                      «افتح»; full-width Outline «اطلب استرداد» on provider / payment tickets (not on shipping, as drawn)
//   TicketTrailCard    «مسار التذكرة» from detail.events + the SLA clock (current `clock` step, future empty dot)
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useStore } from '@/lib/store/use-store'
import { recordHref } from '@/lib/domain/record-href'
import { profileOf } from '@/lib/domain/users'
import { profileOf as providerProfileOf } from '@/lib/domain/providers'
import {
  ESCALATE_REASON_TEXT,
  TICKET_STATUS_TONE,
  autoEscalationTarget,
  minutesLeft,
  previousOwnerId,
  ticketOwnerId,
} from '@/lib/domain/tickets'
import { formatMoney } from '@/lib/money'
import { Link } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { IconTile } from '@/components/portal/icon-tile'
import { NoofTranscript } from '@/components/portal/compositions/ops'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { transcriptOf } from '@/lib/domain/noof'
import { FLOW_CARD, InfoCard, RoleBlocked } from '@/components/portal/compositions/flow'
import { ActivityTimelineCard, ChannelChoices, EscalationAlert, ReplyComposer, TicketMessage, defaultUserChannels, useUserChannels } from '@/components/portal/compositions/ops'
import { Ltr, useTicketText } from './text'

/* ------------------------------------------------------------------ people */

/** The people a ticket names, resolved from the store. */
export function useTicketPeople(ticket) {
  const admins = useStore((s) => s.data.admins)
  const users = useStore((s) => s.data.users)
  const providers = useStore((s) => s.data.providers)
  const userId = ticket?.userId
  const providerId = ticket?.providerId
  const admin = (id) => (admins ?? []).find((a) => a.id === id) ?? null
  const user = userId ? ((users ?? []).find((u) => u.id === userId) ?? null) : null
  const provider = providerId ? ((providers ?? []).find((p) => p.id === providerId) ?? null) : null
  return { admin, user, provider }
}

/** Who opened the ticket: the user, else the provider (NB-T-2310). → { name {ar,en}, sex, initials }. */
export function useOpener(ticket) {
  const { user, provider } = useTicketPeople(ticket)
  const first = ticket?.detail?.messages?.[0]
  if (user) return { kind: 'user', record: user, name: user.name, initials: user.initials, sex: profileOf(user).sex === 'female' ? 'female' : 'male' }
  const name = first?.name ?? provider?.name ?? { ar: '—', en: '—' }
  return { kind: 'provider', record: provider, name, initials: first?.initials ?? provider?.initials, sex: 'male' }
}

/* ------------------------------------------------------------------ channels (brief §6g) */

/** A user's contacts for the channel rows: mobile (WhatsApp when the user is reachable there), email, app. */
export function contactsOf(user) {
  if (!user) return null
  const p = profileOf(user)
  return { mobile: user.mobile ?? p.mobile, whatsapp: p.reach?.includes('whatsapp') ? undefined : false, email: p.email, hasApp: p.hasApp }
}

/**
 * The channel rows for whoever opened the ticket → { kind, rows, defaults, keepOneReason }.
 * User: useUserChannels(contactsOf(user)), default every available row but email (as drawn). Provider: «بوابة المزود» ·
 * email · SMS from the provider record's contact (+ WhatsApp only where the contact has one); a row without its contact
 * is disabled with the reason; default every available row. Never app- or portal-only (SMS or WhatsApp stays on).
 */
export function useOpenerChannels(ticket) {
  const t = useTranslations('portal.ops.send')
  const opener = useOpener(ticket)
  const user = opener.kind === 'user' ? opener.record : null
  const provider = opener.kind === 'provider' ? opener.record : null
  const contacts = React.useMemo(() => contactsOf(user), [user])
  const userRows = useUserChannels(contacts, { showContacts: false })
  return React.useMemo(() => {
    if (opener.kind !== 'provider') return { kind: 'user', rows: userRows, defaults: defaultUserChannels(userRows), keepOneReason: undefined }
    const c = provider ? providerProfileOf(provider).contact : null
    const rows = [
      { key: 'portal', disabledReason: provider ? null : t('reason.noPortal') },
      { key: 'email', disabledReason: c?.email ? null : t('reason.noEmail') },
      { key: 'sms', disabledReason: c?.mobile ? null : t('reason.noMobile') },
      ...(c?.whatsapp ? [{ key: 'whatsapp', disabledReason: null }] : []),
    ]
    return { kind: 'provider', rows, defaults: rows.filter((r) => !r.disabledReason).map((r) => r.key), keepOneReason: t('keepOneProvider') }
  }, [opener.kind, provider, userRows, t])
}

/* ------------------------------------------------------------------ header */

export function TicketHeaderCard({ ticket }) {
  const t = useTranslations('bookings.tickets')
  const tb = useTranslations('bookings')
  const x = useTicketText()
  const opener = useOpener(ticket)
  return (
    <Card data-slot="ticket-header" className={FLOW_CARD}>
      <div className="flex items-center gap-3 max-sm:flex-wrap">
        <IconTile icon="message-question" />
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="type-title text-foreground">{x.pick(ticket.subject)}</h2>
          <p className="type-body-sm text-muted-foreground">{t('header.meta', { name: x.pick(opener.name), sex: opener.sex, when: x.when(ticket.createdAt) })}</p>
        </div>
        <span data-slot="ticket-status-badges" className="flex shrink-0 flex-wrap items-center gap-2">
          <Badge variant={TICKET_STATUS_TONE[ticket.status] ?? 'secondary'} data-status={ticket.status}>
            {tb(`ticketStatus.${ticket.status}`)}
          </Badge>
          {ticket.category && <Badge variant="secondary">{tb(`ticketClass.${ticket.category}`)}</Badge>}
        </span>
      </div>
    </Card>
  )
}

/* ------------------------------------------------------------------ escalation alert */

export function TicketEscalationAlert({ ticket }) {
  const t = useTranslations('bookings.tickets.alert')
  const x = useTicketText()
  const { admin } = useTicketPeople(ticket)
  if (ticket.status !== 'escalated') return null
  const to = admin(ticket.escalatedTo)
  const from = admin(previousOwnerId(ticket))
  if (ticket.escalatedAuto) {
    const over = Math.max(0, -minutesLeft(ticket.dueAt))
    return (
      <div data-slot="ticket-escalation-alert" data-auto="true">
        <EscalationAlert>{t('auto', { over: x.duration(over), to: x.to(x.name(to)), from: x.name(from) })}</EscalationAlert>
      </div>
    )
  }
  const ev = [...(ticket.detail?.events ?? [])].reverse().find((e) => e.type === 'escalated')
  const by = admin(ev?.by)
  const reasonKey = ticket.escalateReason ?? ev?.reason
  return (
    <Alert variant="warning" data-slot="ticket-escalation-alert">
      <AlertDescription>
        {t('manual', { sex: x.adminSex(by?.id), by: x.name(by), to: x.to(x.name(to)), reason: reasonKey ? x.pick(ESCALATE_REASON_TEXT[reasonKey]) : '—', from: x.name(from) })}
      </AlertDescription>
    </Alert>
  )
}

/* ------------------------------------------------------------------ response time */

export function ResponseTimeCard({ ticket }) {
  const t = useTranslations('bookings.tickets.response')
  const x = useTicketText()
  const { admin } = useTicketPeople(ticket)
  const lead = useStore((s) => autoEscalationTarget(s, ticket))
  const owner = admin(ticketOwnerId(ticket))
  const ml = minutesLeft(ticket.dueAt)
  const over = ml != null && ml < 0
  const agreed = { key: 'agreed', label: t('agreed'), value: t('hours', { n: ticket.slaHours ?? 48 }) }
  const clock = over
    ? { key: 'over', label: t('overBy'), value: x.duration(-ml) }
    : { key: 'left', label: t('timeLeft'), value: x.sla(ml) }
  const ends = { key: 'ends', label: t('ends'), value: x.when(ticket.dueAt) }
  let rows
  if (ticket.status === 'resolved') {
    rows = [
      { key: 'owner', label: t('owner', { sex: x.adminSex(owner?.id) }), value: x.person(owner) },
      agreed,
      { key: 'resolvedOn', label: t('resolvedOn'), value: x.when(ticket.resolvedAt) },
      { key: 'resolution', label: t('resolution'), value: x.pick(ticket.resolution) || '—' },
    ]
  } else if (ticket.status === 'escalated') {
    const before = admin(previousOwnerId(ticket))
    rows = [
      { key: 'ownerNow', label: t('ownerNow', { sex: x.adminSex(owner?.id) }), value: x.person(owner) },
      { key: 'before', label: t('before', { sex: x.adminSex(owner?.id) }), value: x.person(before) },
      agreed,
      clock,
      !over && ends,
    ]
  } else {
    rows = [
      { key: 'owner', label: t('owner', { sex: x.adminSex(owner?.id) }), value: x.person(owner) },
      agreed,
      clock,
      ends,
      lead && { key: 'escalatesTo', label: t('escalatesTo'), value: x.person(lead) },
    ]
  }
  return <InfoCard data-slot="ticket-response" title={t('title')} rows={rows.filter(Boolean)} className="h-auto" />
}

/* ------------------------------------------------------------------ thread */

/** detail.messages → TicketMessage props. */
function useMessages(ticket) {
  const t = useTranslations('bookings.tickets.thread')
  const x = useTicketText()
  const { admin } = useTicketPeople(ticket)
  const users = useStore((s) => s.data.users)
  const providers = useStore((s) => s.data.providers)
  return (ticket.detail?.messages ?? []).map((m) => {
    const base = { id: m.id, kind: m.kind, body: x.pick(m.body) }
    if (m.kind === 'noof') return { ...base, name: t('noof'), initials: t('noofInitials'), meta: [t('automatic'), x.tight(m.at)].join(' · ') }
    if (m.kind === 'provider') {
      const p = (providers ?? []).find((v) => v.id === m.authorId)
      const name = m.name ?? p?.name
      return { ...base, name: x.pick(name), initials: x.pick(m.initials ?? p?.initials) || x.pick(name).slice(0, 2), meta: [t('provider'), x.tight(m.at)].join(' · ') }
    }
    if (m.kind === 'user') {
      const u = (users ?? []).find((v) => v.id === m.authorId)
      const sex = u ? x.userSex(u) : 'male'
      const rec = m.recordedBy ? admin(m.recordedBy) : null
      const via = m.via === 'portal' ? t('recordedBy', { sex: x.adminSex(rec?.id), name: x.name(rec) }) : m.via ? t(`via.${m.via}`) : null
      return { ...base, name: x.name(u), initials: x.pick(u?.initials), meta: [t('user', { sex }), via, x.tight(m.at)].filter(Boolean).join(' · ') }
    }
    // note / staff
    const a = admin(m.authorId)
    const parts = [x.role(a), m.kind === 'staff' && m.channels?.length ? x.channels(m.channels) : null, x.tight(m.at)]
    return { ...base, name: x.name(a), initials: x.pick(a?.initials), meta: parts.filter(Boolean).join(' · ') }
  })
}

/**
 * The conversation card. composer: { disabledReason, onSend, onNote } while the ticket is open; a resolved ticket shows
 * the closed line instead. Role-blocked admins see the composer buttons disabled with the role tooltip.
 */
export function ThreadCard({ ticket, composer }) {
  const t = useTranslations('portal.ops.ticket')
  const tt = useTranslations('bookings.tickets.thread')
  const messages = useMessages(ticket)
  const channels = useOpenerChannels(ticket)
  const open = ticket.status !== 'resolved'
  return (
    <Card data-slot="ticket-thread" className="gap-4">
      <CardTitle as="h3">{t('conversation')}</CardTitle>
      <div className="flex flex-col gap-4" data-slot="ticket-messages">
        {messages.map((m, i) => (
          <React.Fragment key={m.id ?? i}>
            {i > 0 && <Separator />}
            <TicketMessage {...m} />
          </React.Fragment>
        ))}
      </div>
      <Separator />
      {open ? (
        composer?.disabledReason ? (
          <BlockedComposer reason={composer.disabledReason} channels={channels} />
        ) : (
          <ReplyComposer
            key={ticket.id}
            rows={channels.rows}
            defaultChannels={channels.defaults}
            keepOneReason={channels.keepOneReason}
            onSend={composer?.onSend}
            onNote={composer?.onNote}
          />
        )
      ) : (
        <p data-slot="ticket-closed" className="type-body-sm text-muted-foreground">
          {tt('closed')}
        </p>
      )}
    </Card>
  )
}

/** The composer for a role without ticket.handle: the same fields and channel rows, disabled; both buttons with the role tooltip. */
function BlockedComposer({ reason, channels }) {
  const t = useTranslations('portal.ops.ticket.reply')
  const { locale } = useTicketText()
  const id = React.useId()
  const note = (
    <RoleBlocked key="note" reason={reason} label={t('note')}>
      <Button variant="outline" disabled tabIndex={-1} aria-hidden="true">
        <Icon name="document-text" />
        {t('note')}
      </Button>
    </RoleBlocked>
  )
  const send = (
    <RoleBlocked key="send" reason={reason} label={t('send')} tour="ticket-send">
      <Button disabled tabIndex={-1} aria-hidden="true">
        <Icon name="send-2" />
        {t('send')}
      </Button>
    </RoleBlocked>
  )
  return (
    <div data-slot="reply-composer" data-blocked="true" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-text`} className="type-label-sm text-foreground">
          {t('label')}
        </Label>
        <Textarea id={`${id}-text`} placeholder={t('placeholder')} disabled data-tour="ticket-composer" />
      </div>
      <ChannelChoices channels={channels.rows} value={channels.defaults} disabled legend={null} caption={null} />
      <div className="flex flex-wrap items-center justify-end gap-2">{locale === 'ar' ? [send, note] : [note, send]}</div>
    </div>
  )
}

/* ------------------------------------------------------------------ linked record */

const KIND_ICON = { pharmacy: 'box', booking: 'calendar-2', homeVisit: 'home-2' }
const KIND_TITLE = { pharmacy: 'order', booking: 'booking', homeVisit: 'homeVisit' }
const REFUND_CATEGORIES = new Set(['provider', 'payment'])

/** refund: { onClick, disabledReason } — shown on provider / payment tickets only. */
export function LinkedRecordCard({ ticket, refund }) {
  const t = useTranslations('bookings.tickets.linked')
  const tb = useTranslations('bookings')
  const x = useTicketText()
  const rec = useStore((s) => (ticket.bookingId ? ((s.data.bookings ?? []).find((b) => b.id === ticket.bookingId) ?? null) : null))
  if (!rec) return null
  const kind = rec.kind ?? 'booking'
  const href = recordHref('bookings', rec)
  const note = ticket.detail?.linkedNote ? x.pick(ticket.detail.linkedNote) : x.pick(rec.service)
  const showRefund = REFUND_CATEGORIES.has(ticket.category) && refund
  return (
    <Card data-slot="ticket-linked" className={FLOW_CARD}>
      <CardTitle as="h3">{t(KIND_TITLE[kind] ?? 'order')}</CardTitle>
      <div className="flex items-center gap-3">
        <IconTile icon={KIND_ICON[kind] ?? 'box'} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="type-label text-foreground">
            {t(`kind.${kind}`)} · <span className="whitespace-nowrap">{formatMoney(rec.amount ?? 0, x.locale, { decimals: 'auto' })}</span>
          </span>
          <span className="type-caption text-muted-foreground">
            <Ltr>{rec.id}</Ltr>
            {note ? ` · ${note}` : ''}
          </span>
        </div>
        <Button variant="outline" size="sm" asChild className="shrink-0">
          <Link href={href} aria-label={t('openAria', { id: rec.id })}>
            {tb('actions.open')}
          </Link>
        </Button>
      </div>
      {showRefund &&
        (refund.disabledReason ? (
          <RoleBlocked reason={refund.disabledReason} label={tb('actions.requestRefund')} tour="booking-request-refund">
            <Button variant="outline" disabled tabIndex={-1} aria-hidden="true" className="w-full">
              <Icon name="money" />
              {tb('actions.requestRefund')}
            </Button>
          </RoleBlocked>
        ) : (
          <Button variant="outline" className="w-full" onClick={refund.onClick} data-slot="ticket-request-refund" data-tour="booking-request-refund">
            <Icon name="money" />
            {tb('actions.requestRefund')}
          </Button>
        ))}
    </Card>
  )
}

/**
 * The shipment / Noof conversation a ticket was opened from (Wave 8, brief §5c cross-links): «الشحنة المرتبطة» ·
 * «الشحنة SH-90377» → /shipping/SH-90377, or «المحادثة المرتبطة» · «المحادثة NF-88213» → /noof/NF-88213.
 */
export function SourceRecordCard({ ticket }) {
  const t = useTranslations('bookings.tickets.linked')
  const tb = useTranslations('bookings')
  const x = useTicketText()
  const shipment = useStore((s) => (ticket.shipmentId ? ((s.data.shipments ?? []).find((r) => r.id === ticket.shipmentId) ?? null) : null))
  const conversation = useStore((s) => (ticket.conversationId ? ((s.data.conversations ?? []).find((r) => r.id === ticket.conversationId) ?? null) : null))
  const kind = ticket.shipmentId ? 'shipment' : ticket.conversationId ? 'conversation' : null
  if (!kind) return null
  const id = kind === 'shipment' ? ticket.shipmentId : ticket.conversationId
  const href = kind === 'shipment' ? recordHref('shipments', { id }) : recordHref('conversations', { id })
  const caption = kind === 'shipment' ? (shipment?.orderRef ?? ticket.orderRef ?? null) : conversation?.topic ? x.pick(conversation.topic) : null
  return (
    <Card data-slot="ticket-source" data-kind={kind} className={FLOW_CARD}>
      <CardTitle as="h3">{t(`${kind}Title`)}</CardTitle>
      <div className="flex items-center gap-3">
        <IconTile icon={kind === 'shipment' ? 'truck-fast' : 'message-text'} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="type-label text-foreground">
            {t(kind)} <Ltr>{id}</Ltr>
          </span>
          {caption && <span className="type-caption text-muted-foreground">{kind === 'shipment' ? <Ltr>{caption}</Ltr> : caption}</span>}
        </div>
        <Button variant="outline" size="sm" asChild className="shrink-0">
          <Link href={href} aria-label={t('openAria', { id })}>
            {tb('actions.open')}
          </Link>
        </Button>
      </div>
    </Card>
  )
}

/* ------------------------------------------------------------------ Noof transcript (WAVE10 §3.3c) */

/** Last messages shown before «اعرض المحادثة كاملة». */
export const TRANSCRIPT_TAIL = 4

/**
 * «محادثة نوف»: the full Noof transcript of a ticket made from a conversation (ticket.conversationId, e.g. NB-T-2287 ←
 * NF-88213), read-only. The last TRANSCRIPT_TAIL messages show; earlier ones sit in a DS Collapsible above them. Tickets
 * without a conversation (or a conversation without messages) render nothing.
 */
export function NoofTranscriptCard({ ticket, className }) {
  const t = useTranslations('bookings.tickets.transcript')
  const x = useTicketText()
  const [open, setOpen] = React.useState(false)
  const conversation = useStore((s) => (ticket.conversationId ? ((s.data.conversations ?? []).find((r) => r.id === ticket.conversationId) ?? null) : null))
  const admins = useStore((s) => s.data.admins)
  const users = useStore((s) => s.data.users)
  if (!conversation) return null
  const list = transcriptOf(conversation)
  if (!list.length) return null
  const user = (users ?? []).find((u) => u.id === conversation.userId)
  const userFirst = x.first(user) || t('user')
  const messages = list.map((m) => {
    const admin = m.from === 'staff' ? (admins ?? []).find((a) => a.id === m.by) : null
    const who = m.from === 'user' ? userFirst : m.from === 'noof' ? t('noof') : x.first(admin) || t('staff')
    return { id: m.id, from: m.from, body: <span dir="auto">{x.pick(m.body)}</span>, meta: `${who} · ${x.tight(m.at)}` }
  })
  const earlier = messages.slice(0, Math.max(0, messages.length - TRANSCRIPT_TAIL))
  const tail = messages.slice(earlier.length)
  const label = t('title')
  return (
    <Card data-slot="ticket-transcript" data-conversation={conversation.id} className={`${FLOW_CARD} ${className ?? ''}`}>
      <div className="flex flex-col gap-1">
        <CardTitle as="h3">{label}</CardTitle>
        <p className="type-caption text-muted-foreground">
          {t('caption', { n: messages.length })} · <Ltr>{conversation.id}</Ltr>
        </p>
      </div>
      {earlier.length > 0 ? (
        <Collapsible open={open} onOpenChange={setOpen} className="gap-3">
          <CollapsibleContent>
            <NoofTranscript messages={earlier} label={t('earlier')} />
          </CollapsibleContent>
          <NoofTranscript messages={tail} label={label} />
          <CollapsibleTrigger asChild>
            <Button variant="outline" size="sm" className="self-start max-lg:h-11" data-slot="transcript-toggle">
              <Icon name={open ? 'arrow-up-2' : 'arrow-down-2'} size={16} />
              {open ? t('less') : t('more', { n: earlier.length })}
            </Button>
          </CollapsibleTrigger>
        </Collapsible>
      ) : (
        <NoofTranscript messages={tail} label={label} />
      )}
    </Card>
  )
}

/* ------------------------------------------------------------------ trail */

export function TicketTrailCard({ ticket }) {
  const t = useTranslations('bookings.tickets.trail')
  const tb = useTranslations('bookings')
  const x = useTicketText()
  const { admin, user, provider } = useTicketPeople(ticket)
  const lead = useStore((s) => autoEscalationTarget(s, ticket))
  const firstMsg = ticket.detail?.messages?.[0]
  const events = ticket.detail?.events ?? []
  const lastEscalated = ticket.status === 'escalated' ? events.map((e) => e.type).lastIndexOf('escalated') : -1

  const steps = events.map((e, i) => {
    const step = { key: `${e.type}-${i}`, state: i === lastEscalated ? 'current' : 'done' }
    switch (e.type) {
      case 'opened': {
        let title
        if (e.by === 'user' && user) title = t(`opened.${e.via === 'whatsapp' ? 'whatsapp' : 'app'}`, { sex: x.userSex(user), name: x.first(user) })
        else if (e.by === 'provider') title = t('opened.providerPortal', { name: x.pick(firstMsg?.name ?? provider?.name) })
        else {
          const a = admin(e.by)
          title = t('opened.portal', { sex: x.adminSex(a?.id), name: x.name(a) })
        }
        return { ...step, title, desc: x.when(e.at) }
      }
      case 'classed':
        return { ...step, title: t('classed', { category: tb(`ticketClass.${e.category ?? ticket.category}`) }), desc: e.auto ? t('automatic') : x.when(e.at) }
      case 'taken': {
        const a = admin(e.adminId)
        return { ...step, title: t('taken', { sex: x.adminSex(a?.id), name: x.name(a) }), desc: t('takenDesc', { when: x.when(e.at), title: x.role(a) }) }
      }
      case 'expired':
        return { ...step, title: t('expired'), desc: x.when(e.at) }
      case 'escalated': {
        const to = admin(e.to)
        const by = admin(e.by)
        return {
          ...step,
          title: t('escalated', { to: x.to(x.name(to)) }),
          desc: e.auto ? t('autoDesc', { when: x.tight(e.at) }) : t('escalatedBy', { sex: x.adminSex(by?.id), name: x.name(by), when: x.when(e.at) }),
        }
      }
      case 'reassigned': {
        const to = admin(e.to)
        const by = admin(e.by)
        return { ...step, title: t('reassigned', { to: x.to(x.name(to)) }), desc: t('reassignedBy', { sex: x.adminSex(by?.id), name: x.name(by), when: x.when(e.at) }) }
      }
      case 'resolved': {
        const by = admin(e.by)
        return { ...step, title: t('resolved'), desc: t('resolvedBy', { sex: x.adminSex(by?.id), name: x.name(by), when: x.when(e.at) }) }
      }
      default:
        return null
    }
  })

  if (ticket.status === 'open') {
    const ml = minutesLeft(ticket.dueAt)
    steps.push({
      key: 'clock',
      state: 'current',
      title: ml >= 0 ? t('left', { left: x.sla(ml) }) : t('over', { over: x.sla(ml) }),
      desc: t('ends', { when: x.when(ticket.dueAt) }),
    })
    if (lead) steps.push({ key: 'future', state: 'future', title: t('future', { to: x.to(x.name(lead)) }), desc: t('futureDesc') })
  }
  return <ActivityTimelineCard data-slot="ticket-trail" title={t('title')} steps={steps.filter(Boolean)} className="h-auto" />
}
