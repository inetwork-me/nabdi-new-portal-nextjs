// Settings › Admin team + Roles read model (Wave 9, WAVE9_MAP §2.1–2.2, §3.2, §8.1, §9.1–9.5, §12.1–12.2, §15; lead
// decisions 1, 6, 9). Pure reads over data.admins / data.roleMatrix / data.tickets. Builder A adds the apply* flows
// (invite, resend, cancel, role change, pause → tickets to the team lead, resume, sign out everywhere, matrix save).
//   stats     computed (decision 9): «في 8 أدوار» (distinct roles of all admins), «آخر دخول قبل 5 دقائق» (newest other).
//   ids       seeded AD- ids stay (Figma's 768 ids differ, §14.3); a new invite gets AD-11.
import { DEMO_NOW } from '@/lib/clock'
import { DEMO_TODAY, addDays } from '@/lib/dates'
import { daysBetween } from '@/lib/format'
import { write, logEvent } from '@/lib/store/store'
import { ADMIN_AREAS, ADMIN_ROLE_CELLS, ROLES, ROLE_LABELS, ROLE_SHORT_LABELS, can, isLimited } from './roles'
import { addAudit, nextId } from './audit'
import { currentUser } from './session'
import { isShe } from './providers'

const tx = (ar, en) => ({ ar, en })

/** The invite link lasts 7 days («والرابط ينتهي بعد 7 أيام», dialog 9.1). */
export const INVITE_DAYS = 7
export const inviteExpiresOn = (from = DEMO_TODAY) => addDays(from, INVITE_DAYS)

/** Next admin id: AD-11 with the seed. */
export const nextAdminId = (state) => nextId('AD', state.data.admins ?? [])

export const adminStatus = (a) => a?.status ?? 'active'
/**
 * The collapsed card list below 1024 (A 48:7937): the drawn 4 cover every state — others before yourself, active admins
 * in list order, then the first pending invite and the first paused admin (when there are any). Expanded («اعرض الكل»)
 * the rest follow in list order. → rows in display order.
 */
export function teamCardOrder(rows = [], selfId, shown = 4) {
  const others = rows.filter((a) => a.id !== selfId)
  const special = ['invited', 'paused'].map((st) => others.find((a) => adminStatus(a) === st)).filter(Boolean)
  const actives = others.filter((a) => !special.includes(a)).slice(0, Math.max(0, shown - special.length))
  const head = [...actives, ...special].slice(0, shown)
  return [...head, ...rows.filter((a) => !head.includes(a))]
}

/** Row badge: Success «نشط» · Warning «دعوة معلّقة» · Secondary «موقوف». */
export const ADMIN_STATUS = {
  active: { label: tx('نشط', 'Active'), variant: 'success' },
  invited: { label: tx('دعوة معلّقة', 'Invite pending'), variant: 'warning' },
  paused: { label: tx('موقوف', 'Paused'), variant: 'secondary' },
}
export const adminById = (state, id) => (state.data.admins ?? []).find((a) => a.id === id) ?? null

const minutesBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 60000)

/**
 * The 4 stats (A 46:4376): admins + «في N أدوار», online + newest last sign-in among the others («قبل 5 دقائق»),
 * pending invites + days to the soonest expiry, paused. selfId = the signed-in admin (left out of «آخر دخول»).
 */
export function teamStats(state, { selfId = state.session?.userId, now = DEMO_NOW, today = DEMO_TODAY } = {}) {
  const list = state.data.admins ?? []
  const invited = list.filter((a) => adminStatus(a) === 'invited')
  const others = list.filter((a) => a.id !== selfId && a.lastActive)
  const newest = others.reduce((best, a) => (!best || a.lastActive > best.lastActive ? a : best), null)
  const expiries = invited.map((a) => a.inviteExpiresOn).filter(Boolean).sort()
  return {
    admins: list.length,
    roles: new Set(list.map((a) => a.role)).size,
    online: list.filter((a) => a.online && adminStatus(a) === 'active').length,
    lastSignIn: newest ? { adminId: newest.id, minutesAgo: Math.max(0, minutesBetween(newest.lastActive, now)) } : null,
    pending: invited.length,
    pendingExpiresInDays: expiries.length ? daysBetween(today, expiries[0]) : null,
    paused: list.filter((a) => adminStatus(a) === 'paused').length,
  }
}

/** Days left on an invite (Turki: 13 Rajab − 8 Rajab = 5). */
export const inviteDaysLeft = (admin, today = DEMO_TODAY) => (admin?.inviteExpiresOn ? daysBetween(today, admin.inviteExpiresOn) : null)

/* ------------------------------------------------------------------ what an admin can do */

/**
 * «وش تقدر تسوي» (A 48:6936): the role's Full + limited cells only, area order (Sara / support: Users «كامل» · Bookings
 * «كامل» · Refunds «لين 500 ر.س» · Shipping & Noof «التحويلات»; her Providers «عرض» isn't listed). Auditor → [].
 * → [{ area, label, cell }] (cell 'full' or a limited { ar, en }).
 */
export function adminPermissions(role, matrix = ADMIN_ROLE_CELLS) {
  return ADMIN_AREAS.map((a) => ({ area: a.key, label: a.label, cell: matrix[a.key]?.[role] ?? 'none' })).filter((x) => x.cell === 'full' || isLimited(x.cell))
}

/** Role hints in Invite (dialog 9.1 draws support's; the other 7 are §15 gap copy). */
export const ROLE_HINTS = {
  super: tx('كل شي، ومعه الفريق والإعدادات', 'Everything, incl. team and settings'),
  operations: tx('يتابع المزودين والجمعيات والحجوزات والشحن', 'Handles providers, charities, bookings and shipping'),
  support: tx('يقدر يفتح التذاكر ويوافق على الاسترداد لين 500 ر.س', 'Can handle tickets and approve refunds up to SAR 500'),
  finance: tx('يجهّز التسوية ويوافق على الاسترداد لين 2,000 ر.س', 'Prepares settlements and approves refunds up to SAR 2,000'),
  financeManager: tx('يعتمد التسوية والعمولات والاسترداد فوق 2,000 ر.س', 'Approves settlements, commissions and refunds above SAR 2,000'),
  marketing: tx('البانرات والإشعارات والحملات', 'Banners, notifications and campaigns'),
  supply: tx('قسم نبضي للتوريد كامل', 'The whole Nabdi Supply section'),
  auditor: tx('يشوف كل شي وما يعدّل', 'Sees everything, changes nothing'),
}

/* ------------------------------------------------------------------ guards (self / last super) */

/**
 * Why an admin can't be changed / paused by `actorId` (or null): 'self' («ما تقدر تغيّر دورك أو توقف حسابك بنفسك»),
 * 'lastSuper' («لازم يبقى مشرف عام واحد على الأقل») when it would leave no active super admin.
 */
export function adminChangeBlock(state, actorId, targetId, { newRole } = {}) {
  if (actorId && actorId === targetId) return 'self'
  const t = adminById(state, targetId)
  if (!t) return 'missing'
  if (t.role === 'super' && (newRole == null || newRole !== 'super')) {
    const supers = (state.data.admins ?? []).filter((a) => a.role === 'super' && adminStatus(a) === 'active')
    if (supers.length <= 1 && adminStatus(t) === 'active') return 'lastSuper'
  }
  return null
}

/* ------------------------------------------------------------------ pause: tickets go to the team lead (decision 6) */

/** Open tickets an admin owns (status not resolved). */
export const openTicketsOf = (state, adminId) => (state.data.tickets ?? []).filter((t) => t.ownerId === adminId && t.status !== 'resolved')

/** Who takes a paused admin's tickets: the team lead (AD-03 Nawal); pausing the lead → the acting admin. */
export function pauseTicketOwner(state, adminId, actingId) {
  const lead = (state.data.admins ?? []).find((a) => a.teamLead && adminStatus(a) === 'active' && a.id !== adminId)
  return lead?.id ?? actingId ?? null
}

/* ------------------------------------------------------------------ roles matrix diff + sentence (alert 9.5) */

/** Cells that differ → [{ area, role, from, to }] (area / role order). */
export function matrixDiff(before = ADMIN_ROLE_CELLS, after = ADMIN_ROLE_CELLS) {
  const out = []
  const same = (a, b) => (isLimited(a) || isLimited(b) ? JSON.stringify(a) === JSON.stringify(b) : a === b)
  for (const a of ADMIN_AREAS)
    for (const r of ROLES) {
      const from = before[a.key]?.[r] ?? 'none'
      const to = after[a.key]?.[r] ?? 'none'
      if (!same(from, to)) out.push({ area: a.key, role: r, from, to })
    }
  return out
}

/** Admins a role change reaches (active + invited, not paused): «يطبّق الحين على لمى القحطاني». */
export const roleHolders = (state, role) => (state.data.admins ?? []).filter((a) => a.role === role && adminStatus(a) !== 'paused')

const AREA_LABEL = Object.fromEntries(ADMIN_AREAS.map((a) => [a.key, a.label]))
const lower = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s)

/**
 * One clause per change (§15): to view «{role} صار يشوف {area}» / "{Role} can now view {area}"; to full «… صار يعدّل
 * {area}» / "… can now edit …"; to none «{role} ما عاد يشوف {area}» / "{Role} no longer sees {area}"; full → view
 * «… صار يشوف {area} بس» / "… can now only view …"; a limit «… صار {limit} في {area}» / "… now has “{limit}” in …".
 * Drawn: «التسويق صار يشوف التقارير» / "Marketing can now view reports".
 */
export function matrixChangeClause({ area, role, from, to }) {
  const r = ROLE_SHORT_LABELS[role] ?? ROLE_LABELS[role]
  const a = AREA_LABEL[area]
  if (to === 'none') return tx(`${r.ar} ما عاد يشوف ${a.ar}`, `${r.en} no longer sees ${lower(a.en)}`)
  if (to === 'full') return tx(`${r.ar} صار يعدّل ${a.ar}`, `${r.en} can now edit ${lower(a.en)}`)
  if (to === 'view' && from !== 'none') return tx(`${r.ar} صار يشوف ${a.ar} بس`, `${r.en} can now only view ${lower(a.en)}`)
  if (to === 'view') return tx(`${r.ar} صار يشوف ${a.ar}`, `${r.en} can now view ${lower(a.en)}`)
  return tx(`${r.ar} صار «${to.ar}» في ${a.ar}`, `${r.en} now has “${to.en}” in ${lower(a.en)}`)
}

/**
 * The Save matrix alert body (9.5): clauses joined + «يطبّق الحين على {names}، وينحفظ في سجل التدقيق.» /
 * "It applies now to {names}, and is saved in the audit log." No holder → «ما فيه مشرفين في هالدور للحين».
 * → { clauses: [{ar,en}], names: { ar, en } | null, roles: [role] }.
 */
export function matrixDiffSummary(state, diff) {
  const roles = [...new Set(diff.map((d) => d.role))]
  const people = roles.flatMap((r) => roleHolders(state, r))
  const join = (l, ar) => (ar ? l.join('، ') : l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l.join(''))
  return {
    clauses: diff.map(matrixChangeClause),
    roles,
    names: people.length ? tx(join(people.map((p) => p.name.ar), true), join(people.map((p) => p.name.en), false)) : null,
  }
}

/** The editor's options for a cell: Full / View / — (+ the seed's limit when the cell had one). Super is locked. */
export function cellOptions(area, role) {
  if (role === 'super') return []
  const seed = ADMIN_ROLE_CELLS[area]?.[role]
  return ['full', 'view', 'none', ...(isLimited(seed) ? [seed] : [])]
}

/* ==================================================================== actions (Wave 9 builder A)
 * Every action has a draft form apply…(draft, args) (unit-tested) and a store form through the single write() (run()).
 * Role guards (roles.js, all «الفريق والإعدادات» = super): admin.invite · admin.resend · admin.cancelInvite · admin.role ·
 * admin.pause · admin.resume · admin.password · admin.signOut · roles.matrix. Audit (lead decision 4 / §17.6): invite,
 * cancel invite, role change, pause, restore, sign out everywhere, matrix save; resend and the password link don't.
 * Self / last-super guards: adminChangeBlock (role, pause, sign out everywhere on yourself).
 */

const actor = (draft, action) => {
  const who = currentUser(draft)
  return who && can(who.role, action) ? who : null
}
const findAdmin = (draft, id) => (draft.data.admins ?? []).find((a) => a.id === id) ?? null
const adminHref = (id) => `/settings/team/${encodeURIComponent(id)}`
const adminTarget = (a) => ({ type: 'admin', id: a.id, name: { ...a.name } })
const roleText = (role) => ({ ...(ROLE_LABELS[role] ?? tx(role, role)) })
const hasText = (s) => String(s ?? '').trim().length > 0

/** The row's role line for a role: the role label; the super admin in the feminine when she is («مشرفة عامة»). */
export function roleTitle(role, adminId) {
  if (role === 'super' && isShe(adminId)) return tx('مشرفة عامة', 'Super admin')
  return roleText(role)
}

/* ------------------------------------------------------------------ invite (dialog 9.1 → toast invite) */

/** The drawn sample (A 51:9381): Sultan Al-Dosari · sultan.d@nabdi.sa · +966 54 ••• 2208 · Support. */
export const DRAWN_INVITE = { name: tx('سلطان الدوسري', 'Sultan Al-Dosari'), email: 'sultan.d@nabdi.sa', mobile: '54 318 2208', role: 'support' }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
/** Saudi mobile without +966: 9 digits starting with 5 (spaces allowed). */
export const mobileDigits = (m) => String(m ?? '').replace(/\D/g, '').replace(/^966/, '').replace(/^0/, '')
const MOBILE_OK = (m) => /^5\d{8}$/.test(mobileDigits(m))
/** '54 318 2208' → '+966 54 ••• 2208' (masked as every admin's mobile). */
export const maskMobile = (m) => {
  const d = mobileDigits(m)
  return `+966 ${d.slice(0, 2)} ••• ${d.slice(-4)}`
}

/** Invite validation → { name?: 'required', email?: 'format' | 'duplicate', mobile?: 'format', role?: 'required' }. */
export function inviteErrors(state, { name, email, mobile, role } = {}) {
  const e = {}
  if (!hasText(name)) e.name = 'required'
  const mail = String(email ?? '').trim().toLowerCase()
  if (!EMAIL_RE.test(mail)) e.email = 'format'
  else if ((state.data.admins ?? []).some((a) => String(a.email).toLowerCase() === mail)) e.email = 'duplicate'
  if (!MOBILE_OK(mobile)) e.mobile = 'format'
  if (!ROLES.includes(role)) e.role = 'required'
  return e
}

/** Initials of a typed name: the first letter of the first two words («سلطان الدوسري» → «سد»). */
export const initialsOf = (name) =>
  String(name ?? '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.replace(/^ال/, '').charAt(0) || w.charAt(0))
    .join('')
    .toUpperCase()

/** The typed name in both languages: the drawn sample gets its other language, any other name stays as typed. */
function namesOf(name) {
  const n = String(name).trim()
  const s = DRAWN_INVITE.name
  if (n === s.ar || n.toLowerCase() === s.en.toLowerCase()) return { ...s }
  return tx(n, n)
}

/**
 * Invite an admin (role admin.invite): the next AD id (AD-11), status invited, link expires in 7 days (15 Rajab),
 * two-step set up on first sign-in. Audit team / admin.invite (kind team). → { id, name, role, expiresOn, auditId } | null.
 */
export function applyInvite(draft, { name, email, mobile, role } = {}) {
  const who = actor(draft, 'admin.invite')
  if (!who || Object.keys(inviteErrors(draft, { name, email, mobile, role })).length) return null
  const id = nextAdminId(draft)
  const names = namesOf(name)
  const expiresOn = inviteExpiresOn(DEMO_TODAY)
  const admin = {
    id,
    name: names,
    initials: tx(initialsOf(names.ar), initialsOf(names.en)),
    role,
    title: roleTitle(role, id),
    email: String(email).trim().toLowerCase(),
    mobile: maskMobile(mobile),
    twoFactor: { on: false, method: null },
    joined: null,
    lastActive: null,
    online: false,
    status: 'invited',
    invitedAt: DEMO_NOW,
    invitedBy: who.id,
    inviteExpiresOn: expiresOn,
  }
  draft.data.admins.push(admin)
  const r = roleText(role)
  const entry = addAudit(draft, {
    area: 'team',
    section: 'team',
    kind: 'team',
    action: 'admin.invite',
    change: tx(`دعوة ${names.ar} بدور ${r.ar}`, `Invited ${names.en} as ${r.en}`),
    target: adminTarget(admin),
    before: null,
    after: tx(`${r.ar} · دعوة معلّقة`, `${r.en} · invite pending`),
    appliesTo: null,
    reason: null,
    href: adminHref(id),
  })
  logEvent(draft, { type: 'adminInvite', adminId: id, channels: ['email', 'sms'], expiresOn })
  return { id, name: names, role, expiresOn, auditId: entry.id }
}

/** Resend a pending invite (role admin.resend): a new 7-day link from today. No audit (decision 4). */
export function applyResendInvite(draft, { adminId } = {}) {
  if (!actor(draft, 'admin.resend')) return null
  const a = findAdmin(draft, adminId)
  if (!a || adminStatus(a) !== 'invited') return null
  a.resentAt = DEMO_NOW
  a.inviteExpiresOn = inviteExpiresOn(DEMO_TODAY)
  logEvent(draft, { type: 'adminInviteResend', adminId, channels: ['email', 'sms'], expiresOn: a.inviteExpiresOn })
  return { id: a.id, name: a.name, role: a.role, expiresOn: a.inviteExpiresOn }
}

/** Cancel a pending invite (role admin.cancelInvite): the invite leaves the team list; audit team / admin.cancelInvite. */
export function applyCancelInvite(draft, { adminId } = {}) {
  if (!actor(draft, 'admin.cancelInvite')) return null
  const a = findAdmin(draft, adminId)
  if (!a || adminStatus(a) !== 'invited') return null
  draft.data.admins = draft.data.admins.filter((x) => x.id !== adminId)
  const r = roleText(a.role)
  const entry = addAudit(draft, {
    area: 'team',
    section: 'team',
    kind: 'team',
    action: 'admin.cancelInvite',
    change: tx(`إلغاء دعوة ${a.name.ar}`, `Cancelled ${a.name.en}’s invite`),
    // The invite no longer exists → no target page (audit-log: unknown type, no href → no button).
    target: { type: 'invite', id: a.id, name: { ...a.name } },
    before: tx(`${r.ar} · دعوة معلّقة`, `${r.en} · invite pending`),
    after: tx('انلغت الدعوة', 'Invite cancelled'),
    appliesTo: null,
    reason: null,
  })
  logEvent(draft, { type: 'adminInviteCancel', adminId })
  return { id: a.id, name: a.name, auditId: entry.id }
}

/* ------------------------------------------------------------------ role change (9.2 → 9.3 → toast role) */

/** Change role validation → { role?: 'required' | 'same', reason?: 'required', block?: 'self' | 'lastSuper' | … }. */
export function roleChangeErrors(state, actorId, { adminId, role, reason } = {}) {
  const e = {}
  const a = adminById(state, adminId)
  if (!ROLES.includes(role)) e.role = 'required'
  else if (a && a.role === role) e.role = 'same'
  if (!hasText(reason)) e.reason = 'required'
  const block = adminChangeBlock(state, actorId, adminId, { newRole: role })
  if (block) e.block = block
  else if (a && adminStatus(a) === 'paused') e.block = 'paused'
  return e
}

/**
 * Change an admin's role (role admin.role): applies now, the admin is signed out (sessions cleared, offline) and signs in
 * again with the new rights; a team lead who leaves the role stops leading. Tickets keep their owner (decision 8).
 * Audit team / admin.role (kind team), before / after = the role labels, reason. → { id, from, to, auditId } | null.
 */
export function applyRoleChange(draft, { adminId, role, reason } = {}) {
  const who = actor(draft, 'admin.role')
  if (!who || Object.keys(roleChangeErrors(draft, who.id, { adminId, role, reason })).length) return null
  const a = findAdmin(draft, adminId)
  const from = a.role
  a.role = role
  a.title = roleTitle(role, a.id)
  if (a.teamLead && role !== from) delete a.teamLead
  a.sessions = []
  a.online = false
  a.roleChangedAt = DEMO_NOW
  const text = String(reason).trim()
  const entry = addAudit(draft, {
    area: 'team',
    section: 'team',
    kind: 'team',
    action: 'admin.role',
    change: tx(`دور ${a.name.ar}: ${roleText(from).ar} ← ${roleText(role).ar}`, `${a.name.en}’s role: ${roleText(from).en} → ${roleText(role).en}`),
    target: adminTarget(a),
    before: roleText(from),
    after: roleText(role),
    appliesTo: null,
    reason: tx(text, text),
    href: adminHref(a.id),
  })
  logEvent(draft, { type: 'adminRole', adminId: a.id, from, to: role, signedOut: true })
  return { id: a.id, from, to: role, auditId: entry.id }
}

/* ------------------------------------------------------------------ pause (9.4 → toast paused) / restore */

/** Pause reasons (Select «السبب»): drawn «إجازة طويلة»; the others are §15 gap copy. */
export const PAUSE_REASONS = {
  leave: tx('إجازة طويلة', 'Long leave'),
  left: tx('ترك العمل', 'Left the company'),
  security: tx('سبب أمني', 'Security reason'),
  other: tx('سبب ثاني', 'Another reason'),
}

export function pauseErrors(state, actorId, { adminId, reason } = {}) {
  const e = {}
  if (!PAUSE_REASONS[reason]) e.reason = 'required'
  const block = adminChangeBlock(state, actorId, adminId)
  if (block) e.block = block
  else if (adminStatus(adminById(state, adminId)) !== 'active') e.block = 'status'
  return e
}

/**
 * Pause an admin (role admin.pause, destructive): signed out everywhere at once, can't sign in; open tickets go to the
 * team lead (AD-03 Nawal; pausing the lead → the acting admin), each with a «reassigned» trail event (reason
 * adminPaused). Audit team / admin.pause (kind status). → { id, tickets: [ids], to, auditId } | null.
 */
export function applyPause(draft, { adminId, reason, note = '' } = {}) {
  const who = actor(draft, 'admin.pause')
  if (!who || Object.keys(pauseErrors(draft, who.id, { adminId, reason })).length) return null
  const a = findAdmin(draft, adminId)
  const to = pauseTicketOwner(draft, adminId, who.id)
  const moved = []
  for (const t of draft.data.tickets ?? []) {
    if (t.status === 'resolved') continue
    const owns = t.ownerId === adminId
    const holds = t.status === 'escalated' && t.escalatedTo === adminId
    if (!owns && !holds) continue
    if (owns) t.ownerId = to
    if (holds) t.escalatedTo = to
    t.detail ??= { messages: [], events: [] }
    t.detail.events ??= []
    t.detail.events.push({ type: 'reassigned', at: DEMO_NOW, from: adminId, to, by: who.id, reason: 'adminPaused' })
    moved.push(t.id)
  }
  const text = String(note ?? '').trim()
  a.status = 'paused'
  a.pausedAt = DEMO_NOW
  a.pausedBy = who.id
  a.pauseReason = { key: reason, note: text || null }
  a.sessions = []
  a.online = false
  const why = PAUSE_REASONS[reason]
  const entry = addAudit(draft, {
    area: 'team',
    section: 'team',
    kind: 'team',
    action: 'admin.pause',
    change: tx(`إيقاف حساب ${a.name.ar}`, `Paused ${a.name.en}’s account`),
    target: adminTarget(a),
    before: tx('نشط', 'Active'),
    after: tx('موقوف', 'Paused'),
    appliesTo: null,
    reason: { ...why },
    note: text ? tx(text, text) : null,
    tickets: moved,
    ticketsTo: to,
    href: adminHref(a.id),
  })
  logEvent(draft, { type: 'adminPause', adminId, tickets: moved, to })
  return { id: a.id, tickets: moved, to, auditId: entry.id }
}

/** Restore a paused admin (role admin.resume): signs in again with the same role (two-step). Audit admin.resume. */
export function applyResume(draft, { adminId } = {}) {
  const who = actor(draft, 'admin.resume')
  if (!who) return null
  const a = findAdmin(draft, adminId)
  if (!a || adminStatus(a) !== 'paused' || a.id === who.id) return null
  a.status = 'active'
  a.resumedAt = DEMO_NOW
  delete a.pausedAt
  delete a.pausedBy
  delete a.pauseReason
  const entry = addAudit(draft, {
    area: 'team',
    section: 'team',
    kind: 'team',
    action: 'admin.resume',
    change: tx(`رجوع حساب ${a.name.ar}`, `Restored ${a.name.en}’s account`),
    target: adminTarget(a),
    before: tx('موقوف', 'Paused'),
    after: tx('نشط', 'Active'),
    appliesTo: null,
    reason: null,
    href: adminHref(a.id),
  })
  logEvent(draft, { type: 'adminResume', adminId })
  return { id: a.id, auditId: entry.id }
}

/* ------------------------------------------------------------------ password link · sign out everywhere */

/** Send a password link to the admin's email (role admin.password): active admins only; no audit (decision 4). */
export function applyPasswordLink(draft, { adminId } = {}) {
  if (!actor(draft, 'admin.password')) return null
  const a = findAdmin(draft, adminId)
  if (!a || adminStatus(a) !== 'active') return null
  logEvent(draft, { type: 'adminPasswordLink', adminId, channel: 'email' })
  return { id: a.id, name: a.name }
}

/**
 * Sign an admin out of every device (role admin.signOut, security → audited). Not on yourself (you'd lock yourself out
 * of this page). → { id, devices, auditId } | null.
 */
export function applySignOutEverywhere(draft, { adminId } = {}) {
  const who = actor(draft, 'admin.signOut')
  if (!who || adminId === who.id) return null
  const a = findAdmin(draft, adminId)
  const devices = a?.sessions?.length ?? 0
  if (!a || !devices) return null
  a.sessions = []
  a.online = false
  const n = devices
  const entry = addAudit(draft, {
    area: 'team',
    section: 'team',
    kind: 'team',
    action: 'admin.signOut',
    change: tx(`طلّعنا ${a.name.ar} من كل الأجهزة`, `Signed ${a.name.en} out everywhere`),
    target: adminTarget(a),
    before: tx(n === 2 ? 'جهازين' : `${n} ${n === 1 ? 'جهاز' : n <= 10 ? 'أجهزة' : 'جهاز'}`, `${n} device${n === 1 ? '' : 's'}`),
    after: tx('ما فيه جلسات', 'No sessions'),
    appliesTo: null,
    reason: null,
    href: adminHref(a.id),
  })
  logEvent(draft, { type: 'adminSignOut', adminId, devices })
  return { id: a.id, devices, auditId: entry.id }
}

/* ------------------------------------------------------------------ roles matrix save (9.5 → toast matrix) */

/** Is `cell` a value the editor allows for that area / role (Full / View / — or the seed's own limit)? */
const allowedCell = (area, role, cell) => {
  const opts = cellOptions(area, role)
  return opts.some((o) => (isLimited(o) ? isLimited(cell) && o.ar === cell.ar && o.en === cell.en : o === cell))
}

/**
 * Save the roles matrix (role roles.matrix): the edited cells replace the store's `data.roleMatrix` and apply now (can()
 * reads the store). The super admin column is locked. Audit team / roles.matrix (section roles, kind settings), the
 * sentence from the diff, the admins it reaches. → { diff, auditId, names } | null (nothing changed / invalid).
 */
export function applyRoleMatrix(draft, { next } = {}) {
  if (!actor(draft, 'roles.matrix') || !next) return null
  const before = draft.data.roleMatrix ?? ADMIN_ROLE_CELLS
  const merged = Object.fromEntries(ADMIN_AREAS.map((a) => [a.key, Object.fromEntries(ROLES.map((r) => [r, next[a.key]?.[r] ?? before[a.key]?.[r] ?? 'none']))]))
  const diff = matrixDiff(before, merged)
  if (!diff.length) return null
  if (diff.some((d) => d.role === 'super' || !allowedCell(d.area, d.role, d.to))) return null
  const summary = matrixDiffSummary(draft, diff)
  const clauses = summary.clauses
  const cellText = (c, l) => (c === 'full' ? (l === 'ar' ? 'كامل' : 'Full') : c === 'view' ? (l === 'ar' ? 'عرض' : 'View') : c === 'none' ? '—' : c[l])
  const list = (key, l) => diff.map((d) => `${(ROLE_SHORT_LABELS[d.role] ?? ROLE_LABELS[d.role])[l]} · ${AREA_LABEL[d.area][l]}: ${cellText(d[key], l)}`).join(l === 'ar' ? '، ' : ', ')
  draft.data.roleMatrix = merged
  const entry = addAudit(draft, {
    area: 'team',
    section: 'roles',
    kind: 'settings',
    action: 'roles.matrix',
    change: tx(clauses.map((c) => c.ar).join('، '), clauses.map((c) => c.en).join('; ')),
    target: { type: 'roles', id: 'roles', name: tx('الأدوار والصلاحيات', 'Roles & permissions') },
    before: tx(list('from', 'ar'), list('from', 'en')),
    after: tx(list('to', 'ar'), list('to', 'en')),
    changes: diff,
    appliesTo: summary.names,
    reason: null,
    href: '/settings/roles',
  })
  logEvent(draft, { type: 'roleMatrix', changes: diff.length, roles: summary.roles })
  return { diff, auditId: entry.id, names: summary.names }
}

/* ------------------------------------------------------------------ store forms */

const run = (fn) => (args) => {
  let out = null
  write((d) => {
    out = fn(d, args)
  })
  return out
}
export const inviteAdmin = run(applyInvite)
export const resendInvite = run(applyResendInvite)
export const cancelInvite = run(applyCancelInvite)
export const changeAdminRole = run(applyRoleChange)
export const pauseAdmin = run(applyPause)
export const resumeAdmin = run(applyResume)
export const sendPasswordLink = run(applyPasswordLink)
export const signOutEverywhere = run(applySignOutEverywhere)
export const saveRoleMatrix = run(applyRoleMatrix)
