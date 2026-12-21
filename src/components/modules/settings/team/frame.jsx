'use client'

// Settings section frame (A 46:4376 / 46:5114 / 48:6936; WAVE9_MAP §1): crumbs «الرئيسية › الإعدادات › <section>[ › …]»,
// the actions-only row (no tabs, page actions at the end), then ≥ 1024 the side section nav card (w 248) at the reading
// start + the body (848); below 1024 the nav becomes Field «القسم» + Select over the body. The nav lists only the
// sections the role opens (roles.js settingsSectionsFor); without any (own profile for most roles) it is left out.
// Shared by Admin team, Roles and the admin page (builder A). The lead may lift it into settings/shell.
import { useTranslations } from 'next-intl'
import { PageCrumbs, compactTrail } from '@/components/portal/app-shell/page-crumbs'
import { ActionsRow } from '@/components/portal/page-top'
import { SectionNav } from '@/components/portal/section-nav'
import { MODULES, sectionHref } from '@/components/modules/placeholder/routes'

/**
 * section: the active nav key. sections: visible keys (role). crumbs: extra crumbs after the section ([{ label }]); null
 * = default. ownCrumbs: replace the whole trail. actions: PageActions spec.
 */
export function SettingsFrame({ section, sections = [], crumbs, ownCrumbs, actions, slot, children, ...props }) {
  const t = useTranslations('pages')
  const tc = useTranslations('common')
  const def = MODULES.settings
  const label = t(`settings.sections.${section}`)
  const trail = ownCrumbs ?? [
    { label: tc('home'), href: '/' },
    { label: t('settings.title'), href: def.href },
    ...(crumbs?.length ? [{ label, href: sectionHref('settings', section) }, ...crumbs] : [{ label }]),
  ]
  const visible = sections.includes(section) ? sections : []
  const items = def.sections.filter((s) => visible.includes(s.key)).map((s) => ({ key: s.key, icon: s.icon, label: t(`settings.sections.${s.key}`), href: sectionHref('settings', s.key) }))
  return (
    <div data-slot={slot ?? 'settings-page'} data-section={section} className="flex flex-col gap-6" {...props}>
      <PageCrumbs items={compactTrail(trail.map((c, i) => (i === trail.length - 1 ? { label: c.label } : c)))} />
      <ActionsRow actions={actions} />
      <div className="flex min-w-0 gap-6 max-lg:flex-col max-lg:gap-4">
        {items.length > 0 && <SectionNav items={items} value={section} data-testid="settings-section-nav" />}
        <div data-slot="settings-section" className="flex min-w-0 flex-1 flex-col gap-6 max-lg:gap-4">
          {children}
        </div>
      </div>
    </div>
  )
}
