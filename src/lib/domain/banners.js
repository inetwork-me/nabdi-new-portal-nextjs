// Banners & offers read model (Wave 7; WAVE7_MAP §2–3, §12.1–12.2, §14.4–14.5, §14.20, §15, §17.3–17.4). Pure reads over
// the store document. The Banners builder adds the actions here as apply…(draft, args) (unit-tested) + store forms
// through the single write() (same pattern as supply-sections.js): publish · draft · duplicate · pause · resume · end ·
// reorder · export. No audit for banner actions (not in brief §6b), except Export.
//
// Tabs   All = every banner (store order; Figma's All order is the seed order). Active = status active, by `order`.
//        Scheduled = status scheduled, by start. Ended = status ended, or any non-draft banner whose end date passed
//        (BN-0192 paused with an end in Jumada II sits here with its «أوقفناه» badge), newest end first.
// Home   position on Home = `order` (1-based) among active banners. A new banner lands after the live ones
//        (3 live → «رابع»); pausing keeps `order` (the dialog: «بدون ما يتغيّر ترتيبه»).
import { write, logEvent } from '@/lib/store/store'
import { DEMO_NOW } from '@/lib/clock'
import { DEMO_TODAY, addDays } from '@/lib/dates'
import { checkBannerImage } from '@/components/portal/compositions/growth/rules'
import { addAudit, nextId } from './audit'
import { currentRole, currentUser } from './session'
import { can, canOpen } from './roles'

export const BANNER_TABS = ['all', 'active', 'scheduled', 'ended']
export const BANNER_STATUSES = ['draft', 'scheduled', 'active', 'paused', 'ended']
/** Form target types (hint «قسم · مزود · خدمة · منتج · عرض · صفحة داخلية · رابط خارجي»); kind = target type. */
export const BANNER_TARGET_TYPES = ['section', 'provider', 'service', 'product', 'offer', 'page', 'link']
export const BANNER_PLACES = ['app', 'store', 'website']

const list = (state) => state?.data?.banners ?? []

/* ------------------------------------------------------------------ tabs */

/** Has the banner's end date passed (end < today)? Open-ended banners never pass. */
export const endPassed = (b, today = DEMO_TODAY) => Boolean(b?.end) && b.end < today

/** Which status tab a banner belongs to (besides All): 'active' | 'scheduled' | 'ended' | null (draft, paused in run). */
export function bannerTab(b, today = DEMO_TODAY) {
  if (!b || b.status === 'draft') return null
  if (b.status === 'ended' || endPassed(b, today)) return 'ended'
  if (b.status === 'active') return 'active'
  if (b.status === 'scheduled') return 'scheduled'
  return null // paused, still inside its dates: All only (resume from the menu)
}

const byOrder = (a, b) => (a.order ?? 999) - (b.order ?? 999)
const byStart = (a, b) => String(a.start ?? '').localeCompare(String(b.start ?? ''))
const byEndDesc = (a, b) => String(b.end ?? b.endedAt ?? '').localeCompare(String(a.end ?? a.endedAt ?? ''))

/** Rows of a tab. all = store order; active by order; scheduled by start (BN-0216 then BN-0217); ended newest end first. */
export function bannerTabs(state, tab = 'all', today = DEMO_TODAY) {
  const rows = list(state)
  if (tab === 'all' || !BANNER_TABS.includes(tab)) return [...rows]
  const inTab = rows.filter((b) => bannerTab(b, today) === tab)
  if (tab === 'active') return inTab.sort(byOrder)
  if (tab === 'scheduled') return inTab.sort(byStart)
  return inTab.sort(byEndDesc)
}

/** Counts per tab + per status. Seed: all 7 · active 3 · scheduled 2 · ended 2 («بانرات نشطة 3 · واثنين مجدولة»). */
export function bannerCounts(state, today = DEMO_TODAY) {
  const rows = list(state)
  const out = { all: rows.length, active: 0, scheduled: 0, ended: 0 }
  for (const b of rows) {
    const t = bannerTab(b, today)
    if (t) out[t] += 1
  }
  out.byStatus = Object.fromEntries(BANNER_STATUSES.map((s) => [s, rows.filter((b) => b.status === s).length]))
  return out
}

/* ------------------------------------------------------------------ Home order */

/** Active banners on Home in order (what the Active tab reorders). */
export const homeBanners = (state, today = DEMO_TODAY) => bannerTabs(state, 'active', today)

/**
 * The 1-based spot a banner takes on Home. An active (or paused) banner keeps its `order`; anything else lands after
 * the live ones (seed: 3 live → 4 «رابع»). excludeId: the banner being edited (not counted twice).
 */
export function homePosition(state, { id = null } = {}, today = DEMO_TODAY) {
  const rec = id ? list(state).find((b) => b.id === id) : null
  if (rec?.order != null && (rec.status === 'active' || rec.status === 'paused')) return rec.order
  return homeBanners(state, today).filter((b) => b.id !== id).length + 1
}

const ORDINALS = {
  ar: ['أول', 'ثاني', 'ثالث', 'رابع', 'خامس', 'سادس', 'سابع', 'ثامن', 'تاسع', 'عاشر'],
  en: ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'],
}
/** 1 → «أول» / "first" … 10; past 10 → the number («11» / "11th"). */
export function ordinal(n, locale = 'ar') {
  const w = ORDINALS[locale === 'en' ? 'en' : 'ar'][n - 1]
  if (w) return w
  if (locale !== 'en') return String(n)
  const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th')
  return `${n}${s}`
}

/* ------------------------------------------------------------------ placements */

/**
 * Form booleans → the stored label key (data.placement). App alone → 'appHome' (the form writes «التطبيق · الرئيسية»;
 * BN-0198 keeps its older 'app' key, WAVE7 §14.5). null when nothing is ticked.
 */
export function placementKey(p = {}) {
  const { app, store, website } = p
  if (app && store && website) return 'everywhere'
  if (app && store) return 'appAndStore'
  if (app && website) return 'appAndWeb'
  if (store && website) return 'storeAndWeb'
  if (app) return 'appHome'
  if (store) return 'store'
  if (website) return 'website'
  return null
}

/** Places ticked, reading order (app · store · website). */
export const placesOf = (p = {}) => BANNER_PLACES.filter((k) => p[k])

/** Image slots a banner needs: app (app or store ticked) and web (website ticked). */
export const imageSlots = (p = {}) => [...(p.app || p.store ? ['app'] : []), ...(p.website ? ['web'] : [])]

/** Image errors per needed slot → { app?: 'missing' | 'type' | 'size', web?: … }; {} when ready to publish. */
export function bannerImageErrors(images = {}, placements = {}) {
  const out = {}
  for (const slot of imageSlots(placements)) {
    const f = images?.[slot]
    const err = f ? checkBannerImage(f, slot) : 'missing'
    if (err) out[slot] = err
  }
  return out
}

/* ------------------------------------------------------------------ publish */

/**
 * What the Publish / Schedule dialog says, as parts for the ICU copy (WAVE7 §15): «يظهر في {الأماكن} لـ{المدينة} من
 * {البداية} لين {النهاية}، ويصير {الترتيب} في ترتيب الرئيسية.» → { places, city, start, end, position (null when App
 * isn't ticked), scheduled (start after today → «تجدول البانر؟») }.
 */
export function publishSummary(state, form = {}, today = DEMO_TODAY) {
  const places = placesOf(form.placements)
  const scheduled = Boolean(form.start) && form.start > today
  const position = form.placements?.app ? homePosition(state, { id: form.id ?? null }, today) : null
  return { places, city: form.city ?? 'all', start: form.start ?? today, end: form.end ?? null, position, scheduled }
}

/** The status a published form gets: scheduled when it starts after today, else active. */
export const publishStatus = (form = {}, today = DEMO_TODAY) => (form.start && form.start > today ? 'scheduled' : 'active')

/** Next banner id (seed → BN-0218). */
export const nextBannerId = (state) => nextId('BN', list(state))

/* ------------------------------------------------------------------ targets (form «وين يودّي البانر») */

/**
 * What a banner can lead to, per target type (the form's second Select). The seeded banners' targets plus a few
 * fictional ones so every type has choices. owner = the meta line's third part («نجد سمايل»); providerId for links.
 * 'link' is free text (an https URL), not a list.
 */
export const BANNER_TARGETS = [
  { type: 'offer', ref: 'najd-cleaning', label: { ar: 'تنظيف الأسنان بخصم 25% · نجد سمايل', en: 'Dental cleaning 25% off · Najd Smile' }, owner: { ar: 'نجد سمايل', en: 'Najd Smile' }, providerId: 'PR-0031' },
  { type: 'offer', ref: 'ramadan-packages', label: { ar: 'عروض رمضان على الباقات · كل المزودين', en: 'Ramadan package offers · all providers' }, owner: { ar: 'كل المزودين', en: 'all providers' }, providerId: null },
  { type: 'offer', ref: 'andalus-winter-derma', label: { ar: 'خصم الشتاء على الجلدية · مجمع الأندلس', en: 'Winter dermatology offer · Al-Andalus' }, owner: { ar: 'مجمع الأندلس', en: 'Al-Andalus' }, providerId: 'PR-0058' },
  { type: 'service', ref: 'taiba-home-checkup', label: { ar: 'فحص شامل في البيت · مستشفى طيبة', en: 'Home check-up · Taiba Hospital' }, owner: { ar: 'مستشفى طيبة', en: 'Taiba Hospital' }, providerId: 'PR-0009' },
  { type: 'service', ref: 'andalus-flu', label: { ar: 'تطعيم الإنفلونزا · عيادات الأندلس', en: 'Flu shot · Al-Andalus Clinics' }, owner: { ar: 'عيادات الأندلس', en: 'Al-Andalus' }, providerId: 'PR-0058' },
  { type: 'provider', ref: 'PR-0040', label: { ar: 'صيدليات الريحان', en: 'Al Rayhan Pharmacies' }, owner: { ar: 'صيدليات الريحان', en: 'Al Rayhan' }, providerId: 'PR-0040' },
  { type: 'provider', ref: 'PR-0031', label: { ar: 'نجد سمايل', en: 'Najd Smile' }, owner: { ar: 'نجد سمايل', en: 'Najd Smile' }, providerId: 'PR-0031' },
  { type: 'provider', ref: 'PR-0009', label: { ar: 'مستشفى طيبة', en: 'Taiba Hospital' }, owner: { ar: 'مستشفى طيبة', en: 'Taiba Hospital' }, providerId: 'PR-0009' },
  { type: 'section', ref: 'home-visits', label: { ar: 'الزيارات المنزلية', en: 'Home visits' }, owner: null, providerId: null },
  { type: 'section', ref: 'packages', label: { ar: 'الباقات', en: 'Packages' }, owner: null, providerId: null },
  { type: 'section', ref: 'pharmacy', label: { ar: 'الصيدلية', en: 'Pharmacy' }, owner: null, providerId: null },
  { type: 'product', ref: 'rayhan-vitamin-d', label: { ar: 'فيتامين د 1000 وحدة · صيدليات الريحان', en: 'Vitamin D 1000 IU · Al Rayhan' }, owner: { ar: 'صيدليات الريحان', en: 'Al Rayhan' }, providerId: 'PR-0040' },
  { type: 'product', ref: 'rayhan-bp-monitor', label: { ar: 'جهاز قياس الضغط · صيدليات الريحان', en: 'Blood pressure monitor · Al Rayhan' }, owner: { ar: 'صيدليات الريحان', en: 'Al Rayhan' }, providerId: 'PR-0040' },
  { type: 'page', ref: 'supply', label: { ar: 'نبضي للتوريد', en: 'Nabdi Supply' }, owner: null, providerId: null },
  { type: 'page', ref: 'charity', label: { ar: 'تبرّع مع نبضي', en: 'Give with Nabdi' }, owner: null, providerId: null },
]

export const targetsOf = (type) => BANNER_TARGETS.filter((x) => x.type === type)
export const findTarget = (type, ref) => BANNER_TARGETS.find((x) => x.type === type && x.ref === ref) ?? null

/** An external link must be an https URL. */
export const validLink = (v) => /^https:\/\/[^\s.]+\.[^\s]+$/.test(String(v ?? '').trim())

/* ------------------------------------------------------------------ form */

export const BANNER_AUDIENCES = ['all', 'new', 'returning']

/**
 * A form draft from a record (edit) or the §17.3 defaults (new: empty copy, start = today, end = start + 14 days,
 * Riyadh, all users, App · Home ticked, target type «عرض» with nothing picked yet).
 */
export function bannerForm(rec = null, today = DEMO_TODAY) {
  if (!rec) {
    return {
      id: null,
      content: { ar: { title: '', subtitle: '', cta: '' }, en: { title: '', subtitle: '', cta: '' } },
      kind: 'offer',
      targetRef: '',
      link: '',
      placements: { app: true, store: false, website: false },
      city: 'riyadh',
      audience: 'all',
      start: today,
      end: addDays(today, 14),
      images: {},
    }
  }
  const empty = { title: '', subtitle: '', cta: '' }
  return {
    id: rec.id,
    content: { ar: { ...empty, ...(rec.content?.ar ?? {}) }, en: { ...empty, ...(rec.content?.en ?? {}) } },
    kind: rec.kind ?? rec.target?.type ?? 'offer',
    targetRef: rec.target?.type === 'link' ? '' : (rec.target?.ref ?? ''),
    link: rec.target?.type === 'link' ? (rec.target?.ref ?? '') : '',
    placements: { app: false, store: false, website: false, ...(rec.placements ?? {}) },
    city: rec.city ?? 'all',
    audience: rec.audience ?? 'all',
    start: rec.start ?? today,
    end: rec.end ?? null,
    images: { ...(rec.images ?? {}) },
  }
}

/**
 * Field errors → { title, placements, target, dates, end, images: { app?, web? } } (only the failing keys). mode 'draft'
 * needs the Arabic title only; 'publish' / 'save' need everything (images within their limits, a target, a place).
 */
export function bannerFormErrors(form, mode = 'publish', today = DEMO_TODAY) {
  const out = {}
  if (!String(form?.content?.ar?.title ?? '').trim()) out.title = true
  if (mode === 'draft') return out
  if (!placesOf(form.placements).length) out.placements = true
  if (form.kind === 'link' ? !validLink(form.link) : !findTarget(form.kind, form.targetRef)) out.target = true
  if (!form.start || (form.end && form.end < form.start)) out.dates = true
  // M3: a banner whose end date has passed can't be published / scheduled / saved live (it would land «نشط» in Ended).
  if (form.end && form.end < today) out.end = true
  const img = bannerImageErrors(form.images, form.placements)
  if (Object.keys(img).length) out.images = img
  return out
}

/* ------------------------------------------------------------------ actions (WAVE7 §9–§11, §15, §17.4) */

const findB = (draft, id) => list(draft).find((b) => b.id === id) ?? null
const may = (draft, action) => can(currentRole(draft), action)
const onHome = (b, today = DEMO_TODAY) => b.order != null && (b.status === 'active' || b.status === 'paused') && !endPassed(b, today)

/** Renumber the Home slots (active + paused keep theirs) 1…n, in their current order. */
function compactOrder(draft) {
  const held = list(draft).filter((b) => onHome(b)).sort(byOrder)
  held.forEach((b, i) => {
    b.order = i + 1
  })
  for (const b of list(draft)) if (!onHome(b)) b.order = null
}
const nextOrder = (draft) => list(draft).filter((b) => onHome(b)).reduce((m, b) => Math.max(m, b.order), 0) + 1

/** 1-based place among the live banners on Home (what the «نشط · n» badge and the resume toast say). */
export function homeRank(state, id, today = DEMO_TODAY) {
  const i = homeBanners(state, today).findIndex((b) => b.id === id)
  return i === -1 ? null : i + 1
}

/** The date a banner ended on (ended early → endedAt's day; otherwise its end). */
export function endedOn(b) {
  const at = b?.endedAt ? String(b.endedAt).slice(0, 10) : null
  if (at && (!b.end || at < b.end)) return at
  return b?.end ?? at
}

/** Menu actions for a row by status (§15): what the ⋯ offers. */
export function bannerMenu(b, today = DEMO_TODAY) {
  if (!b) return []
  if (b.status === 'draft') return ['edit', 'duplicate', 'deleteDraft']
  if (bannerTab(b, today) === 'ended') return ['view', 'duplicate']
  if (b.status === 'scheduled') return ['edit', 'duplicate', 'publishNow', 'end']
  if (b.status === 'paused') return ['edit', 'duplicate', 'resume', 'end']
  return ['edit', 'duplicate', 'pause', 'end']
}

function recordFrom(form, base = {}) {
  const ar = form.content?.ar ?? {}
  const en = form.content?.en ?? {}
  const target =
    form.kind === 'link'
      ? { type: 'link', ref: String(form.link ?? '').trim(), label: { ar: String(form.link ?? '').trim(), en: String(form.link ?? '').trim() } }
      : (() => {
          const t = findTarget(form.kind, form.targetRef)
          return t ? { type: t.type, ref: t.ref, label: t.label } : null
        })()
  const owner = form.kind === 'link' ? null : findTarget(form.kind, form.targetRef)
  const places = { app: !!form.placements?.app, store: !!form.placements?.store, website: !!form.placements?.website }
  const samePlaces = base.placements && ['app', 'store', 'website'].every((k) => !!base.placements[k] === places[k])
  const images = {}
  for (const slot of imageSlots(places)) if (form.images?.[slot]) images[slot] = { ...form.images[slot] }
  return {
    title: { ar: String(ar.title ?? '').trim(), en: String(en.title ?? '').trim() || String(ar.title ?? '').trim() },
    content: {
      ar: { title: String(ar.title ?? '').trim(), subtitle: String(ar.subtitle ?? '').trim(), cta: String(ar.cta ?? '').trim() },
      en: { title: String(en.title ?? '').trim(), subtitle: String(en.subtitle ?? '').trim(), cta: String(en.cta ?? '').trim() },
    },
    kind: form.kind,
    target,
    ownerName: owner?.owner ?? (target ? null : (base.ownerName ?? null)),
    providerId: owner?.providerId ?? null,
    // Keep the stored label key when the places didn't change (BN-0198 «التطبيق», WAVE7 §14.5).
    placement: samePlaces && base.placement ? base.placement : placementKey(places),
    placements: places,
    city: form.city ?? 'all',
    audience: form.audience ?? 'all',
    start: form.start ?? null,
    end: form.end ?? null,
    images,
  }
}

/**
 * Save the form. mode: 'draft' («احفظ كمسودة»: status draft) · 'publish' («احفظ وانشر» → «انشره»: active from today or
 * scheduled when it starts later; a live one takes the next Home slot) · 'save' (a live banner's «احفظ التعديلات»:
 * keeps its status; active ↔ scheduled follow the start date). New forms get the next BN id (BN-0218).
 * → { id, status, rank } or false (role / validation).
 */
export function applySaveBanner(draft, { form, mode = 'publish' }) {
  const action = mode === 'publish' ? 'banner.publish' : 'banner.edit'
  if (!form || !may(draft, action) || !may(draft, 'banner.edit')) return false
  if (Object.keys(bannerFormErrors(form, mode)).length) return false
  const who = currentUser(draft)
  let b = form.id ? findB(draft, form.id) : null
  if (form.id && !b) return false
  if (b && bannerTab(b) === 'ended') return false // ended banners are read-only (Duplicate instead)
  if (b && mode === 'draft' && b.status !== 'draft') return false
  if (b && mode === 'save' && b.status === 'draft') return false
  const fields = recordFrom(form, b ?? {})
  if (!b) {
    b = { id: nextBannerId(draft), status: 'draft', order: null, ctr: null, createdAt: DEMO_NOW, createdBy: who?.id ?? null }
    draft.data.banners ??= []
    draft.data.banners.unshift(b)
  }
  Object.assign(b, fields, { editedAt: DEMO_NOW, editedBy: who?.id ?? null })
  if (mode === 'publish' || (mode === 'save' && (b.status === 'active' || b.status === 'scheduled'))) {
    const status = publishStatus(b)
    if (status === 'active' && b.status !== 'active') {
      b.order = nextOrder(draft)
      b.publishedAt ??= DEMO_NOW
    }
    if (status === 'scheduled') b.order = null
    b.status = status
  }
  compactOrder(draft)
  logEvent(draft, { type: 'bannerSaved', bannerId: b.id, mode, status: b.status })
  return { id: b.id, status: b.status, rank: homeRank(draft, b.id) }
}

/** Scheduled → «انشره الحين»: starts today, takes the next Home slot. → { id, rank } or false. */
export function applyPublishNow(draft, { id }) {
  const b = findB(draft, id)
  if (!b || b.status !== 'scheduled' || !may(draft, 'banner.publish')) return false
  b.start = DEMO_TODAY
  b.status = 'active'
  b.publishedAt = DEMO_NOW
  b.order = nextOrder(draft)
  compactOrder(draft)
  logEvent(draft, { type: 'bannerPublished', bannerId: b.id })
  return { id: b.id, rank: homeRank(draft, b.id) }
}

/** Pause (9.3): active → paused; keeps its Home slot (`order`). → true or false. */
export function applyPauseBanner(draft, { id }) {
  const b = findB(draft, id)
  if (!b || b.status !== 'active' || endPassed(b) || !may(draft, 'banner.pause')) return false
  b.status = 'paused'
  b.pausedAt = DEMO_NOW
  b.pausedBy = currentUser(draft)?.id ?? null
  logEvent(draft, { type: 'bannerPaused', bannerId: b.id })
  return true
}

/** Resume («رجّعه», gap): paused inside its dates → active in the same slot. → { rank } or false. */
export function applyResumeBanner(draft, { id }) {
  const b = findB(draft, id)
  if (!b || b.status !== 'paused' || endPassed(b) || !may(draft, 'banner.pause')) return false
  b.status = 'active'
  if (b.order == null) b.order = nextOrder(draft)
  b.resumedAt = DEMO_NOW
  delete b.pausedAt
  delete b.pausedBy
  compactOrder(draft)
  logEvent(draft, { type: 'bannerResumed', bannerId: b.id })
  return { rank: homeRank(draft, b.id) }
}

/** End now (9.4): → ended for good, off Home; the others close the gap. → true or false. */
export function applyEndBanner(draft, { id }) {
  const b = findB(draft, id)
  if (!b || b.status === 'ended' || b.status === 'draft' || bannerTab(b) === 'ended' || !may(draft, 'banner.end')) return false
  b.status = 'ended'
  b.endedAt = DEMO_NOW
  b.endedBy = currentUser(draft)?.id ?? null
  b.order = null
  compactOrder(draft)
  logEvent(draft, { type: 'bannerEnded', bannerId: b.id })
  return true
}

/**
 * Duplicate («انسخه»): a draft copy with the next id, same copy, places, dates and images. An ended source gets fresh
 * dates (today → +14 days, WAVE7 review M3). The gold offer badge stays on BN-0214 only (S8). → the new id or false.
 */
export function applyDuplicateBanner(draft, { id }) {
  const src = findB(draft, id)
  if (!src || !may(draft, 'banner.duplicate')) return false
  const copy = JSON.parse(JSON.stringify(src))
  for (const k of ['pausedAt', 'pausedBy', 'endedAt', 'endedBy', 'publishedAt', 'resumedAt', 'editedAt', 'editedBy', 'offerBadge']) delete copy[k]
  if (src.status === 'ended' || endPassed(src)) Object.assign(copy, { start: DEMO_TODAY, end: addDays(DEMO_TODAY, 14) })
  const who = currentUser(draft)
  Object.assign(copy, { id: nextBannerId(draft), status: 'draft', order: null, ctr: null, copiedFrom: src.id, createdAt: DEMO_NOW, createdBy: who?.id ?? null })
  const at = list(draft).indexOf(src)
  draft.data.banners.splice(at, 0, copy)
  logEvent(draft, { type: 'bannerDuplicated', bannerId: copy.id, from: src.id })
  return copy.id
}

/** Delete a draft (gap). → true or false. */
export function applyDeleteDraft(draft, { id }) {
  const b = findB(draft, id)
  if (!b || b.status !== 'draft' || !may(draft, 'banner.edit')) return false
  draft.data.banners = list(draft).filter((x) => x.id !== id)
  logEvent(draft, { type: 'bannerDraftDeleted', bannerId: id })
  return true
}

/**
 * Save the Home order (Active tab). ids = every live banner in the new order. Paused banners keep their slots; the
 * live ones fill the others in the new order; then 1…n. → true or false.
 */
export function applyReorderBanners(draft, { ids = [] }) {
  if (!may(draft, 'banner.reorder')) return false
  const live = homeBanners(draft)
  if (ids.length !== live.length || new Set(ids).size !== ids.length || !live.every((b) => ids.includes(b.id))) return false
  const held = list(draft).filter((b) => onHome(b)).sort(byOrder)
  const queue = [...ids]
  const next = held.map((b) => (b.status === 'active' ? findB(draft, queue.shift()) : b))
  next.forEach((b, i) => {
    b.order = i + 1
  })
  logEvent(draft, { type: 'bannersReordered', ids })
  return true
}

/** Export file name (Wave 5/6 pattern): banners-1448-07-08.xlsx. */
export function bannerExportFileName(hijri) {
  const p = (n) => String(n).padStart(2, '0')
  return `banners-${hijri.year}-${p(hijri.month)}-${p(hijri.day)}.xlsx`
}

/** Export (the only audited banner action, §17.4): every role that opens Banners. → the audit entry or false. */
export function applyBannerExport(draft, { file, rows = 0, tab = 'all' }) {
  const who = currentUser(draft)
  if (!who || !canOpen(who.role, 'banners') || !file) return false
  const n = Number(rows) || 0
  logEvent(draft, { type: 'bannersExport', file, tab, rows: n })
  return addAudit(draft, {
    area: 'growth',
    section: 'banners',
    kind: 'export',
    action: 'banner.export',
    change: { ar: 'صدّر ملف البانرات', en: 'Exported the banners file' },
    target: { type: 'file', id: file, name: { ar: file, en: file } },
    before: null,
    after: { ar: `${file} · ${n.toLocaleString('en-US')} صف`, en: `${file} · ${n.toLocaleString('en-US')} ${n === 1 ? 'row' : 'rows'}` },
    appliesTo: null,
    file,
    rows: n,
    href: '/banners',
  })
}

/* ------------------------------------------------------------------ store actions (pages call these) */

const run = (fn) => (args) => {
  let out = false
  write((d) => {
    out = fn(d, args)
  })
  return out
}
export const saveBanner = run(applySaveBanner)
export const publishBannerNow = run(applyPublishNow)
export const pauseBanner = run(applyPauseBanner)
export const resumeBanner = run(applyResumeBanner)
export const endBanner = run(applyEndBanner)
export const duplicateBanner = run(applyDuplicateBanner)
export const deleteBannerDraft = run(applyDeleteDraft)
export const reorderBanners = run(applyReorderBanners)
export const exportBanners = run(applyBannerExport)
