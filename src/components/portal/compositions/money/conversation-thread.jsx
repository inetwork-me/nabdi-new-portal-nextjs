'use client'

// Conversation thread (WAVE0_MAP §4.12, B 2021:3366 in dispute 2021:2940 / EN 2023:7675). Card gap 8, Title
// «المحادثة». Message py 12 gap 8, Separators between. Top row: Avatar 40 initials + name (Label 16) over org (Caption
// muted) at the start, time (Caption muted) at the end. Bubble full width px 12 py 10 radius lg Body sm:
// muted for charity and provider, primary-soft for Nabdi staff. No composer inside the card (page action "Add a reply").
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Avatar } from '@/components/ui/avatar'
import { Card, CardTitle } from '@/components/ui/card'
import { SeparatedRows } from './pay-row'
import { MONEY_CARD } from './stage-card'

/** One message. side: 'charity' | 'provider' | 'nabdi' (Nabdi staff gets the primary-soft bubble). */
export function ThreadMessage({ name, org, initials, time, body, side = 'charity', className }) {
  return (
    <article data-slot="thread-message" data-side={side} className={cn('flex flex-col gap-2 py-3', className)}>
      <header className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Avatar initials={initials} />
          <div className="flex min-w-0 flex-col">
            <span className="truncate type-label text-foreground">{name}</span>
            {org && <span className="truncate type-caption text-muted-foreground">{org}</span>}
          </div>
        </div>
        {time && <span className="shrink-0 type-caption text-muted-foreground">{time}</span>}
      </header>
      <p className={cn('rounded-lg px-3 py-2.5 type-body-sm text-foreground', side === 'nabdi' ? 'bg-primary-soft' : 'bg-muted')}>{body}</p>
    </article>
  )
}

/** ConversationThread. messages: [{ id, name, org, initials, time, body, side }]. title defaults to «المحادثة». */
export function ConversationThread({ title, messages = [], className }) {
  const t = useTranslations('portal.money.thread')
  return (
    <Card data-slot="conversation-thread" className={cn(MONEY_CARD, 'h-full gap-2', className)}>
      <CardTitle as="h3">{title ?? t('title')}</CardTitle>
      <div className="flex flex-col">
        <SeparatedRows>
          {messages.map((m, i) => (
            <ThreadMessage key={m.id ?? i} {...m} />
          ))}
        </SeparatedRows>
      </div>
    </Card>
  )
}
