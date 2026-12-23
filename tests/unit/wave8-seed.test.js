// Wave 8 plumbing (WAVE8_MAP §12 + lead decisions §17): the Shipping and Noof seed ties to Figma and to the computed
// rules — late durations and badges from the demo clock, zone fees (VAT-inclusive net / VAT), the drawn fee change,
// next ids (ZN-05, NB-T-2328, KN-0149), handover waits and counts, the NF-88213 rebase, NB-T-2287 / BK-48390, follow-up
// order and links, settings diffs, the gender helper, roles, namespaces, routes, SCHEMA 9.
import { describe, expect, it } from 'vitest'
import { SEED } from '@/data/seed'
import { SCHEMA, seedState } from '@/lib/store/store'
import { DEMO_NOW } from '@/lib/clock'
import { fromHijri } from '@/lib/dates'
import { navCounts } from '@/lib/domain/counts'
import { ROUTE_IDS } from '@/data/static-ids'
import { can } from '@/lib/domain/roles'
import { nextTicketId, teamOwnerId, TEAM_OF_CATEGORY } from '@/lib/domain/tickets'
import { userGender, isFemaleUser, userSexKey } from '@/lib/domain/users'
import { DETAILS, MODULES, detailParent } from '@/components/modules/placeholder/routes'
import { NAMESPACES, PARTS } from '@/i18n/request'
import * as S from '@/lib/domain/shipping'
import * as N from '@/lib/domain/noof'
import * as NS from '@/lib/domain/noof-settings'
import arShipping from '../../messages/ar/shipping.json'
import enShipping from '../../messages/en/shipping.json'
import arNoof from '../../messages/ar/noof.json'
import enNoof from '../../messages/en/noof.json'
import arPages from '../../messages/ar/pages.json'
import enPages from '../../messages/en/pages.json'
import arData from '../../messages/ar/data.json'

const state = seedState()
const d = state.data
const byId = (list, id) => list.find((x) => x.id === id)
const ids = (rows) => rows.map((r) => r.id)
const R = (day) => fromHijri(1448, 7, day)

describe('store', () => {
  it('SCHEMA 9 with the shippingSettings, noofSettings and noofKnowledge slices', () => {
    expect(SCHEMA).toBeGreaterThanOrEqual(9) // Wave 9: 10
    expect(d.shippingSettings).toMatchObject({ deliveryDays: 'satThu', sameDayCutoff: '14:00', autoWaybill: true, trackingLink: true, carrierRule: 'cheapest', account: 'nabdi-ops', carriers: 27 })
    expect(d.noofSettings.rules).toEqual({ askPerson: true, payment: true, failTwice: true, emergency: true })
    expect(d.noofKnowledge.map((k) => k.id)).toEqual(['KN-0148', 'KN-0147', 'KN-0146', 'KN-0145'])
  })
  it('sidebar counts unchanged: Shipping 3 · Noof 12', () => {
    expect(navCounts(state)).toMatchObject({ shipping: 3, noof: 12 })
  })
})

describe('shipping: late from the demo clock (§12.1, decision 5)', () => {
  it('SH-90377 is 20 h 30 min late, 1 calendar day → Destructive «متأخرة يوم»; today’s two are Warning', () => {
    const s = byId(d.shipments, 'SH-90377')
    expect(S.lateBy(s)).toBe(20 * 60 + 30)
    expect(S.lateLabel(s)).toEqual({ tone: 'destructive', days: 1 })
    expect(S.lateBy(byId(d.shipments, 'SH-90302'))).toBe(4 * 60 + 30)
    expect(S.lateLabel(byId(d.shipments, 'SH-90302'))).toEqual({ tone: 'warning', days: 0 })
    expect(S.lateBy(byId(d.shipments, 'SH-90288'))).toBe(2 * 60 + 30)
    expect(S.lateLabel(byId(d.shipments, 'SH-90288'))).toEqual({ tone: 'warning', days: 0 })
    expect(S.shipmentBadge(byId(d.shipments, 'SH-90412'))).toEqual({ status: 'onTheWay', tone: 'info' })
    expect(S.lateLabel(byId(d.shipments, 'SH-90412'))).toBeNull()
  })
  it('tomorrow SH-90377 reads «متأخرة يومين»; it needs a ticket (≥ 48 h) only from Fri 9 Rajab 8:00 pm (not in the demo day)', () => {
    const s = byId(d.shipments, 'SH-90377')
    expect(S.needsTicket(s)).toBe(false)
    expect(S.lateLabel(s, '2026-12-18T10:00:00+03:00')).toEqual({ tone: 'destructive', days: 2 })
    expect(S.lateLabel(s, '2026-12-19T10:00:00+03:00')).toEqual({ tone: 'destructive', days: 3 })
    expect(S.needsTicket(s, '2026-12-18T19:59:00+03:00')).toBe(false)
    expect(S.needsTicket(s, '2026-12-18T20:00:00+03:00')).toBe(true)
  })
  it('Late tab: 3 rows, oldest due first (drawn order); stats late 3 «أقدمها من أمس»', () => {
    expect(ids(S.tabRows(state, 'late'))).toEqual(['SH-90377', 'SH-90302', 'SH-90288'])
    expect(S.lateSummary(state)).toMatchObject({ count: 3, oldestDay: 'yesterday' })
    const stats = S.shipmentStats(state)
    expect(stats.map((x) => x.key)).toEqual(['today', 'onTime', 'late', 'avgDelivery'])
    expect(stats.map((x) => x.value)).toEqual([486, 0.962, 3, 5.4])
    expect(stats[2].caption).toEqual({ key: 'oldestYesterday' })
  })
  it('Shipments tab: all 8 rows «8 شحنات من 486» (computed wins over «6 من 486»)', () => {
    expect(S.tabRows(state, 'shipments')).toHaveLength(8)
    expect(S.shipmentsTotal()).toBe(486)
    expect(ids(S.filterShipments(state, S.tabRows(state, 'shipments'), { q: 'OR-55844' }))).toEqual(['SH-90377'])
    expect(ids(S.filterShipments(state, S.tabRows(state, 'shipments'), { q: '2098' }))).toEqual(['SH-90377'])
    expect(ids(S.filterShipments(state, S.tabRows(state, 'shipments'), { q: 'ريما' }))).toEqual(['SH-90377'])
    expect(S.filterShipments(state, S.tabRows(state, 'shipments'), { zone: 'ZN-01' })).toHaveLength(3)
    expect(S.filterShipments(state, S.tabRows(state, 'shipments'), { status: 'late' })).toHaveLength(3)
  })
  it('relative days: «أمس 8:00 م», «اليوم 6:00 م», «بكرة 8:00 م»', () => {
    expect(S.relativeDay(byId(d.shipments, 'SH-90377').dueAt)).toBe('yesterday')
    expect(S.relativeDay(byId(d.shipments, 'SH-90412').dueAt)).toBe('today')
    expect(S.relativeDay(byId(d.shipments, 'SH-90366').dueAt)).toBe('tomorrow')
  })
})

describe('shipping: SH-90377 detail (C 1018:1839)', () => {
  const s = byId(d.shipments, 'SH-90377')
  it('waybill, weight, items, fee, address, last message as drawn', () => {
    expect(s).toMatchObject({ waybill: 'AWB 4471 2098 113', chosenBy: 'cheapest', weightG: 1200, items: 3, cooled: 1, fee: 2500, orderRef: 'OR-55844', carrier: 'aramex' })
    expect(s.address.ar).toBe('جدة · حي الروضة · شارع الأمير سلطان')
    expect(s.branch.ar).toBe('فرع الروضة')
    expect(s.lastMessage).toEqual({ at: `${R(7)}T19:10:00+03:00`, channels: ['sms', 'whatsapp'], kind: 'late' })
    expect(s.late.patientNotified).toBe(true)
    expect(byId(d.users, s.userId).mobile).toBe('+966 54 ••• 7720')
  })
  it('the fee is the ZN-02 next-day fee at order time', () => {
    expect(S.zoneFeesOn(byId(d.zones, 'ZN-02'), R(6)).nextDay).toBe(s.fee)
  })
  it('tracking: 4 done, second attempt current (by today 8:00 pm), delivered future', () => {
    const steps = S.trackingSteps(s)
    expect(steps.map((x) => [x.key, x.state])).toEqual([
      ['placed', 'done'],
      ['waybill', 'done'],
      ['pickedUp', 'done'],
      ['failed', 'done'],
      ['secondAttempt', 'current'],
      ['delivered', 'future'],
    ])
    expect(steps[0].at).toBe(`${R(6)}T15:12:00+03:00`)
    expect(steps[4].by).toBe(`${R(8)}T20:00:00+03:00`)
  })
  it('every shipment has the detail shape; a delivered one has every step done', () => {
    for (const x of d.shipments) {
      expect(x.waybill, x.id).toMatch(/^AWB \d{4} \d{4} \d{3}$/)
      expect(x.fee, x.id).toBeGreaterThan(0)
      expect(x.tracking.length, x.id).toBeGreaterThan(0)
      expect(S.zoneFeesOn(byId(d.zones, x.zoneId))[x.speed], x.id).toBe(x.fee)
    }
    expect(S.trackingSteps(byId(d.shipments, 'SH-90398')).every((x) => x.state === 'done')).toBe(true)
  })
})

describe('shipping: zones and fees (§12.2, decisions 6–7)', () => {
  it('fees VAT-inclusive: net / VAT half up per line', () => {
    expect(S.feeSplit(2500)).toEqual({ gross: 2500, net: 2174, vat: 326 })
    expect(S.feeSplit(2200)).toEqual({ gross: 2200, net: 1913, vat: 287 })
    expect(S.feeSplit(2000)).toEqual({ gross: 2000, net: 1739, vat: 261 })
    expect(S.feeSplit(3000)).toEqual({ gross: 3000, net: 2609, vat: 391 })
    expect(S.feeSplit(3500)).toEqual({ gross: 3500, net: 3043, vat: 457 })
    expect(S.feeSplit(null)).toBeNull()
  })
  it('the drawn change: Riyadh same day 25 → 22 from 15 Rajab 1448 = 24 Dec 2026 (Thu) → AU-20931', () => {
    const z = byId(d.zones, 'ZN-01')
    expect(fromHijri(1448, 7, 15)).toBe('2026-12-24')
    expect(S.zoneFeeDiff(z, { sameDay: 2200, nextDay: 2000 })).toEqual([{ key: 'sameDay', from: 2500, to: 2200 }])
    expect(S.isDrawnFeeChange(z, { sameDay: 2200, nextDay: 2000 }, '2026-12-24')).toBe(true)
    expect(S.isDrawnFeeChange(z, { sameDay: 2200, nextDay: 1800 }, '2026-12-24')).toBe(false)
    expect(S.isDrawnFeeChange(z, { sameDay: 2200 }, '2026-12-25')).toBe(false)
    expect(S.isDrawnFeeChange(byId(d.zones, 'ZN-02'), { sameDay: 2200 }, '2026-12-24')).toBe(false)
    expect(S.DRAWN_FEE_CHANGE).toMatchObject({ auditId: 'AU-20931', at: '2026-12-17T09:12:00+03:00' })
  })
  it('a scheduled change applies from its date; ZN-04 history keeps 30 until 14 Jumada II', () => {
    const z = { ...byId(d.zones, 'ZN-01'), pendingFees: { sameDay: 2200, from: '2026-12-24' } }
    expect(S.zoneFeesOn(z, '2026-12-23').sameDay).toBe(2500)
    expect(S.zoneFeesOn(z, '2026-12-24').sameDay).toBe(2200)
    const z4 = byId(d.zones, 'ZN-04')
    expect(S.zoneFeesOn(z4, fromHijri(1448, 6, 14)).nextDay).toBe(3000)
    expect(S.zoneFeesOn(z4, fromHijri(1448, 6, 15)).nextDay).toBe(3500)
  })
  it('fee input: whole riyals or .50, > 0, ≤ 200; empty = no fee', () => {
    expect(S.parseFee('22')).toBe(2200)
    expect(S.parseFee('22.5')).toBe(2250)
    expect(S.parseFee('٣٠')).toBe(3000)
    expect(S.parseFee('')).toBeNull()
    expect(S.parseFee('—')).toBeNull()
    for (const bad of ['0', '22.25', '201', 'abc', '-5']) expect(Number.isNaN(S.parseFee(bad)), bad).toBe(true)
  })
  it('new zone → ZN-05; cities on offer = the live list (none in a zone yet)', () => {
    expect(S.nextZoneId(state)).toBe('ZN-05')
    // Wave 9 decision 8: Settings › Cities is the source — live cities not in a zone (Hail closed, Abha / Khamis open).
    expect(S.zoneCityOptions(state)).toEqual(['abha', 'khamis', 'buraydah', 'unaizah', 'arrass', 'tabuk', 'jazan', 'najran'])
    for (const c of S.zoneCityOptions(state)) expect(typeof arData.city[c]).toBe('string')
  })
})

describe('shipping: settings (§12.3)', () => {
  it('diff drives the Save sentence; no change = empty (Save disabled)', () => {
    const s = d.shippingSettings
    expect(S.settingsDiff(s, { ...s })).toEqual([])
    expect(S.settingsDiff(s, { ...s, sameDayCutoff: '15:00', autoWaybill: false })).toEqual([
      { key: 'sameDayCutoff', from: '14:00', to: '15:00' },
      { key: 'autoWaybill', from: true, to: false },
    ])
  })
  it('Last change = AU-20812 (cut-off 1:00 → 2:00 pm, applies 1 Jumada II); OTO connected, synced 9:41', () => {
    const a = S.lastSettingsChange(state)
    expect(a).toMatchObject({ id: 'AU-20812', area: 'shipping', action: 'shipping.settings', appliesFrom: fromHijri(1448, 6, 1), by: { id: 'AD-01' } })
    expect(S.otoIntegration(state)).toMatchObject({ status: 'connected', lastEventAt: `${R(8)}T09:41:00+03:00` })
  })
})

describe('noof: conversations and handovers (§12.4, decisions 2, 9)', () => {
  it('12 open handovers (= sidebar), 8 waiting + 4 with staff; oldest waiting 18 min, target 15', () => {
    expect(N.handoverSummary(state)).toEqual({ count: 12, waiting: 8, withStaff: 4, oldestWaitMin: 18, targetMin: 15 })
    expect(N.conversationStats(state).map((x) => x.value)).toEqual([3412, 0.87, 12, 4])
  })
  it('Handed over: longest wait first; drawn waits 18 · 11 · 6 · 3', () => {
    const rows = N.handoverRows(state)
    expect(ids(rows)).toEqual(['NF-88190', 'NF-88158', 'NF-88161', 'NF-88175', 'NF-88179', 'NF-88213', 'NF-88186', 'NF-88195', 'NF-88166', 'NF-88202', 'NF-88210', 'NF-88152'])
    const wait = (id) => N.waitMinutes(byId(d.conversations, id))
    expect([wait('NF-88190'), wait('NF-88213'), wait('NF-88166'), wait('NF-88152')]).toEqual([18, 11, 6, 3])
  })
  it('NF-88213 rebased to the handover at 4:19 pm: transcript 4:07 · 4:07 · 4:18 · 4:19, rule payment, NB-T-2287, BK-48390', () => {
    const c = byId(d.conversations, 'NF-88213')
    expect(c.handover.at).toBe(`${R(8)}T16:19:00+03:00`)
    expect(N.transcriptOf(c).map((m) => [m.from, m.at.slice(11, 16)])).toEqual([
      ['user', '16:07'],
      ['noof', '16:07'],
      ['user', '16:18'],
      ['noof', '16:19'],
    ])
    expect(N.lastMessageAt(c)).toBe(`${R(8)}T16:19:00+03:00`)
    expect(N.handoverRule(c)).toBe('payment')
    expect(c).toMatchObject({ ticketId: 'NB-T-2287', bookingId: 'BK-48390' })
    expect(N.conversationTickets(state, c).map((t) => t.id)).toEqual(['NB-T-2287'])
    expect(N.nextMessageId(c)).toBe('M5')
    expect(N.takeOverBlock(c, 'AD-01')).toBeNull()
  })
  it('NF-88152 is with Nawal (support lead), not Majed (finance); others held block Take over', () => {
    const c = byId(d.conversations, 'NF-88152')
    expect(c.handover).toMatchObject({ state: 'withStaff', withId: 'AD-03' })
    expect(N.takeOverBlock(c, 'AD-01')).toEqual({ reason: 'heldByOther', adminId: 'AD-03' })
    expect(N.takeOverBlock(c, 'AD-03')).toEqual({ reason: 'mine' })
    const holders = d.conversations.map(N.holderId).filter(Boolean)
    for (const id of holders) expect(['super', 'operations', 'support']).toContain(byId(d.admins, id).role)
  })
  it('every conversation has a transcript and every handover a rule; Conversations: 16 rows newest first', () => {
    for (const c of d.conversations) {
      expect(c.transcript.length, c.id).toBeGreaterThan(0)
      if (c.handover) expect(N.HANDOVER_RULES, c.id).toContain(c.handover.rule)
      // transcript never after the demo now; the handed-over ones end at or after the handover
      expect(N.lastMessageAt(c) <= DEMO_NOW, c.id).toBe(true)
      if (c.handover) expect(N.lastMessageAt(c) >= c.handover.at, c.id).toBe(true)
    }
    const rows = N.conversationRows(state)
    expect(rows).toHaveLength(16)
    expect(rows[0].id).toBe('NF-88152')
    expect(rows.at(-1).id).toBe('NF-88171')
    expect(N.conversationsTotal()).toBe(3412)
    expect(N.filterConversations(state, rows, { channel: 'whatsapp' })).toHaveLength(7)
    expect(ids(N.filterConversations(state, rows, { q: '0388' }))).toEqual(['NF-88213'])
  })
})

describe('tickets: NB-T-2287 + BK-48390 (decisions 3–4)', () => {
  it('NB-T-2320 became NB-T-2287 (Munira, payment, Noof, opened 4:19 pm today); Wave 4 counts unchanged', () => {
    expect(byId(d.tickets, 'NB-T-2320')).toBeUndefined()
    const t = byId(d.tickets, 'NB-T-2287')
    expect(t).toMatchObject({ userId: 'U-15207', category: 'payment', ownerId: 'AD-04', bookingId: 'BK-48390', source: 'noof', conversationId: 'NF-88213', createdAt: `${R(8)}T16:19:00+03:00`, status: 'open' })
    const open = d.tickets.filter((x) => x.status !== 'resolved')
    expect(open).toHaveLength(24) // + V1.5 NB-T-2327
    expect(open.filter((x) => x.createdAt.startsWith(R(8)))).toHaveLength(9)
    expect(t.detail.messages[0]).toMatchObject({ kind: 'user', via: 'whatsapp' })
  })
  it('BK-48390: 350 SAR, one payment ok + one held', () => {
    expect(byId(d.bookings, 'BK-48390')).toMatchObject({ userId: 'U-15207', amount: 35000, status: 'confirmed', ticketId: 'NB-T-2287' })
    expect(byId(d.bookings, 'BK-48390').payments.map((p) => p.status)).toEqual(['ok', 'held'])
  })
  it('new tickets keep the computed next id (NB-T-2328), owner team by class', () => {
    expect(nextTicketId(state)).toBe('NB-T-2328')
    expect(TEAM_OF_CATEGORY).toMatchObject({ payment: 'finance', shipping: 'operations', noof: 'support' })
    expect([teamOwnerId(state, 'operations'), teamOwnerId(state, 'support'), teamOwnerId(state, 'finance')]).toEqual(['AD-02', 'AD-03', 'AD-04'])
  })
})

describe('noof: follow-ups, settings, knowledge (§12.6–12.7)', () => {
  it('7 follow-ups newest first; FU-30377 / 30361 / 30352 untouched for Finance', () => {
    expect(ids(NS.followUpRows(state))).toEqual(['FU-30398', 'FU-30412', 'FU-30405', 'FU-30390', 'FU-30377', 'FU-30361', 'FU-30352'])
    expect(SEED.data.followUps.filter((f) => f.finance === 'new').map((f) => f.id)).toEqual(['FU-30377', 'FU-30361', 'FU-30352'])
  })
  it('links: off-Nabdi → Finance ?report=, shipping complaint → SH-90377, others → the user', () => {
    const link = (id) => NS.followUpLink(byId(d.followUps, id))
    expect(link('FU-30377')).toEqual({ kind: 'finance', module: 'finance', href: '/finance?tab=rules&report=FU-30377' })
    expect(link('FU-30398')).toEqual({ kind: 'shipment', module: 'shipping', href: '/shipping/SH-90377' })
    expect(link('FU-30412')).toEqual({ kind: 'user', module: 'users', href: '/users/U-17654' })
    expect(link('FU-30405').href).toBe('/users/U-20417')
  })
  it('rules: all on; diff for Save; emergency off flagged', () => {
    const s = d.noofSettings
    expect(NS.noofSettingsDiff(s, structuredClone(s)).empty).toBe(true)
    const next = { ...s, rules: { ...s.rules, failTwice: false }, hours: { ...s.hours, friSat: ['14:00', '24:00'] } }
    expect(NS.noofSettingsDiff(s, next)).toEqual({ rules: [{ key: 'failTwice', on: false }], hours: [{ group: 'friSat', from: ['16:00', '24:00'], to: ['14:00', '24:00'] }], empty: false, emergencyOff: false })
    expect(NS.noofSettingsDiff(s, { ...s, rules: { ...s.rules, emergency: false } }).emergencyOff).toBe(true)
    expect(NS.HOUR_OPTIONS).toHaveLength(49)
    expect(NS.HOUR_OPTIONS.at(-1)).toBe('24:00')
  })
  it('Last change = AU-20884, emergency rule on 3 Rajab by Reem', () => {
    expect(NS.lastRulesChange(state)).toMatchObject({ id: 'AU-20884', action: 'noof.rules', appliesFrom: R(3), at: `${R(3)}T10:20:00+03:00`, by: { id: 'AD-01' } })
  })
  it('knowledge: 4 newest edited (2 Rajab · 1 Rajab · 28 J2 · 20 J2), total 148, next KN-0149, validation', () => {
    expect(ids(NS.knowledgeRows(state))).toEqual(['KN-0148', 'KN-0146', 'KN-0147', 'KN-0145'])
    expect(NS.knowledgeTotal(state)).toBe(148)
    expect(NS.nextKnowledgeId(state)).toBe('KN-0149')
    expect(NS.knowledgeTotal({ data: { noofKnowledge: [...d.noofKnowledge, { id: 'KN-0149' }] } })).toBe(149)
    expect(NS.knowledgeError({ question: 'x', category: 'payments', answerAr: 'أ', answerEn: '' })).toBe('answerEn')
    expect(NS.knowledgeError({ question: 'x', category: 'payments', answerAr: 'أ', answerEn: 'a' })).toBeNull()
    for (const k of d.noofKnowledge) expect(NS.KNOWLEDGE_CATEGORIES).toContain(k.category)
  })
})

describe('gender helper (decision 8)', () => {
  it('stored, never inferred: Reema / Munira female, Abdullah male, unknown → null / neutral', () => {
    expect(userGender(byId(d.users, 'U-20951'))).toBe('f')
    expect(isFemaleUser(byId(d.users, 'U-15207'))).toBe(true)
    expect(userGender(byId(d.users, 'U-18066'))).toBe('m')
    expect(userGender({ id: 'U-99999', name: { ar: 'ريما' } })).toBeNull()
    expect(userSexKey({ id: 'U-99999' })).toBe('other')
    expect(userGender({ gender: 'f', profile: { sex: 'male' } })).toBe('f')
  })
})

describe('roles (flows 18–19)', () => {
  it('shipping: operations acts; zones = finance manager; auditor never', () => {
    for (const a of ['shipping.notify', 'shipping.ticket', 'shipping.settings']) {
      expect(can('operations', a), a).toBe(true)
      expect(can('financeManager', a), a).toBe(false)
      expect(can('auditor', a), a).toBe(false)
    }
    for (const a of ['zone.edit', 'zone.new']) {
      expect(can('financeManager', a), a).toBe(true)
      expect(can('operations', a), a).toBe(false)
    }
  })
  it('noof: support handles conversations, not knowledge / rules', () => {
    for (const a of ['noof.takeOver', 'noof.reply', 'noof.handBack', 'noof.ticket']) expect(can('support', a), a).toBe(true)
    for (const a of ['noof.knowledge', 'noof.rules']) {
      expect(can('support', a), a).toBe(false)
      expect(can('operations', a), a).toBe(true)
    }
    expect(can('finance', 'noof.takeOver')).toBe(false)
  })
  it('every new action has an AR + EN tooltip verb', () => {
    const keys = ['shipping.notify', 'shipping.ticket', 'shipping.settings', 'zone.edit', 'zone.new', 'noof.takeOver', 'noof.reply', 'noof.handBack', 'noof.ticket', 'noof.knowledge', 'noof.rules']
    const get = (o, k) => k.split('.').reduce((v, p) => v?.[p], o)
    for (const k of keys) {
      expect(typeof get(arPages.roleTips.verbs, k), `ar ${k}`).toBe('string')
      expect(typeof get(enPages.roleTips.verbs, k), `en ${k}`).toBe('string')
    }
  })
})

describe('namespaces, routes, static ids', () => {
  it('shipping (list, detail) and noof (conversations, settings) with root copy in both locales', () => {
    expect(NAMESPACES).toEqual(expect.arrayContaining(['shipping', 'noof']))
    expect(PARTS.shipping).toEqual(['list', 'detail'])
    expect(PARTS.noof).toEqual(['conversations', 'settings'])
    const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`])).sort()
    expect(keys(enShipping)).toEqual(keys(arShipping))
    expect(keys(enNoof)).toEqual(keys(arNoof))
    expect(arShipping.tabsShort.zones).toBe('المناطق')
    expect(arNoof.tabsShort['follow-ups']).toBe('المتابعة')
  })
  it('page actions: Export Outline on Shipments / Late / Conversations; Zones, Settings primaries', () => {
    expect(MODULES.shipping.actions('shipments')).toEqual({ export: expect.any(Object) })
    expect(MODULES.shipping.actions('late').primary).toBeUndefined()
    expect(MODULES.shipping.actions('zones').primary).toMatchObject({ icon: 'add', action: 'zone.new' })
    expect(MODULES.shipping.actions('settings').primary).toMatchObject({ icon: 'tick-circle', action: 'shipping.settings' })
    expect(MODULES.noof.actions('conversations')).toEqual({ export: expect.any(Object) })
    expect(MODULES.noof.actions('settings')).toMatchObject({ secondary: { icon: 'add', action: 'noof.knowledge' }, primary: { icon: 'tick-circle', action: 'noof.rules' } })
    expect(MODULES.noof.actions('handed-over')).toBeNull()
  })
  it('detail crumbs open the owning tab', () => {
    expect(detailParent('shipment', byId(d.shipments, 'SH-90377'))).toBe('/shipping?tab=late')
    expect(detailParent('shipment', byId(d.shipments, 'SH-90412'))).toBe('/shipping?tab=shipments')
    expect(detailParent('conversation', byId(d.conversations, 'NF-88213'))).toBe('/noof?tab=handed-over')
    expect(detailParent('conversation', byId(d.conversations, 'NF-88207'))).toBe('/noof?tab=conversations')
    expect(detailParent('ticket', null)).toBe('/bookings?tab=tickets')
    expect(DETAILS.shipment.collection).toBe('shipments')
  })
  it('every shipment and conversation is pre-rendered', () => {
    expect(ROUTE_IDS.shipments()).toEqual(ids(d.shipments))
    expect(ROUTE_IDS.conversations()).toEqual(ids(d.conversations))
  })
})
