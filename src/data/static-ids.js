// Ids pre-rendered by the static export (generateStaticParams). Every detail route also gets the `_` placeholder that the
// 404.html id fallback opens for records created in the browser (src/lib/id-fallback.js).
import { SEED } from './seed'
import { PLACEHOLDER } from '@/lib/id-fallback'
import { isRequest } from '@/lib/domain/record-href'

const d = SEED.data
const ids = (list = [], f = () => true) => list.filter(f).map((x) => x.id)

/** route key → seeded ids. Keys match the detail routes in id-fallback.js. */
export const ROUTE_IDS = {
  providerRequests: () => ids(d.providers, (p) => isRequest('providers', p)),
  providers: () => ids(d.providers, (p) => !isRequest('providers', p)),
  users: () => ids(d.users),
  charityRequests: () => ids(d.charities, (c) => isRequest('charities', c)),
  charities: () => ids(d.charities, (c) => !isRequest('charities', c)),
  bookings: () => ids(d.bookings, (b) => b.kind !== 'pharmacy'),
  orders: () => ids(d.bookings, (b) => b.kind === 'pharmacy'),
  tickets: () => ids(d.tickets),
  refunds: () => ids(d.refunds),
  // ST-1448-29 is created by the run at Wafeq posting (settlement-run.js ensureNextWeek); pre-render it.
  settlements: () => [...ids(d.settlements), 'ST-1448-29'],
  supplierRequests: () => ids(d.suppliers, (s) => isRequest('suppliers', s)),
  // Every supplier, requests included: an approved request (SP-0318, SP-0315) moves to /supply/suppliers/<id>.
  suppliers: () => ids(d.suppliers),
  facilities: () => ids(d.facilities),
  supplyOrders: () => ids(d.supplyOrders),
  disputes: () => ids(d.disputes), // DR- disputes and RT- returns share /supply/disputes/[id]
  banners: () => ids(d.banners),
  templates: () => ids(d.templates),
  messages: () => ids(d.messages),
  // Wave 7: /notifications/campaigns/[id] (CP-0091 and later are made in the browser → the `_` page).
  campaigns: () => ids(d.campaigns),
  shipments: () => ids(d.shipments),
  conversations: () => ids(d.conversations),
  audit: () => ids(d.audit),
  admins: () => ids(d.admins),
}

/** [{ id }] for a route key, seeded ids + the placeholder. */
export function staticIds(key, param = 'id') {
  const list = ROUTE_IDS[key]?.() ?? []
  return [...new Set([...list, PLACEHOLDER])].map((v) => ({ [param]: v }))
}

/** Statements: every (settlement, provider line) pair + placeholders. */
export function statementParams() {
  const out = [{ id: PLACEHOLDER, providerId: PLACEHOLDER }]
  for (const s of d.settlements ?? []) for (const l of s.lines ?? []) out.push({ id: s.id, providerId: l.providerId })
  return out
}

