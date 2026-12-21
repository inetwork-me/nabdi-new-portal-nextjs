import { beforeEach, describe, expect, it } from 'vitest'

// Settings › Admin team + Roles actions (WAVE9_MAP §2.1–2.2, §3.2, §9.1–9.5, §10, §12.1–12.2, §15, lead decisions §17):
// invite (AD-11, 7-day link, audit), resend (no audit), cancel (audit, leaves the list), role change (signed out, audit,
// self / last super guard), pause (tickets → team lead AD-03, trail event, audit) / restore, password link (no audit),
// sign out everywhere (audit), matrix save (applies now through can(), super column locked, audit sentence), role guards.
// Real store, in-memory localStorage.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, write, __resetForTests } = await import('@/lib/store/store')
const T = await import('@/lib/domain/settings-team')
const R = await import('@/lib/domain/roles')
const { DEMO_NOW } = await import('@/lib/clock')
const { fromHijri } = await import('@/lib/dates')

const asRole = (role) => write((s) => void (s.session.asRole = role))
const admin = (id) => getState().data.admins.find((a) => a.id === id)
const audit = (id) => getState().data.audit.find((a) => a.id === id)
const ticket = (id) => getState().data.tickets.find((t) => t.id === id)
const SAMPLE = { name: 'سلطان الدوسري', email: 'sultan.d@nabdi.sa', mobile: '54 318 2208', role: 'support' }

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('invite (A 51:9381 → toast 51:10464)', () => {
  it('Sultan → AD-11, invited, both names, masked mobile, expires 15 Rajab, audit team / admin.invite', () => {
    const res = T.inviteAdmin(SAMPLE)
    expect(res).toMatchObject({ id: 'AD-11', role: 'support', expiresOn: fromHijri(1448, 7, 15) })
    const a = admin('AD-11')
    expect(a).toMatchObject({ status: 'invited', name: { ar: 'سلطان الدوسري', en: 'Sultan Al-Dosari' }, mobile: '+966 54 ••• 2208', email: 'sultan.d@nabdi.sa', invitedBy: 'AD-01', invitedAt: DEMO_NOW, online: false })
    expect(a.title).toEqual({ ar: 'الدعم', en: 'Support' })
    const e = audit(res.auditId)
    expect(e).toMatchObject({ section: 'team', kind: 'team', action: 'admin.invite', target: { type: 'admin', id: 'AD-11' }, href: '/settings/team/AD-11' })
    expect(e.change.ar).toBe('دعوة سلطان الدوسري بدور الدعم')
    const s = T.teamStats(getState())
    expect(s).toMatchObject({ admins: 11, pending: 2, pendingExpiresInDays: 5 })
  })
  it('validates name, email shape, duplicate email, mobile, role', () => {
    const st = getState()
    expect(T.inviteErrors(st, { ...SAMPLE, name: ' ' })).toEqual({ name: 'required' })
    expect(T.inviteErrors(st, { ...SAMPLE, email: 'sultan' })).toEqual({ email: 'format' })
    expect(T.inviteErrors(st, { ...SAMPLE, email: 'Sara.A@nabdi.sa' })).toEqual({ email: 'duplicate' })
    expect(T.inviteErrors(st, { ...SAMPLE, mobile: '12 345' })).toEqual({ mobile: 'format' })
    expect(T.inviteErrors(st, { ...SAMPLE, role: '' })).toEqual({ role: 'required' })
    expect(T.inviteAdmin({ ...SAMPLE, email: 'x' })).toBeNull()
  })
  it('only the super admin invites (auditor / support refused)', () => {
    asRole('auditor')
    expect(T.inviteAdmin(SAMPLE)).toBeNull()
    asRole('support')
    expect(T.inviteAdmin(SAMPLE)).toBeNull()
    expect(admin('AD-11')).toBeUndefined()
  })
})

describe('resend / cancel invite (Turki AD-09)', () => {
  it('resend: new link 7 days from today, no audit entry', () => {
    const before = getState().data.audit.length
    const res = T.resendInvite({ adminId: 'AD-09' })
    expect(res.expiresOn).toBe(fromHijri(1448, 7, 15))
    expect(admin('AD-09').resentAt).toBe(DEMO_NOW)
    expect(getState().data.audit.length).toBe(before)
    expect(T.resendInvite({ adminId: 'AD-07' })).toBeNull() // not invited
  })
  it('cancel: leaves the list, audited without a target page', () => {
    const res = T.cancelInvite({ adminId: 'AD-09' })
    expect(admin('AD-09')).toBeUndefined()
    expect(audit(res.auditId)).toMatchObject({ action: 'admin.cancelInvite', target: { type: 'invite', id: 'AD-09' } })
    expect(T.teamStats(getState())).toMatchObject({ admins: 9, pending: 0 })
  })
})

describe('change role (51:9533 → 51:9711 → toast 51:10486)', () => {
  it('Sara support → finance: signed out, title, audit with reason', () => {
    const reason = 'انتقلت لفريق المالية من بداية شعبان.'
    const res = T.changeAdminRole({ adminId: 'AD-07', role: 'finance', reason })
    expect(res).toMatchObject({ from: 'support', to: 'finance' })
    const a = admin('AD-07')
    expect(a).toMatchObject({ role: 'finance', title: { ar: 'المالية', en: 'Finance' }, sessions: [], online: false })
    const e = audit(res.auditId)
    expect(e).toMatchObject({ action: 'admin.role', before: { ar: 'الدعم' }, after: { ar: 'المالية' }, reason: { ar: reason } })
    // Sara's tickets keep their owner (role change only signs out).
    expect(ticket('NB-T-2304').ownerId).toBe('AD-07')
  })
  it('needs a new role and a reason; blocks self, paused and the last super admin', () => {
    const st = getState()
    expect(T.roleChangeErrors(st, 'AD-01', { adminId: 'AD-07', role: 'support', reason: 'x' })).toEqual({ role: 'same' })
    expect(T.roleChangeErrors(st, 'AD-01', { adminId: 'AD-07', role: 'finance', reason: '' })).toEqual({ reason: 'required' })
    expect(T.roleChangeErrors(st, 'AD-01', { adminId: 'AD-01', role: 'finance', reason: 'x' })).toEqual({ block: 'self' })
    expect(T.roleChangeErrors(st, 'AD-02', { adminId: 'AD-01', role: 'finance', reason: 'x' })).toEqual({ block: 'lastSuper' })
    expect(T.roleChangeErrors(st, 'AD-01', { adminId: 'AD-10', role: 'finance', reason: 'x' })).toEqual({ block: 'paused' })
    expect(T.changeAdminRole({ adminId: 'AD-01', role: 'finance', reason: 'x' })).toBeNull()
  })
  it('a team lead who changes role stops leading', () => {
    T.changeAdminRole({ adminId: 'AD-03', role: 'operations', reason: 'x' })
    expect(admin('AD-03').teamLead).toBeUndefined()
  })
})

describe('pause (51:9805 → toast 51:10508) / restore', () => {
  it('Sara: paused, signed out, open tickets → Nawal AD-03 with a trail event, audit', () => {
    const open = getState().data.tickets.filter((t) => t.ownerId === 'AD-07' && t.status !== 'resolved').map((t) => t.id)
    expect(open.length).toBeGreaterThan(0)
    const res = T.pauseAdmin({ adminId: 'AD-07', reason: 'leave', note: 'إجازة لين 1 رمضان.' })
    expect(res.to).toBe('AD-03')
    expect(res.tickets).toEqual(expect.arrayContaining(open))
    expect(ticket('NB-T-2304').ownerId).toBe('AD-03')
    expect(ticket('NB-T-2304').detail.events.at(-1)).toMatchObject({ type: 'reassigned', from: 'AD-07', to: 'AD-03', reason: 'adminPaused' })
    expect(ticket('NB-T-2231').ownerId).toBe('AD-07') // resolved stays
    expect(admin('AD-07')).toMatchObject({ status: 'paused', pausedBy: 'AD-01', pauseReason: { key: 'leave' }, sessions: [], online: false })
    expect(audit(res.auditId)).toMatchObject({ kind: 'team', action: 'admin.pause', reason: { ar: 'إجازة طويلة' } })
    expect(T.teamStats(getState())).toMatchObject({ paused: 2, online: 3 })
  })
  it('pausing the team lead hands her tickets to the acting admin', () => {
    expect(T.pauseTicketOwner(getState(), 'AD-03', 'AD-01')).toBe('AD-01')
  })
  it('needs a reason; not yourself, not twice', () => {
    expect(T.pauseAdmin({ adminId: 'AD-07' })).toBeNull()
    expect(T.pauseAdmin({ adminId: 'AD-01', reason: 'leave' })).toBeNull()
    expect(T.pauseAdmin({ adminId: 'AD-10', reason: 'leave' })).toBeNull()
  })
  it('restore Badr: active again, audit admin.resume', () => {
    const res = T.resumeAdmin({ adminId: 'AD-10' })
    expect(admin('AD-10').status).toBe('active')
    expect(admin('AD-10').pausedAt).toBeUndefined()
    expect(audit(res.auditId).action).toBe('admin.resume')
    expect(T.resumeAdmin({ adminId: 'AD-07' })).toBeNull()
  })
})

describe('password link · sign out everywhere', () => {
  it('password link: no audit; not for invited', () => {
    const before = getState().data.audit.length
    expect(T.sendPasswordLink({ adminId: 'AD-07' })).toMatchObject({ id: 'AD-07' })
    expect(getState().data.audit.length).toBe(before)
    expect(T.sendPasswordLink({ adminId: 'AD-09' })).toBeNull()
  })
  it('sign out everywhere: Sara 2 devices → none, audited; not yourself, not without sessions', () => {
    const res = T.signOutEverywhere({ adminId: 'AD-07' })
    expect(res.devices).toBe(2)
    expect(admin('AD-07').sessions).toEqual([])
    expect(audit(res.auditId)).toMatchObject({ action: 'admin.signOut', before: { ar: 'جهازين' } })
    expect(T.signOutEverywhere({ adminId: 'AD-07' })).toBeNull()
    expect(T.signOutEverywhere({ adminId: 'AD-01' })).toBeNull()
  })
  it('the auditor can do none of it', () => {
    asRole('auditor')
    expect(T.sendPasswordLink({ adminId: 'AD-07' })).toBeNull()
    expect(T.signOutEverywhere({ adminId: 'AD-07' })).toBeNull()
    expect(T.pauseAdmin({ adminId: 'AD-07', reason: 'leave' })).toBeNull()
    expect(T.changeAdminRole({ adminId: 'AD-07', role: 'finance', reason: 'x' })).toBeNull()
  })
})

describe('roles matrix save (51:9881 → toast 51:10530)', () => {
  const marketingReports = () => {
    const m = structuredClone(getState().data.roleMatrix ?? R.ADMIN_ROLE_CELLS)
    m.reports.marketing = 'view'
    return m
  }
  it('Marketing · Reports — → View: applies now (Lama opens Reports), sentence, audit', () => {
    expect(R.canOpen('marketing', 'reports')).toBe(false)
    const next = marketingReports()
    const sum = T.matrixDiffSummary(getState(), T.matrixDiff(getState().data.roleMatrix, next))
    expect(sum.clauses[0]).toEqual({ ar: 'التسويق صار يشوف التقارير', en: 'Marketing can now view reports' })
    expect(sum.names).toEqual({ ar: 'لمى القحطاني', en: 'Lama Al-Qahtani' })
    const res = T.saveRoleMatrix({ next })
    expect(res.diff).toEqual([{ area: 'reports', role: 'marketing', from: 'none', to: 'view' }])
    expect(getState().data.roleMatrix.reports.marketing).toBe('view')
    expect(R.canOpen('marketing', 'reports')).toBe(true)
    expect(audit(res.auditId)).toMatchObject({ section: 'roles', kind: 'settings', action: 'roles.matrix', appliesTo: { ar: 'لمى القحطاني' }, href: '/settings/roles' })
  })
  it('a granted Full right applies now through can() (Operations · Refunds → Full)', () => {
    const m = structuredClone(getState().data.roleMatrix)
    m.refunds.operations = 'full'
    T.saveRoleMatrix({ next: m })
    expect(R.can('operations', 'refund.request')).toBe(true)
  })
  it('nothing changed / super column / a foreign limit → refused; auditor refused', () => {
    expect(T.saveRoleMatrix({ next: structuredClone(getState().data.roleMatrix) })).toBeNull()
    const s = structuredClone(getState().data.roleMatrix)
    s.users.super = 'view'
    expect(T.saveRoleMatrix({ next: s })).toBeNull()
    const l = structuredClone(getState().data.roleMatrix)
    l.users.marketing = { ar: 'لين 500', en: 'Up to 500' }
    expect(T.saveRoleMatrix({ next: l })).toBeNull()
    asRole('auditor')
    expect(T.saveRoleMatrix({ next: marketingReports() })).toBeNull()
  })
})

describe('768 card order (A 48:7937)', () => {
  it('the first 4 cards cover every state, yourself after the others', async () => {
    const T = await import('@/lib/domain/settings-team')
    const { getState: gs } = await import('@/lib/store/store')
    const rows = gs().data.admins
    const order = T.teamCardOrder(rows, 'AD-01', 4)
    expect(order.slice(0, 4).map((a) => T.adminStatus(a))).toEqual(['active', 'active', 'invited', 'paused'])
    expect(order.slice(0, 4).map((a) => a.id)).not.toContain('AD-01')
    expect(order).toHaveLength(rows.length)
    expect(new Set(order.map((a) => a.id)).size).toBe(rows.length)
  })
})
