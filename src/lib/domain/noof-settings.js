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
import { write, logEvent } from '@/lib/store/store'
import { DEMO_NOW } from '@/lib/clock'
import { DEMO_TODAY } from '@/lib/dates'
import { addAudit, nextId } from './audit'
import { currentUser } from './session'
import { can } from './roles'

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

/* ------------------------------------------------------------------ actions (Wave 8 builder C) */
// Store changes go through write() with a role guard: noof.rules (rules + hours → one audit entry, area shipping /
// section noof, AU-20884 shape) and noof.knowledge (add / edit an item; no audit, WAVE8_MAP §12.9). Draft forms
// (apply…) are unit-tested; the store forms (saveNoofSettings, saveKnowledge) wrap them in write().

const tx = (ar, en) => ({ ar, en })

/** Rule names as the Settings card writes them (also in the root noof.json `rules`). */
export const RULE_TEXT = {
  askPerson: tx('لو طلب المستخدم يكلم موظف', 'When the user asks for a person'),
  payment: tx('شكوى دفع أو استرداد', 'Payment or refund complaint'),
  failTwice: tx('لو ما عرفت ترد مرتين', 'When Noof cannot answer twice'),
  emergency: tx('أعراض طارئة', 'Emergency symptoms'),
}
/** Staff-hours groups («الأحد إلى الخميس» / "Sunday to Thursday"). */
export const HOUR_GROUP_TEXT = { sunThu: tx('الأحد إلى الخميس', 'Sunday to Thursday'), friSat: tx('الجمعة والسبت', 'Friday and Saturday') }
/** «المحادثات الجديدة» — rules apply to new conversations from now. */
export const RULES_APPLY_TO = tx('المحادثات الجديدة', 'New conversations')

/** '08:00' → «8:00 ص» / "8:00 am"; '24:00' and '00:00' → «12:00 ص» / "12:00 am" (midnight). */
export function hourLabel(hhmm, locale = 'ar') {
  const [h, m] = String(hhmm ?? '').split(':').map(Number)
  if (!Number.isFinite(h)) return '—'
  const hh = h % 24
  const pm = hh >= 12
  const h12 = hh % 12 || 12
  const mm = String(Number.isFinite(m) ? m : 0).padStart(2, '0')
  return locale === 'ar' ? `${h12}:${mm} ${pm ? 'م' : 'ص'}` : `${h12}:${mm} ${pm ? 'pm' : 'am'}`
}
/** «8:00 ص إلى 12:00 ص» / "8:00 am to 12:00 am". */
export const hoursRange = ([from, to] = [], locale = 'ar') => (locale === 'ar' ? `${hourLabel(from, 'ar')} إلى ${hourLabel(to, 'ar')}` : `${hourLabel(from, 'en')} to ${hourLabel(to, 'en')}`)

/** Hours check: the first group whose start isn't a half hour before its end (or not an option) → group key, else null. */
export function hoursError(hours = {}) {
  for (const g of HOUR_GROUPS) {
    const [from, to] = hours?.[g] ?? []
    if (!HOUR_OPTIONS.includes(from) || !HOUR_OPTIONS.includes(to) || from >= to) return g
  }
  return null
}

/**
 * The Save rules sentence from the diff (Alert 1022:4074 first sentence, without the full stop):
 * «شغّلت «لو ما عرفت ترد مرتين»» / "You turned on “When Noof cannot answer twice”"; several parts joined
 * («…، وطفّيت «…»، وغيّرت أوقات الجمعة والسبت لـ 2:00 م إلى 12:00 ص»).
 */
export function noofSettingsSentence(diff) {
  if (!diff || diff.empty) return tx('', '')
  const ar = [
    ...diff.rules.map((r) => `${r.on ? 'شغّلت' : 'طفّيت'} «${RULE_TEXT[r.key].ar}»`),
    ...diff.hours.map((h) => `غيّرت أوقات ${HOUR_GROUP_TEXT[h.group].ar} لـ ${hoursRange(h.to, 'ar')}`),
  ]
  const en = [
    ...diff.rules.map((r) => `turned ${r.on ? 'on' : 'off'} “${RULE_TEXT[r.key].en}”`),
    ...diff.hours.map((h) => `changed ${HOUR_GROUP_TEXT[h.group].en} hours to ${hoursRange(h.to, 'en')}`),
  ]
  const joinAr = ar.length > 1 ? `${ar.slice(0, -1).join('، ')}، و${ar.at(-1)}` : ar[0]
  const joinEn = en.length > 1 ? `${en.slice(0, -1).join(', ')} and ${en.at(-1)}` : en[0]
  return tx(joinAr, `You ${joinEn}`)
}

/** The audit «التغيير» line (we-form, as AU-20884 «شغّلنا قاعدة الأعراض الطارئة»). */
function auditChange(diff) {
  const ar = [
    ...diff.rules.map((r) => `${r.on ? 'شغّلنا' : 'طفّينا'} «${RULE_TEXT[r.key].ar}»`),
    ...diff.hours.map((h) => `غيّرنا أوقات ${HOUR_GROUP_TEXT[h.group].ar} لـ ${hoursRange(h.to, 'ar')}`),
  ]
  const en = [
    ...diff.rules.map((r) => `Turned ${r.on ? 'on' : 'off'} “${RULE_TEXT[r.key].en}”`),
    ...diff.hours.map((h) => `Changed ${HOUR_GROUP_TEXT[h.group].en} hours to ${hoursRange(h.to, 'en')}`),
  ]
  return tx(ar.join('، '), en.join(', '))
}
const onOff = (on) => (on ? tx('شغّالة', 'On') : tx('طافية', 'Off'))
function sideText(diff, side) {
  const ar = [
    ...diff.rules.map((r) => `${RULE_TEXT[r.key].ar}: ${onOff(side === 'after' ? r.on : !r.on).ar}`),
    ...diff.hours.map((h) => `${HOUR_GROUP_TEXT[h.group].ar}: ${hoursRange(side === 'after' ? h.to : h.from, 'ar')}`),
  ]
  const en = [
    ...diff.rules.map((r) => `${RULE_TEXT[r.key].en}: ${onOff(side === 'after' ? r.on : !r.on).en}`),
    ...diff.hours.map((h) => `${HOUR_GROUP_TEXT[h.group].en}: ${hoursRange(side === 'after' ? h.to : h.from, 'en')}`),
  ]
  return tx(ar.join('، '), en.join(', '))
}

/**
 * Save rules + hours (draft form). next = { rules?, hours? } (missing parts keep the stored values). Role noof.rules.
 * Nothing changed / invalid hours / no right → null. Otherwise updates noofSettings, writes ONE audit entry (area
 * shipping «الشحن ونوف», section noof, action noof.rules, applies from today to new conversations) and points
 * lastChangeId at it (the «آخر تغيير» card). → { auditId, diff }.
 */
export function applyNoofSettings(draft, next = {}) {
  const who = currentUser(draft)
  if (!who || !can(who.role, 'noof.rules')) return null
  const before = draft.data.noofSettings
  if (!before) return null
  const after = { rules: { ...before.rules, ...(next.rules ?? {}) }, hours: { ...before.hours, ...(next.hours ?? {}) } }
  if (hoursError(after.hours)) return null
  const diff = noofSettingsDiff(before, after)
  if (diff.empty) return null
  const name = who.name ?? null
  const audit = addAudit(draft, {
    area: 'shipping',
    section: 'noof',
    kind: 'rule',
    action: 'noof.rules',
    change: auditChange(diff),
    target: { type: 'rule', id: 'noof-handover', name: tx('قواعد تحويل نوف', 'Noof handover rules') },
    before: sideText(diff, 'before'),
    after: sideText(diff, 'after'),
    changes: { rules: diff.rules.map((r) => ({ ...r })), hours: diff.hours.map((h) => ({ ...h })) },
    appliesFrom: DEMO_TODAY,
    appliesTo: RULES_APPLY_TO,
    reason: null,
    href: '/noof?tab=settings',
    timeline: [
      { text: name ? tx(`غيّرتها ${name.ar}`, `Changed by ${name.en}`) : tx('انحفظت', 'Saved'), at: DEMO_NOW },
      { text: tx('يبدأ التطبيق', 'Takes effect'), at: DEMO_NOW },
    ],
  })
  draft.data.noofSettings = { ...before, rules: after.rules, hours: { sunThu: [...after.hours.sunThu], friSat: [...after.hours.friSat] }, lastChangeId: audit.id }
  logEvent(draft, { type: 'noofRules', auditId: audit.id, rules: diff.rules, hours: diff.hours })
  return { auditId: audit.id, diff }
}

/** Store form of applyNoofSettings. */
export function saveNoofSettings(next) {
  let out = null
  write((d) => {
    out = applyNoofSettings(d, next)
  })
  return out
}

/**
 * Add or edit a knowledge item (draft form). { id?, question, category, answerAr, answerEn, locale }. Role
 * noof.knowledge. The question is typed in the page language: a new item stores it for both languages, an edit
 * replaces that language's text only. → { id, created } | null (no right / invalid / unknown id).
 */
export function applySaveKnowledge(draft, { id, question, category, answerAr, answerEn, locale = 'ar' } = {}) {
  const who = currentUser(draft)
  if (!who || !can(who.role, 'noof.knowledge')) return null
  if (knowledgeError({ question, category, answerAr, answerEn })) return null
  draft.data.noofKnowledge ??= []
  const list = draft.data.noofKnowledge
  const q = String(question).trim()
  const answer = tx(String(answerAr).trim(), String(answerEn).trim())
  if (id) {
    const item = list.find((k) => k.id === id)
    if (!item) return null
    item.question = { ...(item.question ?? {}), [locale === 'en' ? 'en' : 'ar']: q }
    item.category = category
    item.answer = answer
    item.editedAt = DEMO_NOW
    item.editedBy = who.id
    logEvent(draft, { type: 'noofKnowledge', id, created: false })
    return { id, created: false }
  }
  const newId = nextKnowledgeId(draft)
  list.unshift({ id: newId, category, editedAt: DEMO_NOW, editedBy: who.id, question: tx(q, q), answer })
  logEvent(draft, { type: 'noofKnowledge', id: newId, created: true })
  return { id: newId, created: true }
}

/** Store form of applySaveKnowledge. */
export function saveKnowledge(args) {
  let out = null
  write((d) => {
    out = applySaveKnowledge(d, args)
  })
  return out
}
