'use client'

// Ticket display helpers (B 1007:3656 / 1007:4890; WAVE4_MAP §5, §6): «6 رجب · 8:02 م» (info rows, trail) and the
// thread's «6 رجب 8:02 م» (no dot), first names in toasts and the trail («لنورة»), «ل» + name in Arabic, durations
// «ساعة و50 دقيقة» / "1 hour 50 minutes", SLA texts «باقي 3 ساعات» from the ops SLA helper, channel words
// «برسالة نصية وواتساب والتطبيق». Gender: admins by id, users by their profile sex. Latin digits.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { arTo, formatTime, pick } from '@/lib/format'
import { formatHijri } from '@/lib/dates'
import { channelsText } from '@/lib/domain/users'
import { adminSex, durationParts, ticketPersonLabel, ticketRoleLabel, userSex } from '@/lib/domain/tickets'
import { useSlaText } from '@/components/portal/compositions/ops'
import { Ltr } from '../shared/text'

export { Ltr }

const riyadhDay = (iso) => new Date(Date.parse(iso) + 3 * 3600000).toISOString().slice(0, 10)
const clean = (s) => String(s).replace(/ʻ/g, '')

export function useTicketText() {
  const locale = useLocale()
  const t = useTranslations('bookings.tickets')
  const tb = useTranslations('bookings')
  const sla = useSlaText()
  return React.useMemo(() => {
    const time = (iso) => {
      const s = formatTime(iso, locale)
      return locale === 'ar' ? s : s.replace(/\s?(AM|PM)$/i, (m) => ` ${m.trim().toLowerCase()}`)
    }
    const date = (iso) => clean(formatHijri(riyadhDay(iso), locale, { year: false }))
    const name = (rec) => pick(rec?.name, locale)
    const first = (rec) => name(rec).split(' ')[0] ?? ''
    const duration = (minutes) => {
      const { h, m } = durationParts(minutes)
      const hours = h ? t('duration.hours', { n: h, count: String(h) }) : ''
      const mins = m || !h ? t('duration.minutes', { n: m || 1, count: String(m || 1) }) : ''
      return hours && mins ? t('duration.both', { hours, minutes: mins }) : hours || mins
    }
    return {
      locale,
      pick: (v) => pick(v, locale),
      name,
      first,
      /** «لنوال الحربي» / "Nawal Al-Harbi". */
      to: (text) => (locale === 'ar' ? arTo(text) : text),
      time,
      date,
      /** «6 رجب · 8:02 م» / "6 Rajab · 8:02 pm". */
      when: (iso) => (iso ? tb('dateTime', { date: date(iso), time: time(iso) }) : '—'),
      /** «6 رجب 8:02 م» (thread meta, auto-escalation desc). */
      tight: (iso) => (iso ? t('thread.when', { date: date(iso), time: time(iso) }) : ''),
      /** «باقي 3 ساعات» · «تأخرت ساعة» (badge wording, floored). */
      sla: (minutesLeft) => sla(minutesLeft),
      /** «ساعة و50 دقيقة» / "1 hour 50 minutes" (exact, for «تأخرت» and the escalation alert). */
      duration,
      channels: (keys) => channelsText(keys, locale),
      adminSex,
      userSex,
      /** «سارة العنزي · الدعم» · «نوال الحربي · قائدة الدعم» (ticketPersonLabel: team leads by their ticket role). */
      person: (admin) => (admin ? pick(ticketPersonLabel(admin), locale) : '—'),
      /** «الدعم» · «قائدة الدعم» / "Support lead" (thread meta, trail). */
      role: (admin) => pick(ticketRoleLabel(admin), locale),
    }
  }, [locale, t, tb, sla])
}
