'use client'

// Role-only Bookings actions (brief §6b / §6i, roles.js ACTIONS): booking.message (super · operations · support),
// ticket.handle (super · support · operations), refund.request (super · support · finance · finance manager). Never
// hidden — a role without the right sees the action disabled with the tooltip naming who can do it (bookings.deny.*).
// The auditor acts on nothing. key = 'message' | 'ticket' | 'refund' or the roles.js action name itself.
import { useTranslations } from 'next-intl'
import { useAccess } from '@/lib/domain/session'

const ACTION = { message: 'booking.message', ticket: 'ticket.handle', refund: 'refund.request' }
const KEY = { 'booking.message': 'message', 'ticket.handle': 'ticket', 'refund.request': 'refund' }

/** → { role, allowed(key), reason(key) }. reason = null when allowed. */
export function useBookingAccess() {
  const t = useTranslations('bookings.deny')
  const { role, can } = useAccess()
  const short = (key) => KEY[key] ?? key
  const allowed = (key) => can(ACTION[short(key)] ?? key)
  return { role, allowed, reason: (key) => (allowed(key) ? null : t(short(key))) }
}
