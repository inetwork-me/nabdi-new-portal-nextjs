// Finance › Points & commissions (Wave 5, B 1017:2544 · dialogs 1022:6987 / 7100 / 7182 / 7306 / 7388 · toasts 11.7–11.9;
// WAVE5_MAP §5, §10.7–§10.11, §14.1, §14.6–§14.9, §15 Rules, §17 #2 #5 #6 #9). Brief §6b, §6c.
//
// Rules  data.rules = { points, commissions, scheduled, history }. `points` / `commissions` hold the values in force
//        before any scheduled change; rulesAt(state, iso) applies the scheduled changes whose date has come (by the demo
//        clock nothing confirmed today is in force yet: the minimum date is today + 7 days). A confirmed edit is
//        added to `scheduled` (one record per dialog) and prepended to `history` (one row per changed field) and writes
//        ONE audit entry (area commissions, before / after, appliesFrom, appliesTo «الدفعات الجديدة بس»).
//        Point value = 5 halalas (lead decision): «نقطة = 0.05 ر.س».
// Off-Nabdi reports  Noof follow-ups paid outside Nabdi (finance.js offNabdiReports). Decisions: charge · contactPatient
//        · dismiss. «نطالب المزود» adds the session commission + 15% VAT (32 + 4.80 = 36.80) to the provider's NEXT
//        settlement as a pending record in data.settlementCharges (shape: SETTLEMENT_CHARGE below) and writes an audit
//        entry; the drawn toast keeps «32 ر.س».
// Role gates (roles.js): rules.edit = super · financeManager; offNabdi.decide = super · finance · financeManager. The
// auditor acts on nothing. Every action has a draft form (apply…(draft, args), unit-tested) and a store form (→ write()).
import { write, logEvent } from '@/lib/store/store'
import { DEMO_NOW } from '@/lib/clock'
import { DEMO_TODAY, addDays, formatHijri, fromHijri } from '@/lib/dates'
import { formatAmount, vat } from '@/lib/money'
import { addAudit, nextId } from './audit'
import { currentUser } from './session'
import { can } from './roles'
import { percentOf } from './settlement'
import { POINTS_VALIDITY } from './points'
import { offNabdiReports, openSettlementOf, settlementsByWeek, weekTotals, weeklySettlement } from './finance'
import { ensureChargeLines } from './settlement-run'

const tx = (ar, en) => ({ ar, en })
const LRE = '‪'
const PDF = '‬'

/* ------------------------------------------------------------------ rules: fields */

export const POINT_FIELDS = ['earnRate', 'pointValueHalalas', 'validityMonths']
export const COMMISSION_FIELDS = ['centre', 'pharmacy', 'firstBooking', 'addOn', 'referralMonths']
export const GROUP_FIELDS = { points: POINT_FIELDS, commissions: COMMISSION_FIELDS }
/** Field kinds: rate (fraction, shown as %), halalas (whole halalas, «5 هللات»: B 1017:2544 patched 2026-12-21), months. */
export const FIELD_KIND = {
  'points.earnRate': 'rate',
  'points.pointValueHalalas': 'halalas',
  'points.validityMonths': 'months',
  'commissions.centre': 'rate',
  'commissions.pharmacy': 'rate',
  'commissions.firstBooking': 'rate',
  'commissions.addOn': 'rate',
  'commissions.referralMonths': 'months',
  'commissions.supply': 'rate', // Wave 6: Supply › Commissions (not in COMMISSION_FIELDS, so Finance's edit never shows it)
}
/** Allowed ranges. Rates: above 0, up to max, at most 2 decimals of a percent (basis points). */
export const RULE_LIMITS = {
  'points.earnRate': { max: 0.1 },
  'points.pointValueHalalas': { min: 1, max: 100 },
  'points.validityMonths': { options: Array.from({ length: POINTS_VALIDITY.max - POINTS_VALIDITY.min + 1 }, (_, i) => POINTS_VALIDITY.min + i) },
  'commissions.centre': { max: 0.5 },
  'commissions.pharmacy': { max: 0.5 },
  'commissions.firstBooking': { max: 0.5 },
  'commissions.addOn': { max: 0.5 },
  'commissions.referralMonths': { options: [3, 6, 9, 12] },
  'commissions.supply': { min: 0.02, max: 0.08 }, // «بين 2% و 8%» (B 1032:6193)
}

/** Rule labels: `label` starts a line (history, AR confirm), `inline` sits mid-sentence (EN confirm). */
export const RULE_TEXT = {
  'points.earnRate': { label: tx('كسب النقاط', 'Points earning'), inline: tx('كسب النقاط', 'points earning') },
  'points.pointValueHalalas': { label: tx('قيمة النقطة', 'Point value'), inline: tx('قيمة النقطة', 'point value') },
  'points.validityMonths': { label: tx('صلاحية النقاط', 'Points validity'), inline: tx('صلاحية النقاط', 'points validity') },
  'commissions.centre': { label: tx('عمولة المراكز والمستشفيات', 'Centres and hospitals commission'), inline: tx('عمولة المراكز والمستشفيات', 'centres and hospitals commission') },
  'commissions.pharmacy': { label: tx('عمولة الصيدليات', 'Pharmacy commission'), inline: tx('عمولة الصيدليات', 'pharmacy commission') },
  'commissions.firstBooking': { label: tx('عمولة أول حجز عند المزود', 'First booking commission'), inline: tx('عمولة أول حجز عند المزود', 'first booking commission') },
  'commissions.addOn': { label: tx('عمولة الخدمات الإضافية', 'Add-on services commission'), inline: tx('عمولة الخدمات الإضافية', 'add-on services commission') },
  'commissions.referralMonths': { label: tx('نافذة الإحالة', 'Referral window'), inline: tx('نافذة الإحالة', 'referral window') },
  'commissions.supply': { label: tx('عمولة نبضي للتوريد', 'Nabdi Supply commission'), inline: tx('عمولة نبضي للتوريد', 'Nabdi Supply commission') },
}

/** Change reasons (brief §6b reason Select; not drawn — new copy). */
export const CHANGE_REASONS = ['market', 'providerAgreement', 'growth', 'costs', 'correction', 'other']
export const CHANGE_REASON_TEXT = {
  market: tx('نواكب السوق', 'Keep up with the market'),
  providerAgreement: tx('اتفقنا عليه مع المزودين', 'Agreed with providers'),
  growth: tx('نشجّع الحجز عن طريق نبضي', 'Encourage booking through Nabdi'),
  costs: tx('تكاليف التشغيل تغيّرت', 'Operating costs changed'),
  correction: tx('نصحّح قيمة غلط', 'Fix a wrong value'),
  other: tx('سبب ثاني', 'Another reason'),
}

/** «الدفعات الجديدة بس» — every rule change applies to new payments only. */
export const APPLIES_TO = tx('الدفعات الجديدة بس', 'New payments only')
/** Earliest «يطبّق من»: today + 7 days (providers are told a week before). */
export const MIN_NOTICE_DAYS = 7
export const minAppliesFrom = (today = DEMO_TODAY) => addDays(today, MIN_NOTICE_DAYS)
/** The drawn date (B 1022:6987 / 7182): Sun 18 Rajab 1448 = 27 Dec 2026. */
export const DRAWN_APPLIES_FROM = fromHijri(1448, 7, 18)

/* ------------------------------------------------------------------ rules: read */

const clone = (v) => JSON.parse(JSON.stringify(v ?? {}))
export const rulesOf = (state) => state.data.rules ?? { points: {}, commissions: {}, scheduled: [], history: [] }

/** Rules in force on `iso` (default today): base values + scheduled changes dated on or before it. → { points, commissions } */
export function rulesAt(state, iso = DEMO_TODAY) {
  const r = rulesOf(state)
  const out = { points: clone(r.points), commissions: clone(r.commissions) }
  const due = [...(r.scheduled ?? [])].filter((s) => s.appliesFrom <= iso).sort((a, b) => a.appliesFrom.localeCompare(b.appliesFrom))
  for (const s of due) for (const c of s.changes ?? []) setRule(out, c.rule, c.after)
  return out
}
const getRule = (rules, rule) => {
  const [g, f] = rule.split('.')
  return rules[g]?.[f]
}
const setRule = (rules, rule, v) => {
  const [g, f] = rule.split('.')
  rules[g] ??= {}
  rules[g][f] = v
}

/** Scheduled changes that aren't in force yet (appliesFrom after `iso`), earliest first. */
export const pendingChanges = (state, iso = DEMO_TODAY) =>
  [...(rulesOf(state).scheduled ?? [])].filter((s) => s.appliesFrom > iso).sort((a, b) => a.appliesFrom.localeCompare(b.appliesFrom))

/** The next scheduled value of one rule → { after, appliesFrom } | null («من 18 رجب: ‪6%‬» under the card row). */
export function upcomingValue(state, rule, iso = DEMO_TODAY) {
  for (const s of pendingChanges(state, iso)) {
    const c = (s.changes ?? []).find((x) => x.rule === rule)
    if (c) return { after: c.after, appliesFrom: s.appliesFrom }
  }
  return null
}

/** Change log: history newest first, with every row not in force yet on top (scheduled, earliest first). */
export function changeLog(state, iso = DEMO_TODAY) {
  const rows = [...(rulesOf(state).history ?? [])]
  const later = rows.filter((h) => h.appliesFrom > iso).sort((a, b) => a.appliesFrom.localeCompare(b.appliesFrom) || String(b.at).localeCompare(String(a.at)))
  const done = rows.filter((h) => h.appliesFrom <= iso).sort((a, b) => String(b.at).localeCompare(String(a.at)))
  return [...later.map((h) => ({ ...h, scheduled: true })), ...done.map((h) => ({ ...h, scheduled: false }))]
}

/** Points liability now → { points, halalas } (386,240 points × 5 halalas = 19,312.00 SAR). */
export function pointsLiability(state) {
  const p = rulesAt(state).points
  const points = p.liabilityPoints ?? 0
  return { points, halalas: points * (p.pointValueHalalas ?? 0), holders: p.holders ?? 0 }
}

/** This week's completed payments (halalas): the week the Weekly tab shows (weeklySettlement), frozen once posted. */
export const weekPayments = (state) => weekTotals(state, weeklySettlement(state))?.payments ?? 0

/** Commission this week before VAT (halalas), same week as the Weekly tab (151,860 with the seed). */
export const weekCommission = (state) => weekTotals(state, weeklySettlement(state))?.commission ?? 0

/**
 * Edit points impact: Δ earn rate × this week's payments, rounded to the nearest 100 SAR (halalas, signed).
 * 2% → 2.5% on 1,642,380 = 8,211.90 → 8,200.00.
 */
export function pointsImpact(state, { from, to }) {
  const delta = Number(to) - Number(from)
  if (!Number.isFinite(delta) || delta === 0) return 0
  const h = percentOf(weekPayments(state), Math.abs(delta))
  return Math.sign(delta) * Math.round(h / 10000) * 10000
}

/* ------------------------------------------------------------------ rules: text */

const pctNumber = (rate) => String(Math.round(Number(rate) * 10000) / 100)
/** «‪2.5%‬» (AR, LTR-embedded) / "2.5%". */
export const ratePercent = (rate, locale = 'ar') => (locale === 'ar' ? `${LRE}${pctNumber(rate)}%${PDF}` : `${pctNumber(rate)}%`)
/** Arabic months word: 3–10 «شهور», otherwise «شهر» (drawn «6 شهور», «12 شهر»). */
export const arMonths = (n) => (n >= 3 && n <= 10 ? 'شهور' : 'شهر')
/** Arabic halalas word, same rule as months: 3–10 «هللات», otherwise «هللة» (drawn «5 هللات»). */
export const arHalalas = (n) => (n >= 3 && n <= 10 ? 'هللات' : 'هللة')
/** «5 هللات» / "5 halalas" (Finance › Points & commissions, Edit points; B 1017:2544 / 1022:6987 patched 2026-12-21); 2 = the dual «هللتين». */
export const halalasText = (n, locale = 'ar') => (locale === 'ar' ? (n === 2 ? 'هللتين' : `${n} ${arHalalas(n)}`) : `${n} ${n === 1 ? 'halala' : 'halalas'}`)

/** A rule value → { ar, en } in full («‪5%‬», «12 شهر», «5 هللات»). */
export function valueText(rule, v) {
  const kind = FIELD_KIND[rule]
  if (kind === 'rate') return tx(ratePercent(v, 'ar'), ratePercent(v, 'en'))
  if (kind === 'halalas') return tx(halalasText(v, 'ar'), halalasText(v, 'en'))
  return tx(`${v} ${arMonths(v)}`, `${v} ${v === 1 ? 'month' : 'months'}`)
}
/** The "from" side of a change: months and halalas drop the unit («من 6 إلى 12 شهر», «من 1 إلى 5 هللات» / "1 → 5 halalas"). */
function fromText(rule, v) {
  const kind = FIELD_KIND[rule]
  if (kind === 'months' || kind === 'halalas') return tx(String(v), String(v))
  return valueText(rule, v)
}

/** History / audit line: «عمولة الصيدليات من ‪4%‬ إلى ‪5%‬» / "Pharmacy commission 4% → 5%". */
export function changeLine({ rule, before, after }) {
  const t = RULE_TEXT[rule]
  const a = fromText(rule, before)
  const b = valueText(rule, after)
  return tx(`${t.label.ar} من ${a.ar} إلى ${b.ar}`, `${t.label.en} ${a.en} → ${b.en}`)
}

/** Confirm title: «تغيّر كسب النقاط من ‪2%‬ إلى ‪3%‬؟» / "Change points earning from 2% to 3%?" — every changed field. */
export function confirmTitle(changes = []) {
  const ar = changes.map((c) => `${RULE_TEXT[c.rule].label.ar} من ${fromText(c.rule, c.before).ar} إلى ${valueText(c.rule, c.after).ar}`)
  const en = changes.map((c) => `${RULE_TEXT[c.rule].inline.en} from ${fromText(c.rule, c.before).en} to ${valueText(c.rule, c.after).en}`)
  const joinEn = en.length > 1 ? `${en.slice(0, -1).join(', ')} and ${en.at(-1)}` : (en[0] ?? '')
  return tx(`تغيّر ${ar.join(' و')}؟`, `Change ${joinEn}?`)
}

/* ------------------------------------------------------------------ rules: validate + change */

const isNum = (v) => v !== '' && v != null && Number.isFinite(Number(v))

/** One field's problem → null | 'range'. */
export function fieldError(rule, v) {
  const kind = FIELD_KIND[rule]
  const lim = RULE_LIMITS[rule] ?? {}
  if (!isNum(v)) return 'range'
  const n = Number(v)
  if (kind === 'rate') {
    const bp = n * 10000
    if (!(n > 0 && n <= lim.max && (lim.min == null || n >= lim.min)) || Math.abs(bp - Math.round(bp)) > 1e-6) return 'range'
    return null
  }
  if (kind === 'halalas') return Number.isInteger(n) && n >= lim.min && n <= lim.max ? null : 'range'
  return lim.options?.includes(n) ? null : 'range'
}

/** What would change → [{ rule, before, after }] against the values in force on `appliesFrom` (or today). */
export function changesOf(state, group, values = {}, appliesFrom) {
  const at = appliesFrom && appliesFrom > DEMO_TODAY ? appliesFrom : DEMO_TODAY
  const now = rulesAt(state, at)
  return (GROUP_FIELDS[group] ?? [])
    .map((f) => `${group}.${f}`)
    .filter((rule) => values[rule.split('.')[1]] !== undefined && isNum(values[rule.split('.')[1]]))
    .map((rule) => ({ rule, before: getRule(now, rule), after: Number(values[rule.split('.')[1]]) }))
    .filter((c) => c.before !== c.after)
}

/**
 * Validation of a rule edit → { [field]: 'range', appliesFrom: 'required' | 'min', reason: true, unchanged: true }
 * (empty = valid). values: { field: number } in domain units (rates as fractions, money in halalas, months).
 */
export function rulesErrors(state, { group, values = {}, appliesFrom, reason } = {}) {
  const errors = {}
  for (const f of GROUP_FIELDS[group] ?? []) {
    if (values[f] === undefined) continue
    if (fieldError(`${group}.${f}`, values[f])) errors[f] = 'range'
  }
  if (!appliesFrom) errors.appliesFrom = 'required'
  else if (appliesFrom < minAppliesFrom()) errors.appliesFrom = 'min'
  if (!CHANGE_REASON_TEXT[reason]) errors.reason = true
  if (!Object.keys(errors).some((k) => (GROUP_FIELDS[group] ?? []).includes(k)) && !changesOf(state, group, values, appliesFrom).length) errors.unchanged = true
  return errors
}

const GROUP_NAME = { points: tx('نقاط الولاء', 'Loyalty points'), commissions: tx('العمولات', 'Commissions') }

/**
 * Edit points / commissions → Confirm (10.7 → 10.8 / 10.9 → 10.10 → toast 11.7 / 11.8). group: 'points' | 'commissions';
 * values: { field: number } (domain units; omitted fields keep their value); appliesFrom ISO ≥ today + 7; reason a
 * CHANGE_REASONS key; note optional. Adds one `scheduled` record, one `history` row per changed field (newest first),
 * one audit entry. Returns { id, historyIds, auditId, changes } or null (no right / invalid / nothing changed).
 */
export function applyRulesChange(draft, { group, values = {}, appliesFrom, reason, note = '' }) {
  const who = currentUser(draft)
  if (!who || !can(who.role, 'rules.edit')) return null
  if (!GROUP_FIELDS[group]) return null
  if (Object.keys(rulesErrors(draft, { group, values, appliesFrom, reason })).length) return null
  const changes = changesOf(draft, group, values, appliesFrom)
  draft.data.rules ??= { points: {}, commissions: {}, scheduled: [], history: [] }
  const r = draft.data.rules
  r.scheduled ??= []
  r.history ??= []
  const ids = []
  const pool = [...r.history, ...r.scheduled]
  for (let i = 0; i < changes.length; i++) {
    const id = nextId('RC', pool)
    ids.push(id)
    pool.push({ id })
  }
  const reasonText = CHANGE_REASON_TEXT[reason]
  const noteText = String(note ?? '').trim()
  const lines = changes.map(changeLine)
  const join = (l, sep) => lines.map((x) => x[l]).join(sep)
  const verb = who.name ? tx(`اعتمده ${who.name.ar}`, `Confirmed by ${who.name.en}`) : tx('اعتمدناه', 'Confirmed')
  const audit = addAudit(draft, {
    area: 'commissions',
    section: 'finance',
    kind: 'rule',
    action: group === 'points' ? 'points.rules' : 'commission.rules',
    change: tx(join('ar', '، '), join('en', ', ')),
    target: { type: 'rules', id: group, name: GROUP_NAME[group] },
    before: tx(changes.map((c) => `${RULE_TEXT[c.rule].label.ar}: ${valueText(c.rule, c.before).ar}`).join('، '), changes.map((c) => `${RULE_TEXT[c.rule].label.en}: ${valueText(c.rule, c.before).en}`).join(', ')),
    after: tx(changes.map((c) => `${RULE_TEXT[c.rule].label.ar}: ${valueText(c.rule, c.after).ar}`).join('، '), changes.map((c) => `${RULE_TEXT[c.rule].label.en}: ${valueText(c.rule, c.after).en}`).join(', ')),
    changes: changes.map((c) => ({ ...c })),
    appliesFrom,
    appliesTo: APPLIES_TO,
    reason: reasonText,
    reasonKey: reason,
    ...(noteText ? { note: tx(noteText, noteText) } : {}),
    href: '/finance?tab=rules',
    timeline: [
      { text: verb, at: DEMO_NOW },
      { text: tx(`يطبّق من ${formatHijri(appliesFrom, 'ar')}`, `Applies from ${formatHijri(appliesFrom, 'en').replace(/ʻ/g, '')}`), at: appliesFrom },
    ],
  })
  r.scheduled.push({
    id: ids[0],
    group,
    changes: changes.map((c) => ({ ...c })),
    appliesFrom,
    appliesTo: APPLIES_TO,
    reason,
    reasonText,
    note: noteText || null,
    by: who.id,
    at: DEMO_NOW,
    auditId: audit.id,
    historyIds: ids,
  })
  // Newest first: the change log reads top to bottom in field order.
  r.history.unshift(...changes.map((c, i) => ({ id: ids[i], rule: c.rule, before: c.before, after: c.after, appliesFrom, by: who.id, at: DEMO_NOW, auditId: audit.id, scheduledId: ids[0] })))
  logEvent(draft, { type: 'rulesChange', group, changes, appliesFrom, auditId: audit.id })
  // Commission changes: providers are told a week before (mocked).
  if (group === 'commissions') logEvent(draft, { type: 'providersNotice', topic: 'commissionChange', appliesFrom, channels: ['portal', 'email'] })
  return { id: ids[0], historyIds: ids, auditId: audit.id, changes }
}

/** Store form of applyRulesChange. */
export function changeRules(args) {
  let out = null
  write((d) => {
    out = applyRulesChange(d, args)
  })
  return out
}

/* ------------------------------------------------------------------ off-Nabdi reports */

export const REPORT_DECISIONS = ['charge', 'contactPatient', 'dismiss']
/** Final decisions close the report; «نتواصل مع المريض» keeps it open for a later decision. */
export const FINAL_DECISIONS = ['charge', 'dismiss']

export const reportById = (state, id) => offNabdiReports(state).find((f) => f.id === id) ?? null
export const reportDecision = (f) => f?.offNabdi?.decision ?? null
export const isDecided = (f) => FINAL_DECISIONS.includes(reportDecision(f)?.decision)

/** Reports still to decide in the last 7 days (stat «3 جديدة هالأسبوع»). */
export function newReports(state, today = DEMO_TODAY) {
  const since = addDays(today, -7)
  return offNabdiReports(state).filter((f) => !reportDecision(f) && String(f.sentAt).slice(0, 10) > since)
}

/** Can the provider be charged? Needs a known provider and a known session commission. */
export const isChargeable = (f) => Boolean(f?.providerId && f?.offNabdi?.commission > 0)

/** Session commission + 15% VAT (halalas): 3,200 + 480 = 3,680. */
export function chargeOf(f) {
  const amount = f?.offNabdi?.commission ?? 0
  const tax = vat(amount)
  return { amount, vat: tax, total: amount + tax }
}

const bumpSettlementId = (id) => {
  const m = String(id ?? '').match(/^ST-(\d+)-(\d+)$/)
  if (!m) return null
  return `ST-${m[1]}-${String(Number(m[2]) + 1).padStart(m[2].length, '0')}`
}

/**
 * The provider's next settlement for a report: the open week when it starts after the report (ST-1448-29 once the
 * ST-1448-28 run is posted), else the week after the open one (ST-1448-28 open → ST-1448-29, created by the run).
 */
export function nextSettlementId(state, f) {
  const open = openSettlementOf(state)
  const day = String(f?.sentAt ?? DEMO_TODAY).slice(0, 10)
  if (open && String(open.weekStart) > day) return open.id
  return bumpSettlementId(open?.id ?? settlementsByWeek(state)[0]?.id)
}

/** The provider's names: short «مركز توازن» / "Tawazun" (titles) and core «توازن» / "Tawazun" (toast 11.9). */
const AR_TAIL = [' للعلاج الطبيعي', ' التخصصي', ' الطبية', ' الطبي', ' العام']
const EN_TAIL = [' Physiotherapy Centre', ' Specialist Hospital', ' Medical Labs', ' Medical Clinics', ' Pharmacies']
const AR_HEAD = ['مركز ', 'مستشفى ', 'مستشفيات ', 'صيدلية ', 'صيدليات ', 'مختبرات ', 'عيادات ', 'مجمع عيادات ']
const strip = (s, tails) => tails.reduce((out, t) => (out.endsWith(t) ? out.slice(0, -t.length) : out), String(s ?? ''))
export function providerNames(name) {
  if (!name) return null
  const shortAr = strip(name.ar, AR_TAIL)
  const shortEn = strip(name.en, EN_TAIL)
  const head = AR_HEAD.find((h) => shortAr.startsWith(h))
  const coreAr = head ? shortAr.slice(head.length) : shortAr
  const coreEn = shortEn.replace(/\s+(Hospital|Centre|Center|Pharmacy|Labs|Clinics)$/, '')
  return { full: name, short: tx(shortAr, shortEn), core: tx(coreAr, coreEn) }
}

/** Decision validation → { decision: true, charge: true } (empty = valid). */
export function decisionErrors(state, { reportId, decision } = {}) {
  const f = reportById(state, reportId)
  const errors = {}
  if (!f) errors.report = true
  if (!REPORT_DECISIONS.includes(decision)) errors.decision = true
  else if (decision === 'charge' && !isChargeable(f)) errors.charge = true
  if (f && isDecided(f)) errors.decided = true
  return errors
}

/**
 * Settlement charge record (data.settlementCharges, read by the run when it builds the next week):
 * { id 'SC-0001', kind 'offNabdiCommission', status 'pending' (→ the run marks it 'applied' with appliedIn when it
 *   freezes that week), providerId, providerName {ar,en}, settlementId (the week it comes off, e.g. 'ST-1448-29'),
 *   raisedIn (the open week when it was raised, e.g. 'ST-1448-28'), source { type 'followUp', id, userId },
 *   amount (commission, halalas), vat (15%, halalas), total (amount + vat), reason {ar,en}, createdAt, createdBy, auditId }
 */
export const SETTLEMENT_CHARGE = 'offNabdiCommission'

/**
 * Save a report decision (10.11 → toast 11.9). decision: charge | contactPatient | dismiss; note optional.
 * charge → a pending settlement charge (commission + VAT) on the provider's next settlement + audit entry (area
 * settlements). Returns { decision, chargeId, auditId, settlementId, charge } or null (no right / invalid / decided).
 */
export function applyReportDecision(draft, { reportId, decision, note = '' }) {
  const who = currentUser(draft)
  if (!who || !can(who.role, 'offNabdi.decide')) return null
  if (Object.keys(decisionErrors(draft, { reportId, decision })).length) return null
  const f = (draft.data.followUps ?? []).find((x) => x.id === reportId)
  const text = String(note ?? '').trim()
  const rec = { decision, note: text || null, decidedBy: who.id, at: DEMO_NOW }
  let out = { decision, chargeId: null, auditId: null, settlementId: null, charge: null }
  if (decision === 'charge') {
    draft.data.settlementCharges ??= []
    const money = chargeOf(f)
    const settlementId = nextSettlementId(draft, f)
    const id = nextId('SC', draft.data.settlementCharges, { width: 4 })
    const names = providerNames(f.providerName)
    const sarA = `${formatAmount(money.total, { decimals: 'auto' })} ر.س`
    const sarE = `SAR ${formatAmount(money.total, { decimals: 'auto' })}`
    const audit = addAudit(draft, {
      area: 'settlements',
      section: 'finance',
      kind: 'charge',
      action: 'offNabdi.charge',
      change: tx(`نطالب ${names.short.ar} بعمولة جلسة برّا نبضي (${sarA})`, `Charged ${names.short.en} an off-Nabdi session commission (${sarE})`),
      target: { type: 'provider', id: f.providerId, name: f.providerName },
      before: tx('بلاغ جديد', 'New report'),
      after: tx(`نطالب المزود · ${sarA}`, `Provider charged · ${sarE}`),
      amount: money.total,
      appliesTo: tx(`تسوية ${settlementId}`, `Settlement ${settlementId}`),
      // No patient name in the audit log (it is exported; brief §7 rule 10): the follow-up id only.
      reason: tx(`بلاغ برّا نبضي ${f.id}`, `Off-Nabdi report ${f.id}`),
      ...(text ? { note: tx(text, text) } : {}),
      href: '/finance?tab=rules',
      timeline: [
        { text: tx(`قرّره ${who.name?.ar ?? ''}`.trim(), `Decided by ${who.name?.en ?? ''}`.trim()), at: DEMO_NOW },
        { text: tx(`ينخصم من تسوية ${settlementId}`, `Comes off settlement ${settlementId}`), at: DEMO_NOW },
      ],
    })
    const charge = {
      id,
      kind: SETTLEMENT_CHARGE,
      status: 'pending',
      providerId: f.providerId,
      providerName: f.providerName,
      settlementId,
      raisedIn: openSettlementOf(draft)?.id ?? null,
      source: { type: 'followUp', id: f.id, userId: f.userId },
      amount: money.amount,
      vat: money.vat,
      total: money.total,
      reason: tx('عمولة جلسة برّا نبضي', 'Off-Nabdi session commission'),
      createdAt: DEMO_NOW,
      createdBy: who.id,
      auditId: audit.id,
    }
    draft.data.settlementCharges.push(charge)
    // The target week may already exist (ST-1448-29 after posting): give the provider a line there now.
    ensureChargeLines(draft, (draft.data.settlements ?? []).find((s) => s.id === settlementId))
    Object.assign(rec, { chargeId: id, settlementId, amount: money.amount, vat: money.vat, total: money.total, auditId: audit.id })
    out = { decision, chargeId: id, auditId: audit.id, settlementId, charge }
  }
  f.offNabdi = { ...f.offNabdi, decision: rec }
  f.finance = 'reviewed'
  logEvent(draft, { type: 'offNabdiDecision', followUpId: f.id, decision, chargeId: out.chargeId, auditId: out.auditId })
  if (decision === 'contactPatient') logEvent(draft, { type: 'offNabdiContact', followUpId: f.id, userId: f.userId, channels: ['sms', 'whatsapp'] })
  return out
}

/** Store form of applyReportDecision. */
export function decideReport(args) {
  let out = null
  write((d) => {
    out = applyReportDecision(d, args)
  })
  return out
}
