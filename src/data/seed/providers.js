// Providers (WAVE1_MAP §6 Providers; A 15:4376 / 15:5728 / 15:6352). One canonical record per provider, named as the
// Providers module draws it; other modules keep their own drawn spelling on their own rows (providerName).
// Moment in time (brief §6a): PR-0142 missing documents · PR-0143 docs complete, contract not issued (stage new; the
// Activated-tab row «مفعّل اليوم» is the state after the flow) · Taiba active at 10%.
// PR-0058, PR-0063 and the 15 rows after them are extra fictional providers: bookings / banners link to the first two,
// and the ST-1448-28 settlement needs 26 provider lines (Figma: «26 مزود», 6 drawn + «اعرض 20 مزود زيادة»).
// Every CR / VAT / IBAN is a placeholder.
import { tx, hd, M } from './h'

let n = 0
const placeholders = () => {
  n += 1
  const k = String(n).padStart(2, '0')
  return { cr: `10100000${k}`, vat: `3000000000${k}0003`, iban: `SA00 0000 0000 0000 0000 00${k}` }
}

const request = (p) => ({ stage: 'new', branches: 1, activeSince: null, contract: null, ...placeholders(), ...p })
const active = (p) => ({ stage: 'active', status: 'active', docs: { done: 6, total: 6 }, contract: null, ...placeholders(), ...p })

export const providers = [
  // ---- New requests (stage new = the Providers badge: 4)
  request({
    id: 'PR-0142',
    name: tx('مجمع عيادات النخبة', 'Al-Nokhba Clinics Complex'),
    type: 'medicalComplex',
    city: 'riyadh',
    status: 'missingDocs',
    docs: { done: 4, total: 6, missing: ['moh', 'iban'] },
    requestedOn: hd(M.rajab, 7),
    commission: 0.1,
  }),
  request({
    id: 'PR-0143',
    name: tx('صيدلية دار الدواء', 'Dar Al-Dawa Pharmacy'),
    type: 'pharmacy',
    city: 'jeddah',
    status: 'readyForContract',
    docs: { done: 6, total: 6, missing: [] },
    requestedOn: hd(M.rajab, 6),
    commission: 0.05,
  }),
  request({
    id: 'PR-0145',
    name: tx('مركز رعاية الأولى للرعاية المنزلية', 'Riaya Al-Oula Home Care Centre'),
    type: 'homeCare',
    city: 'dammam',
    status: 'missingDocs',
    docs: { done: 2, total: 6, missing: ['moh', 'vat', 'iban', 'signatory'] },
    requestedOn: hd(M.rajab, 8),
    commission: 0.12,
  }),
  request({
    id: 'PR-0146',
    name: tx('مختبرات دقّة الطبية', 'Diqqa Medical Labs'),
    type: 'lab',
    city: 'madinah',
    status: 'inReview',
    docs: { done: 6, total: 6, missing: [] },
    requestedOn: hd(M.rajab, 8),
    commission: 0.08,
  }),
  // ---- Waiting for contract
  request({
    id: 'PR-0131',
    name: tx('مستشفى السلام التخصصي', 'Al-Salam Specialist Hospital'),
    type: 'hospital',
    city: 'khobar',
    stage: 'contract',
    status: 'awaitingSignature',
    docs: { done: 6, total: 6, missing: [] },
    requestedOn: hd(M.jumada2, 21),
    commission: 0.1,
    contract: { no: 'NB-CT-1448-0405', sentOn: hd(M.rajab, 2) },
  }),
  request({
    id: 'PR-0128',
    name: tx('مركز توازن للعلاج الطبيعي', 'Tawazun Physiotherapy Centre'),
    type: 'physio',
    city: 'riyadh',
    stage: 'contract',
    status: 'awaitingStamp',
    docs: { done: 6, total: 6, missing: [] },
    requestedOn: hd(M.jumada2, 17),
    commission: 0.1,
    contract: { no: 'NB-CT-1448-0398', sentOn: hd(M.jumada2, 28) },
  }),
  // ---- Activated (drawn)
  active({ id: 'PR-0009', name: tx('مستشفى طيبة', 'Taiba Hospital'), type: 'hospital', city: 'makkah', branches: 3, activeSince: hd(M.muharram, 14, 1447), commission: 0.1, homeCare: true }),
  active({ id: 'PR-0017', name: tx('مستشفى رواء التخصصي', 'Rawa Specialist Hospital'), type: 'hospital', city: 'riyadh', branches: 2, activeSince: hd(M.safar, 2, 1447), commission: 0.1 }),
  active({ id: 'PR-0024', name: tx('مركز الرؤية للعيون', 'Al-Ruya Eye Centre'), type: 'eye', city: 'riyadh', branches: 1, activeSince: hd(M.safar, 19, 1447), commission: 0.1 }),
  active({ id: 'PR-0031', name: tx('عيادات نجد سمايل لطب الأسنان', 'Najd Smile Dental Clinics'), type: 'dental', city: 'riyadh', branches: 4, activeSince: hd(M.rabi1, 5, 1447), commission: 0.1 }),
  active({ id: 'PR-0040', name: tx('صيدليات الريحان', 'Al Rayhan Pharmacies'), type: 'pharmacy', city: 'riyadh', branches: 6, activeSince: hd(M.rabi1, 21, 1447), commission: 0.05 }),
  active({ id: 'PR-0052', name: tx('مختبرات وتين', 'Wateen Labs'), type: 'lab', city: 'jeddah', branches: 2, activeSince: hd(M.rabi2, 9, 1447), commission: 0.08 }),
  // ---- Activated (extra, fictional)
  active({ id: 'PR-0058', name: tx('مجمع عيادات الأندلس', 'Al-Andalus Clinics Complex'), type: 'medicalComplex', city: 'jeddah', branches: 1, activeSince: hd(M.jumada1, 3, 1447), commission: 0.1 }),
  active({ id: 'PR-0063', name: tx('عيادات سمع الطبية', 'Samaa Medical Clinics'), type: 'clinic', city: 'riyadh', branches: 1, activeSince: hd(M.jumada1, 22, 1447), commission: 0.1 }),
  active({ id: 'PR-0011', name: tx('مستشفى الندى العام', 'Al-Nada General Hospital'), type: 'hospital', city: 'riyadh', branches: 2, activeSince: hd(M.muharram, 22, 1447), commission: 0.1 }),
  active({ id: 'PR-0014', name: tx('مجمع عيادات الياسمين', 'Al-Yasmin Clinics Complex'), type: 'medicalComplex', city: 'riyadh', branches: 1, activeSince: hd(M.muharram, 29, 1447), commission: 0.1 }),
  active({ id: 'PR-0021', name: tx('مركز لمسة للجلدية', 'Lamsa Dermatology Centre'), type: 'clinic', city: 'jeddah', branches: 1, activeSince: hd(M.safar, 11, 1447), commission: 0.1 }),
  active({ id: 'PR-0027', name: tx('عيادات بسمة لطب الأسنان', 'Basma Dental Clinics'), type: 'dental', city: 'dammam', branches: 2, activeSince: hd(M.safar, 26, 1447), commission: 0.1 }),
  active({ id: 'PR-0035', name: tx('صيدليات نخيل', 'Nakheel Pharmacies'), type: 'pharmacy', city: 'jeddah', branches: 5, activeSince: hd(M.rabi1, 12, 1447), commission: 0.05 }),
  active({ id: 'PR-0038', name: tx('صيدلية روافد', 'Rawafed Pharmacy'), type: 'pharmacy', city: 'madinah', branches: 1, activeSince: hd(M.rabi1, 17, 1447), commission: 0.05 }),
  active({ id: 'PR-0044', name: tx('مختبرات أثير', 'Atheer Labs'), type: 'lab', city: 'riyadh', branches: 3, activeSince: hd(M.rabi1, 28, 1447), commission: 0.08 }),
  active({ id: 'PR-0047', name: tx('مركز نبراس للعيون', 'Nebras Eye Centre'), type: 'eye', city: 'dammam', branches: 1, activeSince: hd(M.rabi2, 3, 1447), commission: 0.1 }),
  active({ id: 'PR-0055', name: tx('مركز همم للعلاج الطبيعي', 'Hemam Physiotherapy Centre'), type: 'physio', city: 'jeddah', branches: 1, activeSince: hd(M.rabi2, 20, 1447), commission: 0.1 }),
  active({ id: 'PR-0061', name: tx('مجمع عيادات الريم', 'Al-Reem Clinics Complex'), type: 'medicalComplex', city: 'khobar', branches: 1, activeSince: hd(M.jumada1, 14, 1447), commission: 0.1 }),
  active({ id: 'PR-0066', name: tx('مستشفى الأفق التخصصي', 'Al-Ofoq Specialist Hospital'), type: 'hospital', city: 'jeddah', branches: 2, activeSince: hd(M.jumada2, 6, 1447), commission: 0.1 }),
  active({ id: 'PR-0070', name: tx('مركز براعم لطب الأطفال', 'Baraem Paediatrics Centre'), type: 'clinic', city: 'riyadh', branches: 1, activeSince: hd(M.rajab, 18, 1447), commission: 0.1 }),
  active({ id: 'PR-0074', name: tx('عيادات غيم الطبية', 'Ghaim Medical Clinics'), type: 'medicalComplex', city: 'abha', branches: 1, activeSince: hd(M.shaaban, 9, 1447), commission: 0.1 }),
  active({ id: 'PR-0079', name: tx('صيدلية ديم', 'Deem Pharmacy'), type: 'pharmacy', city: 'taif', branches: 1, activeSince: hd(M.shawwal, 15, 1447), commission: 0.05 }),
  active({ id: 'PR-0083', name: tx('مستشفى منار العام', 'Manar General Hospital'), type: 'hospital', city: 'makkah', branches: 1, activeSince: hd(M.dhulqadah, 4, 1447), commission: 0.1 }),
]
