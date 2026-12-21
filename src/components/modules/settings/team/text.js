'use client'

// Settings › Admin team display + access helpers (Wave 9 builder A).
// useTeamText(): names, role lines, «آخر دخول» as Figma writes it («الحين» · «قبل 5 دقائق» · «اليوم 8:40 ص» · «أمس 6:15 م»
// · «2 رجب» · «ما دخل للحين»), Hijri dates without ICU's ʻ, the Arabic gender of each admin (isShe, providers.js) as
// the `she` select of the messages. Latin digits; ids / emails / phones LTR inside Arabic.
// useTeamAccess(): role-only actions stay visible, disabled with the Figma-style tooltip (settings.deny.*), and the self /
// last-super-admin guards (settings.deny.self / lastSuper).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { DEMO_NOW } from '@/lib/clock'
import { DEMO_TODAY, formatHijri } from '@/lib/dates'
import { formatTime, pick } from '@/lib/format'
import { isShe } from '@/lib/domain/providers'
import { ROLE_LABELS } from '@/lib/domain/roles'
import { adminChangeBlock } from '@/lib/domain/settings-team'
import { useAccess, useCurrentUser } from '@/lib/domain/session'
import { useStore } from '@/lib/store/use-store'

const clean = (s) => String(s).replace(/ʻ/g, '')
const riyadhDay = (iso) => new Date(Date.parse(iso) + 3 * 3600000).toISOString().slice(0, 10)

export function useTeamText() {
  const locale = useLocale()
  const t = useTranslations('settings.team')
  return React.useMemo(() => {
    const hijri = (iso, opts) => (iso ? clean(formatHijri(String(iso).slice(0, 10), locale, opts)) : '—')
    const time = (iso) => {
      const s = formatTime(iso, locale)
      return locale === 'ar' ? s : s.replace('AM', 'am').replace('PM', 'pm')
    }
    return {
      locale,
      pick: (v) => pick(v, locale),
      name: (a) => pick(a?.name, locale),
      /** First name («سارة» / "Sara") for the Confirm role title. */
      first: (a) => pick(a?.name, locale).split(/\s+/)[0],
      she: (a) => String(isShe(a?.id)),
      role: (role) => pick(ROLE_LABELS[role], locale),
      /** The row's role line: the stored title («الدعم · قائدة الفريق», «مشرفة عامة»), else the role label. */
      title: (a) => pick(a?.title, locale) || pick(ROLE_LABELS[a?.role], locale),
      hijri,
      time,
      /** «الحين» · «قبل 5 دقائق» · «قبل ساعتين» (≤ 3 h) · «اليوم 8:40 ص» · «أمس 6:15 م» · «2 رجب» (this year) · «ما دخل للحين». */
      lastActive: (a) => {
        const iso = a?.lastActive
        if (!iso) return t('never', { she: String(isShe(a?.id)) })
        return when(iso)
      },
      when,
    }
    function when(iso) {
      const mins = Math.round((Date.parse(DEMO_NOW) - Date.parse(iso)) / 60000)
      if (mins >= 0 && mins < 60) return t('ago', { n: mins })
      const day = riyadhDay(iso)
      if (day === DEMO_TODAY) return t('today', { time: time(iso) })
      const y = new Date(Date.parse(DEMO_TODAY) - 86400000).toISOString().slice(0, 10)
      if (day === y) return t('yesterday', { time: time(iso) })
      return hijri(day, { year: false })
    }
  }, [locale, t])
}

/**
 * → { role, selfId, allowed(action), reason(action), block(admin, action, { newRole }) }. reason: the deny tooltip when
 * the role may not do it. block: the reason an action on THIS admin is refused — role first, then self / last super.
 */
export function useTeamAccess() {
  const t = useTranslations('settings.deny')
  const access = useAccess()
  const me = useCurrentUser()
  const state = useStore()
  const selfId = me?.id ?? null
  const allowed = (action) => access.can(action)
  const reason = (action) => (allowed(action) ? null : (access.deny(action) ?? null))
  const block = (admin, action, opts) => {
    const r = reason(action)
    if (r) return r
    if (!admin || action === 'admin.password' || action === 'admin.resend' || action === 'admin.cancelInvite' || action === 'admin.resume') return null
    const b = adminChangeBlock(state, selfId, admin.id, opts)
    return b === 'self' || b === 'lastSuper' ? t(b) : null
  }
  return { role: access.role, sections: access.sections, matrix: access.matrix, canOpenSection: access.canOpenSection, selfId, allowed, reason, block }
}
