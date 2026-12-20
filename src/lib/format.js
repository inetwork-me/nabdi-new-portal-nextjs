import { formatHijri, formatGregorian, formatHijriNumeric, parseISO } from './dates'

/** Pure display helpers shared by every module (client- and server-safe). Latin digits everywhere. */

/** Bilingual record text {ar,en} → string for the locale (falls back to the other language). */
export const pick = (text, locale) => (text == null ? '' : typeof text === 'string' ? text : (text[locale] ?? text.ar ?? text.en ?? ''))

/**
 * Arabic «ل» (to / for) + a name: a name starting «ال» drops its alef («ل» + «النهار» → «للنهار»), any other name just
 * attaches («لوتين», «لخالد»).
 */
export function arTo(name) {
  const n = String(name ?? '')
  return n.startsWith('ال') ? `لل${n.slice(2)}` : `ل${n}`
}

/** 2,400 · 1,284,560 — grouped, Latin digits, up to `decimals`. */
export function formatNumber(n, { decimals = 0, min = 0 } = {}) {
  if (n == null || Number.isNaN(n)) return '—'
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: decimals, minimumFractionDigits: min }).format(n)
}

/** Whole days from `fromIso` to `toIso` (date parts only; negative when toIso is earlier). */
export function daysBetween(fromIso, toIso) {
  return Math.round((parseISO(toIso.slice(0, 10)) - parseISO(fromIso.slice(0, 10))) / 86400000)
}

/**
 * The two-calendar date of every table and detail: Hijri first (Umm al-Qura, the default), Gregorian below.
 * style 'long' → "16 رجب 1448" + "25 ديسمبر 2026"; 'numeric' → "16/07/1448" + "25 Dec 2026".
 */
export function dateTwin(iso, locale = 'ar', { style = 'long', year = true } = {}) {
  if (!iso) return { hijri: '—', gregorian: '' }
  const d = iso.slice(0, 10)
  return {
    hijri: style === 'numeric' ? formatHijriNumeric(d) : formatHijri(d, locale, { year }),
    gregorian: formatGregorian(d, locale, { year, month: 'short' }),
  }
}

/** "10:40 AM" / "10:40 ص" from an ISO datetime with offset (shown in Riyadh time). */
export function formatTime(isoDateTime, locale = 'ar') {
  if (!isoDateTime) return ''
  return new Intl.DateTimeFormat(`${locale}-u-nu-latn`, { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Riyadh' }).format(new Date(isoDateTime))
}

/** The Riyadh hour (0–23) and minute of an ISO datetime. */
function riyadhClock(iso) {
  const parts = new Intl.DateTimeFormat('en-u-nu-latn', { hour: 'numeric', minute: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Riyadh' }).formatToParts(new Date(iso))
  return { h: Number(parts.find((p) => p.type === 'hour').value) % 24, m: parts.find((p) => p.type === 'minute').value }
}

/** Spoken Saudi part of day for an hour: الصبح · الظهر · العصر · المغرب · الليل (as Figma writes «9:40 الصبح»). */
export function dayPart(hour) {
  if (hour >= 4 && hour < 12) return 'الصبح'
  if (hour < 14 && hour >= 12) return 'الظهر'
  if (hour < 18 && hour >= 14) return 'العصر' // «2:15 العصر» as drawn
  if (hour < 20 && hour >= 18) return 'المغرب'
  return 'الليل'
}

/** "9:40 AM" / «9:40 الصبح», «4:10 العصر» (Riyadh time, Latin digits). */
export function formatClock(isoDateTime, locale = 'ar') {
  if (!isoDateTime) return ''
  if (locale !== 'ar') return formatTime(isoDateTime, locale)
  const { h, m } = riyadhClock(isoDateTime)
  return `${h % 12 || 12}:${m} ${dayPart(h)}`
}

/**
 * When something happened, as the frames write it: «الحين» / "Just now" (under 5 min) · «اليوم 9:40 الصبح» /
 * "Today 9:40 AM" · «أمس 6:20 المغرب» / "Yesterday 6:20 PM" · otherwise null (the caller shows the Hijri date).
 * `now` = the demo clock (ISO with offset).
 */
export function relativeClock(isoDateTime, locale, now) {
  if (!isoDateTime || !now) return null
  const t = new Date(isoDateTime).getTime()
  const n = new Date(now).getTime()
  if (n - t >= 0 && n - t < 5 * 60000) return locale === 'ar' ? 'الحين' : 'Just now'
  const day = (ms) => new Date(ms + 3 * 3600000).toISOString().slice(0, 10) // Riyadh calendar day
  const clock = formatClock(isoDateTime, locale)
  if (day(t) === day(n)) return locale === 'ar' ? `اليوم ${clock}` : `Today ${clock}`
  if (day(t) === day(n - 86400000)) return locale === 'ar' ? `أمس ${clock}` : `Yesterday ${clock}`
  return null
}
