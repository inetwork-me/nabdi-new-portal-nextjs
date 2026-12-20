// Wave 7 plumbing (WAVE7_MAP §12 + §17): the growth seed ties to Figma and to the computed rules — banner tabs and Home
// order, template bodies / variables / SMS counts, the matrix pre-state, the send log, BK-48213, roles, SCHEMA 8.
import { describe, expect, it } from 'vitest'
import { SEED } from '@/data/seed'
import { SCHEMA, seedState } from '@/lib/store/store'
import { fromHijri } from '@/lib/dates'
import { ROUTE_IDS } from '@/data/static-ids'
import { recordHref } from '@/lib/domain/record-href'
import { can } from '@/lib/domain/roles'
import { BANNER_IMAGE_SPECS, smsLength } from '@/components/portal/compositions/growth/rules'
import * as B from '@/lib/domain/banners'
import arData from '../../messages/ar/data.json'
import enData from '../../messages/en/data.json'

const d = SEED.data
const byId = (list, id) => list.find((x) => x.id === id)
const state = seedState()
const R = (day) => fromHijri(1448, 7, day)

describe('store', () => {
  it('SCHEMA 8+ with the notificationMatrix slice (Wave 8 bumped it to 9)', () => {
    expect(SCHEMA).toBeGreaterThanOrEqual(8)
    expect(state.data.notificationMatrix).toHaveLength(8)
  })
})

describe('banners (WAVE7 §2, §12.2)', () => {
  it('7 banners in the Figma All order; 3 active · 2 scheduled · 2 ended', () => {
    expect(B.bannerTabs(state, 'all').map((b) => b.id)).toEqual(['BN-0214', 'BN-0211', 'BN-0209', 'BN-0217', 'BN-0216', 'BN-0198', 'BN-0192'])
    const c = B.bannerCounts(state)
    expect([c.all, c.active, c.scheduled, c.ended]).toEqual([7, 3, 2, 2])
  })
  it('tabs: Active by order, Scheduled by start (0216 then 0217), Ended newest end first (0198, paused 0192)', () => {
    expect(B.bannerTabs(state, 'active').map((b) => b.id)).toEqual(['BN-0214', 'BN-0211', 'BN-0209'])
    expect(B.bannerTabs(state, 'scheduled').map((b) => b.id)).toEqual(['BN-0216', 'BN-0217'])
    expect(B.bannerTabs(state, 'ended').map((b) => b.id)).toEqual(['BN-0198', 'BN-0192'])
    expect(byId(d.banners, 'BN-0192').status).toBe('paused')
  })
  it('Home position: BN-0214 first; a new banner lands 4th («رابع»)', () => {
    expect(B.homePosition(state, { id: 'BN-0214' })).toBe(1)
    expect(B.homePosition(state)).toBe(4)
    expect(B.ordinal(4, 'ar')).toBe('رابع')
    expect(B.ordinal(2, 'en')).toBe('second')
    expect(B.ordinal(12, 'en')).toBe('12th')
  })
  it('publish summary of the Figma form (App · Home + Website, Riyadh, 1–15 Rajab): 4th on Home, live now', () => {
    const form = { placements: { app: true, store: false, website: true }, city: 'riyadh', start: R(1), end: R(15) }
    expect(B.publishSummary(state, form)).toEqual({ places: ['app', 'website'], city: 'riyadh', start: R(1), end: R(15), position: 4, scheduled: false })
    expect(B.publishSummary(state, { ...form, placements: { website: true }, start: R(16) })).toMatchObject({ position: null, scheduled: true })
    expect(B.publishStatus({ start: R(16) })).toBe('scheduled')
  })
  it('every banner: kind = target type, placement label key matches its booleans, content ar/en, images under the limits', () => {
    for (const b of d.banners) {
      expect(B.BANNER_TARGET_TYPES, b.id).toContain(b.kind)
      expect(b.target.type, b.id).toBe(b.kind)
      expect(arData.bannerKind[b.kind] && enData.bannerKind[b.kind], b.id).toBeTruthy()
      expect(arData.placement[b.placement], b.id).toBeTruthy()
      // BN-0198 keeps its older «التطبيق» key for App alone (WAVE7 §14.5); everything else is what the form writes.
      if (b.id !== 'BN-0198') expect(B.placementKey(b.placements), b.id).toBe(b.placement)
      expect(b.content.ar.title).toBe(b.title.ar)
      expect(b.content.en.title).toBe(b.title.en)
      expect(b.content.ar.title.length, b.id).toBeLessThanOrEqual(40)
      expect(B.bannerImageErrors(b.images, b.placements), b.id).toEqual({})
      expect(arData.status.banners[b.status], b.id).toBeTruthy()
    }
    expect(byId(d.banners, 'BN-0214').images.app).toEqual({ name: 'dental-app.jpg', size: 219136, type: 'image/jpeg' })
    expect(d.banners.filter((b) => b.offerBadge).map((b) => b.id)).toEqual(['BN-0214'])
    expect(arData.status.banners.draft).toBe('مسودة')
    expect(enData.status.banners.draft).toBe('Draft')
  })
  it('image errors: too big app image, missing web image', () => {
    const big = { app: { name: 'dental-app.jpg', size: 640 * 1024, type: 'image/jpeg' } }
    expect(B.bannerImageErrors(big, { app: true, website: true })).toEqual({ app: 'size', web: 'missing' })
    expect(BANNER_IMAGE_SPECS.app.maxBytes).toBe(300 * 1024)
  })
  it('next id BN-0218', () => expect(B.nextBannerId(state)).toBe('BN-0218'))
})

describe('BK-48213 (the reminded booking) and links', () => {
  it('Khalid · Najd Smile · Sun 11 Rajab 10:00 · confirmed', () => {
    expect(byId(d.bookings, 'BK-48213')).toMatchObject({ userId: 'U-17320', providerId: 'PR-0031', status: 'confirmed', at: `${R(11)}T10:00:00+03:00` })
    expect(byId(d.bookings, 'BK-48219')).toBeUndefined()
  })
  it('renamed messages: MS-7731888 (fallback) and MS-7731840 (Noura); the old ids are gone', () => {
    expect(byId(d.messages, 'MS-7731888')).toMatchObject({ fallbackOf: 'MS-7731902', channel: 'sms', status: 'delivered' })
    expect(byId(d.messages, 'MS-7731840')).toMatchObject({ status: 'read', channel: 'whatsapp' })
    expect(byId(d.messages, 'MS-7731903')).toBeUndefined()
    expect(byId(d.messages, 'MS-7731898')).toBeUndefined()
  })
  it('MS-7731902 failure: «ما عنده واتساب», 131026, Najd Smile, BK-48213, timeline to MS-7731888', () => {
    const m = byId(d.messages, 'MS-7731902')
    expect(m.failReason.ar).toBe('الرقم ما عنده واتساب')
    expect(m).toMatchObject({ errorCode: '131026', providerId: 'PR-0031', bookingId: 'BK-48213', appLanguage: 'ar', fallbackId: 'MS-7731888' })
    expect(m.timeline.map((s) => s.key)).toEqual(['queued', 'failed', 'fallback', 'delivered'])
    expect(m.text.ar).not.toContain('بكرة')
    // The text as sent: 96 UCS-2 units (Figma's 101 less «بكرة ») → still 2 SMS parts (WAVE7 §12.4).
    expect(smsLength(m.text.ar)).toMatchObject({ encoding: 'ucs2', units: 96, segments: 2 })
  })
  it('campaign routes are pre-rendered; a draft opens the wizard', () => {
    expect(ROUTE_IDS.campaigns()).toEqual(['CP-0088', 'CP-0086', 'CP-0084', 'CP-0090'])
    expect(recordHref('campaigns', byId(d.campaigns, 'CP-0088'))).toBe('/notifications/campaigns/CP-0088')
    expect(recordHref('campaigns', byId(d.campaigns, 'CP-0090'))).toBe('/notifications/campaigns/new?draft=CP-0090')
    expect(arData.status.campaigns.cancelled).toBe('انلغت')
    expect(enData.status.campaigns.cancelled).toBe('Cancelled')
  })
})

describe('roles (flows 15–17)', () => {
  it('banner / template / campaign actions: super + marketing; the auditor and others are disabled', () => {
    for (const a of ['banner.publish', 'banner.pause', 'banner.end', 'banner.duplicate', 'banner.reorder', 'template.test', 'campaign.schedule', 'campaign.cancel', 'notifications.matrix']) {
      expect(can('super', a), a).toBe(true)
      expect(can('marketing', a), a).toBe(true)
      expect(can('auditor', a), a).toBe(false)
      expect(can('support', a), a).toBe(false)
    }
  })
  it('message.resend: super + marketing + support (§17.11)', () => {
    expect(['super', 'marketing', 'support', 'operations', 'auditor'].map((r) => can(r, 'message.resend'))).toEqual([true, true, true, false, false])
  })
})
