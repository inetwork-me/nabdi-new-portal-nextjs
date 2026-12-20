// Refunds and weekly settlements (WAVE1_MAP §6 Finance; B 1017:55 / 1017:1058 / 1017:1840). Money in halalas.
// Refund level = refundLevel() index: 0 automatic · 1 support ≤ 500 · 2 finance ≤ 2,000 · 3 finance manager.
// Moment (brief §6a): RF-0912 waiting at the finance step · RF-0908 automatic for BK-48172 · ST-1448-28 open
// (4–10 Rajab, transfer Sun 11 Rajab) · ST-1448-27 transferred.
// Extra fictional rows: RF-0916 (a 2nd refund waiting at finance: «بانتظار موافقة 3 · اثنين عند المالية وواحد عند
// المدير المالي»), and 20 more ST-1448-28 provider lines so the run holds «26 مزود» and its totals add up.
import { tx, hd, ht, sr, M } from './h'
import { providerStatement } from '@/lib/domain/settlement'

const R = M.rajab
const J2 = M.jumada2

export const refunds = [
  { id: 'RF-0912', userId: 'U-20417', bookingId: 'HC-3307', reason: tx('استرداد جزئي لزيارة منزلية', 'Partial refund for a home visit'), level: 2, chargedTo: 'provider', providerId: 'PR-0009', providerName: tx('مستشفى طيبة', 'Taiba Hospital'), status: 'waitingFinance', amount: sr(1800), of: sr(4500), requestedAt: ht(R, 8, '11:20'), requestedBy: 'AD-07', ticketId: 'NB-T-2296', settlementId: 'ST-1448-28' },
  { id: 'RF-0914', userId: 'U-16511', bookingId: null, reason: tx('عملية ما تمّت بعد الدفع', 'Procedure not done after payment'), level: 3, chargedTo: 'provider', providerId: 'PR-0017', providerName: tx('مستشفى رواء', 'Rawa Hospital'), status: 'waitingManager', amount: sr(2600), requestedAt: ht(R, 6, '10:05'), requestedBy: 'AD-04' },
  { id: 'RF-0915', userId: 'U-20417', bookingId: 'OR-11846', reason: tx('صنف ما وصل', 'An item didn’t arrive'), level: 1, chargedTo: 'provider', providerId: 'PR-0040', providerName: tx('صيدليات الريحان', 'Al Rayhan Pharmacies'), status: 'approved', amount: sr(62), requestedAt: ht(R, 6, '22:05'), requestedBy: 'AD-07', decidedAt: ht(R, 6, '22:05'), decidedBy: 'AD-07', settlementId: 'ST-1448-28' },
  { id: 'RF-0908', userId: 'U-19866', bookingId: 'BK-48172', reason: tx('المزود ألغى الموعد', 'Provider cancelled'), level: 0, chargedTo: 'provider', providerId: 'PR-0017', providerName: tx('رواء', 'Rawa'), status: 'auto', amount: sr(1350), requestedAt: ht(R, 7, '14:11'), decidedAt: ht(R, 7, '14:11'), settlementId: 'ST-1448-28' },
  { id: 'RF-0906', userId: 'U-17320', bookingId: null, reason: tx('المريض ما عجبه العلاج', 'Patient didn’t like the treatment'), level: 2, chargedTo: 'nabdi', providerId: null, providerName: tx('نبضي', 'Nabdi'), status: 'declined', amount: sr(450), requestedAt: ht(R, 4, '11:30'), requestedBy: 'AD-07', decidedAt: ht(R, 5, '09:15'), decidedBy: 'AD-04', declineReason: tx('العلاج تم حسب الخطة', 'Treatment followed the plan') },
  // Extra, fictional
  { id: 'RF-0916', userId: 'U-19530', bookingId: null, reason: tx('جلسة علاج طبيعي ما اكتملت', 'Physio session cut short'), level: 2, chargedTo: 'provider', providerId: 'PR-0128', providerName: tx('مركز توازن', 'Tawazun Centre'), status: 'waitingFinance', amount: sr(640), requestedAt: ht(R, 8, '10:50'), requestedBy: 'AD-03' },
]

/** A drawn ST-1448-28 line (amounts as drawn). */
const drawn = (providerId, providerName, rate, payments, deductions, net, status, more = {}) => ({
  providerId, providerName, rate, payments: sr(payments), deductions: sr(deductions), net: sr(net), status, refundIds: [], note: null, ...more,
})
/** An extra line: deductions from the money rules (commission + VAT, fees 2.5% + VAT) plus any refunds. */
function extra(providerId, providerName, rate, payments, refundsSar = 0) {
  const s = providerStatement({ gross: sr(payments), rate, refunds: sr(refundsSar) })
  return { providerId, providerName, rate, payments: s.gross, deductions: s.gross - s.net, net: s.net, status: 'ready', refundIds: [], note: null }
}

export const settlements = [
  {
    id: 'ST-1448-28',
    status: 'open',
    weekStart: hd(R, 4),
    weekEnd: hd(R, 10),
    closesAt: ht(R, 10, '23:59'),
    transferOn: hd(R, 11),
    providers: 26,
    transferProviders: 24,
    // Figma / brief §6c totals (halalas); settlementTotals() gives net 1,411,102.57 and transfer 1,378,462.57.
    totals: { payments: sr(1642380), commission: sr(151860), fees: sr(41059.5), refunds: sr(9420), held: sr(32880), carried: sr(240) },
    wafeqEntry: 'JV-1448-0928',
    bankFile: null,
    lines: [
      drawn('PR-0009', tx('مستشفى طيبة التخصصي', 'Taiba Specialist Hospital'), 0.1, 214600, 32648.75, 181951.25, 'ready', {
        refundIds: ['RF-0912'],
        note: tx('عمولة 10% · استرداد RF-0912', '10% commission · refund RF-0912'),
        breakdown: { commission: sr(21460), commissionVat: sr(3219), fees: sr(5365), feesVat: sr(804.75), refunds: sr(1800) },
      }),
      drawn('PR-0017', tx('مستشفى رواء التخصصي', 'Rawa Specialist Hospital'), 0.1, 168250, 25535.94, 142714.06, 'ready', { refundIds: ['RF-0908'] }),
      drawn('PR-0040', tx('صيدليات الريحان', 'Al Rayhan Pharmacies'), 0.05, 52180, 4562.52, 47617.48, 'ready', { refundIds: ['RF-0915'] }),
      drawn('PR-0128', tx('مركز توازن', 'Tawazun Centre'), 0.1, 38400, 5520, 32880, 'onHold', { note: tx('آيبان جديد', 'New IBAN') }),
      drawn('PR-0146', tx('مختبرات دقة', 'Diqqa Labs'), 0.1, 24960, 3768, 21192, 'disputed', { note: tx('فيه اعتراض', 'Disputed'), ticketId: 'NB-T-2310', bookingId: 'HC-3316' }),
      drawn('PR-0143', tx('صيدلية دار الدواء', 'Dar Al-Dawa Pharmacy'), 0.05, 3150, 3390, -240, 'carriedOver', { note: tx('مرتجعات', 'Returns') }),
      // Extra, fictional (payments add up to 1,642,380.00 and nets to 1,411,102.57 with the drawn lines)
      extra('PR-0024', tx('مركز الرؤية للعيون', 'Al-Ruya Eye Centre'), 0.1, 61240),
      extra('PR-0031', tx('عيادات نجد سمايل لطب الأسنان', 'Najd Smile Dental Clinics'), 0.1, 88420),
      extra('PR-0052', tx('مختبرات وتين', 'Wateen Labs'), 0.08, 47310),
      extra('PR-0058', tx('مجمع عيادات الأندلس', 'Al-Andalus Clinics Complex'), 0.1, 72860),
      extra('PR-0063', tx('عيادات سمع الطبية', 'Samaa Medical Clinics'), 0.1, 18930),
      extra('PR-0011', tx('مستشفى الندى العام', 'Al-Nada General Hospital'), 0.1, 121480, 1120),
      extra('PR-0014', tx('مجمع عيادات الياسمين', 'Al-Yasmin Clinics Complex'), 0.1, 64250),
      extra('PR-0021', tx('مركز لمسة للجلدية', 'Lamsa Dermatology Centre'), 0.1, 38760),
      extra('PR-0027', tx('عيادات بسمة لطب الأسنان', 'Basma Dental Clinics'), 0.1, 52390),
      extra('PR-0035', tx('صيدليات نخيل', 'Nakheel Pharmacies'), 0.05, 96120),
      extra('PR-0038', tx('صيدلية روافد', 'Rawafed Pharmacy'), 0.05, 21870),
      extra('PR-0044', tx('مختبرات أثير', 'Atheer Labs'), 0.08, 33540),
      extra('PR-0047', tx('مركز نبراس للعيون', 'Nebras Eye Centre'), 0.1, 44690),
      extra('PR-0055', tx('مركز همم للعلاج الطبيعي', 'Hemam Physiotherapy Centre'), 0.1, 29810),
      extra('PR-0061', tx('مجمع عيادات الريم', 'Al-Reem Clinics Complex'), 0.1, 57320),
      extra('PR-0066', tx('مستشفى الأفق التخصصي', 'Al-Ofoq Specialist Hospital'), 0.1, 96450, 395.28),
      extra('PR-0070', tx('مركز براعم لطب الأطفال', 'Baraem Paediatrics Centre'), 0.1, 41260),
      extra('PR-0074', tx('عيادات غيم الطبية', 'Ghaim Medical Clinics'), 0.1, 23180),
      extra('PR-0079', tx('صيدلية ديم', 'Deem Pharmacy'), 0.05, 17650),
      extra('PR-0083', tx('مستشفى منار العام', 'Manar General Hospital'), 0.1, 113310),
    ],
    exceptions: [
      { kind: 'ibanUnconfirmed', providerId: 'PR-0128', amount: sr(32880), blocking: true },
      { kind: 'disputedDeduction', providerId: 'PR-0146', amount: sr(180), bookingId: 'HC-3316', ticketId: 'NB-T-2310', blocking: true },
      { kind: 'carriedOver', providerId: 'PR-0143', amount: sr(-240), blocking: false },
    ],
  },
  { id: 'ST-1448-27', status: 'transferred', weekStart: hd(J2, 26), weekEnd: hd(R, 3), transferOn: hd(R, 4), providers: 25, payments: sr(1528940), net: sr(1296415.8), wafeqEntry: 'JV-1448-0927', bankFile: 'NB-BF-1448-0027', lines: [] },
  { id: 'ST-1448-26', status: 'transferred', weekStart: hd(J2, 19), weekEnd: hd(J2, 25), transferOn: hd(J2, 26), providers: 25, payments: sr(1471205), net: sr(1248930.4), wafeqEntry: 'JV-1448-0926', bankFile: 'NB-BF-1448-0026', lines: [] },
  { id: 'ST-1448-25', status: 'transferred', weekStart: hd(J2, 12), weekEnd: hd(J2, 18), transferOn: hd(J2, 19), providers: 24, payments: sr(1402660), net: sr(1190822.15), wafeqEntry: 'JV-1448-0925', bankFile: 'NB-BF-1448-0025', lines: [] },
  { id: 'ST-1448-24', status: 'transferred', weekStart: hd(J2, 5), weekEnd: hd(J2, 11), transferOn: hd(J2, 12), providers: 24, payments: sr(1385100), net: sr(1176410.6), wafeqEntry: 'JV-1448-0924', bankFile: 'NB-BF-1448-0024', lines: [] },
]
