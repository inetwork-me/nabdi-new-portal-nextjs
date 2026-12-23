// Wave 1 demo seed: counts compute from the store, ids are unique and linked, every status has AR + EN labels,
// and the ST-1448-28 money adds up (brief §6a, §6c; docs/WAVE1_SCHEMA.md, docs/WAVE1_MAP.md).
import { describe, expect, it } from 'vitest'
import { SEED, AGGREGATES } from '@/data/seed'
import { seedState } from '@/lib/store/store'
import { navCounts, FIGMA_COUNTS } from '@/lib/domain/counts'
import { providerStatement, settlementTotals } from '@/lib/domain/settlement'
import { sar } from '@/lib/money'
import { DEMO_NOW } from '@/lib/clock'
import { fromHijri } from '@/lib/dates'
import arData from '../../messages/ar/data.json'
import enData from '../../messages/en/data.json'

const d = SEED.data
const HOUR = 3600 * 1000
const nowMs = new Date(DEMO_NOW).getTime()
const count = (list, f) => list.filter(f).length

/** collection → id pattern (WAVE1_SCHEMA). */
const ID_PATTERNS = {
  admins: /^AD-\d{2}$/,
  providers: /^PR-\d{4}$/,
  users: /^U-\d{5}$/,
  charities: /^CHR-\d{4}$/,
  bookings: /^(BK-\d{5}|HC-\d{4}|OR-\d{5})$/,
  tickets: /^NB-T-\d{4}$/,
  refunds: /^RF-\d{4}$/,
  settlements: /^ST-1448-\d{2}$/,
  suppliers: /^SP-\d{4}$/,
  facilities: /^FC-\d{4}$/,
  supplyOrders: /^SO-\d{5}$/,
  disputes: /^(DR|RT)-\d{4}$/,
  catalogue: /^CT-\d{4}$/,
  banners: /^BN-\d{4}$/,
  templates: /^TP-\d{3}$/,
  campaigns: /^CP-\d{4}$/,
  messages: /^MS-\d{7}$/,
  shipments: /^SH-\d{5}$/,
  zones: /^ZN-\d{2}$/,
  conversations: /^NF-\d{5}$/,
  followUps: /^FU-\d{5}$/,
  audit: /^AU-\d{5}$/,
  alerts: /^AL-\d{3}$/,
}

/** Which collection an id belongs to, by its prefix. */
function collectionOf(id) {
  return Object.keys(ID_PATTERNS).find((c) => ID_PATTERNS[c].test(id))
}
const ANY_ID = /^(AD|PR|U|CHR|BK|HC|OR|NB-T|RF|ST|SP|FC|SO|DR|RT|CT|BN|TP|CP|MS|SH|ZN|NF|FU|AU|AL)-[\d-]+$/
const NOT_LINKS = new Set(['id', 'orderRef']) // orderRef = drawn waybill order number (text)

describe('seed counts (Figma 4 · 1 · 3 · 1 · 3 · 12 · 3)', () => {
  it('navCounts(seedState()) === FIGMA_COUNTS', () => expect(navCounts(seedState())).toEqual(FIGMA_COUNTS))
  it('signed in as Reem AD-01; Sara is AD-07', () => {
    expect(SEED.session.userId).toBe('AD-01')
    expect(d.admins).toHaveLength(10)
    expect(d.admins.find((a) => a.id === 'AD-07').name.en).toBe('Sara Al-Anazi')
    expect(count(d.admins, (a) => a.status === 'invited')).toBe(1)
    expect(count(d.admins, (a) => a.status === 'paused')).toBe(1)
  })
  it('the [A] stats compute from the rows', () => {
    const open = d.tickets.filter((t) => t.status !== 'resolved')
    expect(open).toHaveLength(24) // «تذاكر مفتوحة 23» + V1.5 NB-T-2327
    expect(count(open, (t) => t.createdAt.startsWith('2026-12-17'))).toBe(9) // «8 منها جديدة اليوم» + NB-T-2327 (user 2026-12-23)
    expect(count(open, (t) => new Date(t.dueAt).getTime() < nowMs)).toBe(1) // «متأخرة 1»
    const nb2309 = d.tickets.find((t) => t.id === 'NB-T-2309')
    expect(nb2309.status).toBe('escalated')
    expect((nowMs - new Date(nb2309.dueAt).getTime()) / 60000).toBe(110) // Figma B 1007:4890: 24 h from 7 Rajab 2:40 pm; at 4:30 pm = 1 h 50 min over (Figma's «40 دقيقة» is computed instead)
    expect((new Date(d.tickets.find((t) => t.id === 'NB-T-2304').dueAt).getTime() - nowMs) / 60000).toBe(212) // opened 6 Rajab 8:02 pm (B 1007:3656) → 3 h 32 min left, shown «باقي 3 ساعات»
    expect(count(d.providers, (p) => p.stage === 'new' && p.status === 'missingDocs')).toBe(2)
    expect(count(d.providers, (p) => p.stage === 'contract')).toBe(2)
    expect(count(d.providers, (p) => p.stage === 'suspended')).toBe(0)
    expect(count(d.users, (u) => u.status === 'blocked')).toBe(7)
    expect(count(d.refunds, (r) => r.status === 'waitingFinance')).toBe(2)
    expect(count(d.refunds, (r) => r.status === 'waitingManager')).toBe(1)
    expect(count(d.bookings, (b) => b.kind === 'pharmacy' && b.status === 'late')).toBe(3)
    expect(count(d.bookings, (b) => b.kind === 'pharmacy' && b.status === 'incomplete')).toBe(2)
    expect(count(d.bookings, (b) => b.kind === 'homeVisit' && b.status === 'late')).toBe(1)
    expect(count(d.supplyOrders, (o) => o.status === 'waitingSupplier')).toBe(17)
    expect(count(d.catalogue, (c) => c.status === 'duplicate')).toBe(3)
    expect(count(d.catalogue, (c) => c.status === 'pendingReview')).toBe(12)
    expect(count(d.followUps, (f) => f.result === 'paidOutside' && f.finance === 'new')).toBe(3) // «3 جديدة هالأسبوع» (B 1017:2544)
    expect(count(d.suppliers, (s) => s.stage === 'new' && s.status === 'missingDocument')).toBe(1)
    expect(Math.max(...d.conversations.filter((c) => c.handedOver).map((c) => (nowMs - new Date(c.handover.at).getTime()) / 60000))).toBe(18)
  })
  it('moment in time (brief §6a)', () => {
    const byId = (list, id) => list.find((x) => x.id === id)
    expect(byId(d.providers, 'PR-0142').status).toBe('missingDocs')
    expect(byId(d.providers, 'PR-0143')).toMatchObject({ stage: 'new', status: 'readyForContract' })
    expect(byId(d.providers, 'PR-0009')).toMatchObject({ stage: 'active', commission: 0.1 })
    expect(byId(d.charities, 'CHR-0007').settings.caseLimit).toBe(sar(50000))
    expect(byId(d.bookings, 'BK-48172')).toMatchObject({ status: 'providerCancelled', refundId: 'RF-0908' })
    expect(byId(d.refunds, 'RF-0908').status).toBe('auto')
    expect(byId(d.bookings, 'OR-11846')).toMatchObject({ status: 'incomplete', ticketId: 'NB-T-2304' })
    expect(byId(d.refunds, 'RF-0912')).toMatchObject({ status: 'waitingFinance', level: 2 })
    expect(byId(d.settlements, 'ST-1448-27').status).toBe('transferred')
    // Wave 6: three document records with their own state (2 verified, the warehouse licence uploaded, waiting).
    expect(byId(d.suppliers, 'SP-0318').documents.map((x) => x.state)).toEqual(['verified', 'verified', 'uploaded'])
    expect(byId(d.disputes, 'DR-0142').status).toBe('open')
    expect(byId(d.templates, 'TP-021').whatsapp.status).toBe('pending')
    expect(byId(d.messages, 'MS-7731902').status).toBe('failed')
    expect(count(d.campaigns, (c) => c.status === 'draft')).toBeGreaterThan(0)
    expect(byId(d.shipments, 'SH-90377').status).toBe('late')
    expect(byId(d.conversations, 'NF-88213').handedOver).toBe(true)
    expect(d.integrations.find((i) => i.key === 'tamara').keyExpiresOn).toBe(fromHijri(1448, 7, 20))
  })
})

describe('seed ids and links', () => {
  it('every id is unique and prefixed as in the schema', () => {
    const seen = new Set()
    for (const [c, re] of Object.entries(ID_PATTERNS)) {
      for (const row of d[c]) {
        expect(row.id, `${c} ${row.id}`).toMatch(re)
        expect(seen.has(row.id), `duplicate ${row.id}`).toBe(false)
        seen.add(row.id)
      }
    }
    const keys = d.integrations.map((i) => i.key)
    expect(new Set(keys).size).toBe(keys.length)
  })
  it('every link id resolves to a seeded record', () => {
    const all = new Set(Object.keys(ID_PATTERNS).flatMap((c) => d[c].map((r) => r.id)))
    const bad = []
    const walk = (v, key, path) => {
      if (typeof v === 'string') {
        if (!NOT_LINKS.has(key) && ANY_ID.test(v) && !all.has(v)) bad.push(`${path} → ${v}`)
      } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, key, `${path}[${i}]`))
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k, `${path}.${k}`)
    }
    for (const c of Object.keys(ID_PATTERNS)) for (const row of d[c]) walk(row, null, `${c}.${row.id}`)
    expect(bad).toEqual([])
  })
  it('audit holds only entries older than the demo flows', () => {
    // Wave 8 lead decision 1: AU-20884 (Noof emergency rule, 3 Rajab) is seeded as an older entry — Noof › Settings
    // draws it as the last change, already live.
    // Wave 9 lead decision 2: AU-20871 (Turki's invite, 2 Rajab 1:45 pm) likewise — Turki is seeded already invited.
    const SEEDED_IN_FLOW_RANGE = new Set(['AU-20884', 'AU-20871'])
    for (const a of d.audit.filter((x) => !SEEDED_IN_FLOW_RANGE.has(x.id))) {
      expect(Number(a.id.slice(3))).toBeLessThan(20871)
      expect(a.at < `${fromHijri(1448, 7, 2)}T00:00`).toBe(true)
      expect(d.admins.some((x) => x.id === a.by.id)).toBe(true)
    }
    expect(AGGREGATES.audit.olderTotal).toBe(208)
  })
})

describe('status labels (messages/*/data.json)', () => {
  const groups = {
    admins: 'admins', providers: 'providers', users: 'users', charities: 'charities', bookings: 'bookings', tickets: 'tickets',
    refunds: 'refunds', settlements: 'settlements', suppliers: 'suppliers', facilities: 'facilities', supplyOrders: 'supplyOrders',
    disputes: 'disputes', catalogue: 'catalogue', banners: 'banners', campaigns: 'campaigns', messages: 'messages',
    shipments: 'shipments', zones: 'zones', conversations: 'conversations', integrations: 'integrations',
  }
  const has = (data, group, key) => typeof data.status?.[group]?.[key] === 'string' && data.status[group][key].length > 0
  it('every status key has an AR and an EN label', () => {
    const missing = []
    const need = (group, key, where) => {
      for (const [lang, data] of [['ar', arData], ['en', enData]]) if (!has(data, group, key)) missing.push(`${lang} ${group}.${key} (${where})`)
    }
    for (const [c, g] of Object.entries(groups)) for (const r of d[c]) need(g, r.status, r.id ?? r.key)
    for (const s of d.settlements) for (const l of s.lines) need('settlementLines', l.status, `${s.id} ${l.providerId}`)
    for (const t of d.templates) need('templates', t.whatsapp.status, t.id)
    for (const f of d.followUps) need('followUps', f.result, f.id)
    for (const c of d.conversations) if (c.handover) need('handovers', c.handover.state, c.id)
    expect(missing).toEqual([])
  })
  it('AR and EN data.json have the same keys', () => {
    const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`])).sort()
    expect(keys(enData)).toEqual(keys(arData))
  })
})

describe('ST-1448-28 (brief §6c, WAVE5_MAP §12.2)', () => {
  const st = d.settlements.find((s) => s.id === 'ST-1448-28')
  const sum = (list, f) => list.reduce((s, x) => s + f(x), 0)
  it('every line: payments − deductions = net, by the money rules + its refund records', () => {
    for (const l of st.lines) {
      expect(l.payments - l.deductions, l.providerId).toBe(l.net)
      const refunds = sum(d.refunds.filter((r) => l.refundIds.includes(r.id)), (r) => r.amount)
      expect(providerStatement({ gross: l.payments, rate: l.rate, refunds }).net, l.providerId).toBe(l.net)
    }
  })
  it('Taiba net 181,951.25 = the statement rule', () => {
    const taiba = st.lines.find((l) => l.providerId === 'PR-0009')
    expect(taiba.net).toBe(sar(181951.25))
    expect(taiba.refundIds).toEqual(['RF-0912'])
    expect(sum(taiba.byService, (x) => x.amount)).toBe(taiba.payments)
    expect(sum(taiba.byService, (x) => x.count)).toBe(412)
  })
  it('drawn lines as Figma (Al Rayhan computed half up: 47,617.47)', () => {
    const net = Object.fromEntries(st.lines.map((l) => [l.providerId, l.net]))
    expect(net['PR-0017']).toBe(sar(142714.06))
    expect(net['PR-0040']).toBe(sar(47617.47))
    expect(net['PR-0128']).toBe(sar(32880))
    expect(net['PR-0146']).toBe(sar(21192))
    expect(net['PR-0143']).toBe(sar(-240))
  })
  it('every component of the 26 lines adds up to the drawn totals; 14 refunds = 9,420', () => {
    expect(st.lines).toHaveLength(st.providers)
    const parts = st.lines.map((l) => providerStatement({ gross: l.payments, rate: l.rate, refunds: sum(d.refunds.filter((r) => l.refundIds.includes(r.id)), (r) => r.amount) }))
    expect(sum(parts, (p) => p.gross)).toBe(sar(1642380))
    expect(sum(parts, (p) => p.commission)).toBe(sar(151860))
    expect(sum(parts, (p) => p.commissionVat)).toBe(sar(22779))
    expect(sum(parts, (p) => p.fees)).toBe(sar(41059.5))
    expect(sum(parts, (p) => p.feesVat)).toBe(sar(6158.93))
    expect(sum(parts, (p) => p.refunds)).toBe(sar(9420))
    expect(st.lines.flatMap((l) => l.refundIds)).toHaveLength(14)
    expect(sum(st.lines, (l) => l.net)).toBe(sar(1411102.57))
    const t = settlementTotals({ payments: sar(1642380), commission: sar(151860), fees: sar(41059.5), refunds: sar(9420), held: sar(32880), carried: sar(240) })
    expect(t.net).toBe(sar(1411102.57))
    const paid = st.lines.filter((l) => l.status === 'ready' || l.status === 'disputed')
    expect(paid).toHaveLength(st.transferProviders)
    expect(sum(paid, (l) => l.net)).toBe(sar(1378462.57))
    expect(st.lines.find((l) => l.status === 'onHold').net).toBe(sar(32880))
    expect(st.lines.find((l) => l.status === 'carriedOver').net).toBe(sar(-240))
  })
  it('ST-1448-27 parts tie to its drawn net 1,296,415.80', () => {
    const w = d.settlements.find((s) => s.id === 'ST-1448-27')
    expect(settlementTotals(w).net).toBe(sar(1296415.8))
    for (const h of d.settlements.slice(2)) {
      expect(settlementTotals(h).net, h.id).toBe(h.net)
      expect(h.refunds, h.id).toBeGreaterThan(0)
    }
  })
})

describe('aggregates', () => {
  it('reports add up', () => {
    for (const y of ['1448', '1447']) {
      const r = AGGREGATES.reports[y]
      const total = r.stats.find((s) => s.key === 'bookingsAndOrders').value
      expect(r.ordersByType.reduce((s, x) => s + x.value, 0)).toBe(total)
      expect(r.byCity.reduce((s, x) => s + x.value, 0)).toBe(total)
    }
  })
  it('the dashboard trend has 12 days ending today', () => {
    const days = AGGREGATES.dashboard.trend.days
    expect(days).toHaveLength(12)
    expect(days.at(-1).date).toBe('2026-12-17')
    expect(days[0].date).toBe(fromHijri(1448, 6, 26))
  })
})
