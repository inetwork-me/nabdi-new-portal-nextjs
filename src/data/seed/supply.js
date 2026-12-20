// Nabdi Supply (WAVE1_MAP §6 Supply; B 1025:55 … 1027:3632). Money in halalas. CR / VAT are placeholders.
// Moment (brief §6a): SP-0318 2 of 3 documents · SO-20488 shipped · DR-0142 open (5-day deadline, 2 days left).
// Supply badge = suppliers at stage new (2) + open disputes (1) = 3.
// Extra fictional rows: 16 more orders waiting for the supplier («بانتظار قبول المزوّد 17», oldest yesterday) and
// 12 catalogue items pending review («منتجات بانتظار المراجعة 12»).
import { tx, hd, ht, sr, M } from './h'

const R = M.rajab
const J2 = M.jumada2

export const facilities = [
  { id: 'FC-0112', name: tx('صيدليات الريحان الطبية', 'Al Rayhan Medical Pharmacies'), providerId: 'PR-0040', branches: 14, city: 'riyadh', type: 'pharmacy', ordersThisMonth: 186, status: 'active', spendThisMonth: sr(214600) },
  { id: 'FC-0087', name: tx('مستشفى طيبة التخصصي', 'Taiba Specialist Hospital'), providerId: 'PR-0009', branches: 3, city: null, cityText: tx('الرياض ومكة', ''), type: 'hospital', ordersThisMonth: 64, status: 'active', spendThisMonth: sr(188940) },
  { id: 'FC-0131', name: tx('مجمع عيادات الأندلس', 'Al-Andalus Clinics'), providerId: 'PR-0058', branches: 1, city: 'jeddah', type: 'medicalComplex', ordersThisMonth: 22, status: 'active', spendThisMonth: sr(31480) },
  { id: 'FC-0094', name: tx('مستشفى رواء التخصصي', 'Rawa Specialist Hospital'), providerId: 'PR-0017', branches: 2, city: null, cityText: tx('الدمام', ''), type: 'hospital', ordersThisMonth: 41, status: 'inDispute', spendThisMonth: sr(96210) },
  { id: 'FC-0158', name: tx('مختبرات دقة الطبية', 'Diqqa Medical Labs'), providerId: 'PR-0146', branches: 5, city: 'riyadh', type: 'lab', ordersThisMonth: 0, status: 'noOrders', spendThisMonth: 0 },
]

export const suppliers = [
  { id: 'SP-0318', name: tx('مؤسسة سنا للمستلزمات الطبية', 'Sana Medical Supplies'), stage: 'new', status: 'newRequest', requestedOn: hd(R, 6), docs: { done: 2, total: 3, missing: ['warehouseLicence'] }, city: 'riyadh', rating: null, salesThisMonth: null, cr: '1010000318', vat: '300000000031803' },
  { id: 'SP-0315', name: tx('شركة المدار الطبية', 'Al Madar Medical Co.'), stage: 'new', status: 'missingDocument', requestedOn: hd(R, 2), docs: { done: 2, total: 3, missing: ['vatCertificate'] }, city: 'jeddah', rating: null, salesThisMonth: null, cr: '1010000315', vat: '300000000031503' },
  { id: 'SP-0274', name: tx('الخليج للمستلزمات الطبية', 'Gulf Medical Supplies'), shortName: tx('الخليج للمستلزمات', 'Gulf Supplies'), stage: 'approved', status: 'approved', docs: { done: 3, total: 3, missing: [] }, city: 'riyadh', rating: 4.8, salesThisMonth: sr(142600), cr: '1010000274', vat: '300000000027403' },
  { id: 'SP-0251', name: tx('النخبة للتجهيزات الطبية', 'Al Nukhba Equipment'), shortName: tx('النخبة للتجهيزات', 'Al Nukhba Equipment'), stage: 'approved', status: 'approved', docs: { done: 3, total: 3, missing: [] }, city: 'dammam', rating: 4.5, salesThisMonth: sr(98320), cr: '1010000251', vat: '300000000025103' },
  { id: 'SP-0233', name: tx('وقاية للمستهلكات الطبية', 'Wiqaya Consumables'), stage: 'suspended', status: 'suspended', suspendedOn: hd(J2, 20), docs: { done: 2, total: 3, missing: ['warehouseLicence'] }, city: 'makkah', rating: 3.9, salesThisMonth: 0, cr: '1010000233', vat: '300000000023303' },
  // Drawn on Commissions only: this week's supplier settlement (23 orders · sales · commission · net, «جاهزة»).
  { id: 'SP-0262', name: tx('الصحة الأولى', 'Al Seha Al Oula'), stage: 'approved', status: 'approved', docs: { done: 3, total: 3, missing: [] }, city: 'riyadh', rating: 4.6, salesThisMonth: sr(61450), cr: '1010000262', vat: '300000000026203', weekSettlement: { orders: 23, sales: sr(61450), commission: sr(2458), net: sr(58992), status: 'ready' } },
]

const so = (id, facilityId, supplierId, items, when, status, total, more = {}) => ({ id, facilityId, supplierId, items, at: ht(...when), status, total: sr(total), ...more })

export const supplyOrders = [
  so('SO-20488', 'FC-0112', 'SP-0274', 24, [R, 7, '11:20'], 'shipped', 18450),
  so('SO-20481', 'FC-0087', 'SP-0251', 41, [R, 5, '09:40'], 'delivered', 42300),
  so('SO-20476', 'FC-0131', 'SP-0274', 6, [R, 8, '08:15'], 'waitingSupplier', 6980),
  so('SO-20470', 'FC-0094', 'SP-0251', 9, [R, 3, '13:05'], 'disputed', 12760, { disputeId: 'DR-0142' }),
  so('SO-20462', 'FC-0158', 'SP-0274', 4, [J2, 29, '10:30'], 'closed', 3240),
  // Extra, fictional: waiting for the supplier (oldest 7 Rajab = «أقدمها من أمس»)
  so('SO-20477', 'FC-0112', 'SP-0262', 12, [R, 7, '12:05'], 'waitingSupplier', 4320),
  so('SO-20478', 'FC-0087', 'SP-0274', 18, [R, 7, '12:40'], 'waitingSupplier', 9860),
  so('SO-20479', 'FC-0094', 'SP-0262', 7, [R, 7, '13:15'], 'waitingSupplier', 2750),
  so('SO-20480', 'FC-0131', 'SP-0251', 3, [R, 7, '14:00'], 'waitingSupplier', 1180),
  so('SO-20482', 'FC-0112', 'SP-0251', 26, [R, 7, '15:20'], 'waitingSupplier', 12640),
  so('SO-20483', 'FC-0087', 'SP-0262', 9, [R, 7, '16:45'], 'waitingSupplier', 3910),
  so('SO-20484', 'FC-0112', 'SP-0274', 15, [R, 7, '18:10'], 'waitingSupplier', 7230),
  so('SO-20485', 'FC-0094', 'SP-0274', 5, [R, 7, '19:35'], 'waitingSupplier', 2140),
  so('SO-20486', 'FC-0131', 'SP-0262', 8, [R, 7, '21:00'], 'waitingSupplier', 3460),
  so('SO-20487', 'FC-0087', 'SP-0251', 22, [R, 7, '22:25'], 'waitingSupplier', 15780),
  so('SO-20489', 'FC-0112', 'SP-0262', 11, [R, 8, '07:50'], 'waitingSupplier', 4960),
  so('SO-20490', 'FC-0094', 'SP-0251', 4, [R, 8, '09:10'], 'waitingSupplier', 1870),
  so('SO-20491', 'FC-0087', 'SP-0274', 30, [R, 8, '10:25'], 'waitingSupplier', 21340),
  so('SO-20492', 'FC-0131', 'SP-0274', 2, [R, 8, '11:40'], 'waitingSupplier', 690),
  so('SO-20493', 'FC-0112', 'SP-0251', 17, [R, 8, '13:05'], 'waitingSupplier', 8420),
  so('SO-20494', 'FC-0087', 'SP-0262', 6, [R, 8, '14:30'], 'waitingSupplier', 2580),
]

export const disputes = [
  { id: 'DR-0142', kind: 'dispute', issue: tx('قفازات تالفة', 'Damaged gloves'), facilityId: 'FC-0094', facilityName: tx('مستشفى رواء', 'Rawa Hospital'), supplierId: 'SP-0251', orderId: 'SO-20470', status: 'open', resolution: null, amount: sr(2400), openedOn: hd(R, 5), deadline: hd(R, 10) },
  { id: 'RT-0388', kind: 'return', issue: tx('كمية زيادة', 'Extra quantity'), facilityId: 'FC-0112', supplierId: 'SP-0274', orderId: null, status: 'collecting', resolution: null, amount: sr(640), openedOn: hd(R, 6) },
  { id: 'RT-0381', kind: 'return', issue: tx('مقاس غلط', 'Wrong size'), facilityId: 'FC-0131', facilityName: tx('عيادات الأندلس', 'Al-Andalus Clinics'), supplierId: 'SP-0274', orderId: null, status: 'closed', resolution: 'refund', amount: sr(380), openedOn: hd(R, 1), closedOn: hd(R, 4) },
  { id: 'DR-0137', kind: 'dispute', issue: tx('تأخير 4 أيام', '4-day delay'), facilityId: 'FC-0087', facilityName: tx('مستشفى طيبة', 'Taiba Hospital'), supplierId: 'SP-0251', orderId: null, status: 'closed', resolution: 'discount', amount: sr(1200), openedOn: hd(J2, 22), closedOn: hd(J2, 26) },
]

const ct = (id, name, supplierIds, status, price, more = {}) => ({ id, name, supplierIds, status, price: sr(price), ...more })

export const catalogue = [
  ct('CT-1180', tx('قفازات نيتريل M', 'Nitrile gloves M'), ['SP-0274'], 'duplicate', 42, { barcode: '6280000011801', duplicateGroup: 'nitrile-m', note: tx('الأساسي', 'Primary'), primary: true }),
  ct('CT-2207', tx('قفاز نيتريل وسط', 'Nitrile glove medium'), ['SP-0251'], 'duplicate', 39, { barcode: '6280000011801', duplicateGroup: 'nitrile-m', note: tx('نفس الباركود', 'Same barcode') }),
  ct('CT-2251', tx('قفازات فحص M', 'Exam gloves M'), ['SP-0318'], 'duplicate', 44, { barcode: '6280000011801', duplicateGroup: 'nitrile-m' }),
  ct('CT-0914', tx('محقنة 5 مل', 'Syringe 5 ml'), ['SP-0274', 'SP-0251', 'SP-0262'], 'unified', 28, { supplierCount: 6, priceFrom: true }),
  ct('CT-0420', tx('جهاز ضغط رقمي', 'Digital blood pressure monitor'), ['SP-0274', 'SP-0251'], 'unified', 165, { supplierCount: 4, priceFrom: true }),
  // Extra, fictional: added by suppliers this week, pending review
  ct('CT-3401', tx('كمامات طبية 3 طبقات · 50 حبة', 'Surgical masks 3-ply · 50 pcs'), ['SP-0274'], 'pendingReview', 18, { addedOn: hd(R, 4) }),
  ct('CT-3402', tx('شاش معقّم 10×10', 'Sterile gauze 10×10'), ['SP-0251'], 'pendingReview', 26, { addedOn: hd(R, 4) }),
  ct('CT-3403', tx('مطهر يدين 500 مل', 'Hand sanitiser 500 ml'), ['SP-0262'], 'pendingReview', 14, { addedOn: hd(R, 5) }),
  ct('CT-3404', tx('قسطرة وريدية 22G', 'IV cannula 22G'), ['SP-0274'], 'pendingReview', 3.5, { addedOn: hd(R, 5) }),
  ct('CT-3405', tx('شريط لاصق طبي', 'Medical adhesive tape'), ['SP-0251'], 'pendingReview', 9, { addedOn: hd(R, 5) }),
  ct('CT-3406', tx('ميزان حرارة رقمي', 'Digital thermometer'), ['SP-0262'], 'pendingReview', 32, { addedOn: hd(R, 6) }),
  ct('CT-3407', tx('أكياس جمع عينات', 'Specimen bags'), ['SP-0274'], 'pendingReview', 21, { addedOn: hd(R, 6) }),
  ct('CT-3408', tx('خافض لسان خشبي · 100 حبة', 'Wooden tongue depressors · 100 pcs'), ['SP-0251'], 'pendingReview', 12, { addedOn: hd(R, 6) }),
  ct('CT-3409', tx('مناديل كحول', 'Alcohol swabs'), ['SP-0262'], 'pendingReview', 8, { addedOn: hd(R, 7) }),
  ct('CT-3410', tx('رباط ضاغط 10 سم', 'Compression bandage 10 cm'), ['SP-0274'], 'pendingReview', 11, { addedOn: hd(R, 7) }),
  ct('CT-3411', tx('أنابيب سحب دم EDTA', 'EDTA blood tubes'), ['SP-0251'], 'pendingReview', 46, { addedOn: hd(R, 8) }),
  ct('CT-3412', tx('غطاء سرير طبي يُستخدم مرة', 'Disposable bed sheet'), ['SP-0262'], 'pendingReview', 24, { addedOn: hd(R, 8) }),
]
