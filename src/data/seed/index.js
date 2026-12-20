// The demo seed (brief §6a): one moment in time, DEMO_TODAY = Thu 8 Rajab 1448 / 17 Dec 2026, 4:30 pm. All data is
// fictional. Schema: docs/WAVE1_SCHEMA.md · Figma rows: docs/WAVE1_MAP.md §6.
// Rows drawn in Figma come first in each list, word for word; extra fictional rows (marked in each file) make every
// count of things to act on compute from the store (navCounts(seedState()) === FIGMA_COUNTS).
// Platform totals ([P]) are not rows: they live in aggregates.json (AGGREGATES), outside the store.
import { admins } from './admins'
import { providers } from './providers'
import { users } from './users'
import { charities } from './charities'
import { bookings, tickets } from './bookings'
import { refunds, settlements } from './finance'
import { suppliers, facilities, supplyOrders, disputes, catalogue } from './supply'
import { banners, templates, campaigns, messages } from './growth'
import { shipments, zones } from './shipping'
import { conversations, followUps } from './noof'
import { audit, alerts, integrations } from './platform'
import aggregates from './aggregates.json'

export const SEED = {
  session: { userId: 'AD-01' },
  data: {
    admins,
    providers,
    users,
    charities,
    bookings,
    tickets,
    refunds,
    settlements,
    suppliers,
    facilities,
    supplyOrders,
    disputes,
    catalogue,
    banners,
    templates,
    campaigns,
    messages,
    shipments,
    zones,
    conversations,
    followUps,
    audit,
    alerts,
    integrations,
  },
}

/** Platform totals per module and period (read-only, never in the store). */
export const AGGREGATES = aggregates
