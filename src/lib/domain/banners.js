// Banners & offers read model (Wave 7; WAVE7_MAP §2–3, §12.1–12.2, §14.4–14.5, §14.20, §15, §17.3–17.4). Pure reads over
// the store document. The Banners builder adds the actions here as apply…(draft, args) (unit-tested) + store forms
// through the single write() (same pattern as supply-sections.js): publish · draft · duplicate · pause · resume · end ·
// reorder · export. No audit for banner actions (not in brief §6b), except Export.
//
// Tabs   All = every banner (store order; Figma's All order is the seed order). Active = status active, by `order`.
//        Scheduled = status scheduled, by start. Ended = status ended, or any non-draft banner whose end date passed
//        (BN-0192 paused with an end in Jumada II sits here with its «أوقفناه» badge), newest end first.
// Home   position on Home = `order` (1-based) among active banners. A new banner lands after the live ones
//        (3 live → «رابع»); pausing keeps `order` (the dialog: «بدون ما يتغيّر ترتيبه»).
import { DEMO_TODAY } from '@/lib/dates'
import { checkBannerImage } from '@/components/portal/compositions/growth/rules'
import { nextId } from './audit'

export const BANNER_TABS = ['all', 'active', 'scheduled', 'ended']
export const BANNER_STATUSES = ['draft', 'scheduled', 'active', 'paused', 'ended']
/** Form target types (hint «قسم · مزود · خدمة · منتج · عرض · صفحة داخلية · رابط خارجي»); kind = target type. */
export const BANNER_TARGET_TYPES = ['section', 'provider', 'service', 'product', 'offer', 'page', 'link']
export const BANNER_PLACES = ['app', 'store', 'website']

const list = (state) => state?.data?.banners ?? []

/* ------------------------------------------------------------------ tabs */

/** Has the banner's end date passed (end < today)? Open-ended banners never pass. */
export const endPassed = (b, today = DEMO_TODAY) => Boolean(b?.end) && b.end < today

/** Which status tab a banner belongs to (besides All): 'active' | 'scheduled' | 'ended' | null (draft, paused in run). */
export function bannerTab(b, today = DEMO_TODAY) {
  if (!b || b.status === 'draft') return null
  if (b.status === 'ended' || endPassed(b, today)) return 'ended'
  if (b.status === 'active') return 'active'
  if (b.status === 'scheduled') return 'scheduled'
  return null // paused, still inside its dates: All only (resume from the menu)
}

const byOrder = (a, b) => (a.order ?? 999) - (b.order ?? 999)
const byStart = (a, b) => String(a.start ?? '').localeCompare(String(b.start ?? ''))
const byEndDesc = (a, b) => String(b.end ?? b.endedAt ?? '').localeCompare(String(a.end ?? a.endedAt ?? ''))

/** Rows of a tab. all = store order; active by order; scheduled by start (BN-0216 then BN-0217); ended newest end first. */
export function bannerTabs(state, tab = 'all', today = DEMO_TODAY) {
  const rows = list(state)
  if (tab === 'all' || !BANNER_TABS.includes(tab)) return [...rows]
  const inTab = rows.filter((b) => bannerTab(b, today) === tab)
  if (tab === 'active') return inTab.sort(byOrder)
  if (tab === 'scheduled') return inTab.sort(byStart)
  return inTab.sort(byEndDesc)
}

/** Counts per tab + per status. Seed: all 7 · active 3 · scheduled 2 · ended 2 («بانرات نشطة 3 · واثنين مجدولة»). */
export function bannerCounts(state, today = DEMO_TODAY) {
  const rows = list(state)
  const out = { all: rows.length, active: 0, scheduled: 0, ended: 0 }
  for (const b of rows) {
    const t = bannerTab(b, today)
    if (t) out[t] += 1
  }
  out.byStatus = Object.fromEntries(BANNER_STATUSES.map((s) => [s, rows.filter((b) => b.status === s).length]))
  return out
}

/* ------------------------------------------------------------------ Home order */

/** Active banners on Home in order (what the Active tab reorders). */
export const homeBanners = (state, today = DEMO_TODAY) => bannerTabs(state, 'active', today)

/**
 * The 1-based spot a banner takes on Home. An active (or paused) banner keeps its `order`; anything else lands after
 * the live ones (seed: 3 live → 4 «رابع»). excludeId: the banner being edited (not counted twice).
 */
export function homePosition(state, { id = null } = {}, today = DEMO_TODAY) {
  const rec = id ? list(state).find((b) => b.id === id) : null
  if (rec?.order != null && (rec.status === 'active' || rec.status === 'paused')) return rec.order
  return homeBanners(state, today).filter((b) => b.id !== id).length + 1
}

const ORDINALS = {
  ar: ['أول', 'ثاني', 'ثالث', 'رابع', 'خامس', 'سادس', 'سابع', 'ثامن', 'تاسع', 'عاشر'],
  en: ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'],
}
/** 1 → «أول» / "first" … 10; past 10 → the number («11» / "11th"). */
export function ordinal(n, locale = 'ar') {
  const w = ORDINALS[locale === 'en' ? 'en' : 'ar'][n - 1]
  if (w) return w
  if (locale !== 'en') return String(n)
  const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th')
  return `${n}${s}`
}

/* ------------------------------------------------------------------ placements */

/**
 * Form booleans → the stored label key (data.placement). App alone → 'appHome' (the form writes «التطبيق · الرئيسية»;
 * BN-0198 keeps its older 'app' key, WAVE7 §14.5). null when nothing is ticked.
 */
export function placementKey(p = {}) {
  const { app, store, website } = p
  if (app && store && website) return 'everywhere'
  if (app && store) return 'appAndStore'
  if (app && website) return 'appAndWeb'
  if (store && website) return 'storeAndWeb'
  if (app) return 'appHome'
  if (store) return 'store'
  if (website) return 'website'
  return null
}

/** Places ticked, reading order (app · store · website). */
export const placesOf = (p = {}) => BANNER_PLACES.filter((k) => p[k])

/** Image slots a banner needs: app (app or store ticked) and web (website ticked). */
export const imageSlots = (p = {}) => [...(p.app || p.store ? ['app'] : []), ...(p.website ? ['web'] : [])]

/** Image errors per needed slot → { app?: 'missing' | 'type' | 'size', web?: … }; {} when ready to publish. */
export function bannerImageErrors(images = {}, placements = {}) {
  const out = {}
  for (const slot of imageSlots(placements)) {
    const f = images?.[slot]
    const err = f ? checkBannerImage(f, slot) : 'missing'
    if (err) out[slot] = err
  }
  return out
}

/* ------------------------------------------------------------------ publish */

/**
 * What the Publish / Schedule dialog says, as parts for the ICU copy (WAVE7 §15): «يظهر في {الأماكن} لـ{المدينة} من
 * {البداية} لين {النهاية}، ويصير {الترتيب} في ترتيب الرئيسية.» → { places, city, start, end, position (null when App
 * isn't ticked), scheduled (start after today → «تجدول البانر؟») }.
 */
export function publishSummary(state, form = {}, today = DEMO_TODAY) {
  const places = placesOf(form.placements)
  const scheduled = Boolean(form.start) && form.start > today
  const position = form.placements?.app ? homePosition(state, { id: form.id ?? null }, today) : null
  return { places, city: form.city ?? 'all', start: form.start ?? today, end: form.end ?? null, position, scheduled }
}

/** The status a published form gets: scheduled when it starts after today, else active. */
export const publishStatus = (form = {}, today = DEMO_TODAY) => (form.start && form.start > today ? 'scheduled' : 'active')

/** Next banner id (seed → BN-0218). */
export const nextBannerId = (state) => nextId('BN', list(state))
