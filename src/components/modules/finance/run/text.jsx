'use client'

// Run + statement display helpers on top of the shared Finance text (useFinanceText): channel lists in both forms
// («بوابة المزود والبريد» for the run items, «البوابة والبريد» for the activity line), short provider names («مركز توازن»
// for the held line, «طيبة» for «كشف طيبة»), the file slug of a provider («taiba»), the «‏ST-1448-28 · …» meta line
// (RLM first in Arabic, the id LTR) and the role / step deny copy. Gender of admins from isShe().
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { arTo, pick } from '@/lib/format'
import { isShe } from '@/lib/domain/providers'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Ltr, useFinanceText } from '@/components/modules/finance/shared'

export { Ltr, useFinanceText }

const RLM = '‏'
const TYPE_WORDS_AR = ['مجمع عيادات ', 'مستشفى ', 'مستشفيات ', 'مركز ', 'صيدليات ', 'صيدلية ', 'مختبرات ', 'عيادات ']
const TYPE_WORDS_EN = [' General Hospital', ' Specialist Hospital', ' Hospital', ' Physiotherapy Centre', ' Eye Centre', ' Centre', ' Medical Labs', ' Labs', ' Pharmacies', ' Pharmacy', ' Clinics Complex', ' Clinics']

/** «مستشفى طيبة» → «طيبة», "Taiba Hospital" → "Taiba" (the name a statement title uses: «كشف طيبة»). */
export function statementShortName(name) {
  const ar = String(name?.ar ?? '')
  const en = String(name?.en ?? '')
  const a = TYPE_WORDS_AR.find((w) => ar.startsWith(w))
  const e = TYPE_WORDS_EN.find((w) => en.endsWith(w))
  return { ar: a ? ar.slice(a.length) : ar, en: e ? en.slice(0, -e.length) : en }
}

/** "Taiba" → "taiba" (file names: ST-1448-28-taiba.pdf). */
export const fileSlug = (en, fallback = 'provider') =>
  String(en ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || fallback

export function useRunText() {
  const locale = useLocale()
  const t = useTranslations('finance')
  const x = useFinanceText()
  return React.useMemo(() => {
    const join = (words) => {
      if (words.length < 2) return words[0] ?? ''
      if (locale === 'ar') return words.join(' و')
      return `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`
    }
    return {
      ...x,
      join,
      /** «بوابة المزود والبريد» / "provider portal and email". */
      channelsLong: (keys = []) => join(keys.map((k) => t(`run.channelWords.${k}`))),
      /** «البوابة والبريد» / "portal and email". */
      channelsShort: (keys = []) => join(keys.map((k) => t(`via.${k}`))),
      /** The held-line name the run writes («مركز توازن»), else the line's Finance name. */
      shortName: (providerId, name) => (t.has(`message.shortName.${providerId}`) ? t(`message.shortName.${providerId}`) : pick(name, locale)),
      /** «لهند السالم» / "Hind Al-Salem". */
      to: (name) => (locale === 'ar' ? arTo(pick(name, locale)) : pick(name, locale)),
      sex: (admin) => (admin && isShe(admin.id) ? 'female' : 'male'),
      rlm: locale === 'ar' ? RLM : '',
      /** A percent that stays LTR inside Arabic: «‪10%‬». */
      pctLtr: (r) => (locale === 'ar' ? `‪${x.pct(r)}‬` : x.pct(r)),
    }
  }, [locale, t, x])
}

/** «‏ST-1448-28 · rest» — the id LTR first (RLM before it in Arabic), then the rest. */
export function IdMeta({ id, rest }) {
  const x = useRunText()
  return (
    <>
      {x.rlm}
      <Ltr>{id}</Ltr>
      {rest ? ` · ${rest}` : null}
    </>
  )
}

/** In-row link (ids LTR inside Arabic). */
export function RowLink({ href, ltr = false, children, className }) {
  return (
    <Link href={href} className={cn('text-primary underline-offset-4 hover:underline focus-visible:underline', className)}>
      {ltr ? <Ltr>{children}</Ltr> : children}
    </Link>
  )
}

/** Hydration-safe flag from the URL (?fail=wafeq). Static export: no useSearchParams, so no Suspense boundary needed. */
const noop = () => () => {}
export function useQueryFlag(key, value) {
  return React.useSyncExternalStore(
    noop,
    () => new URLSearchParams(window.location.search).get(key) === value,
    () => false,
  )
}
