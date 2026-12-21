// Reports read model (Wave 9, WAVE9_MAP §5, §9.11–9.12, §12.8, §15 "Reports"; lead decision 7). Pure reads over the
// platform totals in aggregates.reports (never the store): the 1448 / 1447 tabs as drawn, custom periods summed from the
// monthly figures (1 Ramadan 1446 → 8 Rajab 1448; partial months pro-rated by days), the empty rule (before launch),
// and the export names. Builder C adds applyReportExport (audit area reports / report.export, every export logged).
import { AGGREGATES } from '@/data/seed'
import { DEMO_TODAY, addDays, formatGregorian, formatHijri, fromHijri, hijriMonthLength, toHijri } from '@/lib/dates'
import { getState, write, logEvent } from '@/lib/store/store'
import { vat, VAT_RATE } from '@/lib/money'
import { settlementsByWeek, weekTotals, runStatus } from './finance'
import { COMMISSION_RATES, PAYMENT_FEE_RATE, providerStatement } from './settlement'
import { can } from './roles'
import { currentUser } from './session'
import { addAudit } from './audit'
import { daysBetween } from '@/lib/format'

const tx = (ar, en) => ({ ar, en })

export const REPORT_TABS = ['1448', '1447', 'custom']
export const REPORT_YEARS = ['1448', '1447']

/** Nabdi started taking bookings on 1 Ramadan 1446 (= 1 Mar 2025): a period ending before it is Empty (B 1040:2744). */
export const LAUNCH = fromHijri(1446, 9, 1)

/** The 6 ready-made reports (icon, title, description; WAVE1_MAP §4.7). The Export dialog's «التقرير» Select too. */
export const READY_REPORTS = [
  { key: 'revenue', icon: 'money', title: tx('الإيرادات والعمولات', 'Revenue and commission'), sub: tx('عمولة كل مزود والضريبة ورسوم الدفع.', 'Each provider’s commission, VAT and payment fees.') },
  { key: 'orders', icon: 'task', title: tx('الحجوزات والطلبات', 'Bookings and orders'), sub: tx('حسب النوع والمدينة والمزود، بدون بيانات المرضى.', 'By type, city and provider, without patient details.') },
  { key: 'settlements', icon: 'wallet-money', title: tx('التسويات والتحويلات', 'Settlements and transfers'), sub: tx('كل تسوية أسبوعية وقيد وافق وملف البنك.', 'Every weekly settlement, Wafeq entry and bank file.') },
  { key: 'refunds', icon: 'receipt-2', title: tx('المبالغ المستردة', 'Refunds'), sub: tx('كل استرداد ومن اعتمده ومين تحمّله.', 'Every refund, who approved it and who bore it.') },
  { key: 'providers', icon: 'hospital', title: tx('أداء المزودين', 'Provider performance'), sub: tx('الطلبات والتقييم والإلغاء لكل مزود.', 'Orders, rating and cancellations per provider.') },
  { key: 'tickets', icon: 'message-text', title: tx('الشكاوى والتذاكر', 'Complaints and tickets'), sub: tx('المهلة والتصعيد ووقت الحل.', 'Deadlines, escalations and time to solve.') },
]
export const REPORT_FORMATS = ['pdf', 'excel']

/* ------------------------------------------------------------------ periods */

/** A Hijri year's period: 1448 = 1 Muharram → today (so far), 1447 = the whole year. → { from, to } ISO. */
export function yearPeriod(year, today = DEMO_TODAY) {
  const y = Number(year)
  const from = fromHijri(y, 1, 1)
  const end = addDays(fromHijri(y + 1, 1, 1), -1)
  return { from, to: end < today ? end : today }
}

/**
 * The period of a tab: { key, from, to, soFar }. custom = { from, to } given (defaults: the drawn sample 1 Muharram –
 * 30 Safar 1448, Choose period B 1041:2942 / EN 1042:7081 as patched 2026-12-21; «اعرض التقرير» → its results).
 */
export function reportPeriod(tab = '1448', { from, to } = {}, today = DEMO_TODAY) {
  if (REPORT_YEARS.includes(String(tab))) {
    const p = yearPeriod(tab, today)
    return { key: String(tab), ...p, soFar: p.to === today && toHijri(today).year === Number(tab) }
  }
  return { key: 'custom', from: from ?? fromHijri(1448, 1, 1), to: to ?? fromHijri(1448, 2, 30), soFar: false }
}

/** Empty «ما فيه بيانات في هالفترة» when the period ends before launch. */
export const isBeforeLaunch = (period) => Boolean(period?.to) && period.to < LAUNCH

/** Choose period errors → 'order' («تاريخ النهاية قبل البداية») | 'max' (after today) | null. */
export function periodError({ from, to } = {}, today = DEMO_TODAY) {
  if (!from || !to) return 'required'
  if (to < from) return 'order'
  if (to > today) return 'max'
  return null
}

/** Is a period exactly a Hijri year tab (→ «لسنة 1448» in the export toast)? */
export function periodYear(period, today = DEMO_TODAY) {
  for (const y of REPORT_YEARS) {
    const p = yearPeriod(y, today)
    if (p.from === period?.from && p.to === period?.to) return y
  }
  return null
}

/* ------------------------------------------------------------------ figures */

const yearOf = (year, aggregates) => aggregates?.reports?.[String(year)] ?? null
const statOf = (y, key) => y?.stats?.find((s) => s.key === key)?.value ?? 0
/** The year whose mix / quality a month or day uses (1446 has none: the 1447 mix, launch year). */
const mixYear = (year, aggregates) => yearOf(year, aggregates) ?? yearOf(1447, aggregates)

/** Days of a monthly figure: the whole Hijri month, or the days so far (Rajab 1448: 8). */
const monthDays = (m) => (m.soFar ? m.days : hijriMonthLength(m.year, m.month))

/** Monthly figures overlapping [from, to], each with its share (0–1] of the month's days inside the range. */
export function monthsInRange(from, to, aggregates = AGGREGATES) {
  const out = []
  for (const m of aggregates?.reports?.monthly ?? []) {
    const start = fromHijri(m.year, m.month, 1)
    const end = addDays(start, monthDays(m) - 1)
    const a = from > start ? from : start
    const b = to < end ? to : end
    if (a > b) continue
    out.push({ ...m, share: (daysBetween(a, b) + 1) / monthDays(m) })
  }
  return out
}

/** Split `total` by the weights of `rows` ([{ key|city, value }]) so the parts add up exactly. */
function splitBy(total, rows, keyOf) {
  const sum = rows.reduce((n, r) => n + r.value, 0) || 1
  const parts = rows.map((r) => ({ [keyOf]: r[keyOf], value: Math.floor((total * r.value) / sum) }))
  if (parts.length) parts[parts.length - 1].value += total - parts.reduce((n, p) => n + p.value, 0)
  return parts
}

/**
 * The page's figures for a period → { period, empty, stats {bookingsAndOrders, orderValue, revenue, activeProviders,
 * pharmacyOrders, cities}, ordersByType, valueByMonth, quality, byCity, topProviders, sourceYear }. Year tabs read the
 * year as drawn; custom sums the months (value / orders / revenue pro-rated), type + city follow each month's year mix,
 * quality + top providers + active providers come from the year of the end date (1446 → 1447, the first full year).
 */
export function reportFor(period, aggregates = AGGREGATES) {
  if (!period) return null
  if (REPORT_YEARS.includes(period.key)) {
    const y = yearOf(period.key, aggregates)
    return {
      period,
      empty: false,
      sourceYear: period.key,
      stats: {
        bookingsAndOrders: statOf(y, 'bookingsAndOrders'),
        orderValue: statOf(y, 'orderValue'),
        revenue: statOf(y, 'revenue'),
        activeProviders: statOf(y, 'activeProviders'),
        pharmacyOrders: y.ordersByType.find((t) => t.key === 'pharmacyOrders')?.value ?? 0,
      },
      ordersByType: y.ordersByType,
      valueByMonth: y.valueByMonth,
      quality: y.quality,
      byCity: y.byCity,
      topProviders: y.topProviders,
    }
  }
  if (isBeforeLaunch(period)) return { period, empty: true }
  const months = monthsInRange(period.from, period.to, aggregates)
  if (!months.length) return { period, empty: true }
  const part = (m, k) => Math.round(m[k] * m.share)
  const orders = months.reduce((n, m) => n + part(m, 'orders'), 0)
  const value = months.reduce((n, m) => n + part(m, 'value'), 0)
  const revenue = months.reduce((n, m) => n + part(m, 'revenue'), 0)
  const mixSum = (field, keyOf) => {
    const acc = new Map()
    for (const m of months) for (const r of splitBy(part(m, 'orders'), mixYear(m.year, aggregates)[field], keyOf)) acc.set(r[keyOf], (acc.get(r[keyOf]) ?? 0) + r.value)
    return [...acc].map(([k, v]) => ({ [keyOf]: k, value: v }))
  }
  const endYear = toHijri(period.to).year
  const src = yearOf(endYear, aggregates) ? String(endYear) : '1447'
  const ys = yearOf(src, aggregates)
  const ordersByType = mixSum('ordersByType', 'key')
  return {
    period,
    empty: false,
    sourceYear: src,
    stats: {
      bookingsAndOrders: orders,
      orderValue: value,
      revenue,
      activeProviders: statOf(ys, 'activeProviders'),
      pharmacyOrders: ordersByType.find((t) => t.key === 'pharmacyOrders')?.value ?? 0,
    },
    ordersByType,
    valueByMonth: months.map((m) => ({ year: m.year, month: m.month, value: part(m, 'value'), ...(m.share < 1 ? { partial: true } : {}) })),
    quality: ys.quality,
    byCity: mixSum('byCity', 'city'),
    topProviders: ys.topProviders,
  }
}

/** Highest month of a year's chart («أعلى شهر ذو الحجة 5.7 مليون ر.س»), the current (so far) month left out. */
export function highestMonth(valueByMonth = []) {
  return valueByMonth.filter((m) => !m.soFar).reduce((best, m) => (!best || m.value > best.value ? m : best), null)
}

/** Riyadh's share of the city chart, rounded («40%» / «42%»). */
export const cityShare = (byCity = [], city = 'riyadh') => {
  const total = byCity.reduce((n, c) => n + c.value, 0)
  return total ? (byCity.find((c) => c.city === city)?.value ?? 0) / total : 0
}

/** «nabdi-revenue-1448.pdf» / «nabdi-orders-1448-01-01_1448-02-30.xlsx». */
export function reportFileName(reportKey, period, format = 'pdf', today = DEMO_TODAY) {
  const ext = format === 'excel' ? 'xlsx' : 'pdf'
  const y = periodYear(period, today)
  if (y) return `nabdi-${reportKey}-${y}.${ext}`
  const h = (iso) => {
    const d = toHijri(iso)
    return `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`
  }
  return `nabdi-${reportKey}-${h(period.from)}_${h(period.to)}.${ext}`
}

/* ================================================================== period text + export (Wave 9 builder C) */

/**
 * The period line's two halves, as the frames write them. Same year → the year once at the end («1 محرم إلى 8 رجب
 * 1448», «16 يونيو إلى 17 ديسمبر 2026»); else both years («26 يونيو 2025 إلى 15 يونيو 2026»). sep: «إلى» / "to"
 * (the audit text uses « – »). → { hijri, gregorian }.
 */
export function periodRange(period, locale = 'ar', { sep } = {}) {
  if (!period?.from || !period?.to) return { hijri: '', gregorian: '' }
  const s = sep ?? (locale === 'ar' ? ' إلى ' : ' to ')
  const sameH = toHijri(period.from).year === toHijri(period.to).year
  const sameG = period.from.slice(0, 4) === period.to.slice(0, 4)
  return {
    hijri: `${formatHijri(period.from, locale, { year: !sameH })}${s}${formatHijri(period.to, locale)}`,
    gregorian: `${formatGregorian(period.from, locale, { year: !sameG, month: 'long' })}${s}${formatGregorian(period.to, locale, { month: 'long' })}`,
  }
}

export const readyReport = (key) => READY_REPORTS.find((r) => r.key === key) ?? null
const FORMAT_LABEL = { pdf: 'PDF', excel: 'Excel' }

/**
 * The weekly settlements inside a period (week overlapping [from, to]), oldest first, read from the finance store:
 * [{ id, weekStart, weekEnd, status (runStatus), totals (weekTotals), wafeqEntry, bankFile, bankRef }]. Provider totals
 * only — no patient.
 */
export function settlementsInPeriod(state, period) {
  if (!state || !period?.from || !period?.to) return []
  return settlementsByWeek(state)
    .filter((st) => st.weekStart <= period.to && (st.weekEnd ?? st.weekStart) >= period.from)
    .reverse()
    .map((st) => ({ id: st.id, weekStart: st.weekStart, weekEnd: st.weekEnd, status: runStatus(st), totals: weekTotals(state, st), wafeqEntry: st.wafeqEntry ?? null, bankFile: st.bankFile ?? null, bankRef: st.bankRef ?? null }))
}

/** A provider's main commission rate from the store (Taiba 10%); centres' default when unknown. */
const providerRate = (state, providerId) => (state?.data?.providers ?? []).find((p) => p.id === providerId)?.commission ?? COMMISSION_RATES.centre

/**
 * The rows a report file holds — platform and provider totals only, never a patient (privacy note, brief §6). Sections
 * [{ key, title?, week?, rows: [{ key, value, unit: count | money | percent | rating | text, rate? }] }]; the page's
 * labels name them (a section with `title` / `week` is headed by it).
 *   revenue      order value · revenue · VAT on it · revenue share; per top provider: payments, commission (its rate),
 *                VAT on commission, payment fees, VAT on fees (providerStatement, half up); value by month
 *   orders       bookings and orders by type and by city
 *   settlements  the period's weekly settlements (finance store): totals, then per week payments, commission + VAT,
 *                fees + VAT, refunds, net, status, Wafeq entry, bank file and bank reference
 *   refunds      refunded share and the orders it stands for, complaints solved in 48 h
 *   providers    active providers, top 5 (volume · value), average rating · reviews
 *   tickets      complaints solved in 48 h, Noof solved without staff, shipments on time
 * state: the store (settlements, provider rates); defaults to the live one.
 */
export function reportSections(reportKey, report, state = getState()) {
  if (!report || report.empty) return []
  const st = report.stats
  const q = (k) => report.quality?.find((x) => x.key === k)?.value ?? 0
  const months = { key: 'byMonth', rows: report.valueByMonth.map((m, i) => ({ key: `m${i}`, month: m.month, year: m.year, value: m.value, unit: 'money' })) }
  const summary = (keys) => ({ key: 'summary', rows: keys.map(([key, value, unit, rate]) => ({ key, value, unit, ...(rate != null ? { rate } : {}) })) })
  switch (reportKey) {
    case 'revenue': {
      const providers = report.topProviders.map((p) => {
        const rate = providerRate(state, p.providerId)
        const s = providerStatement({ gross: p.value, rate })
        return {
          key: 'provider',
          title: p.name,
          rows: [
            { key: 'payments', value: s.gross, unit: 'money' },
            { key: 'commission', value: s.commission, unit: 'money', rate },
            { key: 'commissionVat', value: s.commissionVat, unit: 'money', rate: VAT_RATE },
            { key: 'fees', value: s.fees, unit: 'money', rate: PAYMENT_FEE_RATE },
            { key: 'feesVat', value: s.feesVat, unit: 'money', rate: VAT_RATE },
          ],
        }
      })
      return [
        summary([
          ['orderValue', st.orderValue, 'money'],
          ['revenue', st.revenue, 'money'],
          ['revenueVat', vat(st.revenue), 'money', VAT_RATE],
          ['revenueShare', st.orderValue ? st.revenue / st.orderValue : 0, 'percent'],
        ]),
        ...providers,
        months,
      ]
    }
    case 'orders':
      return [
        summary([['bookingsAndOrders', st.bookingsAndOrders, 'count']]),
        { key: 'byType', rows: report.ordersByType.map((r) => ({ key: r.key, value: r.value, unit: 'count' })) },
        { key: 'byCity', rows: report.byCity.map((r) => ({ key: r.city, value: r.value, unit: 'count' })) },
      ]
    case 'settlements': {
      const weeks = settlementsInPeriod(state, report.period)
      const sum = (f) => weeks.reduce((n, w) => n + (f(w.totals) ?? 0), 0)
      return [
        summary([
          ['weeks', weeks.length, 'count'],
          ['payments', sum((t) => t.payments), 'money'],
          ['commission', sum((t) => t.commission), 'money'],
          ['commissionVat', sum((t) => t.commissionVat), 'money'],
          ['net', sum((t) => t.net), 'money'],
        ]),
        ...weeks.map((w) => ({
          key: 'week',
          week: { id: w.id, from: w.weekStart, to: w.weekEnd },
          rows: [
            { key: 'payments', value: w.totals.payments, unit: 'money' },
            { key: 'commission', value: w.totals.commission, unit: 'money' },
            { key: 'commissionVat', value: w.totals.commissionVat, unit: 'money' },
            { key: 'fees', value: w.totals.fees, unit: 'money' },
            { key: 'feesVat', value: w.totals.feesVat, unit: 'money' },
            { key: 'refunds', value: w.totals.refunds, unit: 'money' },
            { key: 'net', value: w.totals.net, unit: 'money' },
            { key: 'status', value: w.status, unit: 'status' },
            { key: 'wafeqEntry', value: w.wafeqEntry, unit: 'text' },
            { key: 'bankFile', value: w.bankFile, unit: 'text' },
            { key: 'bankRef', value: w.bankRef, unit: 'text' },
          ],
        })),
      ]
    }
    case 'refunds':
      return [summary([['refunded', q('refunded'), 'percent'], ['refundedOrders', Math.round(q('refunded') * st.bookingsAndOrders), 'count'], ['complaintsSolved48h', q('complaintsSolved48h'), 'percent']])]
    case 'providers':
      return [
        summary([['activeProviders', st.activeProviders, 'count'], ['avgRating', q('avgRating'), 'rating'], ['reviews', q('reviews'), 'count']]),
        { key: 'topProviders', rows: report.topProviders.map((p) => ({ key: p.providerId, name: p.name, volume: p.volume, volumeUnit: p.unit, value: p.value, unit: 'money' })) },
      ]
    case 'tickets':
      return [summary([['complaintsSolved48h', q('complaintsSolved48h'), 'percent'], ['noofSolved', q('noofSolved'), 'percent'], ['shipmentsOnTime', q('shipmentsOnTime'), 'percent']])]
    default:
      return []
  }
}

/** Who may export reports (report.export: super, finance, finance manager, auditor — the matrix in force). */
export const canExportReports = (role, matrix) => can(role, 'report.export', matrix)

/**
 * Log a report export (every export is audited, lead decision 6: the Export dialog and the in-card PDF / Excel alike).
 * args: { reportKey, period, format: pdf | excel, emailCopy, file, origin: dialog | card }. → audit entry | null.
 * change «صدّر تقرير الإيرادات والعمولات (1 محرم – 8 رجب 1448) · PDF».
 */
export function applyReportExport(draft, { reportKey, period, format = 'pdf', emailCopy = false, file, origin = 'dialog' } = {}) {
  const who = currentUser(draft)
  if (!who || !canExportReports(who.role)) return null
  const rep = readyReport(reportKey)
  if (!rep || !period?.from || !period?.to || !REPORT_FORMATS.includes(format)) return null
  const name = file ?? reportFileName(reportKey, period, format)
  const ar = periodRange(period, 'ar', { sep: ' – ' }).hijri
  const en = periodRange(period, 'en', { sep: ' – ' }).hijri
  const fmt = FORMAT_LABEL[format]
  logEvent(draft, { type: 'reportExport', file: name, report: reportKey, format, emailCopy: Boolean(emailCopy), origin })
  return addAudit(draft, {
    area: 'reports',
    section: 'reports',
    kind: 'export',
    action: 'report.export',
    change: { ar: `صدّر تقرير ${rep.title.ar} (${ar}) · ${fmt}`, en: `Exported the ${rep.title.en.toLowerCase()} report (${en}) · ${fmt}` },
    target: { type: 'file', id: name, name: { ar: name, en: name } },
    before: null,
    after: emailCopy ? { ar: `${name} · نسخة على الإيميل`, en: `${name} · copy by email` } : { ar: name, en: name },
    appliesTo: null,
    file: name,
    report: reportKey,
    format,
    period: { from: period.from, to: period.to },
    href: `/reports?period=${period.key ?? 'custom'}${period.key === 'custom' || !period.key ? `&from=${period.from}&to=${period.to}` : ''}`,
  })
}

export const logReportExport = (args) => {
  let out = null
  write((d) => {
    out = applyReportExport(d, args)
  })
  return out
}
