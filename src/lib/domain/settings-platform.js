// Settings › Cities & specialties, VAT & invoices, Integrations read model (Wave 9, WAVE9_MAP §2.4–2.6, §9.6–9.8,
// §12.4–12.6, §15 "Settings · platform"; lead decisions 3, 8, 10). Pure reads over data.cities / invoiceSettings /
// integrations / templates. Builder B adds the apply* flows (add / toggle city, save invoices, renew key, tests).
import { AGGREGATES } from '@/data/seed'
import { DEMO_NOW } from '@/lib/clock'
import { DEMO_TODAY, formatGregorian, formatHijri, fromHijri, toHijri } from '@/lib/dates'
import { write, logEvent } from '@/lib/store/store'
import { addAudit } from './audit'
import { currentUser } from './session'
import { can } from './roles'
import { daysBetween } from '@/lib/format'

const tx = (ar, en) => ({ ar, en })

/* ------------------------------------------------------------------ cities (decision 8: the one city source) */

/** Regions (the Add city «المنطقة» Select). Labels also in messages data.region.*. */
export const REGIONS = {
  riyadh: tx('منطقة الرياض', 'Riyadh Region'),
  makkah: tx('منطقة مكة المكرمة', 'Makkah Region'),
  madinah: tx('منطقة المدينة المنورة', 'Madinah Region'),
  eastern: tx('المنطقة الشرقية', 'Eastern Province'),
  asir: tx('منطقة عسير', 'Asir Region'),
  qassim: tx('منطقة القصيم', 'Qassim Region'),
  tabuk: tx('منطقة تبوك', 'Tabuk Region'),
  jazan: tx('منطقة جازان', 'Jazan Region'),
  najran: tx('منطقة نجران', 'Najran Region'),
  hail: tx('منطقة حائل', 'Hail Region'),
}
export const REGION_KEYS = Object.keys(REGIONS)

/** Cities an admin can add (not live in the seed), by region. Sample: الطائف / Taif, منطقة مكة المكرمة (dialog 9.7). */
export const CITY_CATALOGUE = [
  { key: 'taif', name: tx('الطائف', 'Taif'), region: 'makkah' },
  { key: 'qunfudhah', name: tx('القنفذة', 'Al Qunfudhah'), region: 'makkah' },
  { key: 'kharj', name: tx('الخرج', 'Al Kharj'), region: 'riyadh' },
  { key: 'majmaah', name: tx('المجمعة', 'Al Majmaah'), region: 'riyadh' },
  { key: 'yanbu', name: tx('ينبع', 'Yanbu'), region: 'madinah' },
  { key: 'ahsa', name: tx('الأحساء', 'Al Ahsa'), region: 'eastern' },
  { key: 'jubail', name: tx('الجبيل', 'Jubail'), region: 'eastern' },
  { key: 'bisha', name: tx('بيشة', 'Bisha'), region: 'asir' },
  { key: 'bukayriyah', name: tx('البكيرية', 'Al Bukayriyah'), region: 'qassim' },
  { key: 'duba', name: tx('ضباء', 'Duba'), region: 'tabuk' },
  { key: 'sabya', name: tx('صبيا', 'Sabya'), region: 'jazan' },
  { key: 'sharurah', name: tx('شرورة', 'Sharurah'), region: 'najran' },
]

/** Rows the Cities card shows before «اعرض كل المدن»: the first 6 live cities + every closed one (drawn: 6 + Hail). */
export const CITIES_SHOWN_LIVE = 6

/** { live, total, providers, shown, more } — drawn «14 مدينة شغّالة», «و8 مدن ثانية · 186 مزود في كل المدن». */
export function citySummary(state) {
  const list = state.data.cities ?? []
  const live = list.filter((c) => c.live)
  const shown = [...live.slice(0, CITIES_SHOWN_LIVE), ...list.filter((c) => !c.live)]
  return {
    live: live.length,
    total: list.length,
    providers: list.reduce((n, c) => n + (c.providers ?? 0), 0),
    shown,
    more: list.length - shown.length,
  }
}
export const cityByKey = (state, key) => (state.data.cities ?? []).find((c) => c.key === key) ?? null
/** Live city keys (Shipping › New zone, Reports «في 14 مدينة»). */
export const liveCityKeys = (state) => (state.data.cities ?? []).filter((c) => c.live).map((c) => c.key)

/** Add city «المدينة» options for a region: catalogue cities not already in the list. */
export function addCityOptions(state, region) {
  const have = new Set((state.data.cities ?? []).map((c) => c.key))
  return CITY_CATALOGUE.filter((c) => c.region === region && !have.has(c.key))
}
/** Regions that still have a city to add. */
export const addCityRegions = (state) => REGION_KEYS.filter((r) => addCityOptions(state, r).length)

/* ------------------------------------------------------------------ specialties (read-only, 33) */

const sp = (code, ar, en, providers) => ({ code, name: tx(ar, en), providers })
/**
 * The Nabdi specialty list (copied from provider-portal-web specialties.js, 33). Drawn labels win for the 6 drawn rows
 * (A 47:5583: «الأسنان», «الأطفال», "Paediatrics", "Obstetrics & gynaecology" …). Counts = platform totals (fictional
 * beyond the 6 drawn). Order: by providers, most first.
 */
export const SPECIALTIES = [
  sp('MED-FM', 'طب الأسرة', 'Family medicine', 42),
  sp('DEN', 'الأسنان', 'Dentistry', 36),
  sp('MED-PEDS', 'الأطفال', 'Paediatrics', 29),
  sp('MED-OBGYN', 'النساء والولادة', 'Obstetrics & gynaecology', 24),
  sp('DERM', 'الجلدية', 'Dermatology', 21),
  sp('PT', 'العلاج الطبيعي', 'Physiotherapy', 18),
  sp('MED-INT', 'الباطنة', 'Internal medicine', 17),
  sp('MED-OPH', 'طب وجراحة العيون', 'Ophthalmology', 15),
  sp('MED-RAD', 'الأشعة', 'Radiology', 14),
  sp('MED-ORTHO', 'جراحة العظام', 'Orthopedics', 13),
  sp('MED-ENT', 'الأنف والأذن والحنجرة', 'Ear, nose & throat', 12),
  sp('MED-CARD', 'القلب والأوعية الدموية', 'Cardiology', 11),
  sp('HHC', 'الرعاية الصحية المنزلية', 'Home healthcare', 11),
  sp('MED-GS', 'الجراحة العامة', 'General surgery', 10),
  sp('MED-ENDO', 'الغدد الصماء والسكري', 'Endocrinology & diabetes', 9),
  sp('MED-NUT', 'التغذية العلاجية', 'Clinical nutrition', 9),
  sp('PSY', 'الطب النفسي والصحة النفسية', 'Psychiatry & mental health', 8),
  sp('MED-GI', 'الجهاز الهضمي والكبد والمناظير', 'Gastroenterology & endoscopy', 7),
  sp('MED-URO', 'الكلى والمسالك البولية', 'Nephrology & urology', 7),
  sp('MED-CHEST', 'الصدر والجهاز التنفسي', 'Pulmonology', 6),
  sp('MED-NEURO', 'المخ والأعصاب', 'Neurology', 6),
  sp('SLP', 'علاج النطق واللغة والبلع', 'Speech & language therapy', 5),
  sp('OT', 'العلاج الوظيفي', 'Occupational therapy', 5),
  sp('MED-RHEUM', 'الروماتيزم والمناعة', 'Rheumatology', 4),
  sp('MED-SPORT', 'الطب الرياضي', 'Sports medicine', 4),
  sp('MED-ER', 'طب الطوارئ والعناية المركزة', 'Emergency & intensive care', 4),
  sp('MED-PAIN', 'طب الألم', 'Pain medicine', 3),
  sp('MED-GER', 'طب كبار السن', 'Geriatrics', 3),
  sp('MED-ONC', 'أمراض الدم والأورام', 'Hematology & oncology', 3),
  sp('MED-ID', 'الأمراض المعدية', 'Infectious diseases', 2),
  sp('MED-NSURG', 'جراحة المخ والأعصاب والعمود الفقري', 'Neurosurgery & spine', 2),
  sp('MED-CTS', 'جراحة القلب والصدر', 'Cardiothoracic surgery', 2),
  sp('ALT', 'الحجامة والطب البديل', 'Cupping & alternative medicine', 2),
]
export const SPECIALTIES_SHOWN = 6 // «و27 تخصص ثاني» → «اعرض الكل»

/* ------------------------------------------------------------------ VAT & invoices (decision 3) */

/** «فاتورة العمولة» options. */
export const INVOICE_CYCLES = [
  { key: 'weekly', label: tx('كل أسبوع مع التسوية', 'Weekly, with the settlement') },
  { key: 'monthly', label: tx('كل شهر', 'Monthly') },
]
/** Editable fields (legal name, CR, VAT number and rate are read-only: «تتغيّر من السجل التجاري والزكاة بس»). */
export const INVOICE_FIELDS = ['prefix', 'invoiceCycle', 'sendToProvider', 'eInvoicing']
export const PREFIX_RE = /^NB-INV-[A-Za-z0-9-]{0,8}$/
export const prefixError = (v) => (PREFIX_RE.test(String(v ?? '').trim()) ? null : 'prefix')

/** First day of the next Hijri month (ISO): from 8 Rajab 1448 → 1 Shaaban 1448 = 2027-01-09. */
export function nextHijriMonthStart(today = DEMO_TODAY) {
  const h = toHijri(today)
  return h.month === 12 ? fromHijri(h.year + 1, 1, 1) : fromHijri(h.year, h.month + 1, 1)
}

/** The prefix in force on a day (a pending one applies from its date). */
export function prefixInForce(settings, today = DEMO_TODAY) {
  const p = settings?.pendingPrefix
  return p && p.from <= today ? p.value : settings?.prefix
}

const eOn = (s) => Boolean(s?.eInvoicing?.connected ?? s?.eInvoicing)
/**
 * The form vs the stored settings → [{ key, from, to }] in field order. Form { prefix, invoiceCycle, sendToProvider,
 * eInvoicing (bool) }. The prefix compares with the pending value when one is scheduled.
 */
export function invoiceDiff(settings, form = {}) {
  const cur = {
    prefix: settings?.pendingPrefix?.value ?? settings?.prefix,
    invoiceCycle: settings?.invoiceCycle,
    sendToProvider: Boolean(settings?.sendToProvider),
    eInvoicing: eOn(settings),
  }
  const next = { ...cur, ...Object.fromEntries(Object.entries(form).filter(([, v]) => v !== undefined)) }
  if (typeof next.prefix === 'string') next.prefix = next.prefix.trim()
  return INVOICE_FIELDS.filter((k) => next[k] !== cur[k]).map((k) => ({ key: k, from: cur[k], to: next[k] }))
}

/** When an invoice change applies: a prefix change from the next Hijri month start, anything else today. */
export const invoiceAppliesFrom = (diff, today = DEMO_TODAY) => (diff.some((d) => d.key === 'prefix') ? nextHijriMonthStart(today) : today)

/* ------------------------------------------------------------------ integrations (decision 10: Figma names) */

/** Card order (3 rows × 2): MyFatoorah · Tamara / Wafeq · OTO / WhatsApp · Unifonic. */
export const INTEGRATION_ORDER = ['myfatoorah', 'tamara', 'wafeq', 'oto', 'whatsapp', 'unifonic']
export const integrationByKey = (state, key) => (state.data.integrations ?? []).find((i) => i.key === key) ?? null
export const orderedIntegrations = (state) => INTEGRATION_ORDER.map((k) => integrationByKey(state, k)).filter(Boolean)

/** «••••••••••••3f9a». */
export const maskedKey = (last4) => `••••••••••••${last4 ?? '••••'}`
/** A new key must be ≥ 16 characters («اكتب المفتاح الجديد»). */
export const keyError = (v) => (String(v ?? '').trim().length >= 16 ? null : 'key')
export const keyLast4 = (v) => String(v ?? '').trim().slice(-4)

/** Days left on a key (Tamara: 20 Rajab − 8 Rajab = 12), else null. */
export const keyDaysLeft = (integration, today = DEMO_TODAY) => (integration?.keyExpiresOn ? daysBetween(today, integration.keyExpiresOn) : null)
/** A key «ينتهي قريب» when it ends within 30 days. */
export const KEY_SOON_DAYS = 30
export const keyExpiringSoon = (integration, today = DEMO_TODAY) => {
  const d = keyDaysLeft(integration, today)
  return d != null && d <= KEY_SOON_DAYS
}
/** Renew: the new key ends a Hijri year after the current end (20 Rajab 1448 → 20 Rajab 1449). */
export function renewedKeyExpiry(integration) {
  if (!integration?.keyExpiresOn) return null
  const h = toHijri(integration.keyExpiresOn)
  return fromHijri(h.year + 1, h.month, h.day)
}

/** Card badge: Success «متصل» / Warning «المفتاح ينتهي قريب». */
export const integrationBadge = (integration, today = DEMO_TODAY) =>
  keyExpiringSoon(integration, today) ? { label: tx('المفتاح ينتهي قريب', 'Key expires soon'), variant: 'warning' } : { label: tx('متصل', 'Connected'), variant: 'success' }

/** WhatsApp «18 قالب · 2 تحت المراجعة»: aggregate offsets + the seeded templates (moves with Wave 7's re-review). */
export function whatsappTemplateCounts(state, aggregates = AGGREGATES) {
  const off = aggregates?.integrations?.whatsappTemplates ?? { approvedOther: 0, reviewOther: 0 }
  const list = state.data.templates ?? []
  return {
    approved: off.approvedOther + list.filter((t) => t.whatsapp?.status === 'approved').length,
    review: off.reviewOther + list.filter((t) => t.whatsapp?.status === 'pending').length,
  }
}

/** OTO card: carriers and auto waybill from Shipping › Settings (Wave 8 slice). */
export const otoInfo = (state) => ({ carriers: state.data.shippingSettings?.carriers ?? null, autoWaybill: Boolean(state.data.shippingSettings?.autoWaybill) })

/* ================================================================== flows (builder B) */
// Every change goes through write() with the role guard of its action (city.edit · invoice.edit · integration.test ·
// integration.key = super; roles.js ACTION_AREA team) and, when sensitive, an audit entry in the same write.

const actor = (draft, action) => {
  const who = currentUser(draft)
  return who && can(who.role, action) ? who : null
}
const hijriText = (iso) => ({ ar: formatHijri(iso, 'ar'), en: formatHijri(iso, 'en') })

/* ------------------------------------------------------------------ cities */

/**
 * Add city (dialog 9.7 → toast «انضافت الطائف · مقفلة للمرضى للحين»): a catalogue city of `region` not added yet,
 * 0 providers, open to patients now or closed (default, «تقدر تقبل المزودين فيها قبل لا تفتحها للمرضى»). Audit
 * cities / city.add (kind create). → { key, name, live, auditId } | null.
 */
export function applyAddCity(draft, { key, region, live = false } = {}) {
  if (!actor(draft, 'city.edit')) return null
  draft.data.cities ??= []
  const c = CITY_CATALOGUE.find((x) => x.key === key)
  if (!c || (region && c.region !== region) || draft.data.cities.some((x) => x.key === key)) return null
  const open = Boolean(live)
  draft.data.cities.push({ key: c.key, name: { ...c.name }, region: c.region, providers: 0, live: open, joinRequests: 0, addedAt: DEMO_TODAY })
  const state = open ? { ar: 'مفتوحة للمرضى', en: 'Open to patients' } : { ar: 'مقفلة للمرضى', en: 'Closed to patients' }
  const entry = addAudit(draft, {
    area: 'team',
    section: 'cities',
    kind: 'create',
    action: 'city.add',
    change: { ar: `أضفنا ${c.name.ar} في ${REGIONS[c.region].ar}`, en: `Added ${c.name.en} in ${REGIONS[c.region].en}` },
    target: { type: 'city', id: c.key, name: { ...c.name } },
    before: null,
    after: state,
    appliesTo: open ? { ar: 'الحجوزات الجديدة', en: 'New bookings' } : null,
    reason: null,
    href: '/settings/cities',
  })
  logEvent(draft, { type: 'cityAdd', city: c.key, live: open, auditId: entry.id })
  return { key: c.key, name: { ...c.name }, live: open, auditId: entry.id }
}

/**
 * Open / close a city for patients (switch → confirm → toast; WAVE9_MAP §15). Closing hides it in the app for new
 * bookings only; earlier bookings carry on. Audit cities / city.toggle (kind status). → { key, name, live, auditId } | null.
 */
export function applyToggleCity(draft, { key, live } = {}) {
  if (!actor(draft, 'city.edit')) return null
  const c = (draft.data.cities ?? []).find((x) => x.key === key)
  const next = Boolean(live)
  if (!c || Boolean(c.live) === next) return null
  c.live = next
  const on = { ar: 'مفتوحة للمرضى', en: 'Open to patients' }
  const off = { ar: 'مقفلة للمرضى', en: 'Closed to patients' }
  const entry = addAudit(draft, {
    area: 'team',
    section: 'cities',
    kind: 'status',
    action: 'city.toggle',
    change: next ? { ar: `فتحنا ${c.name.ar} للمرضى`, en: `Opened ${c.name.en} to patients` } : { ar: `قفلنا ${c.name.ar} للمرضى`, en: `Closed ${c.name.en} to patients` },
    target: { type: 'city', id: c.key, name: { ...c.name } },
    before: next ? off : on,
    after: next ? on : off,
    appliesTo: { ar: 'الحجوزات الجديدة بس', en: 'New bookings only' },
    reason: null,
    href: '/settings/cities',
  })
  logEvent(draft, { type: 'cityToggle', city: c.key, live: next, auditId: entry.id })
  return { key: c.key, name: { ...c.name }, live: next, auditId: entry.id }
}

/* ------------------------------------------------------------------ VAT & invoices */

const cycleLabel = (k) => INVOICE_CYCLES.find((c) => c.key === k)?.label ?? { ar: k, en: k }
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1)
const capital = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s)
const SWITCH_NAME = {
  sendToProvider: { ar: 'أرسل الفاتورة للمزود', en: 'Send the invoice to the provider' },
  eInvoicing: { ar: 'الفوترة الإلكترونية (المرحلة الثانية)', en: 'E-invoicing (phase 2)' },
}

/**
 * The Save invoices confirm sentence from the diff (Alert 9.6, A 51:9935): «بداية رقم الفاتورة تصير ‪NB-INV-1448-‬ بدل
 * ‪NB-INV-‬. يطبّق على الفواتير الجديدة من 1 شعبان 1448 (9 يناير 2027)، واللي طلعت ما تتغير.» Other changes apply now.
 * → { ar, en }.
 */
export function invoiceSentence(diff = [], today = DEMO_TODAY) {
  const parts = diff.map(({ key, from, to }) => {
    if (key === 'prefix') return { ar: `بداية رقم الفاتورة تصير ‪${to}‬ بدل ‪${from}‬`, en: `the invoice number prefix becomes ${to} instead of ${from}` }
    if (key === 'invoiceCycle') return { ar: `فاتورة العمولة تصير «${cycleLabel(to).ar}»`, en: `the commission invoice becomes “${lower(cycleLabel(to).en)}”` }
    const s = SWITCH_NAME[key]
    return to ? { ar: `تشغّل «${s.ar}»`, en: `“${s.en}” turns on` } : { ar: `تطفّي «${s.ar}»`, en: `“${s.en}” turns off` }
  })
  const head = { ar: parts.map((p) => p.ar).join('، و'), en: capital(parts.map((p) => p.en).join('; ')) }
  const hasPrefix = diff.some((d) => d.key === 'prefix')
  const others = diff.some((d) => d.key !== 'prefix')
  const from = nextHijriMonthStart(today)
  const date = { ar: `${formatHijri(from, 'ar')} (${formatGregorian(from, 'ar')})`, en: `${formatHijri(from, 'en')} (${formatGregorian(from, 'en')})` }
  let tail
  if (hasPrefix && others) tail = { ar: `بداية الرقم الجديدة تطبّق على الفواتير الجديدة من ${date.ar}، والباقي من الحين. اللي طلعت ما تتغير.`, en: `The new prefix applies to new invoices from ${date.en}; the rest applies now. Issued ones do not change.` }
  else if (hasPrefix) tail = { ar: `يطبّق على الفواتير الجديدة من ${date.ar}، واللي طلعت ما تتغير.`, en: `Applies to new invoices from ${date.en}; issued ones do not change.` }
  else tail = { ar: 'يطبّق على الفواتير الجديدة من الحين، واللي طلعت ما تتغير.', en: 'Applies to new invoices from now; issued ones do not change.' }
  return parts.length ? { ar: `${head.ar}. ${tail.ar}`, en: `${head.en}. ${tail.en}` } : { ar: '', en: '' }
}

/** The audit «التغيير» in the drawn style («فاتورة العمولة صارت أسبوعية»). → { ar, en }. */
export function invoiceAuditChange(diff = []) {
  const parts = diff.map(({ key, to }) => {
    if (key === 'prefix') return { ar: `بداية رقم الفاتورة صارت ‪${to}‬`, en: `invoice number prefix now ${to}` }
    if (key === 'invoiceCycle') return to === 'weekly' ? { ar: 'فاتورة العمولة صارت أسبوعية', en: 'commission invoice now weekly' } : { ar: 'فاتورة العمولة صارت شهرية', en: 'commission invoice now monthly' }
    const s = SWITCH_NAME[key]
    return to ? { ar: `شغّلنا «${s.ar}»`, en: `turned on “${s.en}”` } : { ar: `طفّينا «${s.ar}»`, en: `turned off “${s.en}”` }
  })
  return { ar: parts.map((p) => p.ar).join('، و'), en: capital(parts.map((p) => p.en).join('; ')) }
}

const invoiceValue = (key, v) => {
  if (key === 'prefix') return { ar: v, en: v }
  if (key === 'invoiceCycle') return cycleLabel(v)
  return v ? { ar: 'شغّال', en: 'On' } : { ar: 'طافي', en: 'Off' }
}

/**
 * Save the invoice settings (role invoice.edit; Alert 9.6 → toast «انحفظت إعدادات الفواتير · من 1 شعبان 1448»).
 * A prefix change is scheduled (pendingPrefix { value, from = next Hijri month start, auditId }; back to the stored
 * prefix = the schedule is dropped); cycle and switches apply now. Legal name, CR, VAT number and rate never change
 * here. Audit vat / invoice.settings (kind rule); settings.lastChangeId → the entry. → { auditId, appliesFrom, diff } | null.
 */
export function applyInvoiceSettings(draft, { form } = {}) {
  if (!actor(draft, 'invoice.edit')) return null
  const st = draft.data.invoiceSettings
  if (!st || !form) return null
  const clean = Object.fromEntries(INVOICE_FIELDS.filter((k) => k in form).map((k) => [k, form[k]]))
  if ('prefix' in clean && prefixError(clean.prefix)) return null
  if ('invoiceCycle' in clean && !INVOICE_CYCLES.some((c) => c.key === clean.invoiceCycle)) return null
  for (const k of ['sendToProvider', 'eInvoicing']) if (k in clean) clean[k] = Boolean(clean[k])
  const diff = invoiceDiff(st, clean)
  if (!diff.length) return null
  const appliesFrom = invoiceAppliesFrom(diff)
  const joinVals = (side, locale) => diff.map((d) => invoiceValue(d.key, d[side])[locale]).join(' · ')
  const entry = addAudit(draft, {
    area: 'team',
    section: 'vat',
    kind: 'rule',
    action: 'invoice.settings',
    change: invoiceAuditChange(diff),
    target: { type: 'setting', id: 'invoice-settings', name: { ar: 'الضريبة والفواتير', en: 'VAT & invoices' } },
    before: { ar: joinVals('from', 'ar'), en: joinVals('from', 'en') },
    after: { ar: joinVals('to', 'ar'), en: joinVals('to', 'en') },
    changes: diff,
    appliesFrom,
    appliesTo: { ar: 'الفواتير الجديدة بس', en: 'New invoices only' },
    reason: null,
    href: '/settings/vat',
  })
  for (const d of diff) {
    if (d.key === 'prefix') st.pendingPrefix = d.to === st.prefix ? null : { value: d.to, from: appliesFrom, auditId: entry.id }
    else if (d.key === 'eInvoicing') st.eInvoicing = { ...(typeof st.eInvoicing === 'object' ? st.eInvoicing : {}), connected: d.to }
    else st[d.key] = d.to
  }
  st.lastChangeId = entry.id
  logEvent(draft, { type: 'invoiceSettings', keys: diff.map((d) => d.key), auditId: entry.id })
  return { auditId: entry.id, appliesFrom, diff }
}

/** The VAT page «آخر تغيير»: settings.lastChangeId, else the newest vat entry. */
export function lastInvoiceChange(state) {
  const list = state.data.audit ?? []
  const id = state.data.invoiceSettings?.lastChangeId
  return (id && list.find((e) => e.id === id)) || list.filter((e) => e.section === 'vat' || e.action === 'invoice.settings').sort((a, b) => String(b.at).localeCompare(String(a.at)))[0] || null
}

/* ------------------------------------------------------------------ integrations */

/** The card / toast short name: «MyFatoorah · الدفع» → «MyFatoorah», «واتساب للأعمال» stays. → { ar, en }. */
export const integrationShortName = (i) => ({ ar: String(i?.name?.ar ?? '').split(' · ')[0], en: String(i?.name?.en ?? '').split(' · ')[0] })

/**
 * Test connection (role integration.test; toast «الاتصال شغّال · MyFatoorah · رد خلال ثانية»): the mock always
 * answers within a second. Logged, no audit (lead decision 4). → { key, name, ms } | null.
 */
export function applyTestConnection(draft, { key } = {}) {
  if (!actor(draft, 'integration.test')) return null
  const i = (draft.data.integrations ?? []).find((x) => x.key === key)
  if (!i) return null
  const ms = 640
  logEvent(draft, { type: 'integrationTest', integration: key, ok: true, ms })
  return { key, name: integrationShortName(i), ms }
}

/**
 * Renew a key (role integration.key; dialog 9.8 → toast «تجدّد المفتاح · تمارا · الاتصال شغّال»): the connection is
 * tested first (mock OK), the key is stored masked (last 4 only), it ends a Hijri year after the current end (20 Rajab
 * 1448 → 1449), status connected → AL-114 resolves (alerts.js isResolved). Audit integrations / integration.key.
 * → { key, name, last4, expiresOn, auditId } | null.
 */
export function applyRenewKey(draft, { key, value } = {}) {
  if (!actor(draft, 'integration.key') || keyError(value)) return null
  const i = (draft.data.integrations ?? []).find((x) => x.key === key)
  if (!i) return null
  const oldEnd = i.keyExpiresOn ?? null
  const expiresOn = renewedKeyExpiry(i) ?? fromHijri(toHijri(DEMO_TODAY).year + 1, toHijri(DEMO_TODAY).month, toHijri(DEMO_TODAY).day)
  const last4 = keyLast4(value)
  const name = integrationShortName(i)
  const ends = (iso) => ({ ar: `ينتهي ${hijriText(iso).ar}`, en: `Expires ${hijriText(iso).en}` })
  const entry = addAudit(draft, {
    area: 'team',
    section: 'integrations',
    kind: 'key',
    action: 'integration.key',
    change: { ar: `جدّدنا مفتاح ${name.ar}`, en: `Renewed the ${name.en} key` },
    target: { type: 'integration', id: key, name: { ...i.name } },
    before: oldEnd ? ends(oldEnd) : { ar: maskedKey(i.keyLast4), en: maskedKey(i.keyLast4) },
    after: ends(expiresOn),
    appliesTo: null,
    reason: null,
    href: '/settings/integrations',
    timeline: [
      { text: { ar: 'نجح اختبار الاتصال بالمفتاح الجديد', en: 'Connection test with the new key passed' }, at: DEMO_NOW },
      { text: { ar: `انحفظ المفتاح مشفّر · ينتهي بـ ${last4}`, en: `Key stored encrypted · ends in ${last4}` }, at: DEMO_NOW },
    ],
  })
  i.keyLast4 = last4
  i.keyExpiresOn = expiresOn
  i.status = 'connected'
  i.keyRenewedAt = DEMO_NOW
  logEvent(draft, { type: 'integrationKey', integration: key, auditId: entry.id })
  return { key, name, last4, expiresOn, auditId: entry.id }
}

/* ------------------------------------------------------------------ store forms */

const run = (fn) => (args) => {
  let out = null
  write((d) => {
    out = fn(d, args)
  })
  return out
}
export const addCity = run(applyAddCity)
export const toggleCity = run(applyToggleCity)
export const saveInvoiceSettings = run(applyInvoiceSettings)
export const testConnection = run(applyTestConnection)
export const renewKey = run(applyRenewKey)
