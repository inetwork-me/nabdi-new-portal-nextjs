'use client'

// Shipping & delivery `/shipping?tab=shipments|late|zones|settings` (file C page 1002:4, tabs 1017:53; WAVE8_MAP §1–2,
// §8, §17). Crumb «الرئيسية › الشحن والتوصيل» / "Home › Shipping & delivery" (no title block, brief §5b), then the
// tab's own tabs row + content. Default tab = shipments; ?state=loading|error (every tab) and ?state=empty (Late) force
// those states.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { shippingTab } from '@/lib/domain/shipping'
import { PageCrumbs, compactTrail } from '@/components/portal/app-shell/page-crumbs'
import { ShipLoading } from '../shared'
import { LateTab, ShipmentsTab } from '../list'
import { ZonesTab } from '../zones'
import { SettingsTab } from '../settings'

export function ShippingPage() {
  return (
    <div data-slot="shipping-page" className="flex flex-col gap-6 max-lg:gap-4">
      <React.Suspense fallback={<ShipLoading stats />}>
        <FromQuery />
      </React.Suspense>
    </div>
  )
}

function FromQuery() {
  const sp = useSearchParams()
  const tab = shippingTab(sp.get('tab'))
  const tc = useTranslations('common')
  const tp = useTranslations('pages.shipping')
  // 768: «module › <tab>» without «الرئيسية» (file C frames, WAVE10 §3.3d); 1440: «الرئيسية › <module>».
  const crumbs = compactTrail([{ label: tc('home'), href: '/' }, { label: tp('title') }], { tab: tp(`tabs.${tab}`), href: '/shipping' })
  const forced = sp.get('state')
  let body
  if (tab === 'late') body = <LateTab key={tab} forced={forced} />
  else if (tab === 'zones') body = <ZonesTab key={tab} forced={forced} />
  else if (tab === 'settings') body = <SettingsTab key={tab} forced={forced} />
  else body = <ShipmentsTab key={tab} forced={forced} />
  return (
    <>
      <PageCrumbs items={crumbs} />
      {body}
    </>
  )
}
