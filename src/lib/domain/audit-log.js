// Settings › Audit log read model (Wave 9, WAVE9_MAP §2.3, §3.1, §8.3, §12.3, §15 "Settings · audit"; lead decision 2).
// Pure reads over data.audit (the writer is audit.js addAudit). Builders add the Export (applyAuditExport) on top.
//   total     «6 تغييرات من 214»: aggregates.audit.olderTotal (208) + entries with id ≥ AU-20871 → 210 at load, 214 after
//             the 4 drawn flows (Riyadh fee AU-20931, Taiba AU-20917, Wasl AU-20905, matrix AU-20896); +1 per later flow.
//   count     rows matching the filters (computed wins: «آخر 30 يوم» lists the seeded entries since 8 Jumada II too).
//   labels    every section / kind / action / target type earlier waves write (grep addAudit), AR + EN.
import { AGGREGATES } from '@/data/seed'
import { DEMO_TODAY, addDays, fromHijri, toHijri } from '@/lib/dates'
import { write, logEvent } from '@/lib/store/store'
import { addAudit } from './audit'
import { currentUser } from './session'
import { can } from './roles'

const tx = (ar, en) => ({ ar, en })
const idNum = (id) => Number(/^AU-(\d+)$/.exec(String(id ?? ''))?.[1] ?? NaN)

/* ------------------------------------------------------------------ total */

/** The first id the drawn total counts on top of olderTotal (AU-20871, Turki's invite). */
export const AUDIT_COUNT_FROM = 20871

/** «من 214»: olderTotal + entries with id ≥ AU-20871. */
export function auditTotal(state, aggregates = AGGREGATES) {
  const older = aggregates?.audit?.olderTotal ?? 0
  return older + (state.data.audit ?? []).filter((e) => idNum(e.id) >= AUDIT_COUNT_FROM).length
}

/* ------------------------------------------------------------------ sections (filter «كل الأقسام» + meta line) */

/** Section filter options, in order (= the row meta labels). `audit` = the log's own export. */
export const AUDIT_SECTIONS = [
  { key: 'providers', label: tx('المزودين', 'Providers') },
  { key: 'charities', label: tx('الجمعيات', 'Charities') },
  { key: 'users', label: tx('المستخدمين', 'Users') },
  { key: 'bookings', label: tx('الحجوزات', 'Bookings') },
  { key: 'finance', label: tx('المالية', 'Finance') },
  { key: 'supply', label: tx('التوريد', 'Supply') },
  { key: 'banners', label: tx('البانرات', 'Banners') },
  { key: 'notifications', label: tx('الإشعارات', 'Notifications') },
  { key: 'shipping', label: tx('الشحن', 'Shipping') },
  { key: 'noof', label: tx('نوف', 'Noof') },
  { key: 'team', label: tx('الفريق', 'Team') },
  { key: 'roles', label: tx('الصلاحيات', 'Roles') },
  { key: 'vat', label: tx('الضريبة', 'VAT') },
  { key: 'cities', label: tx('المدن', 'Cities') },
  { key: 'integrations', label: tx('الربط', 'Integrations') },
  { key: 'reports', label: tx('التقارير', 'Reports') },
  { key: 'audit', label: tx('سجل التدقيق', 'Audit log') },
]
const SECTION_LABEL = Object.fromEntries(AUDIT_SECTIONS.map((s) => [s.key, s.label]))

/** Matrix area → the section an entry without `section` falls under. */
const AREA_SECTION = { users: 'users', providers: 'providers', bookings: 'bookings', refunds: 'finance', settlements: 'finance', commissions: 'finance', growth: 'notifications', shipping: 'shipping', supply: 'supply', reports: 'reports', team: 'team', audit: 'audit' }
/** Wave 1 seeds used `settings` for platform settings (now `vat`). */
const SECTION_ALIAS = { settings: 'vat' }

export function auditSection(entry) {
  const s = SECTION_ALIAS[entry?.section] ?? entry?.section
  if (s && SECTION_LABEL[s]) return s
  return AREA_SECTION[entry?.area] ?? 'team'
}
export const auditSectionLabel = (entryOrKey) => SECTION_LABEL[typeof entryOrKey === 'string' ? (SECTION_ALIAS[entryOrKey] ?? entryOrKey) : auditSection(entryOrKey)] ?? null

/* ------------------------------------------------------------------ type badge (kind) */

/** kind → { label, variant } (Badge Soft). Drawn: fee Info · commission Warning · limit Warning · rule Secondary · team Info. */
export const AUDIT_KINDS = {
  fee: { label: tx('رسوم', 'Fee'), variant: 'info' },
  commission: { label: tx('عمولة', 'Commission'), variant: 'warning' },
  limit: { label: tx('حد', 'Limit'), variant: 'warning' },
  rule: { label: tx('قاعدة', 'Rule'), variant: 'secondary' },
  team: { label: tx('فريق', 'Team'), variant: 'info' },
  status: { label: tx('حالة', 'Status'), variant: 'secondary' },
  export: { label: tx('تصدير', 'Export'), variant: 'secondary' },
  template: { label: tx('قالب', 'Template'), variant: 'secondary' },
  charge: { label: tx('مطالبة', 'Charge'), variant: 'warning' },
  change: { label: tx('تعديل', 'Change'), variant: 'secondary' },
  create: { label: tx('إضافة', 'Added'), variant: 'info' },
  settings: { label: tx('إعدادات', 'Settings'), variant: 'secondary' },
  key: { label: tx('مفتاح', 'Key'), variant: 'warning' },
}
export const auditKind = (entry) => (AUDIT_KINDS[entry?.kind] ? entry.kind : 'change')
export const auditTypeBadge = (entryOrKind) => AUDIT_KINDS[typeof entryOrKind === 'string' ? entryOrKind : auditKind(entryOrKind)] ?? AUDIT_KINDS.change

/* ------------------------------------------------------------------ action labels (every key written so far + Wave 9) */

/** action key → short label (the entry page «البند» fallback, CSV column). `settlement.export.*` share one label. */
export const AUDIT_ACTIONS = {
  'commission.change': tx('تغيير العمولة', 'Commission change'),
  'provider.suspend': tx('إيقاف مزود', 'Provider suspended'),
  'provider.reactivate': tx('رجوع مزود', 'Provider reactivated'),
  'provider.contract': tx('عقد مزود', 'Provider contract'),
  'charity.settings': tx('إعدادات جمعية', 'Charity settings'),
  'charity.approve': tx('اعتماد جمعية', 'Charity approved'),
  'charity.reject': tx('رفض جمعية', 'Charity rejected'),
  'charity.suspend': tx('إيقاف جمعية', 'Charity suspended'),
  'charity.reactivate': tx('رجوع جمعية', 'Charity reactivated'),
  'user.block': tx('حظر مستخدم', 'User blocked'),
  'user.unblock': tx('فك حظر مستخدم', 'User unblocked'),
  'user.points.add': tx('إضافة نقاط', 'Points added'),
  'user.points.deduct': tx('خصم نقاط', 'Points deducted'),
  'bookings.export': tx('تصدير الحجوزات', 'Bookings export'),
  'refund.approve': tx('اعتماد استرداد', 'Refund approved'),
  'refund.decline': tx('رفض استرداد', 'Refund declined'),
  'refund.chargedTo': tx('تحميل الاسترداد', 'Refund charged to'),
  'refund.ceiling': tx('سقف الاسترداد', 'Refund ceiling'),
  'settlement.bankFile': tx('ملف البنك', 'Bank file'),
  'settlement.transfer': tx('تحويل التسوية', 'Settlement transfer'),
  'settlement.export': tx('تصدير التسوية', 'Settlement export'),
  'offNabdi.charge': tx('مطالبة خارج نبضي', 'Off-Nabdi charge'),
  'finance.export': tx('تصدير المالية', 'Finance export'),
  'points.rules': tx('قواعد النقاط', 'Points rules'),
  'points.validity': tx('صلاحية النقاط', 'Points validity'),
  'commission.rules': tx('قواعد العمولة', 'Commission rules'),
  'supplier.approve': tx('اعتماد مورّد', 'Supplier approved'),
  'supplier.return': tx('إرجاع طلب مورّد', 'Supplier request returned'),
  'supplier.reject': tx('رفض مورّد', 'Supplier rejected'),
  'supplier.suspend': tx('إيقاف مورّد', 'Supplier suspended'),
  'supplier.unsuspend': tx('رجوع مورّد', 'Supplier reinstated'),
  'supplier.invite': tx('دعوة مورّد', 'Supplier invite'),
  'supply.blockBuying': tx('إيقاف شراء منشأة', 'Facility buying blocked'),
  'supply.unblockBuying': tx('رجوع شراء منشأة', 'Facility buying unblocked'),
  'supply.dispute': tx('قرار نزاع', 'Dispute decision'),
  'supply.commission': tx('عمولة التوريد', 'Supply commission'),
  'supply.catalogue': tx('الكتالوج الموحد', 'Unified catalogue'),
  'supply.noof': tx('نوف للتوريد', 'Noof for Supply'),
  'supply.export': tx('تصدير التوريد', 'Supply export'),
  'banner.export': tx('تصدير البانرات', 'Banners export'),
  'notifications.matrix': tx('مصفوفة الإشعارات', 'Notification matrix'),
  'template.edit': tx('تعديل قالب', 'Template edit'),
  'messages.export': tx('تصدير الرسائل', 'Messages export'),
  'campaign.schedule': tx('جدولة حملة', 'Campaign scheduled'),
  'campaign.cancel': tx('إلغاء حملة', 'Campaign cancelled'),
  'zone.fee': tx('رسوم منطقة', 'Zone fees'),
  'zone.add': tx('منطقة جديدة', 'New zone'),
  'shipping.settings': tx('إعدادات الشحن', 'Shipping settings'),
  'shipments.export': tx('تصدير الشحنات', 'Shipments export'),
  'noof.rules': tx('قواعد نوف', 'Noof rules'),
  'conversations.export': tx('تصدير المحادثات', 'Conversations export'),
  // Wave 9 (WAVE9_MAP §12.3, decision 4): resend, password link and test connection write no entry.
  'admin.invite': tx('دعوة مشرف', 'Admin invite'),
  'admin.cancelInvite': tx('إلغاء دعوة', 'Invite cancelled'),
  'admin.role': tx('تغيير دور', 'Role change'),
  'admin.pause': tx('إيقاف حساب', 'Account paused'),
  'admin.resume': tx('رجوع حساب', 'Account restored'),
  'admin.signOut': tx('خروج من كل الأجهزة', 'Signed out everywhere'),
  'roles.matrix': tx('الصلاحيات', 'Permissions'),
  'city.add': tx('مدينة جديدة', 'City added'),
  'city.toggle': tx('فتح أو قفل مدينة', 'City opened or closed'),
  'invoice.settings': tx('إعدادات الفواتير', 'Invoice settings'),
  'integration.key': tx('تجديد مفتاح', 'Key renewed'),
  'audit.export': tx('تصدير سجل التدقيق', 'Audit log export'),
  'report.export': tx('تصدير تقرير', 'Report export'),
}
export function auditActionLabel(action) {
  if (AUDIT_ACTIONS[action]) return AUDIT_ACTIONS[action]
  const parent = String(action ?? '').split('.').slice(0, 2).join('.')
  return AUDIT_ACTIONS[parent] ?? null
}

/* ------------------------------------------------------------------ deep links */

/**
 * «شوف سجل التدقيق» (brief §5d): the Audit log filtered to one record's history — `q` = the audit `target.id` the write
 * uses (provider PR-…, zone ZN-…, city key, admin id, rules group …) or an entry id AU-…. The list reads `?q=`
 * (auditQueryFilters below) over «كل السجل», so the entry a confirm is about to write shows on top.
 */
export function auditLogHref(q, section) {
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (section && AUDIT_SECTIONS.some((s) => s.key === section)) params.set('section', section)
  const qs = params.toString()
  return qs ? `/settings/audit?${qs}` : '/settings/audit'
}

/**
 * A record's own audit history (WAVE10 m9): the entries whose `target.id` IS `target` (exact, not a text search — `?q=
 * supply` also matched a team invite), optionally in one section. History cards («سجل التدقيق» on a commission / settings
 * history) link here, so the list holds exactly the entries that record's writes made (provider PR-… / charity CHR-…
 * under their section, Supply commission = target `supply` under `supply`).
 */
export function auditTargetHref(target, section) {
  const params = new URLSearchParams()
  if (section && AUDIT_SECTIONS.some((s) => s.key === section)) params.set('section', section)
  if (target) params.set('target', target)
  const qs = params.toString()
  return qs ? `/settings/audit?${qs}` : '/settings/audit'
}

/**
 * The list filters a deep link asks for: `?id=AU-…` or `?q=…` (search), `?target=<target.id>` (exact) and/or
 * `?section=<key>`; null without any. Over «كل السجل», since the entry or the record's history may be older than the
 * default 30 days. A target shows in the search box too (q), so the filter is visible; typing there drops it.
 */
export function auditQueryFilters(params) {
  const get = (k) => String(params?.get?.(k) ?? '').trim()
  const target = get('target').slice(0, 80)
  const q = (get('id') || get('q') || target).slice(0, 80)
  const section = AUDIT_SECTIONS.some((s) => s.key === get('section')) ? get('section') : 'all'
  if (!q && section === 'all') return null
  return { ...AUDIT_DEFAULT_FILTERS, q, section, period: 'all', ...(target && !get('id') && !get('q') ? { target } : {}) }
}

/* ------------------------------------------------------------------ filters */

/** Period filter options (default last30). `since` = first ISO day inside the period, null = all. */
export const AUDIT_PERIODS = [
  { key: 'last7', label: tx('آخر 7 أيام', 'Last 7 days'), days: 7 },
  { key: 'last30', label: tx('آخر 30 يوم', 'Last 30 days'), days: 30 },
  { key: 'last90', label: tx('آخر 90 يوم', 'Last 90 days'), days: 90 },
  { key: '1448', label: tx('1448', '1448'), hijriYear: 1448 },
  { key: 'all', label: tx('كل السجل', 'All time') },
]
export const AUDIT_DEFAULT_FILTERS = Object.freeze({ q: '', section: 'all', period: 'last30' })

/** First day inside a period (ISO): «آخر 30 يوم» = 8 Jumada II 1448 / 17 Nov 2026. */
export function periodSince(period, today = DEMO_TODAY) {
  const p = AUDIT_PERIODS.find((x) => x.key === period)
  if (!p || p.key === 'all') return null
  if (p.hijriYear) return fromHijri(p.hijriYear, 1, 1)
  return addDays(today, -p.days)
}

const dayOf = (at) => String(at ?? '').slice(0, 10)
const norm = (s) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[ً-ْـ]/g, '')
    .trim()
const texts = (v) => (v == null ? [] : typeof v === 'string' ? [v] : [v.ar, v.en].filter(Boolean))

/** Does an entry match a search: AU id, change text, target id / name, who. */
export function matchesQuery(entry, q) {
  const n = norm(q)
  if (!n) return true
  const hay = [entry.id, entry.target?.id, ...texts(entry.change), ...texts(entry.target?.name), ...texts(entry.by?.name)].map(norm)
  return hay.some((h) => h.includes(n))
}

/** Newest first (time, then id). */
export const byNewest = (a, b) => String(b.at ?? '').localeCompare(String(a.at ?? '')) || idNum(b.id) - idNum(a.id)

/** Rows for the filters { q, section ('all' | key), period, target? (exact target.id) }. */
export function filterAudit(list = [], { q = '', section = 'all', period = 'last30', target = '' } = {}, today = DEMO_TODAY) {
  const since = periodSince(period, today)
  return list
    .filter((e) => (target ? e.target?.id === target : true))
    .filter((e) => (section && section !== 'all' ? auditSection(e) === section : true))
    .filter((e) => (since ? dayOf(e.at) >= since : true))
    .filter((e) => matchesQuery(e, q))
    .sort(byNewest)
}

/** The list page: { rows, count, total, filtered (any filter off its default) }. */
export function auditRows(state, filters = AUDIT_DEFAULT_FILTERS, aggregates = AGGREGATES) {
  const f = { ...AUDIT_DEFAULT_FILTERS, ...filters }
  const rows = filterAudit(state.data.audit ?? [], f)
  const filtered = f.q.trim() !== '' || f.section !== 'all' || f.period !== AUDIT_DEFAULT_FILTERS.period
  return { rows, count: rows.length, total: auditTotal(state, aggregates), filtered }
}

export const auditEntry = (state, id) => (state.data.audit ?? []).find((e) => e.id === id) ?? null

/* ------------------------------------------------------------------ entry page */

/** Target type → the entry page's Outline action (WAVE9_MAP §15). module = the sidebar module the link opens. */
const TARGET_ACTION = {
  provider: { label: tx('افتح ملف المزود', 'Open provider profile'), module: 'providers', href: (t) => `/providers/${t.id}` },
  charity: { label: tx('افتح ملف الجمعية', 'Open charity profile'), module: 'charities', href: (t) => `/charities/${t.id}` },
  user: { label: tx('افتح ملف المستخدم', 'Open user profile'), module: 'users', href: (t) => `/users/${t.id}` },
  refund: { label: tx('افتح الاسترداد', 'Open refund'), module: 'bookings', href: (t) => `/bookings/refunds/${t.id}` },
  settlement: { label: tx('افتح التسوية', 'Open settlement'), module: 'finance', href: (t) => `/finance/settlements/${t.id}` },
  rules: { label: tx('افتح القواعد', 'Open rules'), module: 'finance', href: () => '/finance?tab=rules' },
  zone: { label: tx('افتح الشحن', 'Open shipping'), module: 'shipping', href: () => '/shipping?tab=zones' },
  matrix: { label: tx('افتح الإشعارات', 'Open notifications'), module: 'notifications', href: () => '/notifications?tab=matrix' },
  template: { label: tx('افتح الإشعارات', 'Open notifications'), module: 'notifications', href: (t) => `/notifications/templates/${t.id}` },
  campaign: { label: tx('افتح الإشعارات', 'Open notifications'), module: 'notifications', href: (t) => `/notifications/campaigns/${t.id}` },
  supplier: { label: tx('افتح في نبضي للتوريد', 'Open in Nabdi Supply'), module: 'supply', href: (t) => `/supply/suppliers/${t.id}` },
  supplierInvite: { label: tx('افتح في نبضي للتوريد', 'Open in Nabdi Supply'), module: 'supply', href: () => '/supply/suppliers' },
  facility: { label: tx('افتح في نبضي للتوريد', 'Open in Nabdi Supply'), module: 'supply', href: (t) => `/supply/facilities/${t.id}` },
  dispute: { label: tx('افتح في نبضي للتوريد', 'Open in Nabdi Supply'), module: 'supply', href: (t) => `/supply/disputes/${t.id}` },
  catalogue: { label: tx('افتح في نبضي للتوريد', 'Open in Nabdi Supply'), module: 'supply', href: () => '/supply/catalogue' },
  admin: { label: tx('افتح ملف المشرف', 'Open admin profile'), module: 'settings', href: (t) => `/settings/team/${t.id}` },
}
/** settings / rule / setting targets: by section. */
const SECTION_ACTION = {
  shipping: { label: tx('افتح الشحن', 'Open shipping'), module: 'shipping', href: '/shipping?tab=settings' },
  noof: { label: tx('افتح إعدادات نوف', 'Open Noof settings'), module: 'noof', href: '/noof?tab=settings' },
  supply: { label: tx('افتح في نبضي للتوريد', 'Open in Nabdi Supply'), module: 'supply', href: '/supply' },
  finance: { label: tx('افتح القواعد', 'Open rules'), module: 'finance', href: '/finance?tab=rules' },
  vat: { label: tx('افتح الضريبة والفواتير', 'Open VAT & invoices'), module: 'settings', href: '/settings/vat' },
  cities: { label: tx('افتح المدن والتخصصات', 'Open cities & specialties'), module: 'settings', href: '/settings/cities' },
  roles: { label: tx('افتح الأدوار والصلاحيات', 'Open roles & permissions'), module: 'settings', href: '/settings/roles' },
  integrations: { label: tx('افتح الربط', 'Open integrations'), module: 'settings', href: '/settings/integrations' },
}

/** The entry page's target button { label, href, module } | null (exports / files have none). entry.href wins. */
export function auditTargetAction(entry) {
  const t = entry?.target
  if (!t || t.type === 'file') return null
  const def = TARGET_ACTION[t.type]
  if (def) return { label: def.label, module: def.module, href: entry.href ?? def.href(t) }
  const bySection = SECTION_ACTION[auditSection(entry)]
  if (bySection) return { ...bySection, href: entry.href ?? bySection.href }
  return entry.href ? { label: tx('افتح', 'Open'), module: null, href: entry.href } : null
}

/** «التغيير ينطبق على {appliesTo} من {date}.» → { appliesTo, from } | null (no appliesTo → no alert). */
export function auditAlert(entry) {
  if (!entry?.appliesTo) return null
  return { appliesTo: entry.appliesTo, from: entry.appliesFrom ?? null }
}

/**
 * The Activity timeline: the stored one, else «{verb} {who}» at `at` + «يبدأ التطبيق» at appliesFrom (pending while in
 * the future). Steps { text, at, done }.
 */
export function auditTimeline(entry, today = DEMO_TODAY) {
  if (!entry) return []
  const steps = entry.timeline?.length
    ? entry.timeline.map((s) => ({ ...s }))
    : [
        { text: tx(`سوّاها ${entry.by?.name?.ar ?? ''}`.trim(), `By ${entry.by?.name?.en ?? ''}`.trim()), at: entry.at },
        ...(entry.appliesFrom ? [{ text: tx('يبدأ التطبيق', 'Takes effect'), at: `${entry.appliesFrom}T00:00:00+03:00` }] : []),
      ]
  return steps.map((s) => ({ ...s, done: dayOf(s.at) <= today }))
}

/** Rows hide when empty: before / after / appliesTo / reason. */
export const auditHasBeforeAfter = (entry) => entry?.before != null || entry?.after != null

/** Hijri year of an entry (CSV file name «audit-1448-07-08.csv» uses today). */
export function auditFileName(today = DEMO_TODAY) {
  const h = toHijri(today)
  return `audit-${h.year}-${String(h.month).padStart(2, '0')}-${String(h.day).padStart(2, '0')}.csv`
}

/* ------------------------------------------------------------------ entry «البند» (builder B) */

/**
 * The entry page's «البند» / "Item": the change text before « من … إلى … » / " from … to …" (AU-20917 «عمولة مستشفى
 * طيبة من 10% إلى 9%» → «عمولة مستشفى طيبة»), else the target's name. → { ar, en } | null.
 */
export function auditItem(entry) {
  if (!entry) return null
  const ch = entry.change ?? {}
  const ar = /^(.+?) من .+ إلى .+$/.exec(String(ch.ar ?? ''))?.[1]
  const en = /^(.+?) from .+ to .+$/i.exec(String(ch.en ?? ''))?.[1]
  if (ar && en) return { ar, en }
  const name = entry.target?.name
  if (name && entry.target?.type !== 'file') return typeof name === 'string' ? { ar: name, en: name } : name
  return auditActionLabel(entry.action)
}

/* ------------------------------------------------------------------ export (builder B; lead decision 1: audit.export) */

/**
 * CSV rows of the filtered list (WAVE9_MAP §15): id · time · section · change · by · applies from · type. Never the
 * device or the IP (and no patient details: entries hold none). → [{ id, at, section, change, by, appliesFrom, kind }].
 */
export const auditExportRows = (rows = []) =>
  rows.map((e) => ({ id: e.id, at: e.at, section: auditSection(e), change: e.change ?? null, by: e.by?.name ?? null, appliesFrom: e.appliesFrom ?? null, kind: auditKind(e) }))

/**
 * Log the audit export (role audit.export: super, finance manager, auditor — a View cell is enough). The export is
 * itself an entry: section `audit`, kind `export` (it joins the list and the «من 214» total). → entry | null.
 */
export function applyAuditExport(draft, { file, rows = 0 } = {}) {
  const who = currentUser(draft)
  if (!who || !can(who.role, 'audit.export') || !file) return null
  const n = Number(rows ?? 0)
  logEvent(draft, { type: 'auditExport', file, rows: n })
  return addAudit(draft, {
    area: 'audit',
    section: 'audit',
    kind: 'export',
    action: 'audit.export',
    change: { ar: 'صدّر سجل التدقيق', en: 'Exported the audit log' },
    target: { type: 'file', id: file, name: { ar: file, en: file } },
    before: null,
    after: { ar: `${file} · ${n.toLocaleString('en-US')} صف`, en: `${file} · ${n.toLocaleString('en-US')} ${n === 1 ? 'row' : 'rows'}` },
    appliesTo: null,
    reason: null,
    file,
    rows: n,
    href: '/settings/audit',
  })
}

const run = (fn) => (args) => {
  let out = null
  write((d) => {
    out = fn(d, args)
  })
  return out
}
export const logAuditExport = run(applyAuditExport)
