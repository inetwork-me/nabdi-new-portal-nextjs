// Notifications › Campaigns read model (Wave 7; WAVE7_MAP §4.3, §7, §12.3, §14.6–14.7, §15, §17.5–17.6). Pure reads over
// the store document. The Campaigns builder adds apply…(draft, args) + store forms through the single write() here:
// schedule (→ CP-0091, audit area growth / action campaign.schedule), cancel (status cancelled + audit), draft save /
// resume (CP-0090). Campaigns never send by the demo clock (11 Rajab is ahead of the demo Thursday).
//
// Reach  a small seeded table keyed by (city, segment, childrenAge, lastActive). The drawn combo (Riyadh · families ·
//        6 months–12 years · last 6 months) returns 31,480 = 27,940 WhatsApp + 3,540 SMS-only, 2,215 skipped exactly;
//        the CP-0090 draft's combo returns its own seeded split. Any other combo scales the drawn row by fixed integer
//        factors (city · segment · children age · activity, percent) — deterministic, integer maths, capped at the
//        platform's users. Unticking «استبعد اللي وصلتهم حملة آخر 7 أيام» adds the skipped users back.
// Cost   rules.js campaignCost, per message (lead decision §17.6): 27,940 × 5 h + 3,540 × 8 h = 168,020 h = 1,680.20.
import { AGGREGATES } from '@/data/seed'
import { campaignCost, MESSAGE_RATES } from '@/components/portal/compositions/growth/rules'
import { write, logEvent } from '@/lib/store/store'
import { DEMO_NOW } from '@/lib/clock'
import { DEMO_TODAY, addDays, formatHijri, toHijri } from '@/lib/dates'
import { formatTime } from '@/lib/format'
import { addAudit, nextId } from './audit'
import { currentRole, currentUser } from './session'
import { can } from './roles'

export { campaignCost, MESSAGE_RATES }

export const CAMPAIGN_STATUSES = ['draft', 'scheduled', 'sent', 'cancelled']

/* ------------------------------------------------------------------ audience options (keys; copy in messages) */

/** Factors in percent of the drawn row (Riyadh = 100 …). Keys are the wizard's Select values. */
export const CITY_FACTORS = { riyadh: 100, jeddah: 55, dammam: 29, makkah: 22, madinah: 18, khobar: 9, taif: 7, abha: 6, hail: 4, other: 24, all: 160 }
export const SEGMENT_FACTORS = { families: 100, all: 140, bookedDental: 45, labTests: 38, over60: 22, chronic: 30 }
/** Children age applies to the families segment only (other segments ignore it). */
export const CHILDREN_AGE_FACTORS = { '6m-12y': 100, '0-5y': 55, '6-12y': 60, any: 100 }
export const LAST_ACTIVE_FACTORS = { '1m': 40, '3m': 70, '6m': 100, '12m': 125 }

export const CAMPAIGN_PACES = ['hour', 'twoHours']
/** Send times offered (9:00 am … 9:00 pm Riyadh, every hour). */
export const CAMPAIGN_TIMES = Array.from({ length: 13 }, (_, i) => `${String(9 + i).padStart(2, '0')}:00`)

/* ------------------------------------------------------------------ reach */

const key = ({ city, segment, childrenAge, lastActive }) => [city, segment, segment === 'families' ? childrenAge : 'any', lastActive].join('|')

/** Seeded reach rows: matched before skipping = whatsapp + sms + skipped. */
export const REACH_TABLE = {
  'riyadh|families|6m-12y|6m': { whatsapp: 27940, sms: 3540, skipped: 2215 }, // drawn (C 1009:2529)
  'jeddah|labTests|any|6m': { whatsapp: 9300, sms: 3100, skipped: 640 }, // CP-0090 draft
}
const BASE = REACH_TABLE['riyadh|families|6m-12y|6m']

/** Integer a × b / c, half up. */
const mulDiv = (a, b, c) => (c ? Math.floor((a * b * 2 + c) / (2 * c)) : 0)

/**
 * Audience size for the wizard's criteria → { matched, total, whatsapp, sms, skipped }. total = whatsapp + sms = who
 * gets it; skipped = users who got a campaign in the last 7 days (0 when skipRecent is off).
 * Drawn combo → { matched 33,695, total 31,480, whatsapp 27,940, sms 3,540, skipped 2,215 }.
 */
export function campaignReach({ city = 'riyadh', segment = 'families', childrenAge = '6m-12y', lastActive = '6m', skipRecent = true } = {}) {
  const exact = REACH_TABLE[key({ city, segment, childrenAge, lastActive })]
  const row = exact ?? BASE
  const rowMatched = row.whatsapp + row.sms + row.skipped
  let matched = rowMatched
  if (!exact) {
    const f = [CITY_FACTORS[city] ?? 0, SEGMENT_FACTORS[segment] ?? 0, segment === 'families' ? (CHILDREN_AGE_FACTORS[childrenAge] ?? 0) : 100, LAST_ACTIVE_FACTORS[lastActive] ?? 0]
    matched = mulDiv(rowMatched, f[0] * f[1] * f[2] * f[3], 100 * 100 * 100 * 100)
    const cap = AGGREGATES.users?.counts?.all
    if (cap) matched = Math.min(matched, cap)
  }
  const skipped = skipRecent ? mulDiv(matched, row.skipped, rowMatched) : 0
  const total = matched - skipped
  const whatsapp = mulDiv(total, row.whatsapp, row.whatsapp + row.sms)
  return { matched, total, whatsapp, sms: total - whatsapp, skipped }
}

/** Expected cost (halalas, per message) of a reach split: CP-0088 → 168,020 (1,680.20 ر.س). */
export const campaignExpectedCost = (reach) => campaignCost(reach ?? {})

/** A stored campaign's audience total (whatsapp + sms). */
export const campaignTotal = (c) => (c?.reach ? (c.reach.whatsapp ?? 0) + (c.reach.sms ?? 0) : 0)

/* ------------------------------------------------------------------ list + stats */

const list = (state) => state?.data?.campaigns ?? []

/** Campaigns tab rows: drafts first (newest), then by send time, newest first (Figma: CP-0088 · 0086 · 0084). */
export function campaignRows(state) {
  const rows = list(state)
  const drafts = rows.filter((c) => c.status === 'draft').sort((a, b) => String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')))
  const rest = rows.filter((c) => c.status !== 'draft').sort((a, b) => String(b.sendAt ?? '').localeCompare(String(a.sendAt ?? '')))
  return [...drafts, ...rest]
}

/** «وحدة مجدولة» = scheduled campaigns now (seed 1; after Cancel 0 → «ما فيه وحدة مجدولة»). */
export const scheduledCount = (state) => list(state).filter((c) => c.status === 'scheduled').length

const SEED_THIS_MONTH = (AGGREGATES.notifications?.campaigns ?? []).find((s) => s.key === 'thisMonth')?.value ?? 0

/**
 * Stat row → { thisMonth, scheduled, reached, openRate }. thisMonth = the aggregate (6) + campaigns the demo created
 * (`demo: true`, set by the schedule action) with a send time in Rajab 1448; reached / open rate stay aggregate.
 */
export function campaignStats(state) {
  const agg = (k) => (AGGREGATES.notifications?.campaigns ?? []).find((s) => s.key === k)?.value ?? null
  const now = toHijri(DEMO_TODAY)
  const inMonth = (at) => {
    if (!at) return false
    const h = toHijri(String(at).slice(0, 10))
    return h.month === now.month && h.year === now.year
  }
  const added = list(state).filter((c) => c.demo && c.status !== 'draft' && c.status !== 'cancelled' && inMonth(c.sendAt)).length
  return { thisMonth: SEED_THIS_MONTH + added, scheduled: scheduledCount(state), reached: agg('reached'), openRate: agg('openRate') }
}

/** Can this campaign still be cancelled (scheduled, send time ahead)? */
export const canCancelCampaign = (c) => c?.status === 'scheduled'

/** Next campaign id (seed → CP-0091; CP-0090 is the draft). */
export const nextCampaignId = (state) => nextId('CP', list(state))

/* ================================================================== Campaigns builder (Wave 7, builder C) */
// The wizard form, its validation, the preview and the store actions. Every action: a pure apply…(draft, args) with
// the role guard in the domain (roles.js campaign.send / campaign.schedule / campaign.cancel) → addAudit / logEvent,
// and its store form through write() (run() at the bottom). Audit only for schedule and cancel (brief §6b: sending to
// thousands of users is sensitive); draft save / delete write a log event only.

/** Stored audience text (records keep display values in both languages). Short segment names as the list draws them. */
export const SEGMENT_TEXT = {
  families: { ar: 'عوائل عندهم أطفال', en: 'Parents' },
  all: { ar: 'كل المستخدمين', en: 'All users' },
  bookedDental: { ar: 'حجزوا أسنان آخر سنة', en: 'Booked dental in the last year' },
  labTests: { ar: 'سوّوا تحاليل آخر 6 شهور', en: 'Had lab tests in the last 6 months' },
  over60: { ar: 'فوق 60 سنة', en: 'Over 60' },
  chronic: { ar: 'عندهم أمراض مزمنة', en: 'Have a chronic condition' },
}
export const CITY_TEXT = {
  riyadh: { ar: 'الرياض', en: 'Riyadh' },
  jeddah: { ar: 'جدة', en: 'Jeddah' },
  dammam: { ar: 'الدمام', en: 'Dammam' },
  makkah: { ar: 'مكة المكرمة', en: 'Makkah' },
  madinah: { ar: 'المدينة المنورة', en: 'Madinah' },
  khobar: { ar: 'الخبر', en: 'Al Khobar' },
  taif: { ar: 'الطائف', en: 'Taif' },
  abha: { ar: 'أبها', en: 'Abha' },
  hail: { ar: 'حائل', en: 'Hail' },
  other: { ar: 'مدن ثانية', en: 'Other cities' },
  all: { ar: 'كل المدن', en: 'All cities' },
}

/** «عوائل عندهم أطفال · الرياض» / "Parents · Riyadh"; all cities → the segment alone (as CP-0086). */
export function audienceText({ segment, city } = {}) {
  const s = SEGMENT_TEXT[segment] ?? SEGMENT_TEXT.all
  if (!city || city === 'all') return { ...s }
  const c = CITY_TEXT[city] ?? CITY_TEXT.other
  return { ar: `${s.ar} · ${c.ar}`, en: `${s.en} · ${c.en}` }
}

/** Where the message leads (step 2 «الوجهة»). The drawn one is the flu vaccine service; the rest are fictional. */
export const LEADS_TO = [
  { type: 'service', ref: 'flu-vaccine', link: 'nabdi.sa/f/flu', label: { ar: 'خدمة تطعيم الإنفلونزا', en: 'Flu vaccine service' } },
  { type: 'offer', ref: 'najd-cleaning', link: 'nabdi.sa/f/dental', label: { ar: 'تنظيف الأسنان بخصم 25% · نجد سمايل', en: 'Dental cleaning 25% off · Najd Smile' } },
  { type: 'section', ref: 'home-visits', link: 'nabdi.sa/f/home', label: { ar: 'الزيارات المنزلية', en: 'Home visits' } },
  { type: 'section', ref: 'lab-tests', link: 'nabdi.sa/f/lab', label: { ar: 'التحاليل', en: 'Lab tests' } },
]
export const leadsToByRef = (ref) => LEADS_TO.find((l) => l.ref === ref) ?? null

/** Campaigns go by WhatsApp, SMS for users without it — never app-only, never one channel (brief §6g). */
export const CAMPAIGN_CHANNELS = ['whatsapp', 'sms']

/** Marketing templates only (§17.7: TP-040). */
export const marketingTemplates = (state) => (state?.data?.templates ?? []).filter((t) => t.kind === 'marketing')

export const campaignById = (state, id) => list(state).find((c) => c.id === id) ?? null

/**
 * A blank wizard (§17.5): the name is empty (Figma's value is its placeholder); the Selects start on the drawn values so
 * the reach shows at once; send day = the drawn Sun 11 Rajab (today + 3) at 10:00, in batches over an hour.
 */
export function blankCampaignForm(state) {
  return {
    name: '',
    segment: 'families',
    city: 'riyadh',
    childrenAge: '6m-12y',
    lastActive: '6m',
    consent: true,
    skipRecent: true,
    templateId: marketingTemplates(state)[0]?.id ?? null,
    leadsTo: LEADS_TO[0].ref,
    sendDay: addDays(DEMO_TODAY, 3),
    time: '10:00',
    pace: 'hour',
  }
}

/** A stored campaign → the wizard form (draft resume; a draft's missing parts fall back to the blank form). */
export function campaignForm(state, c) {
  const blank = blankCampaignForm(state)
  if (!c) return blank
  const day = c.sendAt ? String(c.sendAt).slice(0, 10) : null
  const time = c.sendAt ? String(c.sendAt).slice(11, 16) : null
  return {
    name: c.name?.ar ?? c.name?.en ?? '',
    segment: c.segment ?? blank.segment,
    city: c.city ?? blank.city,
    childrenAge: c.childrenAge ?? blank.childrenAge,
    lastActive: c.lastActive ?? blank.lastActive,
    consent: c.consent !== false,
    skipRecent: c.skipRecent !== false,
    templateId: c.templateId ?? blank.templateId,
    leadsTo: c.leadsTo?.ref ?? blank.leadsTo,
    sendDay: day ?? blank.sendDay,
    time: time ?? blank.time,
    pace: c.pace ?? blank.pace,
  }
}

/** Riyadh time ISO of the form's send day + time. */
export const sendAtOf = (form) => (form?.sendDay && form?.time ? `${form.sendDay}T${form.time}:00+03:00` : null)

/**
 * Errors per step → { name?, consent?, reach?, template?, leadsTo?, sendAt? } (keys: required | none | past).
 * Step 1 (audience): a name, consent ticked (consent-only audience, brief §6f), someone matching. Step 2: a marketing
 * template + where it leads. Step 3: a send time after now (the demo clock).
 */
export function campaignErrors(state, form = {}, step = 3) {
  const e = {}
  if (step >= 0) {
    if (!String(form.name ?? '').trim()) e.name = 'required'
    if (form.consent !== true) e.consent = 'required'
    if (campaignReach(form).total <= 0) e.reach = 'none'
  }
  if (step >= 1) {
    if (!marketingTemplates(state).some((t) => t.id === form.templateId)) e.template = 'required'
    if (!leadsToByRef(form.leadsTo)) e.leadsTo = 'required'
  }
  if (step >= 2) {
    const at = sendAtOf(form)
    if (!at || !CAMPAIGN_TIMES.includes(form.time) || !CAMPAIGN_PACES.includes(form.pace)) e.sendAt = 'required'
    else if (Date.parse(at) <= Date.parse(DEMO_NOW)) e.sendAt = 'past'
  }
  return e
}
/** The first step with an error (0–2), or -1. */
export function firstInvalidStep(state, form) {
  const steps = [['name', 'consent', 'reach'], ['template', 'leadsTo'], ['sendAt']]
  const e = campaignErrors(state, form, 2)
  return steps.findIndex((keys) => keys.some((k) => e[k]))
}

/** Sample data for the preview (C 1009:2976: «هلا نورة … nabdi.sa/f/flu»). */
export const PREVIEW_NAME = { ar: 'نورة', en: 'Noura' }

/** Preview text of a form / record in a language: the template (or the record's own text) filled with the samples. */
export function campaignPreviewText(state, src = {}, locale = 'ar') {
  const tpl = (state?.data?.templates ?? []).find((t) => t.id === src.templateId)
  const body = tpl ? tpl[locale] ?? tpl.ar : src.text ? (src.text[locale] ?? src.text.ar) : ''
  const ref = typeof src.leadsTo === 'string' ? src.leadsTo : src.leadsTo?.ref
  const link = leadsToByRef(ref)?.link ?? 'nabdi.sa'
  return String(body ?? '')
    .split('{اسم_المريض}').join(PREVIEW_NAME[locale] ?? PREVIEW_NAME.ar)
    .split('{patient_name}').join(PREVIEW_NAME[locale] ?? PREVIEW_NAME.ar)
    .split('{رابط_الحجز}').join(link)
    .split('{booking_link}').join(link)
}

/* ------------------------------------------------------------------ actions */

const mayC = (draft, action) => can(currentRole(draft), action)
const STATUS_TEXT = {
  draft: { ar: 'مسودة', en: 'Draft' },
  scheduled: { ar: 'مجدولة', en: 'Scheduled' },
  cancelled: { ar: 'انلغت', en: 'Cancelled' },
}
/** «الأحد 11 رجب 1448 · 10:00 ص» / "Sun 11 Rajab 1448 · 10:00 AM" (audit display values). */
function whenText(at) {
  const day = String(at).slice(0, 10)
  return {
    ar: `${formatHijri(day, 'ar', { weekday: true })} · ${formatTime(at, 'ar')}`,
    en: `${formatHijri(day, 'en', { weekday: true })} · ${formatTime(at, 'en')}`,
  }
}

/** The record fields the form writes (draft and scheduled alike). */
function fromForm(form) {
  const reach = campaignReach(form)
  const lead = leadsToByRef(form.leadsTo)
  const name = String(form.name ?? '').trim()
  return {
    name: { ar: name, en: name },
    channels: [...CAMPAIGN_CHANNELS],
    audience: audienceText(form),
    segment: form.segment,
    city: form.city,
    childrenAge: form.segment === 'families' ? form.childrenAge : null,
    lastActive: form.lastActive,
    consent: form.consent === true,
    skipRecent: form.skipRecent !== false,
    reach: { whatsapp: reach.whatsapp, sms: reach.sms, skipped: reach.skipped },
    templateId: form.templateId ?? null,
    leadsTo: lead ? { type: lead.type, ref: lead.ref, label: { ...lead.label } } : null,
    pace: form.pace ?? 'hour',
  }
}

/**
 * Schedule (dialog 9.6 → toast «انجدولت الحملة · <date>»). A new campaign gets the next id (CP-0091); a resumed draft
 * keeps its own id. Status scheduled, audit (area growth, action campaign.schedule). → { id, auditId, sendAt } or false.
 */
export function applyScheduleCampaign(draft, { form, draftId } = {}) {
  if (!mayC(draft, 'campaign.schedule') || !form) return false
  if (Object.keys(campaignErrors(draft, form, 2)).length) return false
  draft.data.campaigns ??= []
  const existing = draftId ? draft.data.campaigns.find((c) => c.id === draftId && c.status === 'draft') : null
  if (draftId && !existing) return false
  const u = currentUser(draft)
  const sendAt = sendAtOf(form)
  const c = existing ?? { id: nextCampaignId(draft), createdBy: u?.id ?? null, createdAt: DEMO_NOW }
  Object.assign(c, fromForm(form), { sendAt, status: 'scheduled', delivered: null, opened: null, scheduledAt: DEMO_NOW, demo: true })
  delete c.step
  const cost = campaignCost(c.reach)
  const total = campaignTotal(c)
  const audit = addAudit(draft, {
    area: 'growth',
    section: 'notifications', // Audit log section + type (WAVE9_MAP §14.9)
    kind: 'status',
    action: 'campaign.schedule',
    target: { type: 'campaign', id: c.id, name: { ...c.name } },
    change: { ar: `جدولة الحملة ${c.name.ar}`, en: `Scheduled campaign ${c.name.en}` },
    before: existing ? STATUS_TEXT.draft : null,
    after: { ar: `${STATUS_TEXT.scheduled.ar} · ${whenText(sendAt).ar}`, en: `${STATUS_TEXT.scheduled.en} · ${whenText(sendAt).en}` },
    appliesFrom: form.sendDay,
    note: {
      ar: `${total.toLocaleString('en-US')} مستخدم · التكلفة المتوقعة ${(cost.total / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })} ر.س`,
      en: `${total.toLocaleString('en-US')} users · expected cost SAR ${(cost.total / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
    },
    href: `/notifications/campaigns/${c.id}`,
  })
  c.auditId = audit.id
  if (!existing) draft.data.campaigns.unshift(c)
  logEvent(draft, { type: 'campaignScheduled', campaignId: c.id, channels: [...CAMPAIGN_CHANNELS], auditId: audit.id })
  return { id: c.id, auditId: audit.id, sendAt }
}

/** Cancel a scheduled campaign (dialog 9.8 → toast «انلغت الحملة · CP-0088»). → audit id or false. */
export function applyCancelCampaign(draft, { campaignId } = {}) {
  const c = (draft.data.campaigns ?? []).find((x) => x.id === campaignId)
  if (!c || !canCancelCampaign(c) || !mayC(draft, 'campaign.cancel')) return false
  const u = currentUser(draft)
  const audit = addAudit(draft, {
    area: 'growth',
    section: 'notifications',
    kind: 'status',
    action: 'campaign.cancel',
    target: { type: 'campaign', id: c.id, name: { ...c.name } },
    change: { ar: `إلغاء الحملة ${c.name.ar}`, en: `Cancelled campaign ${c.name.en}` },
    before: { ar: `${STATUS_TEXT.scheduled.ar} · ${whenText(c.sendAt).ar}`, en: `${STATUS_TEXT.scheduled.en} · ${whenText(c.sendAt).en}` },
    after: STATUS_TEXT.cancelled,
    href: `/notifications/campaigns/${c.id}`,
  })
  c.status = 'cancelled'
  c.cancelled = { at: DEMO_NOW, byId: u?.id ?? null, auditId: audit.id }
  logEvent(draft, { type: 'campaignCancelled', campaignId: c.id, auditId: audit.id })
  return audit.id
}

/**
 * Save draft («احفظ كمسودة»): needs a name only. New → next id (CP-0091 …), status draft, the step to resume at; an
 * open draft updates in place. → the draft id or false.
 */
export function applySaveCampaignDraft(draft, { form, draftId, step = 0 } = {}) {
  if (!mayC(draft, 'campaign.send') || !form || !String(form.name ?? '').trim()) return false
  draft.data.campaigns ??= []
  const existing = draftId ? draft.data.campaigns.find((c) => c.id === draftId && c.status === 'draft') : null
  if (draftId && !existing) return false
  const u = currentUser(draft)
  const c = existing ?? { id: nextCampaignId(draft), createdBy: u?.id ?? null, createdAt: DEMO_NOW }
  // S7: a draft keeps the chosen send day + time (campaignForm resumes them); rows and stats skip drafts.
  Object.assign(c, fromForm(form), { sendAt: sendAtOf(form), status: 'draft', delivered: null, opened: null, step: Math.max(0, Math.min(3, step)), savedAt: DEMO_NOW })
  if (!existing) draft.data.campaigns.unshift(c)
  logEvent(draft, { type: 'campaignDraftSaved', campaignId: c.id })
  return c.id
}

/** Delete a draft («احذف المسودة», gap §15). → true or false. */
export function applyDeleteCampaignDraft(draft, { campaignId } = {}) {
  const i = (draft.data.campaigns ?? []).findIndex((c) => c.id === campaignId && c.status === 'draft')
  if (i < 0 || !mayC(draft, 'campaign.send')) return false
  draft.data.campaigns.splice(i, 1)
  logEvent(draft, { type: 'campaignDraftDeleted', campaignId })
  return true
}

/* ------------------------------------------------------------------ store actions (pages call these) */

const run = (fn) => (args) => {
  let out = false
  write((d) => {
    out = fn(d, args)
  })
  return out
}
export const scheduleCampaign = run(applyScheduleCampaign)
export const cancelCampaign = run(applyCancelCampaign)
export const saveCampaignDraft = run(applySaveCampaignDraft)
export const deleteCampaignDraft = run(applyDeleteCampaignDraft)
