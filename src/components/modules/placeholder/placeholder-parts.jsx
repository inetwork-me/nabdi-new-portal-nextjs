'use client'

// Shared parts of the Wave 1 placeholder pages: action resolution (role-only actions disabled with the role tooltip,
// brief §6b), the "coming in Wave N" Empty card, the loading card and the record Not found state.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { notify } from '@/components/nabdi/notify'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { SkeletonCard } from '@/components/ui/skeleton'
import { useCurrentRole, useRoleMatrix } from '@/lib/domain/session'
import { can } from '@/lib/domain/roles'
import { roleTooltipText } from '@/lib/domain/role-tooltips'

/** spec → PageTop action ({ label, icon, compactIcon, href | onClick, disabledReason }). */
export function useResolveActions() {
  const t = useTranslations('pages')
  const tc = useTranslations('common')
  const tip = useTranslations('pages.roleTips')
  const locale = useLocale()
  const role = useCurrentRole()
  const matrix = useRoleMatrix()
  return React.useCallback(
    (specs) => {
      if (!specs) return null
      const one = (spec) => {
        if (!spec) return undefined
        const allowed = spec.action ? can(role, spec.action, matrix) : spec.roles ? spec.roles.includes(role) : true
        return {
          label: t(spec.label),
          icon: spec.icon,
          compactIcon: spec.compactIcon,
          href: allowed ? spec.href : undefined,
          // The flow behind the button arrives with its module wave.
          onClick: allowed && !spec.href ? () => notify.info(tc('comingSoon')) : undefined,
          disabledReason: allowed ? undefined : spec.action ? roleTooltipText(spec.action, role, matrix, tip, locale) : t(`deny.${spec.deny}`),
        }
      }
      return { export: one(specs.export), secondary: one(specs.secondary), primary: one(specs.primary) }
    },
    [t, tc, tip, locale, role, matrix],
  )
}

/** The page body until its wave: a Card with the DS Empty «نبنيها في الموجة N». */
export function WaveEmpty({ icon, title, wave, className }) {
  const t = useTranslations('pages')
  return (
    <Card data-slot="wave-placeholder" className={className ?? 'min-w-0 flex-1 items-center justify-center py-12'}>
      <Empty icon={icon} title={title} description={t('wave', { n: wave })} />
    </Card>
  )
}

export function LoadingCard() {
  const t = useTranslations('common.states')
  return <SkeletonCard label={t('loading')} className="min-h-60" />
}

/** A detail id that isn't in the store. back: the list the record belongs to. */
export function RecordNotFound({ id, back }) {
  const t = useTranslations('pages.notFound')
  return (
    <Card data-slot="record-not-found" className="items-center justify-center py-12">
      <Empty
        icon="search-status"
        title={t('title')}
        description={t.rich('body', { id, ltr: (chunks) => <bdi dir="ltr">{chunks}</bdi> })}
        action={
          back && (
            <Button variant="outline" asChild className="max-md:h-11">
              <Link href={back}>{t('back')}</Link>
            </Button>
          )
        }
      />
    </Card>
  )
}
