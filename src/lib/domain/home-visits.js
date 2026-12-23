// V1.5 home visit tracking (CODE_CHAT_MAIN_PORTAL_V1_5_HOME_VISIT_TRACKING.md §6). Nabdi watches every provider's home
// visits and acts (messages, tickets, the tracking link); it never assigns a practitioner or a vehicle.
//
// A home visit carries `tracking` (seed: src/data/seed/bookings.js):
//   practitioner { name, role, initials } · vehicle { type, id, plate: { number, letters, lettersAr } } · district
//   position { x, y, updatedAt }   map-relative 0–1 (x from the physical left, never mirrored) for the drawn route map
//   overview { x, y }               the pin on the tab's «وين الزيارات الحين» map
//   districtArea { x, y, rx, ry }   the patient's district on the route map (never a house pin)
//   etaAt, distanceKm, link, linkSentAt, linkChannels
//   events [{ step, at, auto?, by? }]  the 7 timeline steps (STEPS), in order
//   log [{ type, at, … }]              the activity card (rendered by the detail; types in LOG_TYPES)
// Status is derived from the events and the clock (liveRecord): scheduled → onTheWay → atPatient → completed, with late
// (15 min after the window starts without «arrived») and GPS lost (live, no position update for 5 min) on top.
// Privacy (§6e): a position only between «طلع» and «وصل»; after «خلصت» nothing location-based; the auditor never gets a
// position, ETA or distance (canSeeLiveLocation).
import { DEMO_NOW } from '@/lib/clock'
import { write, logEvent } from '@/lib/store/store'
import { accessLevel, can } from './roles'

export const LATE_AFTER_MIN = 15
export const GPS_LOST_AFTER_MIN = 5

/** The 7 timeline steps (same as the Provider Portal). */
export const STEPS = ['requested', 'assigned', 'left', 'onTheWay', 'arrived', 'confirmed', 'done']
/** Statuses with a live practitioner (shown on the live card). */
export const LIVE_STATUSES = ['onTheWay', 'late', 'atPatient']
/** Roles whose matrix cell opens the area but who never see a live position (the auditor's «عرض*»). */
export const LIVE_HIDDEN_ROLES = ['auditor']
/** Activity log entry types (copy: bookings.detail.homeVisit.log.<type>). */
export const LOG_TYPES = ['requested', 'paid', 'assigned', 'left', 'linkSent', 'ticketOpened', 'done', 'refundRaised', 'providerMessaged']

const ms = (iso) => (iso ? Date.parse(iso) : NaN)
const minutesBetween = (from, to) => Math.floor((ms(to) - ms(from)) / 60000)

export const isHomeVisit = (rec) => rec?.kind === 'homeVisit'
export const eventAt = (rec, step) => rec?.tracking?.events?.find((e) => e.step === step)?.at ?? null
const has = (rec, step, now) => {
  const a = eventAt(rec, step)
  return Boolean(a) && ms(a) <= ms(now)
}

/** Minutes past the window start while not arrived (0 when not late). «متأخرة 20 د» counts from the window start. */
export function lateMinutes(rec, now = DEMO_NOW) {
  if (!isHomeVisit(rec) || has(rec, 'arrived', now) || has(rec, 'done', now)) return 0
  const m = minutesBetween(rec.at, now)
  return m >= LATE_AFTER_MIN ? m : 0
}

/** scheduled | onTheWay | late | atPatient | completed (a record without tracking keeps its stored status). */
export function visitStatus(rec, now = DEMO_NOW) {
  if (!isHomeVisit(rec)) return rec?.status ?? null
  if (!rec.tracking) return rec.status
  if (has(rec, 'done', now)) return 'completed'
  if (has(rec, 'arrived', now)) return 'atPatient'
  if (lateMinutes(rec, now) > 0) return 'late'
  if (has(rec, 'left', now)) return 'onTheWay'
  return 'scheduled'
}

/** Live (left, not arrived) with no position update for 5 min. The header keeps «في الطريق»/«متأخرة» (Figma). */
export function isGpsLost(rec, now = DEMO_NOW) {
  const s = visitStatus(rec, now)
  if (s !== 'onTheWay' && s !== 'late') return false
  if (!has(rec, 'left', now)) return false
  const up = rec.tracking?.position?.updatedAt
  return Boolean(up) && ms(now) - ms(up) > GPS_LOST_AFTER_MIN * 60000
}

/** Seconds since the last position (null without one). */
export const secondsSinceUpdate = (rec, now = DEMO_NOW) => {
  const up = rec?.tracking?.position?.updatedAt
  return up ? Math.max(0, Math.round((ms(now) - ms(up)) / 1000)) : null
}

/** A position is shown only between «طلع» and «وصل» (privacy §6e). */
export const showsPosition = (rec, now = DEMO_NOW) => ['onTheWay', 'late'].includes(visitStatus(rec, now))

/**
 * The record with its derived status / lateMinutes (what every screen renders). Other kinds pass through untouched.
 * `demo = 'gpsLost'` (the `?demo=gpsLost` query on HC-3318) moves the last fix to GPS_LOST_FIX.
 */
export function liveRecord(rec, now = DEMO_NOW, demo = null) {
  if (!isHomeVisit(rec) || !rec.tracking) return rec
  const r = demo === 'gpsLost' && rec.id === GPS_LOST_DEMO.id ? applyGpsLostDemo(rec) : rec
  const status = visitStatus(r, now)
  return { ...r, status, lateMinutes: status === 'late' ? lateMinutes(r, now) : undefined }
}

/** `?demo=gpsLost`: HC-3318's last fix at 4:24 PM (6 min before the demo clock). */
export const GPS_LOST_DEMO = { id: 'HC-3318', fixAt: '2026-12-17T16:24:00+03:00' }
function applyGpsLostDemo(rec) {
  return { ...rec, tracking: { ...rec.tracking, position: { ...rec.tracking.position, updatedAt: GPS_LOST_DEMO.fixAt } } }
}

/** Home visits with a live practitioner, derived (tab order). */
export function liveVisits(list = [], now = DEMO_NOW) {
  return list.filter(isHomeVisit).map((r) => liveRecord(r, now)).filter((r) => LIVE_STATUSES.includes(r.status))
}

/** { all, onTheWay, atPatient, late } over the live visits («الكل · 7» = 4 + 2 + 1). */
export function liveCounts(list = [], now = DEMO_NOW) {
  const live = liveVisits(list, now)
  const n = (s) => live.filter((r) => r.status === s).length
  return { all: live.length, onTheWay: n('onTheWay'), atPatient: n('atPatient'), late: n('late') }
}

/** Live visits that are late (Dashboard todo, My alerts resolution). */
export const lateVisits = (list = [], now = DEMO_NOW) => liveVisits(list, now).filter((r) => r.status === 'late')

/** The tab map's pins: { id, x, y, status, gpsLost }. Only roles that see live locations get them. */
export function overviewPins(list = [], now = DEMO_NOW) {
  return liveVisits(list, now)
    .filter((r) => r.tracking?.overview)
    .map((r) => ({ id: r.id, x: r.tracking.overview.x, y: r.tracking.overview.y, status: r.status, gpsLost: isGpsLost(r, now) }))
}

/**
 * The arrival line of a row: { kind, at?, minutes? }:
 *   eta «يوصل 4:48 م» (live, not late) · late «متأخرة 20 د» · arrived «وصل 12:00 م» · none «—» (scheduled).
 */
export function arrivalOf(rec, now = DEMO_NOW) {
  const r = liveRecord(rec, now)
  if (!isHomeVisit(r)) return { kind: 'none' }
  if (r.status === 'late') return { kind: 'late', minutes: r.lateMinutes }
  if (r.status === 'onTheWay') return r.tracking?.etaAt ? { kind: 'eta', at: r.tracking.etaAt } : { kind: 'none' }
  const arrived = eventAt(r, 'arrived')
  if (arrived && (r.status === 'atPatient' || r.status === 'completed')) return { kind: 'arrived', at: arrived }
  return { kind: 'none' }
}

/**
 * The 7 timeline steps with their state: done | now | late | next. «late» = the current step of a late visit, or a done
 * «arrived» that came after the window + 15 min (HC-3307, 2 h late).
 */
export function timelineSteps(rec, now = DEMO_NOW) {
  const r = liveRecord(rec, now)
  const status = r.status
  const current = { scheduled: 'assigned', onTheWay: 'onTheWay', late: 'onTheWay', atPatient: 'arrived', completed: null }[status] ?? null
  const ci = current ? STEPS.indexOf(current) : STEPS.length
  return STEPS.map((step, i) => {
    let at = eventAt(r, step)
    if (step === 'onTheWay' && !at) at = eventAt(r, 'left') // on the way starts when the practitioner leaves
    let state = i < ci ? 'done' : i === ci ? 'now' : 'next'
    if (state === 'now' && status === 'late') state = 'late'
    if (status === 'scheduled' && step === 'assigned' && eventAt(r, 'assigned')) state = 'now'
    if (step === 'arrived' && state === 'done' && at && minutesBetween(r.at, at) >= LATE_AFTER_MIN) state = 'late'
    return { step, at: i <= ci || status === 'completed' ? at : null, state, auto: r.tracking?.events?.find((e) => e.step === step)?.auto ?? false }
  })
}

/** Completed visits: the summary (times only; no position is kept). */
export function visitSummary(rec) {
  const left = eventAt(rec, 'left')
  const arrived = eventAt(rec, 'arrived')
  const done = eventAt(rec, 'done')
  if (!done) return null
  const lateBy = arrived ? Math.max(0, minutesBetween(rec.at, arrived)) : 0
  return { leftAt: left, arrivedAt: arrived, doneAt: done, lateByMin: lateBy >= LATE_AFTER_MIN ? lateBy : 0, durationMin: arrived ? minutesBetween(arrived, done) : null, travelMin: left && arrived ? minutesBetween(left, arrived) : null }
}

/* ------------------------------------------------------------------ access */

/** Sees live positions / ETA / distance / the map: the area opens (full or view) and the role isn't LIVE_HIDDEN. */
export function canSeeLiveLocation(role, matrix) {
  return accessLevel(role, 'homeVisitTracking', matrix) !== 'none' && !LIVE_HIDDEN_ROLES.includes(role)
}
export const canSendLink = (role, matrix) => can(role, 'homeVisit.sendLink', matrix)
export const canMessageProvider = (role, matrix) => can(role, 'homeVisit.messageProvider', matrix)

/* ------------------------------------------------------------------ writes */

export const PROVIDER_REASONS = ['late', 'patientAsks', 'notMoving']

/** Never app-only (brief §5c): 'channels' when none, 'appOnly' when the Nabdi app is the only channel. */
export function trackingLinkError(channels = []) {
  if (!channels.length) return 'channels'
  if (channels.every((c) => c === 'app')) return 'appOnly'
  return null
}
export const providerMessageError = ({ text } = {}) => (String(text ?? '').trim() ? null : 'text')

const visitIn = (d, id) => (d.data.bookings ?? []).find((b) => b.id === id && isHomeVisit(b))

/** Send the tracking link: stamps the visit, logs it. → { ok, at } | null. */
export function applyTrackingLink(d, { visitId, channels, text }) {
  const v = visitIn(d, visitId)
  if (!v?.tracking || trackingLinkError(channels)) return null
  v.tracking.linkSentAt = DEMO_NOW
  v.tracking.linkChannels = [...channels]
  v.tracking.log = [...(v.tracking.log ?? []), { type: 'linkSent', at: DEMO_NOW, channels: [...channels], again: true }]
  logEvent(d, { type: 'trackingLink', visitId, channels: [...channels], text })
  return { ok: true, at: DEMO_NOW }
}

/** Message the provider's coordinator about a visit: logs it on the visit. → { ok, at } | null. */
export function applyProviderMessage(d, { visitId, reasons = [], text }) {
  const v = visitIn(d, visitId)
  if (!v?.tracking || providerMessageError({ text })) return null
  v.tracking.log = [...(v.tracking.log ?? []), { type: 'providerMessaged', at: DEMO_NOW, reasons: [...reasons] }]
  logEvent(d, { type: 'providerMessage', visitId, providerId: v.providerId, reasons: [...reasons], text })
  return { ok: true, at: DEMO_NOW }
}

const run = (fn) => (args) => {
  let out = null
  write((d) => {
    out = fn(d, args)
  })
  return out
}
export const sendTrackingLink = run(applyTrackingLink)
export const messageProvider = run(applyProviderMessage)
