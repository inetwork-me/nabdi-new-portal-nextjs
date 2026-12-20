// Which detail route a record opens (one rule for search, lists and the static export's pre-rendered ids).
export const REQUEST_STAGES = {
  providers: ['new', 'contract', 'rejected'],
  charities: ['new', 'rejected'],
  suppliers: ['new', 'returned', 'rejected'],
}
export const isRequest = (collection, rec) => REQUEST_STAGES[collection]?.includes(rec?.stage) ?? false

const enc = encodeURIComponent

/** collection + record → href (without locale), or null. */
export function recordHref(collection, rec) {
  const id = enc(rec.id)
  switch (collection) {
    case 'users': return `/users/${id}`
    case 'providers': return isRequest('providers', rec) ? `/providers/requests/${id}` : `/providers/${id}`
    case 'charities': return isRequest('charities', rec) ? `/charities/requests/${id}` : `/charities/${id}`
    case 'bookings': return rec.kind === 'pharmacy' || /^OR-/.test(rec.id) ? `/bookings/orders/${id}` : `/bookings/${id}`
    case 'tickets': return `/bookings/tickets/${id}`
    case 'refunds': return `/bookings/refunds/${id}`
    case 'settlements': return `/finance/settlements/${id}`
    case 'suppliers': return isRequest('suppliers', rec) ? `/supply/suppliers/requests/${id}` : `/supply/suppliers/${id}`
    case 'facilities': return `/supply/facilities/${id}`
    case 'supplyOrders': return `/supply/orders/${id}`
    case 'disputes': return `/supply/disputes/${id}`
    case 'banners': return `/banners/${id}/edit`
    case 'templates': return `/notifications/templates/${id}`
    case 'messages': return `/notifications/messages/${id}`
    case 'campaigns': return rec.status === 'draft' ? `/notifications/campaigns/new?draft=${id}` : `/notifications/campaigns/${id}`
    case 'shipments': return `/shipping/${id}`
    case 'conversations': return `/noof/${id}`
    case 'audit': return `/settings/audit/${id}`
    case 'admins': return `/settings/team/${id}`
    default: return null
  }
}
