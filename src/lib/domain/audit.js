// Audit log writer (brief §6b). Every sensitive change lands here as AU-xxxxx through addAudit(draft, …) inside the
// same write() as the change itself, so the change and its entry are saved (or lost) together.
import { DEMO_NOW } from '@/lib/clock'
import { DEMO_TODAY } from '@/lib/dates'
import { currentUser } from './session'

/** Next id for a prefix: highest number in `list` + 1, keeping the digit count («AU-20917» → «AU-20918»). */
export function nextId(prefix, list = [], { start = 1, width } = {}) {
  let max = start - 1
  let digits = width ?? 0
  for (const it of list) {
    const m = String(it?.id ?? '').match(new RegExp(`^${prefix}-(\\d+)$`))
    if (!m) continue
    max = Math.max(max, Number(m[1]))
    digits = Math.max(digits, m[1].length)
  }
  return `${prefix}-${String(max + 1).padStart(digits, '0')}`
}

/** The demo device and masked IP every entry made in this browser carries (mocked, brief §9). */
export const DEMO_DEVICE = { device: { ar: 'Chrome · Windows', en: 'Chrome · Windows' }, ip: '2.88.•••.41' }

/**
 * Add an audit entry. entry: {
 *   area: a roles-matrix area key ('commissions', 'providers', 'team', …),
 *   action: short key ('commission.change', 'admin.invite', …),
 *   target: { type, id, name: {ar,en} }, before, after (display values {ar,en} or strings),
 *   appliesFrom: ISO date (default today), reason, note, href (the changed item's page)
 * }. Who = the admin acting (the role view's admin under «شوف البوابة كـ…»). Returns the new entry.
 */
export function addAudit(draft, entry) {
  draft.data.audit ??= []
  const who = currentUser(draft)
  const item = {
    id: nextId('AU', draft.data.audit),
    at: DEMO_NOW,
    appliesFrom: entry.appliesFrom ?? DEMO_TODAY,
    by: who ? { id: who.id, name: who.name, role: who.role } : null,
    ...DEMO_DEVICE,
    ...entry,
  }
  draft.data.audit.unshift(item)
  return item
}
