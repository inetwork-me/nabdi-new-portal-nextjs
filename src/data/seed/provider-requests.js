// Provider requests (Wave 2, A 2:3 PR-0142 19:12730 / PR-0143 20:6972; WAVE2_MAP §4–§5): applicant, documents,
// template, contract, activity — keyed by provider id, merged into data.providers by seed/index.js.
// PR-0142 and PR-0143 are word for word from Figma. PR-0145, PR-0146 (New requests) and PR-0131, PR-0128 (Waiting for
// contract) are fictional fills in the same layout (WAVE2_MAP §3.6: rows open the request page with their own data).
// Every number (CR, licence, VAT, IBAN, mobile) is a placeholder.
// documents: [{ key, state verified | missing | returned | received, meta {ar,en}, fields [{ key, value, ltr }],
//   uploadedOn, requestedOn }] — fields feed the Document view (24:11925). events: the Activity card, oldest first.
// reminders: past reminders ([{ at, kind, channels }]). PR-0142's docs list is corrected to Figma (IBAN + signatory
// missing, 19:13269 / 19:13292).
import { tx, hd, ht, M } from './h'

const L = (s) => `‪${s}‬` // an LTR id inside an Arabic line (as Figma writes them)

const doc = (key, state, meta, fields = [], extra = {}) => ({ key, state, meta, fields, note: null, ...extra })
const missing = (key, requestedOn) => ({ key, state: 'missing', meta: null, fields: [], note: null, requestedOn })
const check = (ar, en) => ({ key: 'autoCheck', value: tx(ar, en) })
const notChecked = check('ما تحقّقنا منه للحين', 'Not checked yet')
const FAHAD = tx('فهد الشمري', 'Fahad Al-Shammari')

/** Six verified documents for the fictional contract-stage rows. */
function verifiedSet(uploadedOn, { cr, moh, vat, address, iban, signatory }) {
  const o = { uploadedOn }
  return [
    doc('cr', 'verified', tx(`رقم ${L(cr[0])} · ساري لين ${cr[2].ar}`, `No. ${cr[0]} · valid until ${cr[2].en}`), [
      { key: 'crNumber', value: cr[0], ltr: true },
      { key: 'nameOnCr', value: cr[1] },
      { key: 'validUntil', value: cr[2] },
      check('الرقم والاسم مطابقين', 'Number and name match'),
    ], o),
    doc('moh', 'verified', tx(`رقم ${L(moh[0])} · ساري لين ${moh[2].ar}`, `No. ${moh[0]} · valid until ${moh[2].en}`), [
      { key: 'licenceNo', value: moh[0], ltr: true },
      { key: 'facility', value: moh[1] },
      { key: 'validUntil', value: moh[2] },
      check('الترخيص ساري', 'Licence is valid'),
    ], o),
    doc('vat', 'verified', tx(`الرقم الضريبي ${L(vat)}`, `VAT no. ${vat}`), [
      { key: 'vatNo', value: vat, ltr: true },
      { key: 'vatName', value: cr[1] },
      check('الرقم مسجّل في الزكاة والضريبة', 'Registered with ZATCA'),
    ], o),
    doc('address', 'verified', tx(`${L(address[0])} · ${address[1].ar}`, `${address[0]} · ${address[1].en}`), [
      { key: 'shortAddress', value: address[0], ltr: true },
      { key: 'district', value: address[1] },
      check('العنوان مطابق للسجل', 'Address matches the CR'),
    ], o),
    doc('iban', 'verified', tx(`آيبان ينتهي بـ ${L(iban[0])} · ${iban[1].ar}`, `IBAN ending ${iban[0]} · ${iban[1].en}`), [
      { key: 'iban', value: `SA00 •••• •••• •••• •••• ${iban[0]}`, ltr: true },
      { key: 'bank', value: iban[1] },
      { key: 'holder', value: iban[2] },
      check('الآيبان باسم المنشأة', 'IBAN is in the organisation’s name'),
    ], o),
    doc('signatory', 'verified', tx(`${signatory[0].ar} · تنتهي ${signatory[1]}`, `${signatory[0].en} · expires ${signatory[1]}`), [
      { key: 'person', value: signatory[0] },
      { key: 'idExpiry', value: signatory[1], ltr: true },
      check('الهوية سارية', 'ID is valid'),
    ], o),
  ]
}

export const PROVIDER_REQUESTS = {
  // ---- PR-0142 · missing documents (A 19:12730 / EN 28:13875)
  'PR-0142': {
    area: tx('الرياض، حي الملقا', 'Al Malqa, Riyadh'),
    docs: { done: 4, total: 6, missing: ['iban', 'signatory'] },
    template: 'medicalComplexes',
    facts: [
      { key: 'branches', value: tx('فرعين · الملقا والنرجس', '2 · Al Malqa and Al Narjis') },
      { key: 'clinics', value: tx('9 عيادات · 24 طبيب', '9 clinics · 24 doctors') },
      { key: 'hours', value: tx('كل يوم · 8 ص لين 11 م', 'Daily · 8 am to 11 pm') },
    ],
    chips: {
      key: 'specialties',
      items: [
        tx('طب الأسرة', 'Family medicine'),
        tx('الأطفال', 'Paediatrics'),
        tx('النساء والولادة', 'Obstetrics & gynaecology'),
        tx('الجلدية', 'Dermatology'),
        tx('الأسنان', 'Dentistry'),
        tx('العظام', 'Orthopaedics'),
      ],
    },
    applicant: { name: tx('فيصل الشمري', 'Faisal Al-Shammari'), role: tx('المدير التنفيذي', 'Chief executive'), mobile: '0551 908 213', email: 'faisal@alnokhba.sa' },
    documents: [
      doc('cr', 'verified', tx(`رقم ${L('1010734521')} · ساري لين 12 ربيع الأول 1450`, 'No. 1010734521 · valid until 12 Rabi I 1450'), [
        { key: 'crNumber', value: '1010734521', ltr: true },
        { key: 'nameOnCr', value: tx('شركة النخبة للرعاية الطبية', 'Al-Nokhba Medical Care Co.') },
        { key: 'validUntil', value: tx('12 ربيع الأول 1450', '12 Rabi I 1450') },
        check('الرقم والاسم مطابقين', 'Number and name match'),
      ], { uploadedOn: hd(M.rajab, 7) }),
      doc('moh', 'verified', tx(`رقم ${L('1448-RYD-30922')} · ساري لين 4 شعبان 1449`, 'No. 1448-RYD-30922 · valid until 4 Shaaban 1449'), [
        { key: 'licenceNo', value: '1448-RYD-30922', ltr: true },
        { key: 'facility', value: tx('مجمع عيادات النخبة', 'Al-Nokhba Clinics Complex') },
        { key: 'validUntil', value: tx('4 شعبان 1449', '4 Shaaban 1449') },
        check('الترخيص ساري', 'Licence is valid'),
      ], { uploadedOn: hd(M.rajab, 7) }),
      doc('vat', 'verified', tx(`الرقم الضريبي ${L('310734521900003')}`, 'VAT no. 310734521900003'), [
        { key: 'vatNo', value: '310734521900003', ltr: true },
        { key: 'vatName', value: tx('شركة النخبة للرعاية الطبية', 'Al-Nokhba Medical Care Co.') },
        check('الرقم مسجّل في الزكاة والضريبة', 'Registered with ZATCA'),
      ], { uploadedOn: hd(M.rajab, 7) }),
      doc('address', 'verified', tx(`${L('RAKA3412')} · الملقا، الرياض`, 'RAKA3412 · Al Malqa, Riyadh'), [
        { key: 'shortAddress', value: 'RAKA3412', ltr: true },
        { key: 'district', value: tx('الملقا، الرياض', 'Al Malqa, Riyadh') },
        check('العنوان مطابق للسجل', 'Address matches the CR'),
      ], { uploadedOn: hd(M.rajab, 7) }),
      missing('iban', hd(M.rajab, 7)),
      missing('signatory', hd(M.rajab, 7)),
    ],
    events: [
      { type: 'received', at: ht(M.rajab, 7, '10:12'), via: 'website' },
      { type: 'crChecked', at: ht(M.rajab, 7, '10:14'), auto: true },
    ],
    reminders: [{ at: ht(M.rajab, 8, '09:00'), kind: 'docs', channels: ['sms'] }],
  },

  // ---- PR-0143 · docs complete, contract not issued yet (A 20:6972 / EN 28:15602)
  'PR-0143': {
    area: tx('جدة، حي الروضة', 'Al Rawdah, Jeddah'),
    template: 'pharmacies',
    facts: [
      { key: 'branches', value: tx('فرع واحد · الروضة', '1 · Al Rawdah') },
      { key: 'pharmacist', value: tx('د. هند باعشن', 'Dr. Hind Baashen') },
      { key: 'hours', value: tx('24 ساعة', '24 hours') },
    ],
    chips: {
      key: 'services',
      items: [tx('صرف الوصفات', 'Prescriptions'), tx('توصيل للبيت', 'Home delivery'), tx('أجهزة طبية', 'Medical devices'), tx('منتجات العناية', 'Care products')],
    },
    applicant: { name: tx('منصور الغامدي', 'Mansour Al-Ghamdi'), role: tx('المالك', 'Owner'), mobile: '0503 114 872', email: 'mansour@daraldawa.sa' },
    documents: [
      doc('cr', 'verified', tx(`رقم ${L('4030287765')} · ساري لين 3 رمضان 1450`, 'No. 4030287765 · valid until 3 Ramadan 1450'), [
        { key: 'crNumber', value: '4030287765', ltr: true },
        { key: 'nameOnCr', value: tx('مؤسسة دار الدواء الطبية', 'Dar Al-Dawa Medical Est.') },
        { key: 'validUntil', value: tx('3 رمضان 1450', '3 Ramadan 1450') },
        check('الرقم والاسم مطابقين', 'Number and name match'),
      ], { uploadedOn: hd(M.rajab, 6) }),
      doc('moh', 'verified', tx(`رقم ${L('1448-JED-11873')} · ساري لين 20 ذو القعدة 1449`, 'No. 1448-JED-11873 · valid until 20 Dhu al-Qadah 1449'), [
        { key: 'licenceNo', value: '1448-JED-11873', ltr: true },
        { key: 'facility', value: tx('صيدلية دار الدواء', 'Dar Al-Dawa Pharmacy') },
        { key: 'validUntil', value: tx('20 ذو القعدة 1449', '20 Dhu al-Qadah 1449') },
        check('الترخيص ساري', 'Licence is valid'),
      ], { uploadedOn: hd(M.rajab, 6) }),
      doc('vat', 'verified', tx(`الرقم الضريبي ${L('300287765400003')}`, 'VAT no. 300287765400003'), [
        { key: 'vatNo', value: '300287765400003', ltr: true },
        { key: 'vatName', value: tx('مؤسسة دار الدواء الطبية', 'Dar Al-Dawa Medical Est.') },
        check('الرقم مسجّل في الزكاة والضريبة', 'Registered with ZATCA'),
      ], { uploadedOn: hd(M.rajab, 6) }),
      doc('address', 'verified', tx(`${L('JERA7721')} · الروضة، جدة`, 'JERA7721 · Al Rawdah, Jeddah'), [
        { key: 'shortAddress', value: 'JERA7721', ltr: true },
        { key: 'district', value: tx('الروضة، جدة', 'Al Rawdah, Jeddah') },
        check('العنوان مطابق للسجل', 'Address matches the CR'),
      ], { uploadedOn: hd(M.rajab, 6) }),
      doc('iban', 'verified', tx(`آيبان ينتهي بـ ${L('4410')} · البنك الأهلي`, 'IBAN ending 4410 · SNB'), [
        { key: 'iban', value: 'SA00 •••• •••• •••• •••• 4410', ltr: true },
        { key: 'bank', value: tx('البنك الأهلي', 'SNB') },
        { key: 'holder', value: tx('مؤسسة دار الدواء الطبية', 'Dar Al-Dawa Medical Est.') },
        check('الآيبان باسم المنشأة', 'IBAN is in the organisation’s name'),
      ], { uploadedOn: hd(M.rajab, 7) }),
      doc('signatory', 'verified', tx('منصور الغامدي · تنتهي 1452', 'Mansour Al-Ghamdi · expires 1452'), [
        { key: 'person', value: tx('منصور الغامدي', 'Mansour Al-Ghamdi') },
        { key: 'idExpiry', value: '1452', ltr: true },
        check('الهوية سارية', 'ID is valid'),
      ], { uploadedOn: hd(M.rajab, 7) }),
    ],
    events: [
      { type: 'received', at: ht(M.rajab, 6, '16:40'), via: 'website' },
      { type: 'docsComplete', at: ht(M.rajab, 7, '11:05'), by: tx('سلطان العنزي', 'Sultan Al-Anazi') },
    ],
    reminders: [],
  },

  // ---- PR-0145 · missing documents (fictional fill, PR-0142 layout)
  'PR-0145': {
    area: tx('الدمام، حي الشاطئ', 'Al Shati, Dammam'),
    template: 'homeCare',
    facts: [
      { key: 'branches', value: tx('فرع واحد · الشاطئ', '1 · Al Shati') },
      { key: 'teams', value: tx('6 فرق تمريض · 3 سيارات', '6 nursing teams · 3 vehicles') },
      { key: 'hours', value: tx('كل يوم · 7 ص لين 10 م', 'Daily · 7 am to 10 pm') },
    ],
    chips: {
      key: 'services',
      items: [tx('تمريض منزلي', 'Home nursing'), tx('علاج طبيعي منزلي', 'Home physiotherapy'), tx('سحب عينات', 'Sample collection'), tx('رعاية كبار السن', 'Elderly care')],
    },
    applicant: { name: tx('أمل الدوسري', 'Amal Al-Dosari'), role: tx('مديرة المركز', 'Centre manager'), mobile: '0542 617 390', email: 'amal@riaya-oula.sa' },
    documents: [
      doc('cr', 'verified', tx(`رقم ${L('2050118843')} · ساري لين 9 محرم 1451`, 'No. 2050118843 · valid until 9 Muharram 1451'), [
        { key: 'crNumber', value: '2050118843', ltr: true },
        { key: 'nameOnCr', value: tx('شركة رعاية الأولى للخدمات الطبية', 'Riaya Al-Oula Medical Services Co.') },
        { key: 'validUntil', value: tx('9 محرم 1451', '9 Muharram 1451') },
        check('الرقم والاسم مطابقين', 'Number and name match'),
      ], { uploadedOn: hd(M.rajab, 8) }),
      missing('moh', hd(M.rajab, 8)),
      missing('vat', hd(M.rajab, 8)),
      doc('address', 'verified', tx(`${L('DMSH5520')} · الشاطئ، الدمام`, 'DMSH5520 · Al Shati, Dammam'), [
        { key: 'shortAddress', value: 'DMSH5520', ltr: true },
        { key: 'district', value: tx('الشاطئ، الدمام', 'Al Shati, Dammam') },
        check('العنوان مطابق للسجل', 'Address matches the CR'),
      ], { uploadedOn: hd(M.rajab, 8) }),
      missing('iban', hd(M.rajab, 8)),
      missing('signatory', hd(M.rajab, 8)),
    ],
    events: [
      { type: 'received', at: ht(M.rajab, 8, '08:35'), via: 'website' },
      { type: 'crChecked', at: ht(M.rajab, 8, '08:37'), auto: true },
    ],
    reminders: [],
  },

  // ---- PR-0146 · all documents in, two still to review (fictional fill, PR-0143 layout)
  'PR-0146': {
    area: tx('المدينة المنورة، حي قباء', 'Quba, Madinah'),
    template: 'labs',
    facts: [
      { key: 'branches', value: tx('فرعين · قباء والعزيزية', '2 · Quba and Al Aziziyah') },
      { key: 'tests', value: tx('أكثر من 300 فحص', '300+ tests') },
      { key: 'hours', value: tx('السبت لين الخميس · 7 ص لين 9 م', 'Sat to Thu · 7 am to 9 pm') },
    ],
    chips: {
      key: 'services',
      items: [tx('تحاليل الدم', 'Blood tests'), tx('الهرمونات', 'Hormones'), tx('الفيتامينات', 'Vitamins'), tx('سحب من البيت', 'Home sample collection')],
    },
    applicant: { name: tx('د. خالد الجهني', 'Dr. Khalid Al-Juhani'), role: tx('المدير الطبي', 'Medical director'), mobile: '0564 220 918', email: 'khalid@diqqa-labs.sa' },
    documents: [
      doc('cr', 'verified', tx(`رقم ${L('4650092318')} · ساري لين 17 صفر 1451`, 'No. 4650092318 · valid until 17 Safar 1451'), [
        { key: 'crNumber', value: '4650092318', ltr: true },
        { key: 'nameOnCr', value: tx('شركة دقّة للمختبرات الطبية', 'Diqqa Medical Laboratories Co.') },
        { key: 'validUntil', value: tx('17 صفر 1451', '17 Safar 1451') },
        check('الرقم والاسم مطابقين', 'Number and name match'),
      ], { uploadedOn: hd(M.rajab, 8) }),
      doc('moh', 'verified', tx(`رقم ${L('1448-MED-20417')} · ساري لين 11 شوال 1449`, 'No. 1448-MED-20417 · valid until 11 Shawwal 1449'), [
        { key: 'licenceNo', value: '1448-MED-20417', ltr: true },
        { key: 'facility', value: tx('مختبرات دقّة الطبية', 'Diqqa Medical Labs') },
        { key: 'validUntil', value: tx('11 شوال 1449', '11 Shawwal 1449') },
        check('الترخيص ساري', 'Licence is valid'),
      ], { uploadedOn: hd(M.rajab, 8) }),
      doc('vat', 'verified', tx(`الرقم الضريبي ${L('300092318100003')}`, 'VAT no. 300092318100003'), [
        { key: 'vatNo', value: '300092318100003', ltr: true },
        { key: 'vatName', value: tx('شركة دقّة للمختبرات الطبية', 'Diqqa Medical Laboratories Co.') },
        check('الرقم مسجّل في الزكاة والضريبة', 'Registered with ZATCA'),
      ], { uploadedOn: hd(M.rajab, 8) }),
      doc('address', 'verified', tx(`${L('MDQB2184')} · قباء، المدينة المنورة`, 'MDQB2184 · Quba, Madinah'), [
        { key: 'shortAddress', value: 'MDQB2184', ltr: true },
        { key: 'district', value: tx('قباء، المدينة المنورة', 'Quba, Madinah') },
        check('العنوان مطابق للسجل', 'Address matches the CR'),
      ], { uploadedOn: hd(M.rajab, 8) }),
      doc('iban', 'received', tx(`آيبان ينتهي بـ ${L('7302')} · مصرف الراجحي`, 'IBAN ending 7302 · Al Rajhi Bank'), [
        { key: 'iban', value: 'SA00 •••• •••• •••• •••• 7302', ltr: true },
        { key: 'bank', value: tx('مصرف الراجحي', 'Al Rajhi Bank') },
        { key: 'holder', value: tx('شركة دقّة للمختبرات الطبية', 'Diqqa Medical Laboratories Co.') },
        notChecked,
      ], { uploadedOn: hd(M.rajab, 8) }),
      doc('signatory', 'received', tx('د. خالد الجهني · تنتهي 1453', 'Dr. Khalid Al-Juhani · expires 1453'), [
        { key: 'person', value: tx('د. خالد الجهني', 'Dr. Khalid Al-Juhani') },
        { key: 'idExpiry', value: '1453', ltr: true },
        notChecked,
      ], { uploadedOn: hd(M.rajab, 8) }),
    ],
    events: [
      { type: 'received', at: ht(M.rajab, 8, '11:48'), via: 'website' },
      { type: 'crChecked', at: ht(M.rajab, 8, '11:50'), auto: true },
    ],
    reminders: [],
  },

  // ---- PR-0131 · contract sent, awaiting signature (fictional fill, A 20:7602 layout)
  'PR-0131': {
    area: tx('الخبر، حي العقربية', 'Al Aqrabiyah, Al Khobar'),
    template: 'hospitals',
    facts: [
      { key: 'branches', value: tx('فرع واحد · العقربية', '1 · Al Aqrabiyah') },
      { key: 'clinics', value: tx('18 عيادة · 64 طبيب', '18 clinics · 64 doctors') },
      { key: 'hours', value: tx('24 ساعة', '24 hours') },
    ],
    chips: {
      key: 'specialties',
      items: [tx('الباطنة', 'Internal medicine'), tx('الأطفال', 'Paediatrics'), tx('النساء والولادة', 'Obstetrics & gynaecology'), tx('العظام', 'Orthopaedics'), tx('القلب', 'Cardiology')],
    },
    applicant: { name: tx('سعد المطيري', 'Saad Al-Mutairi'), role: tx('المدير العام', 'General manager'), mobile: '0533 418 205', email: 'saad@alsalam-hosp.sa' },
    documents: verifiedSet(hd(M.jumada2, 21), {
      cr: ['2051064472', tx('شركة السلام للرعاية الصحية', 'Al-Salam Healthcare Co.'), tx('22 جمادى الأولى 1451', '22 Jumada I 1451')],
      moh: ['1447-KHB-08814', tx('مستشفى السلام التخصصي', 'Al-Salam Specialist Hospital'), tx('5 محرم 1450', '5 Muharram 1450')],
      vat: '300064472300003',
      address: ['KHAQ6630', tx('العقربية، الخبر', 'Al Aqrabiyah, Al Khobar')],
      iban: ['9148', tx('بنك الرياض', 'Riyad Bank'), tx('شركة السلام للرعاية الصحية', 'Al-Salam Healthcare Co.')],
      signatory: [tx('سعد المطيري', 'Saad Al-Mutairi'), '1451'],
    }),
    contract: {
      no: 'NB-CT-1448-0405',
      template: 'hospitals',
      commission: 0.1,
      starts: 'activation',
      term: '2y',
      signatory: tx('سعد المطيري', 'Saad Al-Mutairi'),
      email: 'saad@alsalam-hosp.sa',
      nafath: true,
      stamped: true,
      status: 'awaitingSignature',
      sentOn: hd(M.rajab, 2),
      sentAt: ht(M.rajab, 2, '10:30'),
      sentBy: FAHAD,
    },
    events: [
      { type: 'received', at: ht(M.jumada2, 21, '09:20'), via: 'website' },
      { type: 'docsComplete', at: ht(M.jumada2, 29, '13:10'), by: FAHAD },
      { type: 'contractIssued', at: ht(M.rajab, 2, '10:30'), by: FAHAD },
    ],
    reminders: [],
  },

  // ---- PR-0128 · signed through Nafath, stamped copy still to come (fictional fill, A 20:7602 layout)
  'PR-0128': {
    area: tx('الرياض، حي الياسمين', 'Al Yasmin, Riyadh'),
    template: 'centres',
    facts: [
      { key: 'branches', value: tx('فرع واحد · الياسمين', '1 · Al Yasmin') },
      { key: 'therapists', value: tx('12 أخصائي', '12 therapists') },
      { key: 'hours', value: tx('السبت لين الخميس · 8 ص لين 10 م', 'Sat to Thu · 8 am to 10 pm') },
    ],
    chips: {
      key: 'services',
      items: [tx('تأهيل بعد العمليات', 'Post-surgery rehab'), tx('إصابات الملاعب', 'Sports injuries'), tx('العمود الفقري', 'Spine care'), tx('علاج طبيعي للأطفال', 'Paediatric physiotherapy')],
    },
    applicant: { name: tx('ريما السهلي', 'Reema Al-Sahli'), role: tx('مالكة المركز', 'Centre owner'), mobile: '0558 702 461', email: 'reema@tawazun.sa' },
    documents: verifiedSet(hd(M.jumada2, 17), {
      cr: ['1010882046', tx('مؤسسة توازن للعلاج الطبيعي', 'Tawazun Physiotherapy Est.'), tx('14 رجب 1450', '14 Rajab 1450')],
      moh: ['1447-RYD-27731', tx('مركز توازن للعلاج الطبيعي', 'Tawazun Physiotherapy Centre'), tx('2 ربيع الآخر 1450', '2 Rabi II 1450')],
      vat: '300882046500003',
      address: ['RYAS4471', tx('الياسمين، الرياض', 'Al Yasmin, Riyadh')],
      iban: ['5521', tx('البنك العربي الوطني', 'Arab National Bank'), tx('مؤسسة توازن للعلاج الطبيعي', 'Tawazun Physiotherapy Est.')],
      signatory: [tx('ريما السهلي', 'Reema Al-Sahli'), '1452'],
    }),
    contract: {
      no: 'NB-CT-1448-0398',
      template: 'centres',
      commission: 0.1,
      starts: 'activation',
      term: '2y',
      signatory: tx('ريما السهلي', 'Reema Al-Sahli'),
      email: 'reema@tawazun.sa',
      nafath: true,
      stamped: true,
      status: 'awaitingStamp',
      sentOn: hd(M.jumada2, 28),
      sentAt: ht(M.jumada2, 28, '11:00'),
      sentBy: FAHAD,
      signedAt: ht(M.rajab, 1, '13:15'),
    },
    events: [
      { type: 'received', at: ht(M.jumada2, 17, '14:05'), via: 'website' },
      { type: 'docsComplete', at: ht(M.jumada2, 24, '10:40'), by: FAHAD },
      { type: 'contractIssued', at: ht(M.jumada2, 28, '11:00'), by: FAHAD },
      { type: 'eSigned', at: ht(M.rajab, 1, '13:15') },
    ],
    reminders: [],
  },
}
