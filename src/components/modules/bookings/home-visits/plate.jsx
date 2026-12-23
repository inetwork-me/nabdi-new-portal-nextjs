'use client'

// Saudi plate chip (B 1077:13112 «الممارس والمركبة», Plate · sm): 1 px foreground border, radius 4, h 28; the number
// cell (Inter Medium 14, tracking 0.5) | 1 px divider | the letters cell (Arabic letters in AR, Latin in EN). Number on
// the left and letters on the right in both languages: the whole chip is dir="ltr".
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'

/** plate = { number: '3318', letters: 'T B N', lettersAr: 'ط ب ن' }. */
export function Plate({ plate, className }) {
  const locale = useLocale()
  const t = useTranslations('bookings.detail.homeVisit.practitioner')
  if (!plate) return null
  const letters = locale === 'ar' ? (plate.lettersAr ?? plate.letters) : plate.letters
  return (
    <span
      dir="ltr"
      data-slot="plate"
      role="img"
      aria-label={t('plate', { number: plate.number, letters })}
      className={cn('inline-flex h-7 shrink-0 items-stretch overflow-hidden rounded-[4px] border border-foreground bg-card text-foreground', className)}
    >
      <span className="flex items-center px-2 font-sans text-sm font-medium tracking-[0.5px] tabular-nums">{plate.number}</span>
      <span aria-hidden="true" className="w-px bg-foreground" />
      <span className="flex items-center px-2 text-sm font-medium tracking-[0.5px]">{letters}</span>
    </span>
  )
}
