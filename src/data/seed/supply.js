// Nabdi Supply (WAVE1_MAP §6 Supply; WAVE6_MAP §12 + § Lead decisions; B 1025:55 … 1034:6750). Money in halalas.
// CR / VAT / IBAN / phones are placeholders (Figma's real-looking numbers are not used).
// Moment (brief §6a): SP-0318 2 of 3 documents · SO-20488 shipped · DR-0142 open (5-day deadline, 2 days left).
// Supply badge = suppliers at stage new (2) + open disputes (1) = 3. Side nav: suppliers [2] · disputes [1] · catalogue [3].
// Money rule (lead decision 1): every order stores its pre-VAT `itemsValue`; `vat` = 15% half up, `total` = the facility
// total with VAT, `rate` = the Supply commission stamped at order time. Commission = rate × itemsValue (no VAT on it),
// off the supplier's net (lib/domain/supply.js orderAmounts). Drawn amounts are facility totals, so itemsValue =
// netFromGross(drawn); every drawn total ties except SO-20476 (6,980 has no pre-VAT value: 6,980.01, computed wins).
// Supplier scores: sub-scores 0–5 per criterion, rating = weighted 30/25/20/15/10 (supplierScore), never stored.
// Extra fictional rows: 16 more orders waiting for the supplier («بانتظار قبول المزوّد 17», oldest yesterday; none on
// FC-0112 so its latest orders are the drawn SO-20488 / 20455 / 20431) and 12 catalogue items pending review.
import { tx, hd, ht, sr, M } from './h'
import { netFromGross, vat } from '@/lib/money'

const R = M.rajab
const J2 = M.jumada2
const RATE = 0.04 // rules.commissions.supply in force since 1 Muharram 1448 (AU-20790)

/* ------------------------------------------------------------------ facilities */

const F = { buyingBlocked: false }

export const facilities = [
  {
    id: 'FC-0112', name: tx('صيدليات الريحان الطبية', 'Al Rayhan Medical Pharmacies'), shortName: tx('صيدليات الريحان', 'Al Rayhan Pharmacies'), providerId: 'PR-0040',
    branches: 14, city: 'riyadh', type: 'pharmacy', ordersThisMonth: 186, status: 'active', spendThisMonth: sr(214600), ...F,
    // Facility profile (B 1028:4828): contact, terms, limit, the three drawn branches (of 14), Noof stats.
    contact: { name: tx('نورة الشهري', 'Noura Al-Shehri'), title: tx('المشتريات', 'Purchasing'), mobile: '+966 55 000 0112', email: 'purchasing@alrayhan.example' },
    cr: '1010000112',
    payment: { method: 'transfer', terms: 'net30' }, // «تحويل خلال 30 يوم» / "Bank transfer, net 30"
    monthlyLimit: sr(300000),
    branchList: [
      { key: 'olaya', name: tx('فرع العليا', 'Olaya branch') },
      { key: 'narjis', name: tx('فرع النرجس', 'Narjis branch') },
      { key: 'malqa', name: tx('فرع الملقا', 'Malqa branch') },
    ],
    suppliersUsed: 9, topSupplierId: 'SP-0274', // «9 · أكثرها الخليج للمستلزمات» (platform figure)
    noofSuggestions: { accepted: 41, total: 57 }, // 72%
  },
  { id: 'FC-0087', name: tx('مستشفى طيبة التخصصي', 'Taiba Specialist Hospital'), shortName: tx('مستشفى طيبة', 'Taiba Hospital'), providerId: 'PR-0009', branches: 3, city: null, cityText: tx('الرياض ومكة', 'Riyadh and Makkah'), type: 'hospital', ordersThisMonth: 64, status: 'active', spendThisMonth: sr(188940), ...F },
  { id: 'FC-0131', name: tx('مجمع عيادات الأندلس', 'Al-Andalus Clinics'), shortName: tx('عيادات الأندلس', 'Al-Andalus Clinics'), providerId: 'PR-0058', branches: 1, city: 'jeddah', type: 'medicalComplex', ordersThisMonth: 22, status: 'active', spendThisMonth: sr(31480), ...F },
  { id: 'FC-0094', name: tx('مستشفى رواء التخصصي', 'Rawa Specialist Hospital'), shortName: tx('مستشفى رواء', 'Rawa Hospital'), providerId: 'PR-0017', branches: 2, city: null, cityText: tx('الدمام', 'Dammam'), type: 'hospital', ordersThisMonth: 41, status: 'inDispute', spendThisMonth: sr(96210), ...F },
  { id: 'FC-0158', name: tx('مختبرات دقة الطبية', 'Diqqa Medical Labs'), shortName: tx('مختبرات دقة', 'Diqqa Labs'), providerId: 'PR-0146', branches: 5, city: 'riyadh', type: 'lab', ordersThisMonth: 0, status: 'noOrders', spendThisMonth: 0, ...F },
]

/* ------------------------------------------------------------------ suppliers */

// Documents (3 per supplier): cr · vatCertificate · warehouseLicence. state verified | uploaded (pending a check) |
// missing | expired. checkedBy = the admin who verified it (Reem AD-01: support has no Supply access, lead decision 9).
const doc = (key, state, more = {}) => ({ key, state, number: null, validUntil: null, uploadedOn: null, checkedBy: null, checkedAt: null, ...more })
const verifiedDocs = (n, on) => [
  doc('cr', 'verified', { number: `10100${n}`, uploadedOn: on, checkedBy: 'AD-01', checkedAt: `${on}T10:00:00+03:00` }),
  doc('vatCertificate', 'verified', { number: `3000000000${n}03`, uploadedOn: on, checkedBy: 'AD-01', checkedAt: `${on}T10:05:00+03:00` }),
  doc('warehouseLicence', 'verified', { number: `WL-00-${n}`, uploadedOn: on, checkedBy: 'AD-01', checkedAt: `${on}T10:10:00+03:00` }),
]

export const suppliers = [
  {
    id: 'SP-0318', name: tx('مؤسسة سنا للمستلزمات الطبية', 'Sana Medical Supplies'), shortName: tx('مؤسسة سنا', 'Sana Supplies'),
    stage: 'new', status: 'newRequest', requestedOn: hd(R, 6), city: 'riyadh', salesThisMonth: null, rate: RATE,
    cr: '1010000318', vat: '300000000031803', iban: 'SA00 0000 0000 0000 0000 0318',
    contact: { name: tx('فهد العتيبي', 'Fahad Al-Otaibi'), title: tx('المدير', 'Manager'), mobile: '+966 55 000 0318', email: 'info@sana-supplies.example' },
    categories: ['consumables', 'sterilisation'],
    // B 1028:3494: CR + VAT verified on 7 Rajab, the warehouse licence uploaded and waiting for a check (not missing).
    documents: [
      doc('cr', 'verified', { number: '1010000318', validUntil: hd(M.shawwal, 14, 1449), uploadedOn: hd(R, 6), checkedBy: 'AD-01', checkedAt: ht(R, 7, '10:20') }),
      doc('vatCertificate', 'verified', { number: '300000000031803', matchesName: true, uploadedOn: hd(R, 6), checkedBy: 'AD-01', checkedAt: ht(R, 7, '10:25') }),
      doc('warehouseLicence', 'uploaded', { number: 'WL-RYD-22814', location: tx('السلي، الرياض', 'Al Sulay, Riyadh'), uploadedOn: hd(R, 6) }),
    ],
  },
  {
    id: 'SP-0315', name: tx('شركة المدار الطبية', 'Al Madar Medical Co.'), shortName: tx('المدار الطبية', 'Al Madar Medical'),
    stage: 'new', status: 'missingDocument', requestedOn: hd(R, 2), city: 'jeddah', salesThisMonth: null, rate: RATE,
    cr: '1010000315', vat: '300000000031503',
    contact: { name: tx('سلمان الزهراني', 'Salman Al-Zahrani'), title: tx('مدير المبيعات', 'Sales manager'), mobile: '+966 55 000 0315', email: 'info@almadar-medical.example' },
    categories: ['consumables', 'devices'],
    // Figma 768 (1034:5598): the warehouse licence is the missing one.
    documents: [
      doc('cr', 'verified', { number: '1010000315', uploadedOn: hd(R, 2), checkedBy: 'AD-01', checkedAt: ht(R, 3, '11:00') }),
      doc('vatCertificate', 'verified', { number: '300000000031503', matchesName: true, uploadedOn: hd(R, 2), checkedBy: 'AD-01', checkedAt: ht(R, 3, '11:05') }),
      doc('warehouseLicence', 'missing', { requestedOn: hd(R, 3) }),
    ],
  },
  {
    id: 'SP-0274', name: tx('الخليج للمستلزمات الطبية', 'Gulf Medical Supplies'), shortName: tx('الخليج للمستلزمات', 'Gulf Supplies'),
    stage: 'approved', status: 'approved', approvedOn: hd(M.safar, 12, 1447), city: 'riyadh', salesThisMonth: sr(142600), ordersThisMonth: 52, rate: RATE,
    cr: '1010000274', vat: '300000000027403',
    warehouseLicence: { validUntil: hd(M.ramadan, 3) },
    scores: { delivery: 4.9, quality: 4.8, accuracy: 4.7, price: 4.6, response: 4.9 }, // 4.79 → 4.8
    onTime: { onTime: 50, total: 52 }, // 96%
    documents: verifiedDocs('0274', hd(M.safar, 8, 1447)),
  },
  {
    id: 'SP-0251', name: tx('النخبة للتجهيزات الطبية', 'Al Nukhba Equipment'), shortName: tx('النخبة للتجهيزات', 'Al Nukhba Equipment'),
    stage: 'approved', status: 'approved', approvedOn: hd(M.rabi1, 4, 1447), city: 'dammam', salesThisMonth: sr(98320), ordersThisMonth: 31, rate: RATE,
    cr: '1010000251', vat: '300000000025103',
    scores: { delivery: 4.4, quality: 4.6, accuracy: 4.5, price: 4.7, response: 4.3 }, // 4.505 → 4.5
    documents: verifiedDocs('0251', hd(M.rabi1, 1, 1447)),
  },
  {
    id: 'SP-0233', name: tx('وقاية للمستهلكات الطبية', 'Wiqaya Consumables'), shortName: tx('وقاية للمستهلكات', 'Wiqaya Consumables'),
    stage: 'suspended', status: 'suspended', suspendedOn: hd(J2, 20), city: 'makkah', salesThisMonth: 0, rate: RATE,
    cr: '1010000233', vat: '300000000023303',
    // One reason everywhere (lead decision 9): the warehouse licence expired (AU-20833); the 768 «السجل منتهي» is not used.
    suspension: { reason: 'warehouseLicenceExpired', text: tx('رخصة المستودع انتهت', 'Warehouse licence expired'), at: ht(J2, 20, '09:30'), by: 'AD-01', auditId: 'AU-20833' },
    scores: { delivery: 3.8, quality: 4.0, accuracy: 3.9, price: 4.1, response: 3.7 }, // 3.905 → 3.9
    documents: [
      ...verifiedDocs('0233', hd(M.dhulhijjah, 2, 1446)).slice(0, 2),
      doc('warehouseLicence', 'expired', { number: 'WL-00-0233', validUntil: hd(J2, 19), uploadedOn: hd(M.dhulhijjah, 2, 1446), checkedBy: 'AD-01', checkedAt: ht(M.dhulhijjah, 3, '10:10') }),
    ],
  },
  // Drawn on Commissions only (this week's settlement line: 23 orders, «جاهزة»).
  {
    id: 'SP-0262', name: tx('الصحة الأولى', 'Al Seha Al Oula'), shortName: tx('الصحة الأولى', 'Al Seha Al Oula'),
    stage: 'approved', status: 'approved', approvedOn: hd(M.rabi2, 18, 1447), city: 'riyadh', salesThisMonth: sr(61450), ordersThisMonth: 23, rate: RATE,
    cr: '1010000262', vat: '300000000026203',
    scores: { delivery: 4.6, quality: 4.6, accuracy: 4.6, price: 4.6, response: 4.6 }, // 4.6
    documents: verifiedDocs('0262', hd(M.rabi2, 14, 1447)),
  },
]

/* ------------------------------------------------------------------ orders */

/** An order from its drawn facility total (with VAT): itemsValue = the pre-VAT value inside it. */
function so(id, facilityId, supplierId, items, when, status, grossSar, more = {}) {
  const itemsValue = netFromGross(sr(grossSar))
  const v = vat(itemsValue)
  return { id, facilityId, supplierId, items, at: ht(...when), status, itemsValue, vat: v, total: itemsValue + v, rate: RATE, ...more }
}

const L = (name, batch, expires, qty, unit, unitPriceSar) => ({ name, batch, expires, qty, unit, unitPrice: sr(unitPriceSar), amount: Math.round(qty * sr(unitPriceSar)) })

export const supplyOrders = [
  so('SO-20488', 'FC-0112', 'SP-0274', 24, [R, 7, '11:20'], 'shipped', 18450, {
    branch: 'olaya',
    summary: tx('قفازات ومحاقن وشاش', 'Gloves, syringes, gauze'),
    orderedBy: tx('نورة الشهري', 'Noura Al-Shehri'),
    suggestedByNoof: true, approvedBy: tx('نورة', 'Noura'),
    carrier: 'OTO', eta: hd(R, 9),
    // 4 drawn lines (13,140.00) + the 20 other items (2,903.48) = 16,043.48 pre-VAT.
    lines: [
      L(tx('قفازات نيتريل M', 'Nitrile gloves M'), 'GL-2611', { hijriYear: 1449 }, 40, tx('علبة', 'boxes'), 42),
      L(tx('محقنة 5 مل', '5 ml syringe'), 'SY-0482', { hijriYear: 1450 }, 120, tx('علبة', 'boxes'), 28),
      L(tx('شاش معقّم 10×10', 'Sterile gauze 10×10'), 'GZ-1907', { hijriYear: 1449 }, 200, tx('علبة', 'boxes'), 24),
      L(tx('جهاز ضغط رقمي', 'Digital BP monitor'), 'BP-0315', { warrantyYears: 2 }, 20, tx('جهاز', 'units'), 165),
    ],
    otherItems: { count: 20, amount: sr(2903.48) },
    timeline: [
      { key: 'ordered', at: ht(R, 7, '11:20'), by: tx('نورة الشهري', 'Noura Al-Shehri') },
      { key: 'facilityApproved', at: ht(R, 7, '11:32') },
      { key: 'supplierAccepted', at: ht(R, 7, '13:05') },
      { key: 'preparing', at: ht(R, 8, '09:00') },
      { key: 'shipped', at: null, current: true },
      { key: 'delivered', at: null },
      { key: 'closed', at: null },
    ],
  }),
  so('SO-20481', 'FC-0087', 'SP-0251', 41, [R, 5, '09:40'], 'delivered', 42300),
  so('SO-20476', 'FC-0131', 'SP-0274', 6, [R, 8, '08:15'], 'waitingSupplier', 6980),
  so('SO-20470', 'FC-0094', 'SP-0251', 9, [R, 3, '13:05'], 'disputed', 12760, { disputeId: 'DR-0142' }),
  so('SO-20462', 'FC-0158', 'SP-0274', 4, [J2, 29, '10:30'], 'closed', 3240),
  // Facility profile FC-0112 (B 1028:4828): its two other latest orders.
  so('SO-20455', 'FC-0112', 'SP-0251', 3, [R, 4, '10:10'], 'delivered', 9860, { branch: 'narjis', summary: tx('أجهزة قياس سكر', 'Glucose meters') }),
  so('SO-20431', 'FC-0112', 'SP-0274', 2, [R, 1, '12:30'], 'hasReturn', 3200, { branch: 'malqa', summary: tx('كمامات طبية', 'Medical masks'), returnId: 'RT-0388' }),
  // Extra, fictional: waiting for the supplier (oldest 7 Rajab = «أقدمها من أمس»). None on FC-0112 (lead decision 7).
  so('SO-20477', 'FC-0131', 'SP-0262', 12, [R, 7, '12:05'], 'waitingSupplier', 4320),
  so('SO-20478', 'FC-0087', 'SP-0274', 18, [R, 7, '12:40'], 'waitingSupplier', 9860),
  so('SO-20479', 'FC-0094', 'SP-0262', 7, [R, 7, '13:15'], 'waitingSupplier', 2750),
  so('SO-20480', 'FC-0131', 'SP-0251', 3, [R, 7, '14:00'], 'waitingSupplier', 1180),
  so('SO-20482', 'FC-0087', 'SP-0251', 26, [R, 7, '15:20'], 'waitingSupplier', 12640),
  so('SO-20483', 'FC-0087', 'SP-0262', 9, [R, 7, '16:45'], 'waitingSupplier', 3910),
  so('SO-20484', 'FC-0094', 'SP-0274', 15, [R, 7, '18:10'], 'waitingSupplier', 7230),
  so('SO-20485', 'FC-0094', 'SP-0274', 5, [R, 7, '19:35'], 'waitingSupplier', 2140),
  so('SO-20486', 'FC-0131', 'SP-0262', 8, [R, 7, '21:00'], 'waitingSupplier', 3450),
  so('SO-20487', 'FC-0087', 'SP-0251', 22, [R, 7, '22:25'], 'waitingSupplier', 15780),
  so('SO-20489', 'FC-0131', 'SP-0262', 11, [R, 8, '07:50'], 'waitingSupplier', 4960),
  so('SO-20490', 'FC-0094', 'SP-0251', 4, [R, 8, '09:10'], 'waitingSupplier', 1870),
  so('SO-20491', 'FC-0087', 'SP-0274', 30, [R, 8, '10:25'], 'waitingSupplier', 21340),
  so('SO-20492', 'FC-0131', 'SP-0274', 2, [R, 8, '11:40'], 'waitingSupplier', 690),
  so('SO-20493', 'FC-0087', 'SP-0251', 17, [R, 8, '13:05'], 'waitingSupplier', 8420),
  so('SO-20494', 'FC-0087', 'SP-0262', 6, [R, 8, '14:30'], 'waitingSupplier', 2580),
]

/* ------------------------------------------------------------------ disputes and returns */

/** The Supply week the open dispute's money is held on (see supplySettlements). */
export const OPEN_SUPPLY_WEEK = 'SST-1448-28'

export const disputes = [
  {
    id: 'DR-0142', kind: 'dispute', issue: tx('قفازات تالفة', 'damaged gloves'), facilityId: 'FC-0094', facilityName: tx('مستشفى رواء', 'Rawa Hospital'),
    supplierId: 'SP-0251', orderId: 'SO-20470', status: 'open', resolution: null, amount: sr(2400),
    openedOn: hd(R, 5), openedAt: ht(R, 5, '09:10'), openedBy: tx('عبدالله القحطاني · المستودع', 'Abdullah Al-Qahtani · store'),
    // 5 days from opening; when it lapses, the held amount goes back to the facility (supply.js disputeLapsed).
    deadline: hd(R, 10),
    held: sr(2400), heldOnSettlement: OPEN_SUPPLY_WEEK, heldReleasedAt: null,
    boxes: { damaged: 10, total: 30 },
    claims: [
      { party: 'facility', icon: 'hospital', who: tx('مستشفى رواء · المنشأة', 'Rawa Hospital · facility'), text: tx('وصلت 10 علب قفازات من 30 ممزّقة والتغليف مبلول. أرفقنا 6 صور وتقرير الاستلام.', '10 of 30 glove boxes arrived torn and the packing was wet. We attached 6 photos and the receiving report.') },
      { party: 'supplier', icon: 'box', who: tx('النخبة للتجهيزات · المزوّد', 'Al Nukhba Equipment · supplier'), text: tx('الطلب طلع من المستودع سليم، والضرر صار أثناء الشحن. نقدر نبدّل العلب العشر.', 'The order left the warehouse intact; the damage happened in transit. We can replace the 10 boxes.') },
      { party: 'carrier', icon: 'truck-fast', who: tx('OTO · شركة الشحن', 'OTO · carrier'), text: tx('التسليم كان 3 رجب 1:05 م، والسائق سجّل إن الكرتون مبلول.', 'Delivered 3 Rajab 1:05 pm; the driver noted the carton was wet.') },
    ],
    // «المرفقات · 7» = 6 photos + 1 report. File names are fictional.
    attachments: [
      { key: 'photos', files: [1, 2, 3, 4, 5, 6].map((n) => `DR-0142-receiving-photo-${n}.jpg`), takenOn: hd(R, 3), by: tx('الفرع', 'the branch') },
      { key: 'report', files: ['DR-0142-receiving-report.pdf'], sizeKb: 240 },
    ],
    // Decision options (B 1030:5279): replace within 2 days (released on receipt) · refund from the next settlement · reject.
    options: [
      { key: 'replace', days: 2 },
      { key: 'refund', amount: sr(2400) },
      { key: 'reject' },
    ],
    decision: null, // → { key, at, by, releaseOn? } on «احسمه»
  },
  {
    id: 'RT-0388', kind: 'return', issue: tx('كمية زيادة', 'extra quantity'), facilityId: 'FC-0112', facilityName: tx('صيدليات الريحان', 'Al Rayhan Pharmacies'),
    supplierId: 'SP-0274', orderId: 'SO-20431', status: 'collecting', resolution: null, amount: sr(640), openedOn: hd(R, 6),
  },
  { id: 'RT-0381', kind: 'return', issue: tx('مقاس غلط', 'wrong size'), facilityId: 'FC-0131', facilityName: tx('عيادات الأندلس', 'Al-Andalus Clinics'), supplierId: 'SP-0274', orderId: null, status: 'closed', resolution: 'refund', amount: sr(380), openedOn: hd(R, 1), closedOn: hd(R, 4) },
  { id: 'DR-0137', kind: 'dispute', issue: tx('تأخير 4 أيام', '4 days late'), facilityId: 'FC-0087', facilityName: tx('مستشفى طيبة', 'Taiba Hospital'), supplierId: 'SP-0251', orderId: null, status: 'closed', resolution: 'discount', amount: sr(1200), openedOn: hd(J2, 22), closedOn: hd(J2, 26) },
]

/* ------------------------------------------------------------------ supplier settlements (separate from Finance ST-) */

// One open week (4–10 Rajab, transfer Sun 11 Rajab with Finance's ST-1448-28: linked by date only). Lines store the
// pre-VAT sales and the order count; commission (rate × sales), held (open disputes on this week) and net are computed
// (lib/domain/supply.js supplyWeekLines). `others` = the 28 undrawn suppliers as one total (31 suppliers in all,
// 412 orders, 486,300 sales). Transfer = 486,300 − 19,452 − 2,400 held = 464,448 (Figma's 466,848 has no hold).
export const supplySettlements = [
  {
    id: OPEN_SUPPLY_WEEK, status: 'open', weekStart: hd(R, 4), weekEnd: hd(R, 10), transferOn: hd(R, 11), financeSettlementId: 'ST-1448-28',
    lines: [
      { supplierId: 'SP-0274', orders: 52, sales: sr(142600), rate: RATE },
      { supplierId: 'SP-0251', orders: 31, sales: sr(98320), rate: RATE },
      { supplierId: 'SP-0262', orders: 23, sales: sr(61450), rate: RATE },
    ],
    others: { suppliers: 28, orders: 306, sales: sr(183930), rate: RATE },
  },
]

/* ------------------------------------------------------------------ catalogue */

const ct = (id, name, supplierIds, status, price, more = {}) => ({ id, name, supplierIds, status, price: sr(price), category: 'consumables', ...more })
const NITRILE = '6281100294417'

export const catalogue = [
  // The duplicate group (pre-merge). A merge keeps CT-1180 (status unified, offers × 3) and marks the others mergedInto.
  ct('CT-1180', tx('قفازات نيتريل M', 'Nitrile gloves M'), ['SP-0274'], 'duplicate', 42, { barcode: NITRILE, duplicateGroup: 'nitrile-m', note: tx('الأساسي', 'main'), primary: true, mergedInto: null, offers: [{ supplierId: 'SP-0274', price: sr(42) }] }),
  ct('CT-2207', tx('قفاز نيتريل وسط', 'Nitrile glove medium'), ['SP-0251'], 'duplicate', 39, { barcode: NITRILE, duplicateGroup: 'nitrile-m', note: tx('نفس الباركود', 'same barcode'), mergedInto: null, offers: [{ supplierId: 'SP-0251', price: sr(39) }] }),
  ct('CT-2251', tx('قفازات فحص M', 'Exam gloves M'), ['SP-0318'], 'duplicate', 44, { barcode: NITRILE, duplicateGroup: 'nitrile-m', note: tx('نفس الباركود', 'same barcode'), mergedInto: null, offers: [{ supplierId: 'SP-0318', price: sr(44) }] }),
  ct('CT-0914', tx('محقنة 5 مل', '5 ml syringe'), ['SP-0274', 'SP-0251', 'SP-0262'], 'unified', 28, { supplierCount: 6, priceFrom: true }),
  ct('CT-0420', tx('جهاز ضغط رقمي', 'Digital BP monitor'), ['SP-0274', 'SP-0251'], 'unified', 165, { supplierCount: 4, priceFrom: true, category: 'devices' }),
  // Extra, fictional: added by suppliers this week, pending review
  ct('CT-3401', tx('كمامات طبية 3 طبقات · 50 حبة', 'Surgical masks 3-ply · 50 pcs'), ['SP-0274'], 'pendingReview', 18, { addedOn: hd(R, 4) }),
  ct('CT-3402', tx('شاش معقّم 10×10', 'Sterile gauze 10×10'), ['SP-0251'], 'pendingReview', 26, { addedOn: hd(R, 4), category: 'sterilisation' }),
  ct('CT-3403', tx('مطهر يدين 500 مل', 'Hand sanitiser 500 ml'), ['SP-0262'], 'pendingReview', 14, { addedOn: hd(R, 5), category: 'sterilisation' }),
  ct('CT-3404', tx('قسطرة وريدية 22G', 'IV cannula 22G'), ['SP-0274'], 'pendingReview', 3.5, { addedOn: hd(R, 5) }),
  ct('CT-3405', tx('شريط لاصق طبي', 'Medical adhesive tape'), ['SP-0251'], 'pendingReview', 9, { addedOn: hd(R, 5) }),
  ct('CT-3406', tx('ميزان حرارة رقمي', 'Digital thermometer'), ['SP-0262'], 'pendingReview', 32, { addedOn: hd(R, 6), category: 'devices' }),
  ct('CT-3407', tx('أكياس جمع عينات', 'Specimen bags'), ['SP-0274'], 'pendingReview', 21, { addedOn: hd(R, 6), category: 'lab' }),
  ct('CT-3408', tx('خافض لسان خشبي · 100 حبة', 'Wooden tongue depressors · 100 pcs'), ['SP-0251'], 'pendingReview', 12, { addedOn: hd(R, 6) }),
  ct('CT-3409', tx('مناديل كحول', 'Alcohol swabs'), ['SP-0262'], 'pendingReview', 8, { addedOn: hd(R, 7), category: 'sterilisation' }),
  ct('CT-3410', tx('رباط ضاغط 10 سم', 'Compression bandage 10 cm'), ['SP-0274'], 'pendingReview', 11, { addedOn: hd(R, 7) }),
  ct('CT-3411', tx('أنابيب سحب دم EDTA', 'EDTA blood tubes'), ['SP-0251'], 'pendingReview', 46, { addedOn: hd(R, 8), category: 'lab' }),
  ct('CT-3412', tx('غطاء سرير طبي يُستخدم مرة', 'Disposable bed sheet'), ['SP-0262'], 'pendingReview', 24, { addedOn: hd(R, 8) }),
]

/* ------------------------------------------------------------------ Noof for Supply (B 1027:3632, drawn values) */

export const supplyNoof = {
  refillSuggestions: true,
  expiryWarning: { on: true, days: 90 },
  priceCompare: { on: true, offers: 3 },
  autoSend: false,
  autoSendLocked: true, // «مقفلة لكل المنشآت»: no role can switch it on
  suggestionLimit: sr(5000),
  frequency: 'daily',
  checkAt: '06:00',
  language: 'user', // «حسب لغة المستخدم»
  updatedAt: null,
  updatedBy: null,
}
