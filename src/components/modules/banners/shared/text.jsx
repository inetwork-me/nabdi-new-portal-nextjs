'use client'

// Banners text + small parts (WAVE7_MAP §2, §8.1, §9, §15): dates without the year as Figma writes them («من 1 لين 15
// رجب», «يبدأ 1 رمضان», «انتهى 29 جمادى الآخرة»), the meta line «‏BN-0214 · عرض · نجد سمايل», CTR «‪4.8%‬», the status
// Badge (Success «نشط · n» with the computed Home spot · Info «مجدول» · Secondary «منتهي» / «مسودة» · Warning
// «أوقفناه»), the publish / pause sentences built from the places, city and dates, and the role gate.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { hijriMonthName, toHijri } from '@/lib/dates'
import { useAccess } from '@/lib/domain/session'
import { bannerTab, endedOn, ordinal, placesOf } from '@/lib/domain/banners'
import { Badge } from '@/components/ui/badge'

export const BANNER_STATUS_TONE = { active: 'success', scheduled: 'info', ended: 'secondary', draft: 'secondary', paused: 'warning' }
const DEMO_YEAR = 1448

/** Arabic «لـ» before a city: «الرياض» → «للرياض», «جدة» → «لجدة». */
const arFor = (name) => (name.startsWith('ال') ? `لل${name.slice(2)}` : `ل${name}`)

export function useBannerText() {
  const locale = useLocale()
  const tb = useTranslations('banners')
  const tl = useTranslations('banners.list')
  const td = useTranslations('data')
  return React.useMemo(() => {
    const p = (v) => pick(v, locale)
    const month = (h) => `${hijriMonthName(h.month, locale)}${h.year !== DEMO_YEAR ? ` ${h.year}` : ''}`
    /** «15 رجب» / "15 Rajab" (the year only when it isn't 1448). */
    const day = (iso) => {
      if (!iso) return ''
      const h = toHijri(iso)
      return `${h.day} ${month(h)}`
    }
    /** A range with the month once when both days share it. keys: { same, two }. */
    const range = (from, to, keys) => {
      const a = toHijri(from)
      const b = toHijri(to)
      if (a.month === b.month && a.year === b.year) return keys.same({ from: String(a.day), to: String(b.day), month: month(a) })
      return keys.two({ from: day(from), to: day(to) })
    }
    const join = (words) => {
      if (words.length < 2) return words.join('')
      if (locale === 'ar') return words.join(tb('and'))
      return `${words.slice(0, -1).join(', ')}${tb('and')}${words[words.length - 1]}`
    }
    const placeKeys = (placements) => placesOf(placements)
    return {
      locale,
      pick: p,
      day,
      title: (b) => p(b?.title) || b?.id || '',
      kind: (b) => (b?.kind ? td(`bannerKind.${b.kind}`) : ''),
      placement: (b) => (b?.placement ? td(`placement.${b.placement}`) : '—'),
      city: (c) => (c && c !== 'all' ? td(`city.${c}`) : ''),
      status: (s) => td(`status.banners.${s}`),
      /** «BN-0214 · عرض · نجد سمايل» (id · kind · owner). */
      meta: (b) => [b.id, b.kind ? td(`bannerKind.${b.kind}`) : null, p(b.ownerName) || null].filter(Boolean).join(' · '),
      /** 768 card meta «BN-0214 · التطبيق · الرئيسية» (id · placement). */
      placeMeta: (b) => [b.id, b.placement ? td(`placement.${b.placement}`) : null].filter(Boolean).join(' · '),
      ctr: (b) => (b?.ctr == null ? null : `${(b.ctr * 100).toFixed(1)}%`),
      /** The Schedule cell (§2.1). */
      schedule: (b, tab) => {
        if (tab === 'ended' || bannerTab(b) === 'ended') return tl('schedule.ended', { date: day(endedOn(b)) })
        if (b.status === 'scheduled' || (b.status === 'draft' && !b.end && b.start)) return b.start ? tl('schedule.starts', { date: day(b.start) }) : tl('schedule.none')
        if (!b.start) return tl('schedule.none')
        if (!b.end) return tl('schedule.from', { date: day(b.start) })
        return range(b.start, b.end, { same: (v) => tl('schedule.sameMonth', v), two: (v) => tl('schedule.twoMonths', v) })
      },
      /** Places as nouns («التطبيق والموقع» / "the app and website") for the Pause dialog. */
      placesNoun: (placements) => {
        const words = placeKeys(placements).map((k) => tb(`places.${k}`))
        return locale === 'ar' ? join(words) : `the ${join(words)}`
      },
      /** Places for the publish sentence («التطبيق والموقع» / "in the app and on the website"). */
      placesIn: (placements) => join(placeKeys(placements).map((k) => tb(`placesIn.${k}`))),
      /** The publish / schedule sentence (WAVE7 §15) from publishSummary(). */
      summary: (sum) => {
        const cityName = sum.city && sum.city !== 'all' ? td(`city.${sum.city}`) : null
        const city = cityName ? (locale === 'ar' ? arFor(cityName) : `for ${cityName}`) : tb('allCitiesFor')
        const dates = sum.end
          ? range(sum.start, sum.end, { same: (v) => tb('summary.sameMonth', v), two: (v) => tb('summary.twoMonths', v) })
          : tb('summary.openEnded', { from: day(sum.start) })
        const places = join(sum.places.map((k) => tb(`placesIn.${k}`)))
        if (sum.position && !sum.scheduled) return tb('summary.withOrder', { places, city, dates, ordinal: ordinal(sum.position, locale) })
        return tb('summary.plain', { places, city, dates })
      },
    }
  }, [locale, tb, tl, td])
}

/** Status Badge (soft). rank: the live banner's Home spot («نشط · 1»). */
export function BannerStatusBadge({ status, rank, className }) {
  const x = useBannerText()
  const t = useTranslations('banners.list')
  const label = x.status(status)
  return (
    <Badge variant={BANNER_STATUS_TONE[status] ?? 'secondary'} className={className} data-status={status}>
      {status === 'active' && rank ? t('statusActive', { status: label, n: rank }) : label}
    </Badge>
  )
}

/** Role gate (brief §6b; WAVE7 §15 Roles): actions stay visible, disabled with «التسويق والمشرف العام بس». */
export function useBannerAccess() {
  const t = useTranslations('banners.deny')
  const { role, can } = useAccess()
  const allowed = (key) => can(key)
  const reason = (key) => (allowed(key) ? undefined : t('role'))
  return { role, allowed, reason }
}

/** LTR island for ids / percentages inside Arabic. */
export function Ltr({ children }) {
  return <bdi dir="ltr">{children}</bdi>
}
