// Demo clock (brief §6a): "today" in the demo = Thursday 8 Rajab 1448 / 17 Dec 2026. One setting for every screen,
// so counts, countdowns and "due" badges match the Figma frames. Afternoon (the Dashboard says «مساء الخير»).
import { DEMO_TODAY } from '@/lib/dates'

export { DEMO_TODAY }
/** The demo's "now" in Riyadh time (ISO with offset). */
export const DEMO_NOW = `${DEMO_TODAY}T16:30:00+03:00`

/** Current demo time as a Date (never the machine clock, so the demo is the same for everyone). */
export const now = () => new Date(DEMO_NOW)
/** Demo "today" as ISO date "YYYY-MM-DD". */
export const today = () => DEMO_TODAY

/** Whole days from today to an ISO date (negative = past). */
export function daysFromToday(iso) {
  const a = Date.UTC(...DEMO_TODAY.split('-').map((n, i) => Number(n) - (i === 1 ? 1 : 0)))
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number)
  return Math.round((Date.UTC(y, m - 1, d) - a) / 86400000)
}

/** Greeting by the demo hour: morning before 12:00, evening after. */
export const greetingKey = () => (now().getUTCHours() + 3 < 12 ? 'morning' : 'evening')
