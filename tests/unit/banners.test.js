import { beforeEach, describe, expect, it } from 'vitest'

// Banners actions (Wave 7; WAVE7_MAP §9–§11, §15, §17.3–17.4, §17.10): form defaults + validation, save draft /
// publish (live → next Home slot, later start → scheduled), edit, publish now, pause keeps the slot, resume, end,
// duplicate as a draft, delete a draft, reorder (paused keep their slots), export (the only audited action), role guards.
// Runs on the real store with an in-memory localStorage.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, write, __resetForTests } = await import('@/lib/store/store')
const { fromHijri, addDays } = await import('@/lib/dates')
const B = await import('@/lib/domain/banners')

const banner = (id) => getState().data.banners.find((b) => b.id === id)
const asRole = (role) => write((s) => void (s.session.asRole = role))
const R = (day) => fromHijri(1448, 7, day)
const KB = 1024
const auditCount = () => getState().data.audit.length

/** The Figma New banner values (C 1005:1856), dated from today (§17.3). */
function figmaForm(over = {}) {
  const f = B.bannerForm(null)
  f.content.ar = { title: 'خصم 25% على تنظيف الأسنان', subtitle: 'عند نجد سمايل في الرياض لين 15 رجب', cta: 'احجز الحين' }
  f.content.en = { title: '25% off dental cleaning', subtitle: 'At Najd Smile in Riyadh until 15 Rajab', cta: 'Book now' }
  f.targetRef = 'najd-cleaning'
  f.placements = { app: true, store: false, website: true }
  f.images = { app: { name: 'dental-app.jpg', size: 214 * KB, type: 'image/jpeg' }, web: { name: 'dental-web.jpg', size: 388 * KB, type: 'image/jpeg' } }
  return Object.assign(f, over)
}

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('form defaults and validation', () => {
  it('new opens empty: today → +14 days, Riyadh, all users, App · Home, offer', () => {
    const f = B.bannerForm(null)
    expect(f).toMatchObject({ id: null, kind: 'offer', targetRef: '', city: 'riyadh', audience: 'all', start: R(8), end: addDays(R(8), 14) })
    expect(f.placements).toEqual({ app: true, store: false, website: false })
    expect(f.content.ar.title).toBe('')
  })

  it('edit loads the record', () => {
    const f = B.bannerForm(banner('BN-0214'))
    expect(f).toMatchObject({ id: 'BN-0214', kind: 'offer', targetRef: 'najd-cleaning', start: R(1), end: R(15) })
    expect(f.content.ar.cta).toBe('احجز الحين')
    expect(f.images.app.name).toBe('dental-app.jpg')
  })

  it('draft needs a title; publish needs places, a target, dates in order and images within the limits', () => {
    const empty = B.bannerForm(null)
    expect(B.bannerFormErrors(empty, 'draft')).toEqual({ title: true })
    expect(B.bannerFormErrors(empty, 'publish')).toMatchObject({ title: true, target: true, images: { app: 'missing' } })
    expect(B.bannerFormErrors(figmaForm())).toEqual({})
    expect(B.bannerFormErrors(figmaForm({ placements: { app: false, store: false, website: false } }))).toMatchObject({ placements: true })
    expect(B.bannerFormErrors(figmaForm({ end: R(1), start: R(9) }))).toMatchObject({ dates: true })
    const big = figmaForm()
    big.images = { ...big.images, app: { name: 'dental-app.jpg', size: 640 * KB, type: 'image/jpeg' } }
    expect(B.bannerFormErrors(big)).toEqual({ images: { app: 'size' } })
    expect(B.bannerFormErrors(figmaForm({ kind: 'link', link: 'nabdi' }))).toMatchObject({ target: true })
    expect(B.bannerFormErrors(figmaForm({ kind: 'link', link: 'https://nabdi.sa/offers' }))).toEqual({})
  })
})

describe('save draft / publish / edit', () => {
  it('save draft → BN-0218 draft at the top of All, no audit', () => {
    const before = auditCount()
    const res = B.saveBanner({ form: figmaForm(), mode: 'draft' })
    expect(res).toMatchObject({ id: 'BN-0218', status: 'draft', rank: null })
    expect(B.bannerTabs(getState(), 'all')[0].id).toBe('BN-0218')
    expect(banner('BN-0218')).toMatchObject({ placement: 'appAndWeb', kind: 'offer', ownerName: { ar: 'نجد سمايل', en: 'Najd Smile' }, order: null })
    expect(auditCount()).toBe(before)
  })

  it('publish from today → active, 4th on Home («رابع»); the publish summary says so first', () => {
    const f = figmaForm()
    const sum = B.publishSummary(getState(), f)
    expect(sum).toMatchObject({ places: ['app', 'website'], city: 'riyadh', position: 4, scheduled: false })
    expect(B.ordinal(sum.position)).toBe('رابع')
    const res = B.saveBanner({ form: f, mode: 'publish' })
    expect(res).toEqual({ id: 'BN-0218', status: 'active', rank: 4 })
    expect(B.homeBanners(getState()).map((b) => b.id)).toEqual(['BN-0214', 'BN-0211', 'BN-0209', 'BN-0218'])
    expect(B.bannerCounts(getState()).active).toBe(4)
  })

  it('publish with a later start → scheduled, off Home', () => {
    const res = B.saveBanner({ form: figmaForm({ start: R(20), end: R(28) }), mode: 'publish' })
    expect(res).toMatchObject({ status: 'scheduled', rank: null })
    expect(banner(res.id).order).toBeNull()
    expect(B.bannerTabs(getState(), 'scheduled').map((b) => b.id)).toEqual(['BN-0216', res.id, 'BN-0217'])
  })

  it('publish refuses an image over the limit', () => {
    const f = figmaForm()
    f.images.app = { name: 'big.jpg', size: 640 * KB, type: 'image/jpeg' }
    expect(B.saveBanner({ form: f, mode: 'publish' })).toBe(false)
    expect(banner('BN-0218')).toBeUndefined()
  })

  it('edit a live banner: changes saved, status and slot kept; the stored placement key stays', () => {
    const f = B.bannerForm(banner('BN-0211'))
    f.content.ar.subtitle = 'طبيب يجيك البيت'
    expect(B.saveBanner({ form: f, mode: 'save' })).toEqual({ id: 'BN-0211', status: 'active', rank: 2 })
    expect(banner('BN-0211').content.ar.subtitle).toBe('طبيب يجيك البيت')
    const g = B.bannerForm(banner('BN-0198'))
    expect(B.saveBanner({ form: g, mode: 'save' })).toBe(false) // ended: read-only
  })

  it('publish a saved draft', () => {
    const { id } = B.saveBanner({ form: figmaForm(), mode: 'draft' })
    const res = B.saveBanner({ form: B.bannerForm(banner(id)), mode: 'publish' })
    expect(res).toEqual({ id, status: 'active', rank: 4 })
  })
})

describe('row menu actions', () => {
  it('menu per status', () => {
    const s = getState()
    const m = (id) => B.bannerMenu(s.data.banners.find((b) => b.id === id))
    expect(m('BN-0214')).toEqual(['edit', 'duplicate', 'pause', 'end'])
    expect(m('BN-0217')).toEqual(['edit', 'duplicate', 'publishNow', 'end'])
    expect(m('BN-0198')).toEqual(['view', 'duplicate'])
    expect(m('BN-0192')).toEqual(['view', 'duplicate']) // paused but its end passed
  })

  it('pause keeps the slot; the Active tab drops it; resume puts it back in spot 2', () => {
    expect(B.pauseBanner({ id: 'BN-0211' })).toBe(true)
    expect(banner('BN-0211')).toMatchObject({ status: 'paused', order: 2, pausedBy: 'AD-01' })
    expect(B.homeBanners(getState()).map((b) => b.id)).toEqual(['BN-0214', 'BN-0209'])
    expect(B.homeRank(getState(), 'BN-0209')).toBe(2)
    expect(B.bannerTab(banner('BN-0211'))).toBeNull() // All only while paused
    expect(B.pauseBanner({ id: 'BN-0211' })).toBe(false)
    expect(B.resumeBanner({ id: 'BN-0211' })).toEqual({ rank: 2 })
    expect(B.homeBanners(getState()).map((b) => b.id)).toEqual(['BN-0214', 'BN-0211', 'BN-0209'])
  })

  it('end → Ended, off Home, the others close the gap', () => {
    expect(B.endBanner({ id: 'BN-0214' })).toBe(true)
    expect(banner('BN-0214')).toMatchObject({ status: 'ended', order: null })
    expect(banner('BN-0214').endedAt).toMatch(/^2026-12-17T/)
    expect(B.endedOn(banner('BN-0214'))).toBe(R(8))
    expect(B.homeBanners(getState()).map((b) => [b.id, b.order])).toEqual([
      ['BN-0211', 1],
      ['BN-0209', 2],
    ])
    expect(B.bannerTabs(getState(), 'ended').map((b) => b.id)).toContain('BN-0214')
    expect(B.endBanner({ id: 'BN-0214' })).toBe(false)
    expect(B.endBanner({ id: 'BN-0192' })).toBe(false) // already in Ended
  })

  it('publish now: scheduled BN-0216 starts today, 4th on Home', () => {
    expect(B.publishBannerNow({ id: 'BN-0216' })).toEqual({ id: 'BN-0216', rank: 4 })
    expect(banner('BN-0216')).toMatchObject({ status: 'active', start: R(8), order: 4 })
  })

  it('duplicate → a draft next to the source with the next id; delete the draft', () => {
    const id = B.duplicateBanner({ id: 'BN-0214' })
    expect(id).toBe('BN-0218')
    const all = B.bannerTabs(getState(), 'all').map((b) => b.id)
    expect(all.slice(0, 2)).toEqual(['BN-0218', 'BN-0214'])
    expect(banner(id)).toMatchObject({ status: 'draft', order: null, ctr: null, copiedFrom: 'BN-0214', start: R(1), end: R(15) })
    expect(banner(id).offerBadge).toBeUndefined() // S8: gold stays on BN-0214 only
    expect(banner('BN-0214').offerBadge).toEqual({ ar: 'خصم 25%', en: '25% off' })
    expect(B.deleteBannerDraft({ id: 'BN-0214' })).toBe(false)
    expect(B.deleteBannerDraft({ id })).toBe(true)
    expect(banner(id)).toBeUndefined()
  })

  it('M3: an ended banner duplicates with fresh dates (today → +14); a past end date blocks publishing', () => {
    const id = B.duplicateBanner({ id: 'BN-0198' })
    expect(banner(id)).toMatchObject({ status: 'draft', start: R(8), end: addDays(R(8), 14) })
    const f = B.bannerForm(banner(id))
    expect(B.bannerFormErrors(f, 'publish').end).toBeUndefined()
    const past = { ...f, start: R(1), end: R(7) }
    expect(B.bannerFormErrors(past, 'publish')).toMatchObject({ end: true })
    expect(B.bannerFormErrors(past, 'draft').end).toBeUndefined()
    expect(B.saveBanner({ form: past, mode: 'publish' })).toBe(false)
    expect(banner(id).status).toBe('draft')
  })
})

describe('reorder', () => {
  it('saves the Figma drag (BN-0211 first)', () => {
    expect(B.reorderBanners({ ids: ['BN-0211', 'BN-0214', 'BN-0209'] })).toBe(true)
    expect(B.homeBanners(getState()).map((b) => [b.id, b.order])).toEqual([
      ['BN-0211', 1],
      ['BN-0214', 2],
      ['BN-0209', 3],
    ])
  })

  it('needs every live banner exactly once', () => {
    expect(B.reorderBanners({ ids: ['BN-0211', 'BN-0214'] })).toBe(false)
    expect(B.reorderBanners({ ids: ['BN-0211', 'BN-0211', 'BN-0209'] })).toBe(false)
    expect(B.reorderBanners({ ids: ['BN-0211', 'BN-0214', 'BN-0217'] })).toBe(false)
  })

  it('a paused banner keeps its slot while the live ones swap', () => {
    B.pauseBanner({ id: 'BN-0211' })
    expect(B.reorderBanners({ ids: ['BN-0209', 'BN-0214'] })).toBe(true)
    expect(banner('BN-0211').order).toBe(2)
    expect(B.homeBanners(getState()).map((b) => b.id)).toEqual(['BN-0209', 'BN-0214'])
    B.resumeBanner({ id: 'BN-0211' })
    expect(B.homeBanners(getState()).map((b) => b.id)).toEqual(['BN-0209', 'BN-0211', 'BN-0214'])
  })
})

describe('export + roles', () => {
  it('export writes one audit entry (area growth)', () => {
    const before = auditCount()
    const file = B.bannerExportFileName({ year: 1448, month: 7, day: 8 })
    expect(file).toBe('banners-1448-07-08.xlsx')
    const entry = B.exportBanners({ file, rows: 7 })
    expect(entry).toMatchObject({ area: 'growth', action: 'banner.export', file, rows: 7 })
    expect(auditCount()).toBe(before + 1)
  })

  it('the auditor exports but changes nothing', () => {
    asRole('auditor')
    expect(B.exportBanners({ file: 'banners-1448-07-08.xlsx', rows: 7 })).toBeTruthy()
    expect(B.saveBanner({ form: figmaForm(), mode: 'draft' })).toBe(false)
    expect(B.saveBanner({ form: figmaForm(), mode: 'publish' })).toBe(false)
    expect(B.pauseBanner({ id: 'BN-0214' })).toBe(false)
    expect(B.endBanner({ id: 'BN-0214' })).toBe(false)
    expect(B.duplicateBanner({ id: 'BN-0214' })).toBe(false)
    expect(B.publishBannerNow({ id: 'BN-0216' })).toBe(false)
    expect(B.reorderBanners({ ids: ['BN-0211', 'BN-0214', 'BN-0209'] })).toBe(false)
    expect(banner('BN-0214').status).toBe('active')
  })

  it('marketing can do everything', () => {
    asRole('marketing')
    expect(B.pauseBanner({ id: 'BN-0214' })).toBe(true)
    expect(B.duplicateBanner({ id: 'BN-0211' })).toBe('BN-0218')
  })
})
