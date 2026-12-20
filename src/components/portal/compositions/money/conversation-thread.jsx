'use client'

// Kept for money/index.js (dispute conversation, WAVE0_MAP §4.12): a read-only thread built on the ops ticket thread
// (ops/ticket-thread.jsx). side: 'charity' | 'provider' → muted bubble · 'nabdi' → Noof/staff primary-soft bubble.
// org + time are joined into the meta line («المزود · 7 رجب 11:30 ص»).
import * as React from 'react'
import { TicketMessage, TicketThread } from '../ops/ticket-thread'

const KIND = { charity: 'user', provider: 'provider', nabdi: 'noof' }
const toMessage = ({ name, org, initials, time, body, side = 'charity', id }) => ({
  id,
  kind: KIND[side] ?? 'user',
  name,
  initials,
  body,
  meta: [org, time].filter(Boolean).join(' · '),
})

/** One message. side: 'charity' | 'provider' | 'nabdi'. */
export function ThreadMessage(props) {
  return <TicketMessage {...toMessage(props)} className={props.className} />
}

/** messages: [{ id, name, org, initials, time, body, side }]. title defaults to «المحادثة». No composer. */
export function ConversationThread({ title, messages = [], className }) {
  return <TicketThread title={title} messages={messages.map(toMessage)} composer={false} className={className} />
}
