'use client'

// Shipping & delivery `/shipping?tab=shipments|late|zones|settings` (file C page 1002:4, tabs 1017:53; WAVE8_MAP §1–2,
// §8, §17). Crumb «الرئيسية › الشحن والتوصيل» / "Home › Shipping & delivery" (no title block, brief §5b), then the
// tab's own tabs row + content. Default tab = shipments; ?state=loading|error (every tab) and ?state=empty (Late) force
// those states.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { shippingTab } from '@/lib/domain/shipping'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { ShipLoading } from '../shared'
import { LateTab, ShipmentsTab } from '../list'
import { ZonesTab } from '../zones'
import { SettingsTab } from '../settings'

export function ShippingPage() {
  const tc = useTranslations('common')
  const tp = useTranslations('pages.shipping')
  return (
    <div data-slot="shipping-page" className="flex flex-col gap-6 max-lg:gap-4">
      <PageCrumbs items={[{ label: tc('home'), href: '/' }, { label: tp('title') }]} />
      <React.Suspense fallback={<ShipLoading stats />}>
        <FromQuery />
      </React.Suspense>
    </div>
  )
}

function FromQuery() {
  const sp = useSearchParams()
  const tab = shippingTab(sp.get('tab'))
  const forced = sp.get('state')
  if (tab === 'late') return <LateTab key={tab} forced={forced} />
  if (tab === 'zones') return <ZonesTab key={tab} forced={forced} />
  if (tab === 'settings') return <SettingsTab key={tab} forced={forced} />
  return <ShipmentsTab key={tab} forced={forced} />
}
