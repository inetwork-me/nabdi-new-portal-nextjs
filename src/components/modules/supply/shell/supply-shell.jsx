'use client'

// Nabdi Supply shell `/supply` (= Overview) and `/supply/<section>` (B page 1002:4, 1025:55 …; WAVE6_MAP §0–§1).
// Crumbs «الرئيسية › نبضي للتوريد › <section>» / "Home › Nabdi Supply › <section>" (EN crumb "Commissions &
// settlements", side nav "Commissions"); no title block (brief §5b). Then the actions-only row (filled by the section
// through <SupplyActions>, portalled) and, ≥ 1024, the side nav card (w 248) on the start side + the section body; below
// 1024 the side nav becomes Field «القسم» + Select. Side nav counts [2] [1] [3] = supplyBadgeCounts (store).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useStore, shallowEqual } from '@/lib/store/use-store'
import { supplyBadgeCounts } from '@/lib/domain/supply'
import { SUPPLY_SECTIONS, supplySection } from '@/lib/domain/supply-sections'
import { PageCrumbs, compactTrail } from '@/components/portal/app-shell/page-crumbs'
import { SectionNav } from '@/components/portal/section-nav'
import { SupplyActionsSlot } from '../shared/top'
import { useSettleLapsed } from '../shared/settle'

/** Side nav icons (WAVE6_MAP §1, placeholder routes.js supply.sections). */
export const SECTION_ICONS = {
  overview: 'category',
  facilities: 'hospital',
  suppliers: 'box',
  orders: 'receipt-2',
  disputes: 'danger',
  commissions: 'percentage-square',
  catalogue: 'document-text',
  noof: 'message-text',
}

export const sectionHref = (key) => `/supply/${key}`

export function SupplyShell({ section, children }) {
  const t = useTranslations('supply')
  const tc = useTranslations('common')
  const key = supplySection(section)
  const counts = useStore(supplyBadgeCounts, shallowEqual)
  const [slot, setSlot] = React.useState(null)
  useSettleLapsed()
  const items = SUPPLY_SECTIONS.map((k) => ({ key: k, icon: SECTION_ICONS[k], label: t(`nav.${k}`), count: counts?.[k], href: sectionHref(k) }))
  return (
    <SupplyActionsSlot.Provider value={slot}>
      <div data-slot="supply-page" data-section={key} className="flex flex-col gap-6">
        <PageCrumbs items={compactTrail([{ label: tc('home'), href: '/' }, { label: t('title'), href: '/supply' }, { label: t(`crumbs.${key}`) }])} />
        <div ref={setSlot} data-slot="tabs-row" className="flex min-h-9 min-w-0 items-center justify-end gap-4" />
        <div className="flex min-w-0 gap-6 max-lg:flex-col">
          <SectionNav items={items} value={key} wrap data-testid="supply-section-nav" />
          <div data-slot="supply-section" className="flex min-w-0 flex-1 flex-col gap-6">
            {children}
          </div>
        </div>
      </div>
    </SupplyActionsSlot.Provider>
  )
}
