import { beforeEach, describe, expect, it } from 'vitest'

// Reports: period text, file sections (no patient details), export → audit (WAVE9_MAP §5, §9.11, §10, §12.8, §15;
// lead decisions 6–7). Real store.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, write, __resetForTests } = await import('@/lib/store/store')
const RP = await import('@/lib/domain/reports')

const asRole = (role) => write((s) => void (s.session.asRole = role))

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('period line', () => {
  it('1448 / 1447 / custom as drawn', () => {
    expect(RP.periodRange(RP.reportPeriod('1448'), 'ar')).toEqual({ hijri: '1 محرم إلى 8 رجب 1448', gregorian: '16 يونيو إلى 17 ديسمبر 2026' })
    expect(RP.periodRange(RP.reportPeriod('1448'), 'en')).toEqual({ hijri: '1 Muharram to 8 Rajab 1448', gregorian: '16 June to 17 December 2026' })
    expect(RP.periodRange(RP.reportPeriod('1447'), 'ar')).toEqual({ hijri: '1 محرم إلى 29 ذو الحجة 1447', gregorian: '26 يونيو 2025 إلى 15 يونيو 2026' })
    expect(RP.periodRange(RP.reportPeriod('custom'), 'ar')).toEqual({ hijri: '1 محرم إلى 30 صفر 1446', gregorian: '7 يوليو إلى 3 سبتمبر 2024' })
  })
})

describe('report files hold totals only', () => {
  it('every ready report has rows for 1448; none carries a patient field', () => {
    const r = RP.reportFor(RP.reportPeriod('1448'))
    for (const rep of RP.READY_REPORTS) {
      const secs = RP.reportSections(rep.key, r)
      expect(secs.length, rep.key).toBeGreaterThan(0)
      const json = JSON.stringify(secs)
      for (const bad of ['patient', 'userId', 'mobile', 'phone', 'email', 'nationalId', 'USR-']) expect(json, `${rep.key} ${bad}`).not.toContain(bad)
    }
    expect(RP.reportSections('orders', r)[1].rows.reduce((n, x) => n + x.value, 0)).toBe(96480)
    expect(RP.reportSections('revenue', RP.reportFor(RP.reportPeriod('custom')))).toEqual([])
  })
})

describe('export → audit', () => {
  it('the drawn export: revenue · 1448 so far · PDF → audit report.export, file nabdi-revenue-1448.pdf', () => {
    const p = RP.reportPeriod('1448')
    const e = RP.logReportExport({ reportKey: 'revenue', period: p, format: 'pdf', emailCopy: true })
    expect(e).toMatchObject({ area: 'reports', section: 'reports', kind: 'export', action: 'report.export', file: 'nabdi-revenue-1448.pdf', by: { id: 'AD-01' } })
    expect(e.change).toEqual({ ar: 'صدّر تقرير الإيرادات والعمولات (1 محرم – 8 رجب 1448) · PDF', en: 'Exported the revenue and commission report (1 Muharram – 8 Rajab 1448) · PDF' })
    expect(getState().data.audit[0].id).toBe(e.id)
    expect(getState().log[0]).toMatchObject({ type: 'reportExport', emailCopy: true })
  })
  it('in-card Excel for a custom period is audited too', () => {
    const p = RP.reportPeriod('custom', { from: '2025-06-26', to: '2025-07-25' })
    const e = RP.logReportExport({ reportKey: 'orders', period: p, format: 'excel', origin: 'card' })
    expect(e.file).toMatch(/^nabdi-orders-1447-01-01_1447-.*\.xlsx$/)
    expect(e.href).toContain('period=custom&from=2025-06-26')
  })
  it('roles: finance / finance manager / auditor export; operations and marketing cannot', () => {
    for (const r of ['finance', 'financeManager', 'auditor']) {
      asRole(r)
      expect(RP.logReportExport({ reportKey: 'refunds', period: RP.reportPeriod('1447'), format: 'pdf' }), r).not.toBeNull()
    }
    for (const r of ['operations', 'marketing', 'support']) {
      asRole(r)
      expect(RP.logReportExport({ reportKey: 'refunds', period: RP.reportPeriod('1447'), format: 'pdf' }), r).toBeNull()
    }
  })
})
