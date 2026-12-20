'use client'

// Header search records (brief §5a Portal Header; WAVE1_MAP §7: the dialog isn't drawn, a filled gap from DS parts).
// «دوّر على مزود أو مستخدم» / "Search providers or users" + ⌘K open the DS Command dialog (DashboardHeader); this hook
// returns its record groups: users, providers, charities, bookings & orders (+ tickets, refunds), finance settlements,
// banners, shipments, Noof conversations, Supply suppliers and the admin team, searched by id or by name (AR and EN,
// incl. linked names: a booking finds its patient and provider). Grouped by module, at most 5 per group, only the
// modules the current role can open. Each result opens its detail route (src/lib/id-fallback.js DETAIL_ROUTES).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useStore } from '@/lib/store/use-store'
import { useCurrentRole } from '@/lib/domain/session'
import { canOpen } from '@/lib/domain/roles'
import { NAV_GROUPS } from '@/components/portal/nav-config'
import { pick } from '@/lib/format'

const MAX = 5
const enc = encodeURIComponent

/** Arabic-insensitive, case-insensitive text for matching (alef forms, taa marbuta, alef maqsura, harakat, tatweel). */
export function norm(s) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim()
}

/** Bilingual { ar, en }, a plain string, or a person { name } → its strings. */
function texts(v) {
  if (!v) return []
  if (typeof v === 'string') return [v]
  if (typeof v === 'object') {
    if ('ar' in v || 'en' in v) return [v.ar, v.en].filter(Boolean)
    if (v.name) return texts(v.name)
  }
  return []
}

const OWN_KEYS = ['name', 'title', 'subject', 'patient', 'patientName', 'facility', 'facilityName', 'supplier', 'supplierName', 'week']
const LINKS = { userId: 'users', providerId: 'providers', facilityId: 'facilities', supplierId: 'suppliers', charityId: 'charities' }

/**
 * What the search covers: collection → module (role access, group, icon) and its detail href.
 * Order = group order in the dialog (sidebar order).
 */
export const SEARCH_SOURCES = [
  { collection: 'users', module: 'users', href: (r) => `/users/${enc(r.id)}` },
  {
    collection: 'providers',
    module: 'providers',
    href: (r) => (['new', 'contract'].includes(r.stage) ? `/providers/requests/${enc(r.id)}` : `/providers/${enc(r.id)}`),
  },
  { collection: 'charities', module: 'charities', href: (r) => (r.stage === 'new' ? `/charities/requests/${enc(r.id)}` : `/charities/${enc(r.id)}`) },
  {
    collection: 'bookings',
    module: 'bookings',
    href: (r) => (r.kind === 'pharmacy' || /^OR-/.test(r.id) ? `/bookings/orders/${enc(r.id)}` : `/bookings/${enc(r.id)}`),
  },
  { collection: 'tickets', module: 'bookings', icon: 'ticket', href: (r) => `/bookings/tickets/${enc(r.id)}` },
  { collection: 'refunds', module: 'bookings', icon: 'money-recive', href: (r) => `/bookings/refunds/${enc(r.id)}` },
  { collection: 'settlements', module: 'finance', href: (r) => `/finance/settlements/${enc(r.id)}` },
  { collection: 'banners', module: 'banners', href: (r) => `/banners/${enc(r.id)}/edit` },
  { collection: 'shipments', module: 'shipping', href: (r) => `/shipping/${enc(r.id)}` },
  { collection: 'conversations', module: 'noof', href: (r) => `/noof/${enc(r.id)}` },
  {
    collection: 'suppliers',
    module: 'supply',
    href: (r) => (r.stage === 'new' ? `/supply/suppliers/requests/${enc(r.id)}` : `/supply/suppliers/${enc(r.id)}`),
  },
  { collection: 'admins', module: 'settings', icon: 'security-user', heading: 'admins', href: (r) => `/settings/team/${enc(r.id)}` },
]

const NAV = Object.fromEntries(NAV_GROUPS.flatMap((g) => g.items).map((i) => [i.module, i]))

/** The record's own name (or its linked person / provider), for the label. */
function ownLabel(rec, data) {
  for (const k of OWN_KEYS) if (texts(rec[k]).length) return typeof rec[k] === 'object' && rec[k].name ? rec[k].name : rec[k]
  for (const [k, coll] of Object.entries(LINKS)) {
    const linked = rec[k] && data[coll]?.find((x) => x.id === rec[k])
    if (linked && texts(linked.name).length) return linked.name
  }
  return null
}

function haystack(rec, data) {
  const out = [rec.id]
  for (const k of OWN_KEYS) out.push(...texts(rec[k]))
  for (const [k, coll] of Object.entries(LINKS)) {
    if (!rec[k]) continue
    out.push(rec[k])
    const linked = data[coll]?.find((x) => x.id === rec[k])
    if (linked) out.push(...texts(linked.name))
  }
  return out.map(norm)
}

/** Pure search: (data, query, role, locale, headings) → DashboardHeader `searchResults` groups. */
export function searchRecords(data, query, role, locale, headings = {}) {
  const q = norm(query)
  if (!q) return []
  const groups = new Map()
  for (const src of SEARCH_SOURCES) {
    if (!canOpen(role, src.module)) continue
    const hits = []
    for (const rec of data[src.collection] ?? []) {
      if (!rec?.id) continue
      const id = norm(rec.id)
      // 0 exact id · 1 id starts with · 2 id or a name contains
      const rank = id === q ? 0 : id.startsWith(q) ? 1 : haystack(rec, data).some((s) => s.includes(q)) ? 2 : -1
      if (rank < 0) continue
      const name = ownLabel(rec, data)
      hits.push({
        rank,
        key: `${src.collection}:${rec.id}`,
        icon: src.icon ?? NAV[src.module]?.icon ?? 'search-normal-1',
        label: name ? pick(name, locale) : rec.id,
        meta: name ? rec.id : null,
        href: src.href(rec),
      })
    }
    if (!hits.length) continue
    const key = src.heading ?? src.module
    const group = groups.get(key) ?? { key, heading: headings[key] ?? pick(NAV[src.module]?.label, locale), items: [] }
    group.items.push(...hits)
    groups.set(key, group)
  }
  return [...groups.values()].map((g) => ({
    ...g,
    items: g.items
      .sort((a, b) => a.rank - b.rank) // stable: seed order within a rank
      .slice(0, MAX)
      .map(({ key, icon, label, meta, href }) => ({ key, icon, label, meta, href })),
  }))
}

/** (query) → [{ key, heading, items: [{ key, icon, label, meta, href }] }] for DashboardHeader `searchResults`. */
export function usePortalSearch() {
  const data = useStore((s) => s.data)
  const role = useCurrentRole()
  const locale = useLocale()
  const t = useTranslations('shell.search.groups')
  return React.useCallback((query) => searchRecords(data, query, role, locale, { admins: t('admins') }), [data, role, locale, t])
}
