'use client'

// Wave 1 list pages (brief §5b/§5c): the real compact page top — header crumbs «الرئيسية › <page>», the tabs row
// (`?tab=` / Reports `?period=` tabs at the start, page actions at the end) — over a «نبنيها في الموجة N» Empty.
// Supply and Settings: actions-only row + the side section nav (Select below 1024) + body.
// The tab reads useSearchParams → its own Suspense boundary (static export); the fallback shows the default tab.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { ActionsRow, TabsRow } from '@/components/portal/page-top'
import { SectionNav } from '@/components/portal/section-nav'
import { useStore, shallowEqual } from '@/lib/store/use-store'
import { useCurrentRole } from '@/lib/domain/session'
import { MODULES, sectionHref } from './routes'
import { WaveEmpty, useResolveActions } from './placeholder-parts'

const openSettlementOf = (s) => (s.data.settlements ?? []).find((x) => x.status === 'open')?.id ?? null

/** Action specs for a module tab / section, with the context the specs need. */
function useActions(module, key) {
  const role = useCurrentRole()
  const openSettlement = useStore(openSettlementOf)
  const resolve = useResolveActions()
  const def = MODULES[module]
  return resolve(def.actions?.(key, { role, openSettlement }) ?? null)
}

function TabbedTop({ module, tab }) {
  const t = useTranslations('pages')
  const def = MODULES[module]
  const param = def.param ?? 'tab'
  const actions = useActions(module, tab)
  const tabs = def.tabs.map((value) => ({ value, label: t(`${module}.tabs.${value}`), href: `${def.href}?${param}=${value}` }))
  return (
    <>
      <TabsRow tabs={tabs} value={tab} label={t(`${module}.title`)} actions={actions} />
      <WaveEmpty icon={def.icon} title={t(`${module}.tabs.${tab}`)} wave={def.wave} />
    </>
  )
}

function TabFromQuery({ module }) {
  const def = MODULES[module]
  const query = useSearchParams().get(def.param ?? 'tab')
  const tab = def.tabs.includes(query) ? query : def.tabs[0]
  return <TabbedTop module={module} tab={tab} />
}

/** A module page: tabs from the query, or (no tabs) the actions-only row. */
export function ModulePage({ module }) {
  const t = useTranslations('pages')
  const tc = useTranslations('common')
  const def = MODULES[module]
  const actions = useActions(module, null)
  return (
    <div data-slot="module-page" data-module={module} className="flex flex-col gap-6">
      <PageCrumbs items={[{ label: tc('home'), href: '/' }, { label: t(`${module}.title`) }]} />
      {def.tabs ? (
        <React.Suspense fallback={<TabbedTop module={module} tab={def.tabs[0]} />}>
          <TabFromQuery module={module} />
        </React.Suspense>
      ) : (
        <>
          <ActionsRow actions={actions} />
          <WaveEmpty icon={def.icon} title={t(`${module}.title`)} wave={def.wave} />
        </>
      )}
    </div>
  )
}

/** Supply side-nav counts from the store (things to act on): suppliers waiting, open disputes, catalogue duplicates. */
const supplyCounts = (s) => ({
  suppliers: (s.data.suppliers ?? []).filter((x) => x.stage === 'new').length,
  disputes: (s.data.disputes ?? []).filter((x) => x.kind === 'dispute' && x.status === 'open').length,
  catalogue: (s.data.catalogue ?? []).filter((x) => x.status === 'duplicate').length,
})
const noCounts = () => null

/**
 * Supply / Settings: `/<module>/<section>` (the bare module URL shows the first section). visible: the section keys
 * the side nav lists (Settings per role, roles.js settingsSectionsFor), default all.
 */
export function SectionPage({ module, section, visible }) {
  const t = useTranslations('pages')
  const tc = useTranslations('common')
  const def = MODULES[module]
  const key = def.sections.some((s) => s.key === section) ? section : def.sections[0].key
  const counts = useStore(module === 'supply' ? supplyCounts : noCounts, shallowEqual)
  const actions = useActions(module, key)
  const label = t(`${module}.sections.${key}`)
  const items = def.sections.filter((s) => !visible || visible.includes(s.key) || s.key === key).map((s) => ({ key: s.key, icon: s.icon, label: t(`${module}.sections.${s.key}`), count: counts?.[s.key], href: sectionHref(module, s.key) }))
  return (
    <div data-slot="module-page" data-module={module} data-section={key} className="flex flex-col gap-6">
      <PageCrumbs items={[{ label: tc('home'), href: '/' }, { label: t(`${module}.title`), href: def.href }, { label }]} />
      <ActionsRow actions={actions} />
      <div className="flex min-w-0 gap-6 max-lg:flex-col">
        <SectionNav items={items} value={key} />
        <WaveEmpty icon={def.sections.find((s) => s.key === key).icon} title={label} wave={def.wave} />
      </div>
    </div>
  )
}
