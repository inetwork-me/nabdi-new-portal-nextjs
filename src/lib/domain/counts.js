// Sidebar counts, computed from the store (brief §6a): things an admin acts on, never platform totals.
// Rules per badge: docs/WAVE1_SCHEMA.md. The seed is built so the first load shows Figma's 4 · 1 · 3 · 1 · 3 · 12 · 3.
import { DEMO_NOW } from '@/lib/clock'

/** The counts drawn in the Figma shell (the /ds showcase and a seed check). */
export const FIGMA_COUNTS = { providers: 4, charities: 1, bookings: 3, finance: 1, shipping: 3, noof: 12, supply: 3 }

const HOUR = 3600 * 1000
const len = (a, f) => (a ?? []).filter(f).length

export function ticketsCloseToSla(state, now = DEMO_NOW) {
  const t = new Date(now).getTime()
  return len(state.data.tickets, (x) => x.status !== 'resolved' && x.dueAt && new Date(x.dueAt).getTime() - t > 0 && new Date(x.dueAt).getTime() - t < 6 * HOUR)
}

export function navCounts(state) {
  const d = state.data
  return {
    providers: len(d.providers, (p) => p.stage === 'new'),
    charities: len(d.charities, (c) => c.stage === 'new'),
    bookings: ticketsCloseToSla(state),
    finance: len(d.settlements, (s) => s.status === 'open'),
    shipping: len(d.shipments, (s) => s.status === 'late'),
    noof: len(d.conversations, (c) => c.handedOver && c.status !== 'solved'),
    supply: len(d.suppliers, (s) => s.stage === 'new') + len(d.disputes, (x) => x.kind === 'dispute' && x.status === 'open'),
  }
}

/** The header bell's unread dot (My alerts). */
export const hasUnread = (state) => (state.data.alerts ?? []).some((a) => !a.read)
