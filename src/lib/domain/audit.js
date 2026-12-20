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

/** Ids from here up are made by the demo flows (Figma draws AU-20871…AU-20931); older ones are seeded. */
export const FIRST_FLOW_ID = 20932

/** The demo device and masked IP every entry made in this browser carries (mocked, brief §9). */
export const DEMO_DEVICE = { device: { ar: 'Chrome على Windows · الرياض', en: 'Chrome on Windows · Riyadh' }, ip: '10.0.•••.24' } // AU-20917 (A 48:6525)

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
  // A demo flow that Figma draws passes its drawn id and time (e.g. Taiba 10% → 9% = AU-20917, 7 Rajab 2:14 pm), so the
  // Audit log after the flows matches A 46:5700. Otherwise the next free id after the drawn ones.
  const taken = (id) => draft.data.audit.some((x) => x.id === id)
  const id = entry.id && !taken(entry.id) ? entry.id : nextId('AU', draft.data.audit, { start: FIRST_FLOW_ID })
  const item = {
    at: DEMO_NOW,
    appliesFrom: entry.appliesFrom ?? DEMO_TODAY,
    by: who ? { id: who.id, name: who.name, role: who.role } : null,
    ...DEMO_DEVICE,
    ...entry,
    id,
  }
  draft.data.audit.unshift(item)
  return item
}
