// Settings › Admin team + Roles read model (Wave 9, WAVE9_MAP §2.1–2.2, §3.2, §8.1, §9.1–9.5, §12.1–12.2, §15; lead
// decisions 1, 6, 9). Pure reads over data.admins / data.roleMatrix / data.tickets. Builder A adds the apply* flows
// (invite, resend, cancel, role change, pause → tickets to the team lead, resume, sign out everywhere, matrix save).
//   stats     computed (decision 9): «في 8 أدوار» (distinct roles of all admins), «آخر دخول قبل 5 دقائق» (newest other).
//   ids       seeded AD- ids stay (Figma's 768 ids differ, §14.3); a new invite gets AD-11.
import { DEMO_NOW } from '@/lib/clock'
import { DEMO_TODAY, addDays } from '@/lib/dates'
import { daysBetween } from '@/lib/format'
import { ADMIN_AREAS, ADMIN_ROLE_CELLS, ROLES, ROLE_LABELS, ROLE_SHORT_LABELS, isLimited } from './roles'
import { nextId } from './audit'

const tx = (ar, en) => ({ ar, en })

/** The invite link lasts 7 days («والرابط ينتهي بعد 7 أيام», dialog 9.1). */
export const INVITE_DAYS = 7
export const inviteExpiresOn = (from = DEMO_TODAY) => addDays(from, INVITE_DAYS)

/** Next admin id: AD-11 with the seed. */
export const nextAdminId = (state) => nextId('AD', state.data.admins ?? [])

export const adminStatus = (a) => a?.status ?? 'active'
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
