// Settings › Cities & specialties, VAT & invoices, Integrations read model (Wave 9, WAVE9_MAP §2.4–2.6, §9.6–9.8,
// §12.4–12.6, §15 "Settings · platform"; lead decisions 3, 8, 10). Pure reads over data.cities / invoiceSettings /
// integrations / templates. Builder B adds the apply* flows (add / toggle city, save invoices, renew key, tests).
import { AGGREGATES } from '@/data/seed'
import { DEMO_TODAY, fromHijri, toHijri } from '@/lib/dates'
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
