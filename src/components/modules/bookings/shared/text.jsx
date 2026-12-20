'use client'

// Shared Bookings & orders display helpers (lists, booking / order / ticket / refund pages import from here).
// useBookingText(): names (first name, «ل» + name), the patient's sex from the user profile (gendered labels:
// «المريض/المريضة», «حضر/حضرت»), status labels with the WAVE4_MAP §11.1 badge mapping, Hijri first («7 رجب · 6:00 م»,
// «7 رجب 1448 · 6:00 م», «اليوم · 11:30 ص»), the Gregorian twin («16 ديسمبر 2026» / "16 Dec 2026"), money in halalas,
// ticket class / status / owner («فهد الشمري · العمليات»), payment methods and channel words. Latin digits; ids /
// phones / amounts LTR (<Ltr>).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { arTo, formatTime, pick } from '@/lib/format'
import { DEMO_TODAY, formatGregorian } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { channelsText, profileOf } from '@/lib/domain/users'
import { statusTone } from '@/lib/domain/bookings'
import { useStore } from '@/lib/store/use-store'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { hijriText, Ltr } from '@/components/modules/providers/shared'

export { Ltr }

const riyadhDay = (iso) => new Date(Date.parse(iso) + 3 * 3600000).toISOString().slice(0, 10)
const firstName = (name) => String(name ?? '').split(' ')[0]

/** "1,284" (Latin digits). */
export const num = (n) => Number(n ?? 0).toLocaleString('en-US')

export function useBookingText() {
  const locale = useLocale()
  const t = useTranslations('bookings')
  const td = useTranslations('data')
  return React.useMemo(() => {
    const time = (iso) => {
      if (!iso) return ''
      const s = formatTime(iso, locale)
      return locale === 'ar' ? s : s.replace(/\s?(AM|PM)$/i, (m) => ` ${m.toLowerCase()}`).replace(/\s{2,}/g, ' ')
    }
    const sex = (u) => (u && profileOf(u).sex === 'female' ? 'female' : 'male')
    const hijri = (iso, opts) => hijriText(iso, locale, opts)
    const x = {
      locale,
      pick: (v) => pick(v, locale),
      name: (u) => pick(u?.name, locale),
      /** First name («عبدالرحمن», "Noura"). */
      first: (u) => firstName(pick(u?.name, locale)),
      /** «لعبدالرحمن» / "Abdulrahman" (toasts: «أرسلنا رسالتك لعبدالرحمن»). */
      to: (u) => (locale === 'ar' ? arTo(firstName(pick(u?.name, 'ar'))) : firstName(pick(u?.name, locale))),
      sex,
      /** «المريض» / «المريضة» / "Patient". */
      patient: (u) => t('patient', { sex: sex(u) }),
      city: (u) => (u?.city ? td(`city.${u.city}`) : ''),
      cityKey: (k) => td(`city.${k}`),
      hijri,
      gregorian: (iso) => (iso ? formatGregorian(String(iso).slice(0, 10), locale) : '—'),
      time,
      /** «7 رجب · 6:00 م» · «اليوم · 11:30 ص» (lists, activity). */
      at: (iso) => {
        if (!iso) return '—'
        const day = riyadhDay(iso)
        const date = day === DEMO_TODAY ? t('today') : hijri(day, { year: false })
        return t('dateTime', { date, time: time(iso) })
      },
      /** «7 رجب 1448 · 6:00 م» (detail rows). */
      atFull: (iso) => (iso ? t('dateTime', { date: hijri(riyadhDay(iso)), time: time(iso) }) : '—'),
      money: (h) => formatMoney(h ?? 0, locale, { decimals: 'auto' }),
      tone: statusTone,
      /** Status label of a booking / visit / order; long = header + 768 card wording ("Cancelled by provider"). */
      status: (rec, u, { long = false } = {}) => {
        const s = rec?.status
        if (!s) return ''
        if (long && t.has(`statusLong.${s}`)) return t(`statusLong.${s}`)
        if (s === 'late') return rec.kind === 'pharmacy' ? t('status.lateOrder') : rec.lateMinutes ? t('status.lateMinutes', { n: rec.lateMinutes }) : t('status.late')
        if (s === 'completed' && rec.kind !== 'homeVisit') return t('status.completedBooking')
        return t.has(`status.${s}`) ? t(`status.${s}`, { sex: sex(u) }) : s
      },
      ticketClass: (k) => (k && t.has(`ticketClass.${k}`) ? t(`ticketClass.${k}`) : ''),
      ticketStatus: (k) => (k && t.has(`ticketStatus.${k}`) ? t(`ticketStatus.${k}`) : ''),
      /** «فهد الشمري · العمليات» (admin name · title). */
      admin: (a) => (a ? [pick(a.name, locale), pick(a.title, locale)].filter(Boolean).join(' · ') : '—'),
      /** «الدعم» / "Support" — the team of an admin's role. */
      team: (a) => (a?.role && t.has(`team.${a.role}`) ? t(`team.${a.role}`) : ''),
      payMethod: (k) => (k && t.has(`payMethod.${k}`) ? t(`payMethod.${k}`) : '—'),
      payWith: (k) => (k && t.has(`payWith.${k}`) ? t(`payWith.${k}`) : ''),
      bookedThrough: (k) => (t.has(`channel.${k}`) ? t(`channel.${k}`) : t('channel.app')),
      /** «برسالة نصية وواتساب والتطبيق» / "By SMS, WhatsApp and the app". */
      channels: (keys) => channelsText(keys ?? [], locale),
    }
    return x
  }, [locale, t, td])
}

const userOf = (id) => (s) => (id ? ((s.data.users ?? []).find((u) => u.id === id) ?? null) : null)

/**
 * Status badge (DS Badge Soft) of a booking / home visit / pharmacy order, WAVE4_MAP §11.1 mapping. user: the patient
 * (gendered «حضر/حضرت»); looked up from the store when not passed. long: the header / 768 card wording.
 */
export function BookingStatusBadge({ record, user, long = false, className }) {
  const x = useBookingText()
  const stored = useStore(userOf(user ? null : record?.userId))
  if (!record?.status) return null
  return (
    <Badge data-slot="booking-status" data-status={record.status} variant={x.tone(record)} className={cn(className)}>
      {x.status(record, user ?? stored, { long })}
    </Badge>
  )
}

/** «‏BK-48211 · أسنان» — the id first (LTR), then a note (service, item count, user name…). */
export function RecordMeta({ id, note, className }) {
  return (
    <span className={className}>
      <Ltr>{id}</Ltr>
      {note ? ` · ${note}` : ''}
    </span>
  )
}
