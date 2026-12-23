import { beforeEach, describe, expect, it } from 'vitest'

// Tickets (brief §6e, §6g; WAVE4_MAP §5, §6, §9.1–9.4, §11.2): seed threads + trails, the SLA clock from dueAt vs the demo
// clock, New ticket (next free id), reply / internal note, reassign (keeps the SLA clock), escalate (support lead becomes
// the owner, not twice), resolve (channels, never app-only, status), role gates. Runs on the real store with an
// in-memory localStorage.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, write, __resetForTests } = await import('@/lib/store/store')
const T = await import('@/lib/domain/tickets')
const { can } = await import('@/lib/domain/roles')
const { ticketsCloseToSla } = await import('@/lib/domain/counts')
const { userTickets } = await import('@/lib/domain/users')
const { DEMO_NOW } = await import('@/lib/clock')

const ticket = (id) => getState().data.tickets.find((t) => t.id === id)
const asRole = (role) => write((s) => void (s.session.asRole = role))

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('seed', () => {
  it('NB-T-2304: 4 drawn messages, 3 trail events, Sara owns it, 3 h 32 min left → «باقي 3 ساعات»', () => {
    const t = ticket('NB-T-2304')
    expect(t.detail.messages.map((m) => m.kind)).toEqual(['user', 'noof', 'note', 'provider'])
    expect(t.detail.messages[2].body.ar).toBe('كلّمت الصيدلية، الكريم خلص من فرع الياسمين. بنرجّع قيمته لنورة على حساب الصيدلية.')
    expect(t.detail.events.map((e) => e.type)).toEqual(['opened', 'classed', 'taken'])
    expect(T.ticketOwnerId(t)).toBe('AD-07')
    expect(t.dueAt).toBe('2026-12-17T20:02:00+03:00')
    expect(T.minutesLeft(t.dueAt)).toBe(212)
    expect(T.slaState(t)).toBe('left')
  })

  it('NB-T-2309: escalated automatically to Nawal (AD-03), before = Fahad, 1 h 50 min over', () => {
    const t = ticket('NB-T-2309')
    expect(t.status).toBe('escalated')
    expect(T.ticketOwnerId(t)).toBe('AD-03')
    expect(T.previousOwnerId(t)).toBe('AD-02')
    expect(t.slaHours).toBe(24)
    expect(T.minutesLeft(t.dueAt)).toBe(-110)
    expect(T.durationParts(-110)).toEqual({ h: 1, m: 50 })
    expect(t.detail.events.at(-1)).toMatchObject({ type: 'escalated', to: 'AD-03', auto: true })
  })

  it('every ticket has a detail with the same shape', () => {
    for (const t of getState().data.tickets) {
      expect(Array.isArray(t.detail?.messages), t.id).toBe(true)
      expect(t.detail.messages.length, t.id).toBeGreaterThanOrEqual(2)
      expect(t.detail.events[0].type, t.id).toBe('opened')
      if (t.status === 'resolved') expect(t.detail.events.at(-1).type, t.id).toBe('resolved')
    }
  })
})

describe('time-left math', () => {
  it('minutesLeft counts from dueAt to the demo clock; addHours keeps Riyadh time', () => {
    expect(T.minutesLeft('2026-12-17T17:30:00+03:00', DEMO_NOW)).toBe(60)
    expect(T.minutesLeft('2026-12-17T15:50:00+03:00', DEMO_NOW)).toBe(-40)
    expect(T.addHours(DEMO_NOW, 48)).toBe('2026-12-19T16:30:00+03:00')
    expect(T.durationParts(40)).toEqual({ h: 0, m: 40 })
  })
})

describe('targets', () => {
  it('escalation goes to the support lead, then the super admin; reassign offers active support / operations', () => {
    const s = getState()
    expect(T.escalationTargets(s, ticket('NB-T-2304')).map((a) => a.id)).toEqual(['AD-03', 'AD-01'])
    expect(T.autoEscalationTarget(s, ticket('NB-T-2307')).id).toBe('AD-01') // Nawal owns it
    const ids = T.reassignTargets(s, ticket('NB-T-2304')).map((a) => a.id)
    expect(ids).toEqual(['AD-02', 'AD-03']) // Sara holds it; Badr (paused) skipped
    expect(T.defaultReassignTarget(s, ticket('NB-T-2304')).id).toBe('AD-03')
  })
})

describe('new ticket', () => {
  it('takes the next free id (never NB-T-2318), the owner and dueAt = now + SLA', () => {
    expect(T.nextTicketId(getState())).toBe('NB-T-2328')
    const res = T.newTicket({ userId: 'U-20417', bookingId: 'BK-48211', category: 'provider', slaHours: 24, ownerId: 'AD-07', description: 'الموعد تأخر. والعيادة ما ردت' })
    expect(res).toEqual({ id: 'NB-T-2328', ownerId: 'AD-07', slaHours: 24 })
    const t = ticket('NB-T-2328')
    expect(t.status).toBe('open')
    expect(t.subject.ar).toBe('الموعد تأخر')
    expect(t.dueAt).toBe('2026-12-18T16:30:00+03:00')
    expect(t.detail.messages[0]).toMatchObject({ kind: 'user', via: 'portal', recordedBy: 'AD-01' })
    expect(getState().data.bookings.find((b) => b.id === 'BK-48211').ticketId).toBe('NB-T-2328')
    expect(T.nextTicketId(getState())).toBe('NB-T-2329')
    expect(userTickets(getState(), 'U-20417')[0].id).toBe('NB-T-2304')
    expect(getState().log[0]).toMatchObject({ type: 'ticketOpen', ticketId: 'NB-T-2328' })
  })

  it('validates every field', () => {
    const ok = { userId: 'U-20417', category: 'provider', slaHours: 48, ownerId: 'AD-07', description: 'x' }
    expect(T.newTicketError(ok)).toBe(null)
    expect(T.newTicketError({ ...ok, userId: '' })).toBe('user')
    expect(T.newTicketError({ ...ok, category: 'x' })).toBe('category')
    expect(T.newTicketError({ ...ok, slaHours: 12 })).toBe('sla')
    expect(T.newTicketError({ ...ok, description: '  ' })).toBe('description')
    expect(T.newTicket({ ...ok, description: '' })).toBe(null)
  })
})

describe('reply + note', () => {
  it('reply adds a staff bubble with its channels; never app-only', () => {
    expect(T.replyToTicket({ ticketId: 'NB-T-2304', text: 'هلا نورة', channels: ['app'] })).toBe(null)
    const res = T.replyToTicket({ ticketId: 'NB-T-2304', text: ' هلا نورة ', channels: ['sms', 'whatsapp', 'app'] })
    expect(res.channels).toEqual(['sms', 'whatsapp', 'app'])
    const m = ticket('NB-T-2304').detail.messages.at(-1)
    expect(m).toMatchObject({ id: 'M5', kind: 'staff', authorId: 'AD-01', at: DEMO_NOW, body: { ar: 'هلا نورة' } })
    expect(getState().log[0]).toMatchObject({ type: 'ticketReply', userId: 'U-20417' })
  })

  it('internal note adds a note bubble and is never sent', () => {
    expect(T.addTicketNote({ ticketId: 'NB-T-2304', text: '' })).toBe(null)
    T.addTicketNote({ ticketId: 'NB-T-2304', text: 'ملاحظة' })
    expect(ticket('NB-T-2304').detail.messages.at(-1)).toMatchObject({ kind: 'note', body: { ar: 'ملاحظة' } })
    expect(getState().log[0].channels).toBeUndefined()
  })
})

describe('reassign', () => {
  it('moves the owner, keeps dueAt, adds a trail event + the note', () => {
    const due = ticket('NB-T-2304').dueAt
    const res = T.reassignTicket({ ticketId: 'NB-T-2304', toId: 'AD-03', note: 'باقي الاسترداد' })
    expect(res).toEqual({ from: 'AD-07', to: 'AD-03' })
    const t = ticket('NB-T-2304')
    expect(t.ownerId).toBe('AD-03')
    expect(t.dueAt).toBe(due)
    expect(t.detail.events.at(-1)).toMatchObject({ type: 'reassigned', from: 'AD-07', to: 'AD-03' })
    expect(t.detail.messages.at(-1)).toMatchObject({ kind: 'note', body: { ar: 'باقي الاسترداد' } })
  })

  it('refuses a paused admin or the current owner', () => {
    expect(T.reassignTicket({ ticketId: 'NB-T-2304', toId: 'AD-10' })).toBe(null)
    expect(T.reassignTicket({ ticketId: 'NB-T-2304', toId: 'AD-07' })).toBe(null)
  })

  it('an escalated ticket stays escalated with the new holder', () => {
    T.reassignTicket({ ticketId: 'NB-T-2309', toId: 'AD-07' })
    const t = ticket('NB-T-2309')
    expect(t.status).toBe('escalated')
    expect(T.ticketOwnerId(t)).toBe('AD-07')
  })
})

describe('escalate', () => {
  it('makes the support lead the owner, status escalated, dueAt unchanged', () => {
    const due = ticket('NB-T-2304').dueAt
    const res = T.escalateTicket({ ticketId: 'NB-T-2304', toId: 'AD-03', reason: 'refundDecision', note: 'طلبت تعويض' })
    expect(res).toEqual({ from: 'AD-07', to: 'AD-03' })
    const t = ticket('NB-T-2304')
    expect(t.status).toBe('escalated')
    expect(T.ticketOwnerId(t)).toBe('AD-03')
    expect(T.previousOwnerId(t)).toBe('AD-07')
    expect(t.escalatedAuto).toBe(false)
    expect(t.dueAt).toBe(due)
    expect(userTickets(getState(), 'U-20417')[0].escalatedTo).toBe('AD-03')
  })

  it('is blocked on an already escalated or resolved ticket and needs a reason', () => {
    expect(T.blockedReason(getState(), ticket('NB-T-2309'), 'escalate')).toBe('alreadyEscalated')
    expect(T.escalateTicket({ ticketId: 'NB-T-2309', toId: 'AD-01', reason: 'other' })).toBe(null)
    expect(T.escalateTicket({ ticketId: 'NB-T-2304', toId: 'AD-03', reason: '' })).toBe(null)
    expect(T.blockedReason(getState(), ticket('NB-T-2295'), 'escalate')).toBe('resolved')
  })
})

describe('resolve', () => {
  it('closes the ticket, messages the user by the ticked channels, drops it from the sidebar count', () => {
    const before = ticketsCloseToSla(getState())
    expect(T.resolveTicket({ ticketId: 'NB-T-2304', resolution: 'itemRefunded', message: 'هلا نورة', channels: ['app'] })).toBe(null)
    const res = T.resolveTicket({ ticketId: 'NB-T-2304', resolution: 'itemRefunded', message: 'هلا نورة', channels: ['sms', 'whatsapp', 'app'] })
    expect(res.channels).toEqual(['sms', 'whatsapp', 'app'])
    const t = ticket('NB-T-2304')
    expect(t.status).toBe('resolved')
    expect(t.resolvedAt).toBe(DEMO_NOW)
    expect(t.resolution.ar).toBe('رجّعنا قيمة الصنف')
    expect(t.detail.events.at(-1).type).toBe('resolved')
    expect(t.detail.messages.at(-1)).toMatchObject({ kind: 'staff', channels: ['sms', 'whatsapp', 'app'] })
    expect(ticketsCloseToSla(getState())).toBe(before - 1)
    expect(T.slaState(t)).toBe(null)
    expect(T.replyToTicket({ ticketId: 'NB-T-2304', text: 'x', channels: ['sms'] })).toBe(null)
    expect(getState().log[0]).toMatchObject({ type: 'ticketResolve', survey: true })
  })

  it('validates resolution, message and a text channel', () => {
    expect(T.resolveError({ resolution: '', message: 'x', channels: ['sms'] })).toBe('resolution')
    expect(T.resolveError({ resolution: 'points', message: ' ', channels: ['sms'] })).toBe('message')
    expect(T.resolveError({ resolution: 'points', message: 'x', channels: ['email', 'app'] })).toBe('channels')
    expect(T.resolveError({ resolution: 'points', message: 'x', channels: ['whatsapp'] })).toBe(null)
  })
})

describe('roles', () => {
  it('ticket.handle = super, support, operations; nobody else (auditor acts on nothing)', () => {
    expect(['super', 'support', 'operations'].every((r) => can(r, 'ticket.handle'))).toBe(true)
    expect(['finance', 'financeManager', 'marketing', 'supply', 'auditor'].some((r) => can(r, 'ticket.handle'))).toBe(false)
  })

  it('the acting admin under ?as= is recorded on the reply', () => {
    asRole('support')
    T.replyToTicket({ ticketId: 'NB-T-2304', text: 'هلا', channels: ['sms'] })
    expect(ticket('NB-T-2304').detail.messages.at(-1).authorId).toBe('AD-07')
  })

  it('the auditor acts on nothing: every ticket action is refused in the domain and the store is untouched', () => {
    asRole('auditor')
    const before = JSON.stringify(getState().data.tickets)
    expect(T.newTicket({ userId: 'U-20417', bookingId: 'OR-11846', category: 'provider', slaHours: 48, ownerId: 'AD-07', description: 'الطلب وصل ناقص.' })).toBe(null)
    expect(T.replyToTicket({ ticketId: 'NB-T-2304', text: 'هلا', channels: ['sms'] })).toBe(null)
    expect(T.addTicketNote({ ticketId: 'NB-T-2304', text: 'ملاحظة' })).toBe(null)
    expect(T.reassignTicket({ ticketId: 'NB-T-2304', toId: 'AD-03' })).toBe(null)
    expect(T.escalateTicket({ ticketId: 'NB-T-2304', toId: 'AD-03', reason: 'refundDecision' })).toBe(null)
    expect(T.resolveTicket({ ticketId: 'NB-T-2304', resolution: 'points', message: 'هلا', channels: ['sms'] })).toBe(null)
    expect(JSON.stringify(getState().data.tickets)).toBe(before)
  })

  it('finance and marketing are refused too', () => {
    for (const role of ['finance', 'marketing']) {
      asRole(role)
      expect(T.replyToTicket({ ticketId: 'NB-T-2304', text: 'هلا', channels: ['sms'] }), role).toBe(null)
    }
  })
})

describe('ticket person label (M2)', () => {
  const admin = (id) => getState().data.admins.find((a) => a.id === id)
  it('a team lead reads by her ticket role; others by their title; male lead form', () => {
    expect(T.ticketPersonLabel(admin('AD-03'))).toEqual({ ar: 'نوال الحربي · قائدة الدعم', en: 'Nawal Al-Harbi · Support lead' })
    expect(T.ticketPersonLabel(admin('AD-07'))).toEqual({ ar: 'سارة العنزي · الدعم', en: 'Sara Al-Anazi · Support' })
    expect(T.ticketRoleLabel({ ...admin('AD-02'), teamLead: true })).toEqual({ ar: 'قائد العمليات', en: 'Operations lead' })
    expect(T.ticketRoleLabel({ id: 'AD-99', role: 'support', teamLead: true, title: { ar: 'x', en: 'x' } })).toEqual({ ar: 'قائد الدعم', en: 'Support lead' })
    expect(T.ticketPersonLabel(null)).toBe(null)
  })
})
