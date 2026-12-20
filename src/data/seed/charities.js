// Charities (WAVE1_MAP §6 Charities; A 33:7854 / 33:8588 / 33:9291). CHR-0031 new and ready to approve; Wasl approved
// with the default settings (charity commission off, hold in Nabdi on, case limit 50,000). Held amounts in halalas.
// Licence numbers are placeholders.
import { tx, hd, M, sr } from './h'

const settings = (p = {}) => ({ commission: null, hold: true, caseLimit: sr(50000), ...p })

export const charities = [
  {
    id: 'CHR-0031',
    name: tx('جمعية بلسم الصحية الخيرية', 'Balsam Health Charity'),
    city: 'jeddah',
    stage: 'new',
    status: 'readyToApprove',
    docs: { done: 4, total: 4 },
    requestedOn: hd(M.rajab, 7),
    licenceNo: '1447-NCNP-2218',
    settings: settings(),
  },
  { id: 'CHR-0007', name: tx('جمعية وصل الصحية', 'Wasl Health Charity'), city: 'riyadh', stage: 'approved', status: 'approved', activeCases: 14, approvedOn: hd(M.safar, 3, 1447), held: sr(312400), licenceNo: 'NCNP-0000007', settings: settings() },
  { id: 'CHR-0012', name: tx('جمعية عناية الخيرية الطبية', 'Inaya Medical Charity'), city: 'jeddah', stage: 'approved', status: 'approved', activeCases: 8, approvedOn: hd(M.safar, 19, 1447), held: sr(186000), licenceNo: 'NCNP-0000012', settings: settings() },
  { id: 'CHR-0015', name: tx('جمعية شفاء لدعم المرضى', 'Shifa Patient Support'), city: 'dammam', stage: 'approved', status: 'approved', activeCases: 6, approvedOn: hd(M.rabi1, 2, 1447), held: sr(94500), licenceNo: 'NCNP-0000015', settings: settings() },
  { id: 'CHR-0019', name: tx('جمعية إحسان الصحية', 'Ihsan Health Charity'), city: 'madinah', stage: 'approved', status: 'approved', activeCases: 4, approvedOn: hd(M.rabi2, 11, 1447), held: sr(61200), licenceNo: 'NCNP-0000019', settings: settings() },
  { id: 'CHR-0024', name: tx('جمعية أمان لرعاية مرضى الكلى', 'Aman Kidney Care Charity'), city: 'riyadh', stage: 'approved', status: 'approved', activeCases: 5, approvedOn: hd(M.jumada1, 7, 1447), held: sr(210000), licenceNo: 'NCNP-0000024', settings: settings() },
  // Wave 3: 18 more approved, fictional, so «اعرض 18 جمعية زيادة» (A 33:8588) works and the rows add up to the
  // [P] stats: 23 approved · 41 active cases (37 above + 4) · 1,284,500 held (864,100 above + 420,400).
  { id: 'CHR-0001', name: tx('جمعية رحمة لرعاية المرضى', 'Rahma Patient Care Society'), city: 'riyadh', stage: 'approved', status: 'approved', activeCases: 1, approvedOn: hd(M.muharram, 12, 1446), held: sr(120000), licenceNo: 'NCNP-000001', settings: settings() },
  { id: 'CHR-0002', name: tx('جمعية سند الصحية', 'Sanad Health Society'), city: 'jeddah', stage: 'approved', status: 'approved', activeCases: 1, approvedOn: hd(M.safar, 4, 1446), held: sr(95400), licenceNo: 'NCNP-000002', settings: settings() },
  { id: 'CHR-0003', name: tx('جمعية نور لطب العيون', 'Noor Eye Care Society'), city: 'makkah', stage: 'approved', status: 'approved', activeCases: 1, approvedOn: hd(M.safar, 21, 1446), held: sr(110000), licenceNo: 'NCNP-000003', settings: settings() },
  { id: 'CHR-0004', name: tx('جمعية بسمة لصحة الأطفال', 'Basma Children’s Health Society'), city: 'dammam', stage: 'approved', status: 'approved', activeCases: 1, approvedOn: hd(M.rabi1, 9, 1446), held: sr(95000), licenceNo: 'NCNP-000004', settings: settings() },
  { id: 'CHR-0005', name: tx('جمعية عون لمرضى السكري', 'Awn Diabetes Society'), city: 'riyadh', stage: 'approved', status: 'approved', activeCases: 0, approvedOn: hd(M.rabi2, 2, 1446), held: sr(0), licenceNo: 'NCNP-000005', settings: settings() },
  { id: 'CHR-0006', name: tx('جمعية الأمل لرعاية كبار السن', 'Al Amal Elderly Care Society'), city: 'khobar', stage: 'approved', status: 'approved', activeCases: 0, approvedOn: hd(M.rabi2, 25, 1446), held: sr(0), licenceNo: 'NCNP-000006', settings: settings() },
  { id: 'CHR-0008', name: tx('جمعية تراحم الصحية', 'Tarahum Health Society'), city: 'madinah', stage: 'approved', status: 'approved', activeCases: 0, approvedOn: hd(M.jumada1, 14, 1446), held: sr(0), licenceNo: 'NCNP-000008', settings: settings() },
  { id: 'CHR-0009', name: tx('جمعية سلامة لمرضى القلب', 'Salama Heart Society'), city: 'riyadh', stage: 'approved', status: 'approved', activeCases: 0, approvedOn: hd(M.jumada2, 6, 1446), held: sr(0), licenceNo: 'NCNP-000009', settings: settings() },
  { id: 'CHR-0011', name: tx('جمعية ضياء لأمراض الدم', 'Diyaa Blood Disorders Society'), city: 'abha', stage: 'approved', status: 'approved', activeCases: 0, approvedOn: hd(M.rajab, 19, 1446), held: sr(0), licenceNo: 'NCNP-000011', settings: settings() },
  { id: 'CHR-0013', name: tx('جمعية بر الصحية', 'Birr Health Society'), city: 'taif', stage: 'approved', status: 'approved', activeCases: 0, approvedOn: hd(M.shaaban, 3, 1446), held: sr(0), licenceNo: 'NCNP-000013', settings: settings() },
  { id: 'CHR-0014', name: tx('جمعية نبراس لصحة المرأة', 'Nibras Women’s Health Society'), city: 'jeddah', stage: 'approved', status: 'approved', activeCases: 0, approvedOn: hd(M.shaaban, 27, 1446), held: sr(0), licenceNo: 'NCNP-000014', settings: settings() },
  { id: 'CHR-0016', name: tx('جمعية همّة للتأهيل', 'Himma Rehabilitation Society'), city: 'riyadh', stage: 'approved', status: 'approved', activeCases: 0, approvedOn: hd(M.ramadan, 15, 1446), held: sr(0), licenceNo: 'NCNP-000016', settings: settings() },
  { id: 'CHR-0017', name: tx('جمعية ودّ لصحة الأسرة', 'Wudd Family Health Society'), city: 'dammam', stage: 'approved', status: 'approved', activeCases: 0, approvedOn: hd(M.shawwal, 8, 1446), held: sr(0), licenceNo: 'NCNP-000017', settings: settings() },
  { id: 'CHR-0018', name: tx('جمعية ريحانة لرعاية الأمهات', 'Rayhana Maternal Care Society'), city: 'makkah', stage: 'approved', status: 'approved', activeCases: 0, approvedOn: hd(M.dhulqadah, 1, 1446), held: sr(0), licenceNo: 'NCNP-000018', settings: settings() },
  { id: 'CHR-0020', name: tx('جمعية مودة لمرضى الكلى', 'Mawadda Kidney Society'), city: 'madinah', stage: 'approved', status: 'approved', activeCases: 0, approvedOn: hd(M.muharram, 22, 1447), held: sr(0), licenceNo: 'NCNP-000020', settings: settings() },
  { id: 'CHR-0021', name: tx('جمعية أثر الصحية', 'Athar Health Society'), city: 'khobar', stage: 'approved', status: 'approved', activeCases: 0, approvedOn: hd(M.rabi1, 28, 1447), held: sr(0), licenceNo: 'NCNP-000021', settings: settings() },
  { id: 'CHR-0022', name: tx('جمعية صحتك للجميع', 'Sihhatuk Lil-Jamee Society'), city: 'riyadh', stage: 'approved', status: 'approved', activeCases: 0, approvedOn: hd(M.jumada1, 20, 1447), held: sr(0), licenceNo: 'NCNP-000022', settings: settings() },
  { id: 'CHR-0023', name: tx('جمعية رفاء لصحة الفم والأسنان', 'Rifaa Oral Health Society'), city: 'abha', stage: 'approved', status: 'approved', activeCases: 0, approvedOn: hd(M.jumada2, 11, 1447), held: sr(0), licenceNo: 'NCNP-000023', settings: settings() },
  {
    id: 'CHR-0028',
    name: tx('جمعية أمل الحياة', 'Amal Al-Hayat Charity'),
    city: 'taif',
    stage: 'rejected',
    status: 'rejected',
    reason: tx('ترخيص المركز الوطني منتهي', 'NCNP licence expired'),
    decidedOn: hd(M.jumada2, 28),
    licenceNo: 'NCNP-0000028',
    settings: settings(),
  },
  {
    id: 'CHR-0010',
    name: tx('جمعية نماء الصحية', 'Namaa Health Charity'),
    city: 'hail',
    stage: 'suspended',
    status: 'suspended',
    reason: tx('طلبت الإيقاف بنفسها', 'Asked to be suspended'),
    decidedOn: hd(M.jumada1, 3),
    approvedOn: hd(M.rabi1, 20, 1447),
    activeCases: 0,
    held: 0,
    licenceNo: 'NCNP-0000010',
    settings: settings(),
  },
]
