// Wave 9 slices (WAVE9_MAP §12, lead decisions 1–10): Settings › Roles (the matrix in the store), Cities, VAT & invoices,
// My alerts delivery switches and Help › Contact support requests. All values fictional.
// - roleMatrix: seeded from ADMIN_ROLE_CELLS (= Figma 46:5114 cell for cell); every access check reads it (roles.js).
// - cities: 14 live + Hail off (A 47:5583: 6 drawn + 8 «و8 مدن ثانية»); `providers` are platform totals, not provider
//   rows: 64 + 38 + 18 + 12 + 11 + 9 + 7 + 5 + 6 + 3 + 2 + 4 + 4 + 3 = 186 (= Providers activated, Reports 1448).
//   Shipping › New zone offers the live cities not in a zone (Hail closed → not offered; decision 8).
// - invoiceSettings: stored prefix «NB-INV-»; a changed prefix applies from the next Hijri month start (pendingPrefix
//   { value, from, auditId }), the demo clock applies it on that date. Legal name, CR, VAT number and rate are read-only.
// - alertPrefs: per admin, the three «وش يوصلني» switches (all on).
// - supportRequests: NB-S- ids, the first one made in the browser = NB-S-0412 (drawn toast); none seeded.
import { ADMIN_ROLE_CELLS } from '@/lib/domain/roles'
import { tx, ht, M } from './h'
import { admins } from './admins'

export const roleMatrix = JSON.parse(JSON.stringify(ADMIN_ROLE_CELLS))

const city = (key, name, region, providers, extra = {}) => ({ key, name, region, providers, live: true, ...extra })

/** Reading order: the 6 drawn rows, then the 8 others, Hail last (off). */
export const cities = [
  city('riyadh', tx('الرياض', 'Riyadh'), 'riyadh', 64, { sameDayDelivery: true }),
  city('jeddah', tx('جدة', 'Jeddah'), 'makkah', 38),
  city('dammam', tx('الدمام', 'Dammam'), 'eastern', 18),
  city('makkah', tx('مكة المكرمة', 'Makkah'), 'makkah', 12),
  city('madinah', tx('المدينة المنورة', 'Madinah'), 'madinah', 11),
  city('khobar', tx('الخبر', 'Khobar'), 'eastern', 9),
  city('abha', tx('أبها', 'Abha'), 'asir', 7),
  city('khamis', tx('خميس مشيط', 'Khamis Mushait'), 'asir', 5),
  city('buraydah', tx('بريدة', 'Buraydah'), 'qassim', 6),
  city('unaizah', tx('عنيزة', 'Unaizah'), 'qassim', 3),
  city('arrass', tx('الرس', 'Ar Rass'), 'qassim', 2),
  city('tabuk', tx('تبوك', 'Tabuk'), 'tabuk', 4),
  city('jazan', tx('جازان', 'Jazan'), 'jazan', 4),
  city('najran', tx('نجران', 'Najran'), 'najran', 3),
  city('hail', tx('حائل', 'Hail'), 'hail', 0, { live: false, joinRequests: 2 }),
]

export const invoiceSettings = {
  legalName: tx('نبضي للخدمات الصحية', 'Nabdi Health Services'),
  cr: '1010000000',
  vatNumber: '300000000000003',
  vatRate: 0.15,
  invoiceCycle: 'weekly', // 'weekly' («كل أسبوع مع التسوية») | 'monthly' («كل شهر»)
  prefix: 'NB-INV-',
  pendingPrefix: null, // { value, from (ISO, 1st of the next Hijri month), auditId }
  sendToProvider: true,
  eInvoicing: { phase: 2, connected: true, lastSentAt: ht(M.rajab, 8, '09:00') },
  lastChangeId: 'AU-20808',
}

export const alertPrefs = Object.fromEntries(admins.map((a) => [a.id, { bell: true, dailyEmail: true, urgentSms: true }]))

export const supportRequests = []
