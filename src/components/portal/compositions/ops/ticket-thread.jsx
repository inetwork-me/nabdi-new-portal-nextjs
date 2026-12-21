'use client'

// Ticket thread (WAVE0_MAP §13; B 1007:3656 AR / 1014:14128 EN, escalated 1007:4890 / 1014:15629).
// Card «المحادثة» (Title). Each message = person row + bubble, Separators between messages:
//   person row: Avatar 40 initials + name (Label 16) over meta (Caption muted); internal notes add Badge Warning
//   «ملاحظة داخلية» at the logical end.
//   bubble: px 14 py 10, radius lg, Body sm. Fills: user / provider `muted` · Noof `primary-soft` · internal note
//   `warning-soft` · Nabdi staff reply `muted` (drawn: Sara's note is the only staff message, so staff replies
//   follow the user bubble).
// Reply composer after a Separator: Label «ردّك» + Textarea (placeholder «اكتب ردّك للمستخدم…»), the 4 channel
// checkboxes (SMS · WhatsApp · Email · Nabdi app; never app-only), then at the logical end Outline «ملاحظة داخلية»
// `document-text` + Primary «أرسل الرد» `send-2` (AR: primary rightmost).
// Escalated (1007:4890): TicketStatusBadges status="escalated" (Destructive «متصعّدة») + EscalationAlert.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { primaryRightmost } from '@/lib/reading-order'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { FieldError } from '@/components/ui/field'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { ChannelChoices, withRequired } from './send-to-user'
import { hasTextChannel } from './channels'

const BUBBLE = {
  user: 'bg-muted',
  provider: 'bg-muted',
  staff: 'bg-muted',
  noof: 'bg-primary-soft',
  note: 'bg-warning-soft',
}

/** Header badges: class (Secondary Soft, e.g. «المزود» / «الشحن») + status (Info «مفتوحة» or Destructive «متصعّدة»). */
export function TicketStatusBadges({ classLabel, status = 'open', className }) {
  const t = useTranslations('portal.ops.ticket.status')
  return (
    <span data-slot="ticket-status-badges" className={cn('flex flex-wrap items-center gap-2', className)}>
      {status === 'escalated' ? <Badge variant="destructive">{t('escalated')}</Badge> : <Badge variant="info">{t('open')}</Badge>}
      {classLabel && <Badge variant="secondary">{classLabel}</Badge>}
    </span>
  )
}

/** Destructive alert of the escalated ticket («خلص وقت الرد قبل 40 دقيقة، فصعّدناها تلقائي…»). */
export function EscalationAlert({ children, className }) {
  return (
    <Alert variant="destructive" className={className}>
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  )
}

/**
 * One message. kind: 'user' | 'provider' | 'noof' | 'staff' | 'note'. name, meta («المستخدمة · من التطبيق · 6 رجب
 * 8:02 م»), initials («نع»), body.
 */
export function TicketMessage({ kind = 'user', name, meta, initials, body, className }) {
  const t = useTranslations('portal.ops.ticket')
  return (
    <article data-slot="ticket-message" data-kind={kind} className={cn('flex flex-col gap-3', className)}>
      <header className="flex items-center gap-3">
        <Avatar initials={initials} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate type-label text-foreground">{name}</span>
          {meta && <span className="type-caption text-muted-foreground">{meta}</span>}
        </div>
        {kind === 'note' && (
          <Badge variant="warning" className="shrink-0">
            {t('internalNote')}
          </Badge>
        )}
      </header>
      <p className={cn('rounded-lg px-3.5 py-2.5 type-body-sm text-foreground', BUBBLE[kind])}>{body}</p>
    </article>
  )
}

/**
 * Reply composer. value / onChange (text). channels / onChannelsChange (string[]; default `defaultChannels`, else SMS,
 * WhatsApp, Nabdi app). rows: the opener's channel rows (useUserChannels, or the provider's portal · email · SMS); a row
 * without a contact is disabled with its reason, and only allowed channels are sent. keepOneReason: as ChannelChoices.
 * onSend({ text, channels }) · onNote({ text }). Both buttons stay enabled (Figma B 1007:3656 / 1007:4890) and validate
 * on click: no text → field error under the Textarea; Send with no SMS / WhatsApp → error under the channels.
 * The internal note needs text only (it never reaches the user).
 */
export function ReplyComposer({ value, onChange, channels, onChannelsChange, rows, defaultChannels, keepOneReason, onSend, onNote, className }) {
  const t = useTranslations('portal.ops.ticket.reply')
  const tSend = useTranslations('portal.ops.send')
  const locale = useLocale()
  const id = React.useId()
  const [innerText, setInnerText] = React.useState('')
  const [innerCh, setInnerCh] = React.useState(() => defaultChannels ?? ['sms', 'whatsapp', 'app'])
  const text = value ?? innerText
  const ch = channels ?? innerCh
  const sendTo = withRequired(rows, ch, [])
  const setText = (v) => {
    if (value === undefined) setInnerText(v)
    onChange?.(v)
  }
  const setCh = (v) => {
    if (channels === undefined) setInnerCh(v)
    onChannelsChange?.(v)
  }
  const hasText = text.trim().length > 0
  const [error, setError] = React.useState(null) // null | 'emptyReply' | 'emptyNote' | 'channel'
  const clear = () => {
    if (value === undefined) setInnerText('')
  }
  const textError = error === 'emptyReply' || error === 'emptyNote'

  return (
    <div data-slot="reply-composer" className={cn('flex flex-col gap-4', className)}>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-text`} className="type-label-sm text-foreground">
          {t('label')}
        </Label>
        <Textarea
          id={`${id}-text`}
          data-tour="ticket-composer"
          value={text}
          placeholder={t('placeholder')}
          aria-invalid={textError || undefined}
          aria-describedby={textError ? `${id}-err` : undefined}
          onChange={(e) => {
            setText(e.target.value)
            if (textError) setError(null)
          }}
        />
        {textError && <FieldError id={`${id}-err`}>{t(error)}</FieldError>}
      </div>
      <ChannelChoices
        channels={rows}
        value={sendTo}
        keepOneReason={keepOneReason}
        onChange={(v) => {
          setCh(v)
          if (error === 'channel') setError(null)
        }}
        legend={null}
        caption={null}
        error={error === 'channel' ? tSend('noTextChannel') : null}
      />
      <div className="flex flex-wrap items-center justify-end gap-2">
        {primaryRightmost(
          [
            <Button
              key="note"
              variant="outline"
              onClick={() => {
                if (!hasText) return setError('emptyNote')
                setError(null)
                onNote?.({ text })
                clear()
              }}
            >
              <Icon name="document-text" />
              {t('note')}
            </Button>,
            <Button
              key="send"
              data-tour="ticket-send"
              onClick={() => {
                if (!hasText) return setError('emptyReply')
                if (!hasTextChannel(sendTo)) return setError('channel')
                setError(null)
                onSend?.({ text, channels: sendTo })
                clear()
              }}
            >
              <Icon name="send-2" />
              {t('send')}
            </Button>,
          ],
          locale,
        )}
      </div>
    </div>
  )
}

/**
 * The thread card. messages: [{ id, kind, name, meta, initials, body }]. title defaults to «المحادثة».
 * composer: true (uncontrolled ReplyComposer), a props object for ReplyComposer, or false (read-only thread).
 */
export function TicketThread({ title, messages = [], composer = true, className }) {
  const t = useTranslations('portal.ops.ticket')
  const composerProps = typeof composer === 'object' ? composer : {}
  return (
    <Card data-slot="ticket-thread" className={cn('h-full gap-4', className)}>
      <CardTitle as="h3">{title ?? t('conversation')}</CardTitle>
      <div className="flex flex-col gap-4">
        {messages.map((m, i) => (
          <React.Fragment key={m.id ?? i}>
            {i > 0 && <Separator />}
            <TicketMessage {...m} />
          </React.Fragment>
        ))}
      </div>
      {composer && (
        <>
          <Separator />
          <ReplyComposer {...composerProps} />
        </>
      )}
    </Card>
  )
}
