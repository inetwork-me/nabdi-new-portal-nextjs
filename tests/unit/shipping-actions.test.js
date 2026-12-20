import { beforeEach, describe, expect, it } from 'vitest'

// Shipping actions (WAVE8_MAP §9.1–9.6, §10, §12.1–12.3, §15, lead decisions §17.4–17.8): notify the patient (default
// text, gender, never app-only, Send-log rows after MS-7731955), open a ticket (NB-T-2327, operations owner, linked to the
// shipment), print, zone fees (AU-20931 only for the drawn change, pendingFees), new zone (ZN-05), settings (diff
// sentence, applies tomorrow, last change), export (no patient data), role guards. Real store, in-memory localStorage.
const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
}
globalThis.window = { localStorage: globalThis.localStorage, addEventListener() {} }
const { getState, write, __resetForTests } = await import('@/lib/store/store')
const S = await import('@/lib/domain/shipping')
const { DEMO_NOW } = await import('@/lib/clock')
const { fromHijri } = await import('@/lib/dates')

const asRole = (role) => write((s) => void (s.session.asRole = role))
const ship = (id) => getState().data.shipments.find((s) => s.id === id)
const zone = (id) => getState().data.zones.find((z) => z.id === id)
const R15 = fromHijri(1448, 7, 15) // 2026-12-24

beforeEach(() => {
  localStorage.clear()
  __resetForTests()
})

describe('notify the patient (C 1019:3027 → toast 1019:3917)', () => {
  it('SH-90377 default text = Figma word for word with the seed pharmacy; feminine «أرسلي»', () => {
    const t = S.notifyText(getState(), ship('SH-90377'))
    expect(t.ar).toBe('هلا ريما، طلبك من صيدلية دار الدواء تأخر يوم لأن العنوان ناقص رقم المبنى. أرسلي رقم المبنى هنا: nabdi.sa/a/9F2')
    expect(t.en).toBe('Hi Reema, your Dar Al-Dawa Pharmacy order is a day late because the address is missing the building number. Send it here: nabdi.sa/a/9F2')
  })
  it('a late-today shipment without an address fix ends with the out-for-delivery line', () => {
    const t = S.notifyText(getState(), ship('SH-90302'))
    expect(t.ar).toBe('هلا عبدالله، طلبك من صيدلية الواحة تأخر لأن فيه ضغط عند شركة الشحن. بنبلّغك أول ما يطلع مع المندوب.')
    expect(t.en).toContain('order is late because the carrier has a backlog.')
  })
  it('sends one Send-log row per channel after MS-7731955, marks notified, updates the last message', () => {
    const before = getState().data.messages.length
    const res = S.notifyPatient({ shipmentId: 'SH-90302', channels: ['app', 'sms', 'whatsapp'], text: S.notifyText(getState(), ship('SH-90302')) })
    expect(res.channels).toEqual(['sms', 'whatsapp', 'app'])
    expect(res.ids).toEqual(['MS-7731956', 'MS-7731957', 'MS-7731958'])
    const msgs = getState().data.messages
    expect(msgs.length).toBe(before + 3)
    expect(msgs.some((m) => m.id === 'MS-7731955')).toBe(false)
    expect(msgs.find((m) => m.id === 'MS-7731956')).toMatchObject({ userId: 'U-18066', channel: 'sms', shipmentId: 'SH-90302', status: 'sending', at: DEMO_NOW })
    expect(ship('SH-90302').late.patientNotified).toBe(true)
    expect(ship('SH-90302').lastMessage).toMatchObject({ at: DEMO_NOW, channels: ['sms', 'whatsapp', 'app'] })
  })
  it('never app-only, never empty; operations may, finance manager / auditor may not', () => {
    expect(S.notifyPatient({ shipmentId: 'SH-90377', channels: ['app'], text: 'x' })).toBeNull()
    expect(S.notifyPatient({ shipmentId: 'SH-90377', channels: ['sms'], text: '  ' })).toBeNull()
    asRole('financeManager')
    expect(S.notifyPatient({ shipmentId: 'SH-90377', channels: ['sms'], text: 'x' })).toBeNull()
    asRole('auditor')
    expect(S.notifyPatient({ shipmentId: 'SH-90377', channels: ['sms'], text: 'x' })).toBeNull()
    asRole('operations')
    expect(S.notifyPatient({ shipmentId: 'SH-90377', channels: ['whatsapp'], text: 'x' })).toMatchObject({ channels: ['whatsapp'] })
  })
  it('channel list words (toast / «آخر رسالة»)', () => {
    expect(S.channelList(['sms', 'whatsapp', 'app'])).toEqual({ ar: 'نصية وواتساب وإشعار التطبيق', en: 'SMS, WhatsApp and app notification' })
    expect(S.channelList(['sms', 'whatsapp'])).toEqual({ ar: 'نصية وواتساب', en: 'SMS and WhatsApp' })
  })
})

describe('open a ticket (C 1019:3211 → toast 1019:3939, decision 4)', () => {
  it('NB-T-2327, shipping, owner = operations (AD-02), linked to SH-90377 / OR-55844', () => {
    const note = S.ticketNote(getState(), ship('SH-90377'))
    expect(note.ar).toBe('تأخر يوم والمريضة ردّت على الرسالة. تابعوا مع أرامكس.')
    const res = S.openShipmentTicket({ shipmentId: 'SH-90377', note: note.ar })
    expect(res).toEqual({ id: 'NB-T-2327', team: 'operations', ownerId: 'AD-02' })
    const t = getState().data.tickets.find((x) => x.id === 'NB-T-2327')
    expect(t).toMatchObject({ category: 'shipping', userId: 'U-20951', ownerId: 'AD-02', shipmentId: 'SH-90377', orderRef: 'OR-55844', source: 'shipping', status: 'open' })
    expect(ship('SH-90377').ticketIds).toEqual(['NB-T-2327'])
    // M2: the note is an internal staff note by the acting admin, the subject comes from the shipment.
    expect(t.subject).toEqual({ ar: 'تأخر الشحنة SH-90377', en: 'Shipment SH-90377 delayed' })
    expect(t.detail.messages[0]).toMatchObject({ id: 'M1', kind: 'note', authorId: 'AD-01', body: { ar: note.ar } })
    expect(t.detail.messages[0].recordedBy).toBeUndefined()
    expect(S.openShipmentTicket({ shipmentId: 'SH-90377', note: 'again' }).id).toBe('NB-T-2328')
  })
  it('an empty note or a role without shipping.ticket opens nothing', () => {
    expect(S.openShipmentTicket({ shipmentId: 'SH-90377', note: ' ' })).toBeNull()
    asRole('financeManager')
    expect(S.openShipmentTicket({ shipmentId: 'SH-90377', note: 'x' })).toBeNull()
  })
})

describe('print the waybill (toast 1019:4027)', () => {
  it('returns the waybill; the auditor cannot', () => {
    expect(S.printWaybill({ shipmentId: 'SH-90377' })).toEqual({ shipmentId: 'SH-90377', waybill: 'AWB 4471 2098 113' })
    asRole('auditor')
    expect(S.printWaybill({ shipmentId: 'SH-90377' })).toBeNull()
  })
})

describe('zone fees (C 1019:3328 → 1019:3747 → toast 1019:3961, decision 7)', () => {
  it('the drawn change → AU-20931 at today 9:12 am, scheduled from 15 Rajab, fees unchanged today', () => {
    const z = zone('ZN-01')
    const diff = S.zoneFeeDiff(z, { sameDay: 2200, nextDay: 2000 })
    expect(S.feeChangeSentence(diff)).toEqual({ ar: 'نفس اليوم من 25 إلى 22 ر.س', en: 'Same day from SAR 25 to SAR 22' })
    const res = S.changeZoneFees({ zoneId: 'ZN-01', sameDay: 2200, nextDay: 2000, appliesFrom: R15 })
    expect(res).toMatchObject({ zoneId: 'ZN-01', auditId: 'AU-20931', appliesFrom: R15 })
    const a = getState().data.audit[0]
    expect(a).toMatchObject({ id: 'AU-20931', at: '2026-12-17T09:12:00+03:00', area: 'shipping', action: 'zone.fee', appliesFrom: R15, reason: null })
    expect(a.before.ar).toBe('نفس اليوم 25 ر.س شامل الضريبة (21.74 + 3.26)')
    expect(a.after.en).toBe('Same day SAR 22 incl. VAT (19.13 + 2.87)')
    expect(a.changes[0]).toMatchObject({ key: 'sameDay', toSplit: { gross: 2200, net: 1913, vat: 287 }, fromSplit: { net: 2174, vat: 326 } })
    expect(S.feeSplitText(2200)).toEqual({ ar: 'شامل الضريبة: 19.13 + 2.87 ضريبة', en: 'Incl. VAT: SAR 19.13 + 2.87 VAT' })
    expect(zone('ZN-01').fees.sameDay).toBe(2500)
    expect(zone('ZN-01').pendingFees).toEqual({ sameDay: 2200, from: R15, auditId: 'AU-20931' })
    expect(S.zoneFeesOn(zone('ZN-01')).sameDay).toBe(2500)
    expect(S.zoneFeesOn(zone('ZN-01'), R15).sameDay).toBe(2200)
  })
  it('M1: reopening a scheduled change compares with its target; the same change again is refused (no second audit)', () => {
    S.changeZoneFees({ zoneId: 'ZN-01', sameDay: 2200, nextDay: 2000, appliesFrom: R15 })
    const z = zone('ZN-01')
    expect(S.zoneTargetFees(z)).toMatchObject({ sameDay: 2200, nextDay: 2000, from: R15 })
    expect(S.zoneFeeErrors(z, { sameDay: 2200, nextDay: 2000, appliesFrom: R15 })).toEqual({ unchanged: true })
    const audits = getState().data.audit.length
    expect(S.changeZoneFees({ zoneId: 'ZN-01', sameDay: 2200, nextDay: 2000, appliesFrom: R15 })).toBeNull()
    expect(getState().data.audit.length).toBe(audits)
    expect(zone('ZN-01').pendingFees).toEqual({ sameDay: 2200, from: R15, auditId: 'AU-20931' })
    // A different fee or date is still a change.
    expect(S.zoneFeeErrors(z, { sameDay: 2100, nextDay: 2000, appliesFrom: R15 })).toEqual({})
    expect(S.zoneFeeErrors(z, { sameDay: 2200, nextDay: 2000, appliesFrom: fromHijri(1448, 7, 16) })).toEqual({})
  })
  it('any other change → the next AU id now; both fees in one sentence', () => {
    const diff = S.zoneFeeDiff(zone('ZN-01'), { sameDay: 2200, nextDay: 1800 })
    expect(S.feeChangeSentence(diff).ar).toBe('نفس اليوم من 25 إلى 22 ر.س، واليوم الثاني من 20 إلى 18 ر.س')
    const res = S.changeZoneFees({ zoneId: 'ZN-01', sameDay: 2200, nextDay: 1800, appliesFrom: R15 })
    expect(res.auditId).not.toBe('AU-20931')
    expect(getState().data.audit[0]).toMatchObject({ id: res.auditId, at: DEMO_NOW })
  })
  it('validation: no change, bad fee, today; finance manager may, operations may not', () => {
    const z = zone('ZN-01')
    expect(S.zoneFeeErrors(z, { sameDay: 2500, nextDay: 2000, appliesFrom: R15 })).toEqual({ unchanged: true })
    expect(S.zoneFeeErrors(z, { sameDay: NaN, nextDay: 2000, appliesFrom: R15 }).sameDay).toBe('fee')
    expect(S.zoneFeeErrors(z, { sameDay: 2200, nextDay: 2000, appliesFrom: '2026-12-17' }).appliesFrom).toBe('date')
    asRole('operations')
    expect(S.changeZoneFees({ zoneId: 'ZN-01', sameDay: 2200, nextDay: 2000, appliesFrom: R15 })).toBeNull()
    asRole('financeManager')
    expect(S.changeZoneFees({ zoneId: 'ZN-01', sameDay: 2200, nextDay: 2000, appliesFrom: R15 })).toMatchObject({ auditId: 'AU-20931' })
  })
})

describe('new zone (C 1019:3586 → toast 1019:3983)', () => {
  it('Qassim → ZN-05, next day only 30, scheduled from 15 Rajab, cities leave the list, audit', () => {
    const res = S.addZone({ name: 'القصيم', cities: ['buraydah', 'unaizah', 'arrass'], sameDay: null, nextDay: 3000, startsAt: R15 })
    expect(res).toMatchObject({ id: 'ZN-05', startsAt: R15 })
    expect(zone('ZN-05')).toMatchObject({ nextDayOnly: true, cutoff: null, fees: { sameDay: null, nextDay: 3000 }, status: 'scheduled', ordersThisMonth: 0 })
    expect(S.zoneStatus(zone('ZN-05'))).toEqual({ key: 'scheduled', from: R15 })
    expect(S.zoneCityOptions(getState())).toEqual(['abha', 'khamis', 'tabuk', 'jazan', 'najran']) // Wave 9: Settings › Cities (Hail closed)
    expect(getState().data.audit[0]).toMatchObject({ id: res.auditId, action: 'zone.add', appliesFrom: R15 })
    expect(getState().data.audit[0].after.ar).toBe('اليوم الثاني 30 ر.س شامل الضريبة (26.09 + 3.91)')
    expect(zone('ZN-05').name).toEqual({ ar: 'القصيم', en: 'Qassim' })
  })
  it('new zone names: region / city names get both languages; any other name is stored as typed', () => {
    expect(S.newZoneNames('Qassim', ['buraydah'])).toEqual({ ar: 'القصيم', en: 'Qassim' })
    expect(S.newZoneNames('بريدة، عنيزة', ['buraydah', 'unaizah'])).toEqual({ ar: 'بريدة، عنيزة', en: 'Buraydah, Unaizah' })
    expect(S.newZoneNames('الشمال', ['hail', 'tabuk'])).toEqual({ ar: 'الشمال', en: 'الشمال' })
  })
  it('validation: name, cities, next day', () => {
    const e = S.newZoneErrors(getState(), { name: ' ', cities: [], sameDay: null, nextDay: null, startsAt: R15 })
    expect(Object.keys(e).sort()).toEqual(['cities', 'name', 'nextDay'])
    expect(S.addZone({ name: 'x', cities: ['riyadh'], nextDay: 3000, startsAt: R15 })).toBeNull()
  })
})

describe('shipping settings (C 1019:3805 → toast 1019:4005)', () => {
  it('sentence from the diff; applies tomorrow 9 Rajab; last change → the new entry', () => {
    const st = getState().data.shippingSettings
    expect(S.settingsSentence(S.settingsDiff(st, { sameDayCutoff: '14:30' }))).toEqual({ ar: 'آخر وقت لنفس اليوم يصير 2:30 م', en: 'Same-day cut-off becomes 2:30 pm' })
    expect(S.settingsSentence(S.settingsDiff(st, { autoWaybill: false, carrierRule: 'fastest' })).ar).toBe('طفّيت «تطلع البوليصة تلقائي»، واختيار شركة الشحن يصير «الأسرع دايم»')
    expect(S.saveShippingSettings({ next: { ...st } })).toBeNull()
    const res = S.saveShippingSettings({ next: { ...st, sameDayCutoff: '14:30' } })
    expect(res.appliesFrom).toBe(fromHijri(1448, 7, 9))
    expect(getState().data.shippingSettings).toMatchObject({ sameDayCutoff: '14:30', lastChangeId: res.auditId })
    expect(S.lastSettingsChange(getState())).toMatchObject({ id: res.auditId, action: 'shipping.settings', before: { ar: '2:00 م' }, after: { en: '2:30 pm' } })
    // S2: the audit «التغيير» is neutral (we-form), never the dialog's «طفّيت» / "You turned off".
    expect(S.lastSettingsChange(getState()).change).toEqual({ ar: 'آخر وقت من 2:00 م إلى 2:30 م', en: 'Cut-off from 2:00 pm to 2:30 pm' })
    expect(S.settingsAuditChange(S.settingsDiff(getState().data.shippingSettings, { autoWaybill: false, carrierRule: 'fastest' }))).toEqual({
      ar: 'طفّينا «تطلع البوليصة تلقائي»، واختيار شركة الشحن صار «الأسرع دايم»',
      en: 'Turned off “Create the waybill automatically”; carrier choice is now “Always the fastest”',
    })
  })
  it('clock labels; finance manager cannot save', () => {
    expect(S.clockLabel('12:00')).toEqual({ ar: '12:00 م', en: '12:00 pm' })
    expect(S.clockLabel('09:41')).toEqual({ ar: '9:41 ص', en: '9:41 am' })
    asRole('financeManager')
    expect(S.saveShippingSettings({ next: { sameDayCutoff: '15:00' } })).toBeNull()
  })
})

describe('export (no patient data)', () => {
  it('rows carry no name, mobile or address; the auditor may export; audit entry', () => {
    const rows = S.shippingExportRows(S.tabRows(getState(), 'late'))
    expect(rows.map((r) => r.id)).toEqual(['SH-90377', 'SH-90302', 'SH-90288'])
    for (const r of rows) expect(Object.keys(r)).not.toContain('userId')
    expect(JSON.stringify(rows)).not.toContain('ريما')
    asRole('auditor')
    const a = S.logShippingExport({ file: 'shipments-late-1448-07-08.xlsx', tab: 'late', rows: 3 })
    expect(a).toMatchObject({ area: 'shipping', action: 'shipments.export', rows: 3 })
    expect(S.shippingExportFileName('late', { year: 1448, month: 7, day: 8 })).toBe('shipments-late-1448-07-08.xlsx')
  })
})
