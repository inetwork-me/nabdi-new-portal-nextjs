// V1.5 home-visit detail (B 1077:13112 … 1089:17952): pure helpers for the detail page's words, unit-tested in
// tests/unit/home-visit-detail.test.js. Status, steps and the writes come from src/lib/domain/home-visits.js.

/** Riyadh calendar day of an ISO time ('2026-12-17'). */
export const riyadhDay = (iso) => (iso ? new Date(Date.parse(iso) + 3 * 3600000).toISOString().slice(0, 10) : null)

/**
 * The practitioner's grammatical sex (the seed has no `sex`): an Arabic role that ends in «ة» («ممرضة») is female,
 * «فني مختبر» / «أخصائي علاج طبيعي» are male.
 */
export function practitionerSex(p) {
  const role = String(p?.role?.ar ?? p?.role ?? '').trim()
  return role.endsWith('ة') ? 'female' : 'male'
}

/**
 * The practitioner's role word inside a sentence: AR «الممرضة» / «الفني» / «الأخصائي» (ال + the first word),
 * EN "nurse" / "technician" / "physiotherapist" (the last word, lower case).
 */
export function roleWord(p, locale) {
  if (locale === 'ar') {
    const first = String(p?.role?.ar ?? '').trim().split(/\s+/)[0] ?? ''
    return first ? (first.startsWith('ال') ? first : `ال${first}`) : 'الممارس'
  }
  const words = String(p?.role?.en ?? '').trim().split(/\s+/).filter(Boolean)
  return words.length ? words[words.length - 1].toLowerCase() : 'practitioner'
}

/** Timeline rule (Figma): a step's description shows the date only when its day differs from the step before it. */
export function dateShown(times = []) {
  let prev = null
  return times.map((iso) => {
    if (!iso) return false
    const day = riyadhDay(iso)
    const show = day !== prev
    prev = day
    return show
  })
}

/** «قبل 30 ثانية» / «قبل 6 دقائق»: seconds under a minute, whole minutes after. → { unit, n } | null. */
export function agoParts(seconds) {
  if (seconds == null) return null
  if (seconds < 60) return { unit: 'seconds', n: Math.max(0, Math.round(seconds)) }
  return { unit: 'minutes', n: Math.floor(seconds / 60) }
}

/** «متأخر ساعتين» (whole hours) or «متأخر 20 دقيقة». → { unit: 'hours' | 'minutes', n }. */
export function lateSpan(minutes) {
  const m = Math.max(0, Math.round(minutes ?? 0))
  return m >= 60 && m % 60 === 0 ? { unit: 'hours', n: m / 60 } : { unit: 'minutes', n: m }
}

/** Message provider presets (Figma: HC-3316 «متأخرة» + «المريض يسأل», HC-3318 «المريض يسأل»); other late visits → «متأخرة». */
export const PROVIDER_PRESETS = { 'HC-3316': ['late', 'patientAsks'], 'HC-3318': ['patientAsks'], 'HC-3312': [], 'HC-3307': [] }
export function presetReasons(rec) {
  if (!rec) return []
  if (PROVIDER_PRESETS[rec.id]) return [...PROVIDER_PRESETS[rec.id]]
  return rec.status === 'late' ? ['late'] : []
}

/** Page actions: Send tracking link only while the visit is live (hidden for scheduled and completed, Figma). */
export const offersTrackingLink = (status) => ['onTheWay', 'late', 'atPatient'].includes(status)

/** The linked refund's state word key: waiting | approved | declined. */
export function refundState(r) {
  if (!r) return null
  if (r.status === 'declined') return 'declined'
  if (['auto', 'approved', 'paid'].includes(r.status)) return 'approved'
  return 'waiting'
}

/** The settlement row of a home visit's payment: hold (a refund is still open) | in (done) | joins (not done yet). */
export function settlementState(status, refunds = []) {
  if (refunds.some((r) => refundState(r) === 'waiting')) return 'hold'
  return status === 'completed' ? 'in' : 'joins'
}

/** The 4 drawn visits carry Figma's text; others get the generic template (or nothing). */
export const DRAWN_VISITS = ['HC-3318', 'HC-3316', 'HC-3312', 'HC-3307']
export const isDrawnVisit = (id) => DRAWN_VISITS.includes(id)
