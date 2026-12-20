// Seed helpers. tx(ar, en) = a bilingual string, read with pick() (src/lib/format.js).
import { fromHijri } from '@/lib/dates'

export const tx = (ar, en) => ({ ar, en })

/** Hijri day → Gregorian ISO date «YYYY-MM-DD» (year defaults to 1448). */
export const hd = (month, day, year = 1448) => fromHijri(year, month, day)

/** ISO date + «HH:mm» → Riyadh time «YYYY-MM-DDTHH:mm:00+03:00». */
export const at = (iso, hhmm = '12:00') => `${iso}T${hhmm}:00+03:00`

/** Hijri day (1448) + «HH:mm» → Riyadh time. */
export const ht = (month, day, hhmm) => at(hd(month, day), hhmm)

/** The demo moment (Thu 8 Rajab 1448, 4:30 pm Riyadh) shifted by minutes (negative = earlier). */
const NOW_MS = Date.parse('2026-12-17T16:30:00+03:00')
export function nowPlus(minutes) {
  const d = new Date(NOW_MS + minutes * 60000 + 3 * 3600000) // Riyadh wall time printed as UTC
  return `${d.toISOString().slice(0, 16)}:00+03:00`
}

/** Hijri month numbers. */
export const M = { muharram: 1, safar: 2, rabi1: 3, rabi2: 4, jumada1: 5, jumada2: 6, rajab: 7, shaaban: 8, ramadan: 9, shawwal: 10, dhulqadah: 11, dhulhijjah: 12 }

/** Riyals (number) → halalas (integer). */
export const sr = (riyals) => Math.round(riyals * 100)
