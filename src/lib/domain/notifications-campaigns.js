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
import { nextId } from './audit'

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
  const added = list(state).filter((c) => c.demo && c.status !== 'draft' && c.status !== 'cancelled').length
  return { thisMonth: SEED_THIS_MONTH + added, scheduled: scheduledCount(state), reached: agg('reached'), openRate: agg('openRate') }
}

/** Can this campaign still be cancelled (scheduled, send time ahead)? */
export const canCancelCampaign = (c) => c?.status === 'scheduled'

/** Next campaign id (seed → CP-0091; CP-0090 is the draft). */
export const nextCampaignId = (state) => nextId('CP', list(state))
