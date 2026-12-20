// Charity join requests (Wave 3, A 2:4 CHR-0031 34:9391 / EN 42:23631; WAVE3_MAP §4) — keyed by charity id, merged
// into data.charities by seed/index.js. Each entry adds ONE key, `request` (the profile slice is `profile`, so the two
// never clash), plus `rejection` on a rejected request.
// request = { shortName, type, district, facts [{ key, value }], vatNo, applicant, bank, documents, events }
//   documents: [{ key licence | vat | authorisation | id, state verified | expired, meta {ar,en}, fields [{ key, value,
//   ltr }], uploadedOn }] — fields feed the read-only document view («شوف»). events: the Activity card, oldest first.
// CHR-0031 is word for word from Figma. CHR-0028 (rejected 28 Jumada II, AU-20855) and CHR-0010 (approved, then
// suspended) are fictional fills in the same shape. Every number (licence, VAT, IBAN, mobile, ID) is a placeholder.
import { tx, hd, ht, at, M } from './h'

const L = (s) => `‪${s}‬` // an LTR id inside an Arabic line (as Figma writes them)
const doc = (key, state, meta, fields, uploadedOn) => ({ key, state, meta, fields, uploadedOn })
const check = (ar, en) => ({ key: 'check', value: tx(ar, en) })
const h47 = (month, day, hhmm) => at(hd(month, day, 1447), hhmm)

const SARA = tx('سارة العنزي', 'Sara Al-Anazi') // AD-07
const FAHAD = tx('فهد الشمري', 'Fahad Al-Shammari') // AD-02

export const CHARITY_REQUESTS = {
  // ---- CHR-0031 · 4 of 4 verified, ready to approve (A 34:9391 / 768 34:10098 · EN 42:23631 / 42:24481)
  'CHR-0031': {
    request: {
      shortName: tx('جمعية بلسم', 'Balsam'),
      type: tx('جمعية أهلية صحية', 'Health non-profit'),
      district: tx('جدة، حي الروضة', 'Al Rawdah, Jeddah'),
      facts: [
        { key: 'field', value: tx('علاج المرضى المحتاجين', 'Treatment for patients in need') },
        { key: 'serviceArea', value: tx('جدة ومكة والطائف', 'Jeddah, Makkah and Taif') },
        { key: 'expectedCases', value: tx('من 10 لين 15 حالة بالشهر', '10 to 15 cases a month') },
      ],
      vatNo: '311208764500003',
      applicant: {
        name: tx('ريم الغامدي', 'Reem Al-Ghamdi'),
        role: tx('مديرة البرامج', 'Programmes manager'),
        mobile: '0554 210 377',
        email: 'reem@balsam.org.sa',
        idExpiry: tx('14 شوال 1452', '14 Shawwal 1452'),
      },
      bank: {
        name: tx('البنك الأهلي', 'Al Ahli Bank'),
        iban: 'SA03 1000 0000 0000 0000 3127',
        holder: tx('جمعية بلسم الصحية', 'Balsam Health Charity'),
      },
      documents: [
        doc('licence', 'verified', tx(`رقم ${L('1447-NCNP-2218')} · ساري لين 2 محرم 1451`, 'No. 1447-NCNP-2218 · valid until 2 Muharram 1451'), [
          { key: 'licenceNo', value: '1447-NCNP-2218', ltr: true },
          { key: 'nameOnLicence', value: tx('جمعية بلسم الصحية الخيرية', 'Balsam Health Charity') },
          { key: 'validUntil', value: tx('2 محرم 1451', '2 Muharram 1451') },
          check('الترخيص ساري في منصة المركز الوطني', 'Licence is valid on the NCNP platform'),
        ], hd(M.rajab, 7)),
        doc('vat', 'verified', tx(`الرقم الضريبي ${L('311208764500003')}`, 'VAT no. 311208764500003'), [
          { key: 'vatNo', value: '311208764500003', ltr: true },
          { key: 'vatName', value: tx('جمعية بلسم الصحية الخيرية', 'Balsam Health Charity') },
          check('الرقم مسجّل في الزكاة والضريبة', 'Registered with ZATCA'),
        ], hd(M.rajab, 7)),
        doc('authorisation', 'verified', tx('من مجلس الإدارة · مختوم', 'From the board · stamped'), [
          { key: 'issuer', value: tx('مجلس الإدارة', 'The board') },
          { key: 'person', value: tx('ريم الغامدي', 'Reem Al-Ghamdi') },
          check('مختوم وموقّع من رئيس المجلس', 'Stamped and signed by the board chair'),
        ], hd(M.rajab, 7)),
        doc('id', 'verified', tx('ريم الغامدي · تنتهي 14 شوال 1452', 'Reem Al-Ghamdi · expires 14 Shawwal 1452'), [
          { key: 'person', value: tx('ريم الغامدي', 'Reem Al-Ghamdi') },
          { key: 'idExpiry', value: tx('14 شوال 1452', '14 Shawwal 1452') },
          check('الهوية سارية', 'ID is valid'),
        ], hd(M.rajab, 7)),
      ],
      events: [
        { type: 'received', at: ht(M.rajab, 7, '11:40') },
        { type: 'licenceChecked', at: ht(M.rajab, 7, '11:42') },
        { type: 'docsReviewed', at: ht(M.rajab, 8, '10:05'), by: SARA },
      ],
    },
  },

  // ---- CHR-0028 · rejected 28 Jumada II 1448, NCNP licence expired (fictional fill; audit AU-20855)
  'CHR-0028': {
    request: {
      shortName: tx('جمعية أمل الحياة', 'Amal Al-Hayat'),
      type: tx('جمعية أهلية صحية', 'Health non-profit'),
      district: tx('الطائف، حي الشهداء', 'Al Shuhada, Taif'),
      facts: [
        { key: 'field', value: tx('دعم مرضى السكري', 'Support for diabetes patients') },
        { key: 'serviceArea', value: tx('الطائف', 'Taif') },
        { key: 'expectedCases', value: tx('من 5 لين 8 حالات بالشهر', '5 to 8 cases a month') },
      ],
      vatNo: '310955418200003',
      applicant: {
        name: tx('ماجد الثبيتي', 'Majed Al-Thubaiti'),
        role: tx('رئيس مجلس الإدارة', 'Board chair'),
        mobile: '0507 331 864',
        email: 'majed@amal-alhayat.org.sa',
        idExpiry: tx('3 رجب 1451', '3 Rajab 1451'),
      },
      bank: {
        name: tx('مصرف الراجحي', 'Al Rajhi Bank'),
        iban: 'SA44 8000 0000 0000 0000 0928',
        holder: tx('جمعية أمل الحياة', 'Amal Al-Hayat Charity'),
      },
      documents: [
        doc('licence', 'expired', tx(`رقم ${L('NCNP-0000028')} · انتهى 12 جمادى الأولى 1448`, 'No. NCNP-0000028 · expired 12 Jumada I 1448'), [
          { key: 'licenceNo', value: 'NCNP-0000028', ltr: true },
          { key: 'nameOnLicence', value: tx('جمعية أمل الحياة', 'Amal Al-Hayat Charity') },
          { key: 'validUntil', value: tx('12 جمادى الأولى 1448', '12 Jumada I 1448') },
          check('الترخيص منتهي في منصة المركز الوطني', 'Licence has expired on the NCNP platform'),
        ], hd(M.jumada2, 25)),
        doc('vat', 'verified', tx(`الرقم الضريبي ${L('310955418200003')}`, 'VAT no. 310955418200003'), [
          { key: 'vatNo', value: '310955418200003', ltr: true },
          { key: 'vatName', value: tx('جمعية أمل الحياة', 'Amal Al-Hayat Charity') },
          check('الرقم مسجّل في الزكاة والضريبة', 'Registered with ZATCA'),
        ], hd(M.jumada2, 25)),
        doc('authorisation', 'verified', tx('من مجلس الإدارة · مختوم', 'From the board · stamped'), [
          { key: 'issuer', value: tx('مجلس الإدارة', 'The board') },
          { key: 'person', value: tx('ماجد الثبيتي', 'Majed Al-Thubaiti') },
          check('مختوم وموقّع من رئيس المجلس', 'Stamped and signed by the board chair'),
        ], hd(M.jumada2, 25)),
        doc('id', 'verified', tx('ماجد الثبيتي · تنتهي 3 رجب 1451', 'Majed Al-Thubaiti · expires 3 Rajab 1451'), [
          { key: 'person', value: tx('ماجد الثبيتي', 'Majed Al-Thubaiti') },
          { key: 'idExpiry', value: tx('3 رجب 1451', '3 Rajab 1451') },
          check('الهوية سارية', 'ID is valid'),
        ], hd(M.jumada2, 25)),
      ],
      events: [
        { type: 'received', at: ht(M.jumada2, 25, '09:20') },
        { type: 'licenceExpired', at: ht(M.jumada2, 25, '09:22') },
        { type: 'rejected', at: ht(M.jumada2, 28, '13:40'), by: FAHAD },
      ],
    },
    rejection: {
      reason: 'licenceExpired',
      note: tx('جدّدوا الترخيص من منصة المركز الوطني وقدّموا الطلب من جديد.', 'Renew the licence on the NCNP platform and apply again.'),
      at: ht(M.jumada2, 28, '13:40'),
      by: FAHAD,
      step: 1,
      auditId: 'AU-20855',
    },
  },

  // ---- CHR-0010 · approved 20 Rabi I 1447, suspended 3 Jumada I 1448 (fictional fill)
  'CHR-0010': {
    request: {
      shortName: tx('جمعية نماء', 'Namaa'),
      type: tx('جمعية أهلية صحية', 'Health non-profit'),
      district: tx('حائل، حي النقرة', 'Al Nuqrah, Hail'),
      facts: [
        { key: 'field', value: tx('رعاية مرضى القلب', 'Care for heart patients') },
        { key: 'serviceArea', value: tx('حائل والقصيم', 'Hail and Qassim') },
        { key: 'expectedCases', value: tx('من 3 لين 6 حالات بالشهر', '3 to 6 cases a month') },
      ],
      vatNo: '310622970400003',
      applicant: {
        name: tx('سلمان الشمري', 'Salman Al-Shammari'),
        role: tx('المدير التنفيذي', 'Chief executive'),
        mobile: '0538 604 215',
        email: 'salman@namaa-health.org.sa',
        idExpiry: tx('19 صفر 1450', '19 Safar 1450'),
      },
      bank: {
        name: tx('بنك الرياض', 'Riyad Bank'),
        iban: 'SA62 2000 0000 0000 0000 1046',
        holder: tx('جمعية نماء الصحية', 'Namaa Health Charity'),
      },
      documents: [
        doc('licence', 'verified', tx(`رقم ${L('NCNP-0000010')} · ساري لين 20 ربيع الأول 1449`, 'No. NCNP-0000010 · valid until 20 Rabi I 1449'), [
          { key: 'licenceNo', value: 'NCNP-0000010', ltr: true },
          { key: 'nameOnLicence', value: tx('جمعية نماء الصحية', 'Namaa Health Charity') },
          { key: 'validUntil', value: tx('20 ربيع الأول 1449', '20 Rabi I 1449') },
          check('الترخيص ساري في منصة المركز الوطني', 'Licence is valid on the NCNP platform'),
        ], hd(M.rabi1, 14, 1447)),
        doc('vat', 'verified', tx(`الرقم الضريبي ${L('310622970400003')}`, 'VAT no. 310622970400003'), [
          { key: 'vatNo', value: '310622970400003', ltr: true },
          { key: 'vatName', value: tx('جمعية نماء الصحية', 'Namaa Health Charity') },
          check('الرقم مسجّل في الزكاة والضريبة', 'Registered with ZATCA'),
        ], hd(M.rabi1, 14, 1447)),
        doc('authorisation', 'verified', tx('من مجلس الإدارة · مختوم', 'From the board · stamped'), [
          { key: 'issuer', value: tx('مجلس الإدارة', 'The board') },
          { key: 'person', value: tx('سلمان الشمري', 'Salman Al-Shammari') },
          check('مختوم وموقّع من رئيس المجلس', 'Stamped and signed by the board chair'),
        ], hd(M.rabi1, 14, 1447)),
        doc('id', 'verified', tx('سلمان الشمري · تنتهي 19 صفر 1450', 'Salman Al-Shammari · expires 19 Safar 1450'), [
          { key: 'person', value: tx('سلمان الشمري', 'Salman Al-Shammari') },
          { key: 'idExpiry', value: tx('19 صفر 1450', '19 Safar 1450') },
          check('الهوية سارية', 'ID is valid'),
        ], hd(M.rabi1, 14, 1447)),
      ],
      events: [
        { type: 'received', at: h47(M.rabi1, 14, '10:05') },
        { type: 'licenceChecked', at: h47(M.rabi1, 14, '10:07') },
        { type: 'docsReviewed', at: h47(M.rabi1, 18, '12:30'), by: SARA },
        { type: 'approved', at: h47(M.rabi1, 20, '09:15'), by: FAHAD },
      ],
    },
  },
}
