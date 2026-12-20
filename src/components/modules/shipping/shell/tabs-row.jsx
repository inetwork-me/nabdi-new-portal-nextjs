'use client'

// The Shipping tabs row (C 1017:53; WAVE8_MAP §1, §2): Tabs Segmented «الشحنات · المتأخرة · المناطق والرسوم ·
// الإعدادات» at the start (768: short «المناطق»), the tab's page actions at the end (PageActions: primary rightmost in
// AR, last in EN). Export (Outline, Shipments / Late) is hidden below 1024 (no Export at 768, lead decision 13 / §17).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { SHIPPING_TABS } from '@/lib/domain/shipping'
import { TabsRow } from '@/components/portal/page-top'

export function ShippingTabsRow({ tab, actions }) {
  const tp = useTranslations('pages.shipping.tabs')
  const ts = useTranslations('shipping.tabsShort')
  const t = useTranslations('shipping')
  const tabs = SHIPPING_TABS.map((v) => ({
    value: v,
    href: `/shipping?tab=${v}`,
    label: (
      <>
        <span className="max-lg:hidden">{tp(v)}</span>
        <span className="lg:hidden">{ts(v)}</span>
      </>
    ),
  }))
  return <TabsRow tabs={tabs} value={tab} label={t('tabsLabel')} actions={actions} className="max-lg:[&_[data-tour=page-export]]:hidden" />
}
