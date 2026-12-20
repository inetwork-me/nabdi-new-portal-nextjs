// Ids pre-rendered by the static export (generateStaticParams). Every detail route also gets the `_` placeholder that the
// 404.html id fallback opens for records created in the browser (src/lib/id-fallback.js).
import { SEED } from './seed'
import { PLACEHOLDER } from '@/lib/id-fallback'

const d = SEED.data
const ids = (list = [], f = () => true) => list.filter(f).map((x) => x.id)

/** route key → seeded ids. Keys match the detail routes in id-fallback.js. */
export const ROUTE_IDS = {
  providerRequests: () => ids(d.providers, (p) => ['new', 'contract', 'rejected'].includes(p.stage)),
  providers: () => ids(d.providers, (p) => ['active', 'suspended'].includes(p.stage)),
  users: () => ids(d.users),
  charityRequests: () => ids(d.charities, (c) => ['new', 'rejected'].includes(c.stage)),
  charities: () => ids(d.charities, (c) => ['approved', 'suspended'].includes(c.stage)),
  bookings: () => ids(d.bookings, (b) => b.kind !== 'pharmacy'),
  orders: () => ids(d.bookings, (b) => b.kind === 'pharmacy'),
  tickets: () => ids(d.tickets),
  refunds: () => ids(d.refunds),
  settlements: () => ids(d.settlements),
  supplierRequests: () => ids(d.suppliers, (s) => ['new', 'returned', 'rejected'].includes(s.stage)),
  suppliers: () => ids(d.suppliers, (s) => ['approved', 'suspended'].includes(s.stage)),
  facilities: () => ids(d.facilities),
  supplyOrders: () => ids(d.supplyOrders),
  disputes: () => ids(d.disputes),
  banners: () => ids(d.banners),
  templates: () => ids(d.templates),
  messages: () => ids(d.messages),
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

