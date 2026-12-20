'use client'

// Patient card (BK-48172 1004:2858 «المريض», OR-11846 1004:3678, RF-0912 1008:4583 «المريضة»; WAVE4_MAP §3.2, §4.2,
// §7.2): InfoCard titled by the patient's sex (from the user profile), rows Name (links to /users/<id>) · User no. (LTR)
// · Mobile (LTR, the profile's full number as drawn) · then City (bookings), Address «الرياض · الياسمين» (orders) or
// none, plus any extra rows (the refund page adds «المزود»).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { profileOf } from '@/lib/domain/users'
import { InfoCard } from '@/components/portal/compositions/flow'
import { useBookingText } from './text'

/** «الرياض · الياسمين» / "Riyadh · Al Yasmin" (the district without «حي»). */
export function useAddress() {
  const x = useBookingText()
  return (u) => {
    const d = x.pick(profileOf(u).district).replace(/^حي\s+/, '')
    return [x.city(u), d].filter(Boolean).join(' · ')
  }
}

/**
 * user: the patient (data.users record). place: 'city' | 'address' | null. extra: [{ key, label, value, ltr }].
 * title: override the card title (default «المريض» / «المريضة» / "Patient").
 */
export function PersonCard({ user, place = 'city', extra = [], title, className, ...props }) {
  const t = useTranslations('bookings.person')
  const x = useBookingText()
  const address = useAddress()
  if (!user) return null
  const p = profileOf(user)
  const name = x.name(user)
  const rows = [
    {
      key: 'name',
      label: t('name'),
      value: (
        <Link href={`/users/${encodeURIComponent(user.id)}`} aria-label={t('openProfile', { name })} className="text-primary underline-offset-4 hover:underline focus-visible:underline">
          {name}
        </Link>
      ),
    },
    { key: 'userNo', label: t('userNo'), value: user.id, ltr: true },
    { key: 'mobile', label: t('mobile'), value: p.mobile ?? user.mobile ?? '—', ltr: true },
    place === 'city' && { key: 'city', label: t('city'), value: x.city(user) || '—' },
    place === 'address' && { key: 'address', label: t('address'), value: address(user) || '—' },
    ...extra,
  ].filter(Boolean)
  return <InfoCard data-slot="person-card" data-user={user.id} title={title ?? x.patient(user)} rows={rows} className={className} {...props} />
}
