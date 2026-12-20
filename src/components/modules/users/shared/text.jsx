'use client'

// Shared user display helpers (Users list, profile, dialogs). Hijri dates as Figma writes them («2 رجب 1448»), last
// active «اليوم 8:15 ص» / "Today 8:15 am" · «أمس 9:02 م» / "Yesterday 9:02 pm" · else the Hijri date, the
// «‏U-20417 · الرياض» meta line, counts with the Figma plural forms, points «1,240 نقطة» / "1,240 pts".
// Latin digits; ids / phones / amounts LTR.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { formatTime, pick } from '@/lib/format'
import { DEMO_TODAY, addDays, formatGregorian } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { STATUS_TONE, profileOf } from '@/lib/domain/users'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { hijriText, Ltr } from '@/components/modules/providers/shared'

export { Ltr }

const riyadhDay = (iso) => new Date(Date.parse(iso) + 3 * 3600000).toISOString().slice(0, 10)

/** "48,210" (Latin digits). */
export const num = (n) => Number(n ?? 0).toLocaleString('en-US')
/**
 * ICU args for a count with the Figma plural forms: {num} prints the number; {n} picks the form. Figma writes
 * «48,210 مستخدم» (not the grammatical «مستخدمين» for numbers ending 03–10), so from 100 up the plural uses `other`.
 */
export const countArgs = (n) => ({ n: n >= 100 ? 11 : n, num: num(n) })

export function useUserText() {
  const locale = useLocale()
  const td = useTranslations('data')
  const t = useTranslations('users')
  const tl = useTranslations('users.list')
  return React.useMemo(() => {
    const time = (iso) => {
      const s = formatTime(iso, locale)
      return locale === 'ar' ? s : s.replace(/\s?(AM|PM)$/i, (m) => m.toLowerCase())
    }
    return {
      locale,
      name: (u) => pick(u?.name, locale),
      pick: (v) => pick(v, locale),
      city: (u) => (u?.city ? td(`city.${u.city}`) : ''),
      cityKey: (k) => td(`city.${k}`),
      status: (s) => t(`status.${s}`),
      sex: (u) => (profileOf(u).sex === 'female' ? 'female' : 'male'),
      hijri: (iso, opts) => hijriText(iso, locale, opts),
      gregorian: (iso) => (iso ? formatGregorian(iso, locale) : '—'),
      time,
      /** «اليوم 8:15 ص» · «أمس 9:02 م» · «6 رجب 1448». */
      when: (iso) => {
        if (!iso) return '—'
        const day = riyadhDay(iso)
        if (day === DEMO_TODAY) return tl('today', { time: time(iso) })
        if (day === addDays(DEMO_TODAY, -1)) return tl('yesterday', { time: time(iso) })
        return hijriText(day, locale)
      },
      money: (h) => formatMoney(h, locale, { decimals: 'auto' }),
      points: (n) => tl('points', { num: num(n) }),
      bookings: (n) => tl('bookings', { n: n ?? 0 }),
      /** «ل» + name in Arabic («لنورة العتيبي»), the bare name in English. */
      to: (u) => (locale === 'ar' ? (pick(u?.name, 'ar').startsWith('ال') ? `لل${pick(u?.name, 'ar').slice(2)}` : `ل${pick(u?.name, 'ar')}`) : pick(u?.name, locale)),
    }
  }, [locale, td, t, tl])
}

/** «‏U-20417 · الرياض» — the id first, LTR; then the city. */
export function UserMeta({ user, className }) {
  const x = useUserText()
  const city = x.city(user)
  return (
    <span className={className}>
      <Ltr>{user.id}</Ltr>
      {city ? ` · ${city}` : ''}
    </span>
  )
}

/** Status badge (DS Badge Soft): نشط Success · جديد Info · محظور Destructive. */
export function UserStatusBadge({ status, className }) {
  const x = useUserText()
  if (!status) return null
  return (
    <Badge variant={STATUS_TONE[status] ?? 'secondary'} className={cn(className)}>
      {x.status(status)}
    </Badge>
  )
}
