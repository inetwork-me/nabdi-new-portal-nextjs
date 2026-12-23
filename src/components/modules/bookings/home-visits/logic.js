// V1.5 Home visits tab: pure helpers for the live card (chips, pins, labels), unit-tested in
// tests/unit/home-visits-tab.test.js. Status, counts and pins come from src/lib/domain/home-visits.js.
import { LIVE_STATUSES, liveCounts, overviewPins } from '@/lib/domain/home-visits'

/** The live card's Filter Chips, in reading order (B 1003:3285: «الكل · 7» · «في الطريق · 4» · «عند المريض · 2» · «متأخرة · 1»). */
export const CHIPS = ['all', 'onTheWay', 'atPatient', 'late']

/** `?filter=late|onTheWay|atPatient` preselects that chip; anything else (incl. `live`) starts on «الكل». */
export const chipFromFilter = (filter) => (CHIPS.includes(filter) && filter !== 'all' ? filter : 'all')

/**
 * The status the table is narrowed to by a chip. «الكل» = no narrowing (the drawn table keeps HC-3312 scheduled and
 * HC-3307 completed), except when the page was opened with `?filter=live`, where «الكل» = every live status.
 */
export const chipStatus = (chip, filter) => (chip && chip !== 'all' ? chip : filter === 'live' ? 'live' : 'all')

/** Rows narrowed by a chip status ('all' | 'live' | a status key). */
export function rowsForChip(rows = [], status = 'all') {
  if (!status || status === 'all') return rows
  if (status === 'live') return rows.filter((r) => LIVE_STATUSES.includes(r.status))
  return rows.filter((r) => r.status === status)
}

/** Chip counts: { all, onTheWay, atPatient, late } over the live visits. */
export const chipCounts = (rows = [], now) => liveCounts(rows, now)

/** The map pins a chip shows (every live pin on «الكل»). */
export function pinsForChip(rows = [], chip = 'all', now) {
  const pins = overviewPins(rows, now)
  return chip && chip !== 'all' ? pins.filter((p) => p.status === chip) : pins
}

/**
 * Pin labels on the overview map (B 1003:3285): only visits that are on the table's current page carry a label, the
 * id («HC-3318») or, when late, «HC-3316 · متأخرة» in the warning tone. → { [id]: 'id' | 'late' }.
 */
export function pinLabelKinds(pins = [], visibleIds = []) {
  const shown = new Set(visibleIds)
  const out = {}
  for (const p of pins) if (shown.has(p.id)) out[p.id] = p.status === 'late' ? 'late' : 'id'
  return out
}

/**
 * Whether a pin label sits before the pin (to its left) instead of after it: when, drawn after, it would run past the
 * map's right edge. px values; the pin is 32 wide with a 6 px gap (Figma «Label · HC-3318» at pin + 38).
 */
export function labelFlips({ x, boxWidth, labelWidth, pin = 32, gap = 6, margin = 4 }) {
  if (!boxWidth || !labelWidth) return false
  return x * boxWidth + pin / 2 + gap + labelWidth > boxWidth - margin
}

/** Row action of a home visit: completed → `eye` «اعرض التفاصيل»; every other visit → `gps` «تتبّع» (both open the detail). */
export const rowActionKind = (rec) => (rec?.status === 'completed' ? 'view' : 'track')

/** 768 / 390 card button: live → «تتبّع», completed → «اعرض التفاصيل», scheduled → «افتح الزيارة». */
export function cardActionKind(rec) {
  if (rec?.status === 'completed') return 'view'
  if (LIVE_STATUSES.includes(rec?.status)) return 'track'
  return 'open'
}
