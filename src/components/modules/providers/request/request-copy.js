// Text helpers for the provider request page (WAVE2_MAP §4–§5): Figma's «7 رجب · 10:12 ص» / "7 Rajab · 10:12 am",
// Arabic and English lists («شهادة الآيبان وهوية المفوّض بالتوقيع» / "the IBAN certificate and the signatory’s ID"),
// first names for the reminder message. Pure (unit-testable), no React.
import { formatHijri, weekdayName } from '@/lib/dates'
import { pick } from '@/lib/format'

/** «10:12 ص» / "10:12 am" from an ISO time with the Riyadh offset (stored as wall time). */
export function clockText(iso, locale) {
  const [h, m] = String(iso).slice(11, 16).split(':').map(Number)
  const am = h < 12
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${locale === 'ar' ? (am ? 'ص' : 'م') : am ? 'am' : 'pm'}`
}

/** «7 رجب» / "7 Rajab" (no year: every request moment is in 1448). */
export const dayText = (iso, locale) => formatHijri(String(iso).slice(0, 10), locale, { year: false })

/** «7 رجب · 10:12 ص» / "7 Rajab · 10:12 am". */
export const whenText = (iso, locale) => `${dayText(iso, locale)} · ${clockText(iso, locale)}`

/** «الأحد 18 رجب 1448» / "Sunday 18 Rajab 1448". */
export const longDayText = (iso, locale) => `${weekdayName(iso, locale, 'long')} ${formatHijri(iso, locale)}`

/** «أ، ب وج» / "A, B and C". */
export function joinList(items, locale) {
  const list = items.filter(Boolean)
  if (list.length <= 1) return list[0] ?? ''
  const head = list.slice(0, -1).join(locale === 'ar' ? '، ' : ', ')
  return locale === 'ar' ? `${head} و${list.at(-1)}` : `${head} and ${list.at(-1)}`
}

export const capitalize = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s)

/** «فيصل» from «فيصل الشمري»; titles (د. / Dr.) are skipped. */
export function firstName(name, locale) {
  const parts = pick(name, locale).split(/\s+/).filter(Boolean)
  return parts.find((w) => !w.endsWith('.')) ?? parts[0] ?? ''
}

/** 0.05 → «5%». */
export const pctText = (rate) => `${Math.round(rate * 1000) / 10}%`
