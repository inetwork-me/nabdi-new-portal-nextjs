import { beforeEach, describe, expect, it } from 'vitest'

// Settings › Audit log export, Cities, VAT & invoices, Integrations actions (Wave 9 builder B; WAVE9_MAP §9.6–9.8, §10,
// §12.3–12.6, §15, lead decisions 1–4, 8, 10): role guards (super only; audit export super / finance manager / auditor),
// audit entries + the «214» total, the Taif sample, city toggle, the scheduled prefix from 1 Shaaban 1448, the diff
// sentence, the «آخر تغيير», test connection (no audit), renew key (masked, +1 Hijri year, AL-114 resolved), the entry
// page helpers. Real store, in-memory localStorage.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, write, __resetForTests } = await import('@/lib/store/store')
const AL = await import('@/lib/domain/audit-log')
const P = await import('@/lib/domain/settings-platform')
const A = await import('@/lib/domain/alerts')
const { fromHijri } = await import('@/lib/dates')
const fs = await import('node:fs')

const json = (p) => JSON.parse(fs.readFileSync(new URL(`../../messages/${p}`, import.meta.url), 'utf8'))
const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`])).sort()
const asRole = (role) => write((s) => void (s.session.asRole = role))
const audit = () => getState().data.audit
const city = (k) => getState().data.cities.find((c) => c.key === k)
const SHAABAN1 = fromHijri(1448, 8, 1) // 2027-01-09

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('messages', () => {
  it('AR and EN audit / platform parts have the same keys', () => {
    for (const part of ['audit', 'platform']) expect(keys(json(`ar/settings/${part}.json`))).toEqual(keys(json(`en/settings/${part}.json`)))
  })
})

describe('audit export (audit.export)', () => {
  it('writes its own entry (section audit, kind export), joins the list and the total', () => {
    const total = AL.auditTotal(getState())
    const e = AL.logAuditExport({ file: 'audit-1448-07-08.csv', rows: 9 })
    expect(e).toMatchObject({ id: 'AU-20932', section: 'audit', kind: 'export', action: 'audit.export', target: { type: 'file' } })
    expect(e.after.ar).toBe('audit-1448-07-08.csv · 9 صف')
    expect(AL.auditTotal(getState())).toBe(total + 1)
    expect(AL.auditRows(getState()).rows[0].id).toBe('AU-20932')
    expect(AL.auditTargetAction(e)).toBeNull()
  })
  it('finance manager and auditor may export; operations may not', () => {
    asRole('financeManager')
    expect(AL.logAuditExport({ file: 'a.csv', rows: 1 })).not.toBeNull()
    asRole('auditor')
    expect(AL.logAuditExport({ file: 'b.csv', rows: 1 })).not.toBeNull()
    asRole('operations')
    expect(AL.logAuditExport({ file: 'c.csv', rows: 1 })).toBeNull()
  })
  it('export rows never carry the device or the IP', () => {
    const rows = AL.auditExportRows(audit())
    expect(rows.length).toBe(audit().length)
    for (const r of rows) {
      expect(Object.keys(r).sort()).toEqual(['appliesFrom', 'at', 'by', 'change', 'id', 'kind', 'section'])
    }
  })
})

describe('audit entry helpers', () => {
  it('«البند» = the change before « من … إلى …», else the target name', () => {
    expect(AL.auditItem({ change: { ar: 'عمولة مستشفى طيبة من 10% إلى 9%', en: 'Taiba Hospital commission from 10% to 9%' } })).toEqual({ ar: 'عمولة مستشفى طيبة', en: 'Taiba Hospital commission' })
    const pause = audit().find((e) => e.id === 'AU-20846')
    expect(AL.auditItem(pause).ar).toBe('بدر السبيعي')
  })
  it('every seeded entry has a section label, a type badge and an action label', () => {
    for (const e of audit()) {
      expect(AL.auditSectionLabel(e)).not.toBeNull()
      expect(AL.auditTypeBadge(e).label.ar).toBeTruthy()
      expect(AL.auditActionLabel(e.action)).not.toBeNull()
    }
  })
})

describe('cities (city.edit)', () => {
  it('Add city: Taif in Makkah Region, closed → 16 cities, 14 live, audit city.add', () => {
    const res = P.addCity({ key: 'taif', region: 'makkah' })
    expect(res).toMatchObject({ key: 'taif', live: false, name: { ar: 'الطائف', en: 'Taif' } })
    const s = P.citySummary(getState())
    expect(s).toMatchObject({ live: 14, total: 16, providers: 186, more: 8 })
    expect(s.shown.map((c) => c.key).slice(-2)).toEqual(['hail', 'taif'])
    expect(audit()[0]).toMatchObject({ id: 'AU-20932', section: 'cities', kind: 'create', action: 'city.add', target: { type: 'city', id: 'taif' } })
    expect(AL.auditTargetAction(audit()[0]).href).toBe('/settings/cities')
    expect(P.addCityOptions(getState(), 'makkah').map((c) => c.key)).not.toContain('taif')
  })
  it('no duplicates, wrong region refused', () => {
    expect(P.addCity({ key: 'taif', region: 'riyadh' })).toBeNull()
    expect(P.addCity({ key: 'riyadh', region: 'riyadh' })).toBeNull()
    P.addCity({ key: 'taif', region: 'makkah', live: true })
    expect(P.addCity({ key: 'taif', region: 'makkah' })).toBeNull()
    expect(city('taif').live).toBe(true)
    expect(P.citySummary(getState()).live).toBe(15)
  })
  it('toggle: open Hail → live 15, audit city.toggle; no-op refused; Shipping offers it', () => {
    const res = P.toggleCity({ key: 'hail', live: true })
    expect(res).toMatchObject({ key: 'hail', live: true })
    expect(city('hail').live).toBe(true)
    expect(P.liveCityKeys(getState())).toContain('hail')
    expect(audit()[0]).toMatchObject({ section: 'cities', kind: 'status', action: 'city.toggle', before: { ar: 'مقفلة للمرضى' }, after: { ar: 'مفتوحة للمرضى' } })
    expect(P.toggleCity({ key: 'hail', live: true })).toBeNull()
    expect(P.toggleCity({ key: 'riyadh', live: false }).live).toBe(false)
  })
  it('only the super admin', () => {
    for (const role of ['operations', 'financeManager', 'auditor', 'support']) {
      asRole(role)
      expect(P.addCity({ key: 'taif', region: 'makkah' })).toBeNull()
      expect(P.toggleCity({ key: 'hail', live: true })).toBeNull()
    }
  })
})

describe('VAT & invoices (invoice.edit)', () => {
  const st = () => getState().data.invoiceSettings
  it('the drawn sentence: prefix NB-INV- → NB-INV-1448- from 1 Shaaban 1448 (9 Jan 2027)', () => {
    const diff = P.invoiceDiff(st(), { prefix: 'NB-INV-1448-' })
    const s = P.invoiceSentence(diff)
    expect(s.ar).toBe('بداية رقم الفاتورة تصير ‪NB-INV-1448-‬ بدل ‪NB-INV-‬. يطبّق على الفواتير الجديدة من 1 شعبان 1448 (9 يناير 2027)، واللي طلعت ما تتغير.')
    expect(s.en).toBe('The invoice number prefix becomes NB-INV-1448- instead of NB-INV-. Applies to new invoices from 1 Shaaban 1448 (9 Jan 2027); issued ones do not change.')
  })
  it('save: prefix scheduled as pendingPrefix, in force from 1 Shaaban; audit vat; last change', () => {
    const res = P.saveInvoiceSettings({ form: { prefix: 'NB-INV-1448-' } })
    expect(res).toMatchObject({ auditId: 'AU-20932', appliesFrom: SHAABAN1 })
    expect(st().prefix).toBe('NB-INV-')
    expect(st().pendingPrefix).toEqual({ value: 'NB-INV-1448-', from: SHAABAN1, auditId: 'AU-20932' })
    expect(P.prefixInForce(st())).toBe('NB-INV-')
    expect(P.prefixInForce(st(), SHAABAN1)).toBe('NB-INV-1448-')
    expect(P.lastInvoiceChange(getState()).id).toBe('AU-20932')
    expect(audit()[0]).toMatchObject({ section: 'vat', kind: 'rule', action: 'invoice.settings', change: { ar: 'بداية رقم الفاتورة صارت ‪NB-INV-1448-‬' } })
    // Same value again = no change.
    expect(P.saveInvoiceSettings({ form: { prefix: 'NB-INV-1448-' } })).toBeNull()
    // Back to the stored prefix drops the schedule.
    P.saveInvoiceSettings({ form: { prefix: 'NB-INV-' } })
    expect(st().pendingPrefix).toBeNull()
  })
  it('cycle and switches apply now; legal / CR / VAT number / rate never change', () => {
    const res = P.saveInvoiceSettings({ form: { invoiceCycle: 'monthly', eInvoicing: false, cr: '999', vatRate: 0.2 } })
    expect(res.appliesFrom).toBe('2026-12-17')
    expect(st()).toMatchObject({ invoiceCycle: 'monthly', cr: '1010000000', vatRate: 0.15, eInvoicing: { connected: false } })
    expect(audit()[0].change.ar).toBe('فاتورة العمولة صارت شهرية، وطفّينا «الفوترة الإلكترونية (المرحلة الثانية)»')
  })
  it('seeded «آخر تغيير» = AU-20808 (Hind, weekly, 1 Jumada II); bad prefix refused; super only', () => {
    expect(P.lastInvoiceChange(getState())).toMatchObject({ id: 'AU-20808', change: { ar: 'فاتورة العمولة صارت أسبوعية' } })
    expect(P.saveInvoiceSettings({ form: { prefix: 'INV-' } })).toBeNull()
    expect(P.saveInvoiceSettings({ form: { prefix: 'NB-INV-123456789' } })).toBeNull()
    asRole('financeManager')
    expect(P.saveInvoiceSettings({ form: { invoiceCycle: 'monthly' } })).toBeNull()
  })
})

describe('integrations (integration.test / integration.key)', () => {
  it('test connection: short name, no audit; super only', () => {
    const n = audit().length
    expect(P.testConnection({ key: 'myfatoorah' })).toMatchObject({ key: 'myfatoorah', name: { ar: 'MyFatoorah', en: 'MyFatoorah' } })
    expect(P.testConnection({ key: 'whatsapp' }).name.ar).toBe('واتساب للأعمال')
    expect(audit().length).toBe(n)
    asRole('auditor')
    expect(P.testConnection({ key: 'myfatoorah' })).toBeNull()
  })
  it('renew Tamara: last 4, 20 Rajab 1449, connected, audit integration.key, AL-114 resolved', () => {
    const al = getState().data.alerts.find((a) => a.id === 'AL-114')
    expect(A.isResolved(getState(), al)).toBe(false)
    expect(P.renewKey({ key: 'tamara', value: 'short' })).toBeNull()
    const res = P.renewKey({ key: 'tamara', value: 'tmr_live_0000000000003f9a' })
    expect(res).toMatchObject({ key: 'tamara', last4: '3f9a', expiresOn: fromHijri(1449, 7, 20), name: { ar: 'تمارا', en: 'Tamara' } })
    const t = P.integrationByKey(getState(), 'tamara')
    expect(t).toMatchObject({ keyLast4: '3f9a', status: 'connected', keyExpiresOn: fromHijri(1449, 7, 20) })
    expect(P.integrationBadge(t).variant).toBe('success')
    expect(audit()[0]).toMatchObject({ section: 'integrations', kind: 'key', action: 'integration.key', before: { ar: 'ينتهي 20 رجب 1448' }, after: { ar: 'ينتهي 20 رجب 1449' } })
    expect(JSON.stringify(audit()[0])).not.toContain('tmr_live')
    expect(A.isResolved(getState(), al)).toBe(true)
  })
  it('only the super admin renews', () => {
    asRole('financeManager')
    expect(P.renewKey({ key: 'tamara', value: 'tmr_live_0000000000003f9a' })).toBeNull()
  })
})
