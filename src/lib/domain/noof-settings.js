// Noof follow-ups + settings read model (Wave 8; WAVE8_MAP §4.3–4.4, §12.6–12.7, §15, lead decisions §17). Pure reads;
// the follow-ups / settings builder adds apply…(draft) actions here (save rules + hours → audit, save knowledge).
//
// Follow-ups  7 rows (4 drawn + the 3 Finance off-Nabdi reports), newest sent first (FU-30398 9:00 pm first, §14.10).
//             followUpLink: a paid-outside reply with an off-Nabdi report → Finance › Points & commissions
//             `?report=<FU-id>` (opens / highlights it); a shipping complaint → its shipment; otherwise → the user.
// Rules       4 switches (all on, AU-20884 = the emergency rule turned on 3 Rajab). Save builds its sentence from
//             noofSettingsDiff(); Save disabled while the diff is empty (lead decision 1).
// Knowledge   KN- items; the card shows the 4 most recently edited; the total «148 معلومة» = aggregate + items added.
import { AGGREGATES, SEED } from '@/data/seed'
import { nextId } from './audit'

/* ------------------------------------------------------------------ follow-ups */

/** Follow-ups tab rows, newest sent first. */
export const followUpRows = (state) => [...(state.data.followUps ?? [])].sort((a, b) => String(b.sentAt).localeCompare(String(a.sentAt)))

/** Badge tone per result (WAVE8_MAP §4.3). */
export const FOLLOW_UP_TONE = { paidOutside: 'warning', rated: 'success', shippingComplaint: 'destructive', noReply: 'secondary' }

/** The Finance deep link for an off-Nabdi report. */
export const financeReportHref = (id) => `/finance?tab=rules&report=${encodeURIComponent(id)}`

/**
 * Where a follow-up row opens: { kind: 'finance' | 'shipment' | 'user', href, module } (module = the sidebar module the
 * role must open; rows a role can't open stay plain). FU-30377 → Finance report; FU-30398 → /shipping/SH-90377;
 * FU-30412 (reviewed, no off-Nabdi report) / rated / no reply → the user's profile.
 */
export function followUpLink(f) {
  if (!f) return null
  if (f.result === 'paidOutside' && f.offNabdi) return { kind: 'finance', module: 'finance', href: financeReportHref(f.id) }
  if (f.result === 'shippingComplaint' && f.shipmentId) return { kind: 'shipment', module: 'shipping', href: `/shipping/${encodeURIComponent(f.shipmentId)}` }
  if (f.userId) return { kind: 'user', module: 'users', href: `/users/${encodeURIComponent(f.userId)}` }
  return null
}

/* ------------------------------------------------------------------ handover rules + staff hours */

export const RULE_KEYS = ['askPerson', 'payment', 'failTwice', 'emergency']
export const HOUR_GROUPS = ['sunThu', 'friSat']
/** Staff-hours options: 00:00 … 24:00 in half hours («24:00» = midnight, «12:00 ص»). */
export const HOUR_OPTIONS = Array.from({ length: 49 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`)

export const noofSettings = (state) => state.data.noofSettings ?? null

/** Rule switches that changed → [{ key, on }] («شغّلت …» / «طفّيت …»). */
export function rulesDiff(before, after) {
  return RULE_KEYS.filter((k) => after && k in after && Boolean(after[k]) !== Boolean(before?.[k])).map((k) => ({ key: k, on: Boolean(after[k]) }))
}

/** Staff hours that changed → [{ group, from: [start, end], to: [start, end] }]. */
export function hoursDiff(before, after) {
  return HOUR_GROUPS.filter((g) => after?.[g] && (after[g][0] !== before?.[g]?.[0] || after[g][1] !== before?.[g]?.[1])).map((g) => ({ group: g, from: before?.[g] ?? null, to: after[g] }))
}

/** Everything a Save changes: { rules, hours, empty }. Turning emergency off is allowed with a Warning in the confirm. */
export function noofSettingsDiff(before, after) {
  const rules = rulesDiff(before?.rules, after?.rules)
  const hours = hoursDiff(before?.hours, after?.hours)
  return { rules, hours, empty: !rules.length && !hours.length, emergencyOff: rules.some((r) => r.key === 'emergency' && !r.on) }
}

/** The Last change card: the audit entry noofSettings.lastChangeId points to (AU-20884 with the seed). */
export const lastRulesChange = (state) => (state.data.audit ?? []).find((a) => a.id === state.data.noofSettings?.lastChangeId) ?? null

/* ------------------------------------------------------------------ knowledge */

export const KNOWLEDGE_CATEGORIES = ['bookings', 'payments', 'shipping', 'services', 'account']
export const KNOWLEDGE_SHOWN = 4

/** The knowledge card: the most recently edited items (4). */
export const knowledgeRows = (state, limit = KNOWLEDGE_SHOWN) => [...(state.data.noofKnowledge ?? [])].sort((a, b) => String(b.editedAt).localeCompare(String(a.editedAt))).slice(0, limit)

const SEEDED_KNOWLEDGE = new Set((SEED.data.noofKnowledge ?? []).map((k) => k.id))
/** «148 معلومة»: the aggregate total + items added in the demo (149 after one add; an edit doesn't count). */
export const knowledgeTotal = (state) => (AGGREGATES.noof?.counts?.knowledge ?? 0) + (state.data.noofKnowledge ?? []).filter((k) => !SEEDED_KNOWLEDGE.has(k.id)).length

/** Next knowledge id: KN-0149 with the seed. */
export const nextKnowledgeId = (state) => nextId('KN', state.data.noofKnowledge ?? [])

const hasText = (v) => String(v ?? '').trim().length > 0
/** Add / edit knowledge validation: 'question' | 'category' | 'answerAr' | 'answerEn' | null. */
export function knowledgeError({ question, category, answerAr, answerEn } = {}) {
  if (!hasText(question)) return 'question'
  if (!KNOWLEDGE_CATEGORIES.includes(category)) return 'category'
  if (!hasText(answerAr)) return 'answerAr'
  if (!hasText(answerEn)) return 'answerEn'
  return null
}
