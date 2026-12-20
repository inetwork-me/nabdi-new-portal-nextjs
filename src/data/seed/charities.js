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
