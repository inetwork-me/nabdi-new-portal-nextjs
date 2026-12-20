'use client'

// `/supply` and `/supply/<section>`: the shell + the section body. Overview, Orders, Commissions & settlements and Noof
// for Supply are built here (supply/sections); Facilities + Suppliers come from supply/suppliers (builder B), Disputes &
// returns + Unified catalogue from supply/disputes and supply/catalogue (builder C). Disputes and Catalogue place their
// own page actions through <SupplyActions>; the Suppliers body gets its Invite primary here (builder B's contract).
import { supplySection } from '@/lib/domain/supply-sections'
import { CommissionsSection, NoofSection, OrdersSection, OverviewSection } from '../sections'
import { FacilitiesSection, SuppliersSection, useSupplierInvite, useSuppliersExportAction } from '../suppliers'
import { DisputesSection } from '../disputes'
import { CatalogueSection } from '../catalogue'
import { SupplyActions } from '../shared'
import { SupplyShell } from './supply-shell'

function SuppliersBody() {
  const invite = useSupplierInvite()
  const exportAction = useSuppliersExportAction()
  return (
    <>
      <SupplyActions actions={{ export: exportAction, primary: invite.action }} />
      <SuppliersSection />
      {invite.dialog}
    </>
  )
}

const BODY = {
  overview: OverviewSection,
  facilities: FacilitiesSection,
  suppliers: SuppliersBody,
  orders: OrdersSection,
  disputes: DisputesSection,
  commissions: CommissionsSection,
  catalogue: CatalogueSection,
  noof: NoofSection,
}

export function SupplyPage({ section }) {
  const key = supplySection(section)
  const Body = BODY[key]
  return (
    <SupplyShell section={key}>
      <Body />
    </SupplyShell>
  )
}
