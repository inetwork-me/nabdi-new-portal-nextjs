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
    expect(RP.periodRange(RP.reportPeriod('custom'), 'ar')).toEqual({ hijri: '1 محرم إلى 30 صفر 1448', gregorian: '16 يونيو إلى 13 أغسطس 2026' })
    expect(RP.periodRange(RP.reportPeriod('custom'), 'en')).toEqual({ hijri: '1 Muharram to 30 Safar 1448', gregorian: '16 June to 13 August 2026' })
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
    // a period before launch (the old sample, Muharram–Safar 1446) has nothing to export; the 1448 sample has rows
    expect(RP.reportSections('revenue', RP.reportFor(RP.reportPeriod('custom', { from: '2024-07-07', to: '2024-09-03' })))).toEqual([])
    expect(RP.reportSections('revenue', RP.reportFor(RP.reportPeriod('custom'))).length).toBeGreaterThan(0)
  })
  it('settlements and transfers: every weekly settlement of 1448 with its Wafeq entry and bank file (finance store)', () => {
    const secs = RP.reportSections('settlements', RP.reportFor(RP.reportPeriod('1448')), getState())
    const weeks = secs.filter((s) => s.key === 'week')
    expect(weeks.map((w) => w.week.id)).toEqual(expect.arrayContaining(['ST-1448-27', 'ST-1448-28']))
    const st27 = weeks.find((w) => w.week.id === 'ST-1448-27')
    const v = (sec, k) => sec.rows.find((r) => r.key === k)?.value
    expect(v(st27, 'wafeqEntry')).toBe('JV-1448-0915')
    expect(v(st27, 'bankFile')).toBe('NB-BF-1448-27')
    expect(v(st27, 'bankRef')).toBe('TRF-1448-27-0091')
    expect(v(st27, 'status')).toBe('transferred')
    const summary = secs[0]
    expect(v(summary, 'weeks')).toBe(weeks.length)
    expect(v(summary, 'net')).toBe(weeks.reduce((n, w) => n + v(w, 'net'), 0))
    // A period before any settlement: the summary only, 0 weeks.
    const empty = RP.reportSections('settlements', RP.reportFor(RP.reportPeriod('custom', { from: '2025-06-26', to: '2025-07-25' })), getState())
    expect(empty.filter((s) => s.key === 'week')).toHaveLength(0)
  })
  it('revenue and commission: VAT 15% on revenue + per provider commission, VAT and payment fees (half up)', () => {
    const r = RP.reportFor(RP.reportPeriod('1448'))
    const secs = RP.reportSections('revenue', r, getState())
    const v = (sec, k) => sec.rows.find((x) => x.key === k)?.value
    expect(v(secs[0], 'revenueVat')).toBe(Math.round(r.stats.revenue * 0.15))
    const prov = secs.filter((s) => s.key === 'provider')
    expect(prov).toHaveLength(r.topProviders.length)
    const taiba = prov.find((p) => p.title.en === 'Taiba Hospital')
    expect(v(taiba, 'payments')).toBe(321460000)
    expect(v(taiba, 'commission')).toBe(32146000) // 10%
    expect(v(taiba, 'commissionVat')).toBe(4821900) // 15% of the commission
    expect(v(taiba, 'fees')).toBe(8036500) // 2.5%
    expect(v(taiba, 'feesVat')).toBe(1205475)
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
