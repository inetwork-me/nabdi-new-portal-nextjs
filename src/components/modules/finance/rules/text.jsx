'use client'

// Display + access helpers for the Points & commissions tab. Ltr and the role reasons come from finance/shared
// (useFinanceAccess: finance.deny.rules.edit / offNabdi.decide, the who-can sentence for the auditor too); the text helpers
// below add what this tab needs (Hijri with weekday, months words, «ل» + name).
// Hijri first («6 رجب», «18 رجب 1448»), Gregorian twin («27 ديسمبر 2026» / "27 Dec 2026"), money in halalas, Latin
// digits, percents and amounts LTR (<bdi dir="ltr">) inside Arabic.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { arTo, pick } from '@/lib/format'
import { formatGregorian, formatHijri } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { Ltr, useFinanceAccess } from '../shared'

export { Ltr }

const clean = (s) => String(s).replace(/ʻ/g, '')
/** Rate (fraction) → "2.5" (percent number, no sign). */
export const pctNumber = (rate) => String(Math.round(Number(rate) * 10000) / 100)

export function useRulesText() {
  const locale = useLocale()
  return React.useMemo(
    () => ({
      locale,
      pick: (v) => pick(v, locale),
      /** «6 رجب 1448» / "6 Rajab 1448" (year: false → «6 رجب»); weekday → «الأحد 18 رجب 1448». */
      hijri: (iso, { year = true, weekday = false } = {}) => (iso ? clean(formatHijri(String(iso).slice(0, 10), locale, { year, weekday })) : '—'),
      gregorian: (iso) => (iso ? formatGregorian(String(iso).slice(0, 10), locale) : '—'),
      money: (h, decimals = 'auto') => formatMoney(h ?? 0, locale, { decimals }),
      num: (n) => Number(n ?? 0).toLocaleString('en-US'),
      /** "2.5%" (wrap in <Ltr> inside Arabic). */
      pct: (rate) => `${pctNumber(rate)}%`,
      /** «12 شهر» / «6 شهور» / "12 months". */
      months: (n) => (locale === 'ar' ? `${n} ${n >= 3 && n <= 10 ? 'شهور' : 'شهر'}` : `${n} ${n === 1 ? 'month' : 'months'}`),
      /** «لمستشفى طيبة» / "Taiba Hospital". */
      to: (name) => (locale === 'ar' ? arTo(name) : name),
    }),
    [locale],
  )
}

/** Role-only actions on this tab: never hidden, disabled with the tooltip (brief §6b). → { edit, decide } reasons or null. */
export function useRulesAccess() {
  const access = useFinanceAccess()
  return { role: access.role, edit: access.reason('rules.edit'), decide: access.reason('offNabdi.decide') }
}
