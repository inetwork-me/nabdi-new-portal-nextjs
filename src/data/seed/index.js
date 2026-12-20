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
import { refunds, settlements, rules } from './finance'
import { suppliers, facilities, supplyOrders, disputes, catalogue, supplySettlements, supplyNoof } from './supply'
import { banners, templates, notificationMatrix, campaigns, messages } from './growth'
import { shipments, zones, shippingSettings } from './shipping'
import { conversations, followUps, noofSettings, noofKnowledge } from './noof'
import { audit, alerts, integrations } from './platform'
import { roleMatrix, cities, invoiceSettings, alertPrefs, supportRequests } from './settings'
import aggregates from './aggregates.json'
// Wave 2 slices (one per builder): extra fields merged into the provider records by id.
import { PROVIDER_PROFILES } from './provider-profiles'
import { PROVIDER_REQUESTS } from './provider-requests'
// Wave 3 slices (one per builder).
import { USER_PROFILES } from './user-profiles'
import { CHARITY_PROFILES } from './charity-profiles'
import { CHARITY_REQUESTS } from './charity-requests'
// Wave 4 slices (one per builder).
import { BOOKING_DETAILS } from './booking-details'
import { TICKET_DETAILS } from './ticket-details'
import { REFUND_DETAILS } from './refund-details'

const withSlices = (list, ...slices) => list.map((p) => Object.assign({}, p, ...slices.map((s) => s[p.id] ?? {})))

export const SEED = {
  session: { userId: 'AD-01' },
  data: {
    admins,
    providers: withSlices(providers, PROVIDER_PROFILES, PROVIDER_REQUESTS),
    users: withSlices(users, USER_PROFILES),
    charities: withSlices(charities, CHARITY_PROFILES, CHARITY_REQUESTS),
    bookings: withSlices(bookings, BOOKING_DETAILS),
    tickets: withSlices(tickets, TICKET_DETAILS),
    refunds: withSlices(refunds, REFUND_DETAILS),
    settlements,
    rules,
    settlementCharges: [],
    supplyCharges: [],
    suppliers,
    facilities,
    supplyOrders,
    disputes,
    catalogue,
    // Wave 6: supplier week settlements (separate from Finance ST-) and Noof for Supply settings.
    supplySettlements,
    supplyNoof,
    banners,
    templates,
    // Wave 7: the notification matrix (8 events × App / SMS / WhatsApp / Email; WAVE7_MAP §12.5).
    notificationMatrix,
    campaigns,
    messages,
    shipments,
    zones,
    // Wave 8: Shipping › Settings, Noof › Settings (rules, hours, WhatsApp) and Noof's answers & knowledge (KN-).
    shippingSettings,
    conversations,
    followUps,
    noofSettings,
    noofKnowledge,
    audit,
    alerts,
    integrations,
    // Wave 9: Settings › Roles matrix (the access source), Cities, VAT & invoices, My alerts switches, Help requests.
    roleMatrix,
    cities,
    invoiceSettings,
    alertPrefs,
    supportRequests,
  },
}

/** Platform totals per module and period (read-only, never in the store). */
export const AGGREGATES = aggregates
