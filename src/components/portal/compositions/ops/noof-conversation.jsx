'use client'

// Noof conversation (WAVE0_MAP §19; C 1022:1877 AR / 1025:12103 EN, taken over 1022:2271 / 1025:12763).
// Transcript gap 12. Each message is a row: bubble max-w 468 (rest = spacer), padding 10/14, radius lg, gap 4,
// text Body sm + meta Caption («منيرة · 9:26 ص»).
//   user  → `muted` bubble at the logical START (right in AR, left in EN)
//   noof  → `accent` bubble at the logical END
//   staff → `primary` bubble with primary-foreground text at the logical END (the taken-over reply, 1022:2606)
// Figma check (1022:2271 layer order): the user sits at the start and Noof/staff at the end; this differs from the
// map text (which had them the other way round). Sides mirror in EN because they are logical.
// HandoverAlert: Warning «نوف حوّلت المحادثة…» while waiting · Info «أنت ماسكة المحادثة الحين…» once taken over.
// TakeOverComposer (taken over only), after a Separator: Textarea + Primary «أرسل» at the end (bottom-aligned,
// gap 8), Caption «يوصل على واتساب · المستخدم يشوف اسمك الأول بس».
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'

const BUBBLE = {
  user: 'bg-muted text-foreground',
  noof: 'bg-accent text-foreground',
  staff: 'bg-primary text-primary-foreground',
}

/** One chat bubble. from: 'user' | 'noof' | 'staff'. body, meta («نوف · 9:26 ص»). */
export function NoofBubble({ from = 'user', body, meta, className }) {
  return (
    <div data-slot="noof-message" data-from={from} className={cn('flex w-full', from === 'user' ? 'justify-start' : 'justify-end', className)}>
      <div className={cn('flex max-w-[468px] flex-col gap-1 rounded-lg px-3.5 py-2.5 max-md:max-w-[85%]', BUBBLE[from])}>
        <p className="type-body-sm">{body}</p>
        {meta && <span className={cn('type-caption', from === 'staff' ? 'text-primary-foreground/80' : 'text-muted-foreground')}>{meta}</span>}
      </div>
    </div>
  )
}

/** messages: [{ id, from, body, meta }]. */
export function NoofTranscript({ messages = [], label, className }) {
  return (
    <div data-slot="noof-transcript" role="log" aria-label={label} className={cn('flex flex-col gap-3', className)}>
      {messages.map((m, i) => (
        <NoofBubble key={m.id ?? i} {...m} />
      ))}
    </div>
  )
}

/**
 * state: 'waiting' (Warning; reason = inline phrase «شكوى دفع» / "a payment complaint", minutes) or 'taken' (Info;
 * name = the user's first name «منيرة»).
 */
export function HandoverAlert({ state = 'waiting', reason, minutes = 0, name, className }) {
  const t = useTranslations('portal.ops.noof')
  return (
    <Alert variant={state === 'taken' ? 'info' : 'warning'} className={className}>
      <AlertDescription>{state === 'taken' ? t('taken', { name }) : t('waiting', { reason, n: minutes, count: String(minutes) })}</AlertDescription>
    </Alert>
  )
}

/** Composer shown after take-over. value / onChange or uncontrolled; onSend(text). */
export function TakeOverComposer({ value, onChange, onSend, className }) {
  const t = useTranslations('portal.ops.noof.composer')
  const id = React.useId()
  const [inner, setInner] = React.useState('')
  const text = value ?? inner
  const set = (v) => {
    if (value === undefined) setInner(v)
    onChange?.(v)
  }
  return (
    <div data-slot="take-over-composer" className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-end gap-2">
        <Textarea id={id} aria-label={t('label')} aria-describedby={`${id}-c`} value={text} placeholder={t('placeholder')} onChange={(e) => set(e.target.value)} className="flex-1" />
        <Button
          disabled={!text.trim()}
          onClick={() => {
            onSend?.(text)
            set('')
          }}
        >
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

/**
 * The «المحادثة» card. messages as NoofTranscript. takenOver: show the composer (composerProps go to it).
 */
export function NoofConversation({ title, messages, takenOver = false, composerProps, className }) {
  const t = useTranslations('portal.ops.noof')
  const heading = title ?? t('conversation')
  return (
    <Card data-slot="noof-conversation" className={cn('h-full gap-4', className)}>
      <CardTitle as="h3">{heading}</CardTitle>
      <NoofTranscript messages={messages} label={heading} />
      {takenOver && (
        <>
          <Separator />
          <TakeOverComposer {...composerProps} />
        </>
      )}
    </Card>
  )
}
