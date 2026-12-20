// Refunds and weekly settlements (WAVE1_MAP §6 Finance; B 1017:55 / 1017:1058 / 1017:1840). Money in halalas.
// Refund level = refundLevel() index: 0 automatic · 1 support ≤ 500 · 2 finance ≤ 2,000 · 3 finance manager.
// Moment (brief §6a): RF-0912 waiting at the finance step · RF-0908 automatic for BK-48172 · ST-1448-28 open
// (4–10 Rajab, transfer Sun 11 Rajab) · ST-1448-27 transferred.
// Extra fictional rows: RF-0916 (a 2nd refund waiting at finance: «بانتظار موافقة 3 · اثنين عند المالية وواحد عند
// المدير المالي»), and 20 more ST-1448-28 provider lines so the run holds «26 مزود» and its totals add up.
// Wave 5 (WAVE5_MAP §12.2): every ST-1448-28 deduction is a record. Lines store payments only; deductions and net are
// computed from the money rules + the refunds charged to the provider in that settlement (lib/domain/finance.js does
// the same live). 14 refunds = 9,420.00; every component (commission, VAT per line, fees, refunds) sums to the drawn
// totals, net 1,411,102.57, transfer 1,378,462.57.
import { tx, hd, ht, sr, M } from './h'
import { providerStatement } from '@/lib/domain/settlement'
import { CHARGED } from '@/lib/domain/finance'

const R = M.rajab
const J2 = M.jumada2

export const refunds = [
  { id: 'RF-0912', userId: 'U-20417', bookingId: 'HC-3307', reason: tx('استرداد جزئي لزيارة منزلية', 'Partial refund for a home visit'), level: 2, chargedTo: 'provider', providerId: 'PR-0009', providerName: tx('مستشفى طيبة', 'Taiba Hospital'), status: 'waitingFinance', amount: sr(1800), of: sr(4500), requestedAt: ht(R, 8, '11:20'), requestedBy: 'AD-07', ticketId: 'NB-T-2296', settlementId: 'ST-1448-28' },
  { id: 'RF-0914', userId: 'U-16511', bookingId: null, reason: tx('عملية ما تمّت بعد الدفع', 'Procedure not done after payment'), level: 3, chargedTo: 'provider', providerId: 'PR-0017', providerName: tx('مستشفى رواء', 'Rawa Hospital'), status: 'waitingManager', amount: sr(2600), requestedAt: ht(R, 6, '10:05'), requestedBy: 'AD-04' },
  { id: 'RF-0915', userId: 'U-20417', bookingId: 'OR-11846', reason: tx('صنف ما وصل', 'Item missing'), level: 1, chargedTo: 'provider', providerId: 'PR-0040', providerName: tx('صيدليات الريحان', 'Al Rayhan Pharmacies'), status: 'approved', amount: sr(62), requestedAt: ht(R, 6, '22:05'), requestedBy: 'AD-07', decidedAt: ht(R, 6, '22:05'), decidedBy: 'AD-07', settlementId: 'ST-1448-28' },
  { id: 'RF-0908', userId: 'U-19866', bookingId: 'BK-48172', reason: tx('المزود ألغى الموعد', 'Provider cancelled'), level: 0, chargedTo: 'provider', providerId: 'PR-0017', providerName: tx('مستشفى رواء', 'Rawa Hospital'), status: 'auto', amount: sr(1350), requestedAt: ht(R, 7, '14:11'), decidedAt: ht(R, 7, '14:11'), settlementId: 'ST-1448-28' },
  { id: 'RF-0906', userId: 'U-17320', bookingId: null, reason: tx('المريض ما عجبه العلاج', 'Patient unhappy with treatment'), level: 2, chargedTo: 'nabdi', providerId: null, providerName: tx('نبضي', 'Nabdi'), status: 'declined', amount: sr(450), requestedAt: ht(R, 4, '11:30'), requestedBy: 'AD-07', decidedAt: ht(R, 5, '09:15'), decidedBy: 'AD-04', declineReason: tx('العلاج تم حسب الخطة', 'Treatment followed the plan') },
  // Extra, fictional
  { id: 'RF-0916', userId: 'U-19530', bookingId: null, reason: tx('جلسة علاج طبيعي ما اكتملت', 'Physio session cut short'), level: 2, chargedTo: 'provider', providerId: 'PR-0128', providerName: tx('مركز توازن', 'Tawazun Centre'), status: 'waitingFinance', amount: sr(640), requestedAt: ht(R, 8, '10:50'), requestedBy: 'AD-03' },
  // Extra, fictional (Wave 5): the other ST-1448-28 deductions as records (RF-08xx stay below Wave 4's next id).
  ...[
    ['RF-0881', 'U-18742', 'PR-0146', tx('مختبرات دقة الطبية', 'Diqqa Medical Labs'), 180, tx('الفريق تأخر عن موعد سحب العينات', 'The team was late for the sample collection'), [R, 7, '09:20'], { bookingId: 'HC-3316', ticketId: 'NB-T-2310' }],
    ['RF-0882', 'U-20951', 'PR-0143', tx('صيدلية دار الدواء', 'Dar Al-Dawa Pharmacy'), 812.4, tx('مرتجع صيدلية', 'Pharmacy return'), [R, 4, '12:10']],
    ['RF-0883', 'U-21003', 'PR-0143', tx('صيدلية دار الدواء', 'Dar Al-Dawa Pharmacy'), 905.15, tx('مرتجع صيدلية', 'Pharmacy return'), [R, 5, '17:45']],
    ['RF-0884', 'U-18066', 'PR-0143', tx('صيدلية دار الدواء', 'Dar Al-Dawa Pharmacy'), 640, tx('مرتجع صيدلية', 'Pharmacy return'), [R, 6, '13:05']],
    ['RF-0885', 'U-20338', 'PR-0143', tx('صيدلية دار الدواء', 'Dar Al-Dawa Pharmacy'), 760.76, tx('مرتجع صيدلية', 'Pharmacy return'), [R, 7, '11:30']],
    ['RF-0886', 'U-15207', 'PR-0011', tx('مستشفى الندى العام', 'Al-Nada General Hospital'), 680, tx('المزود ألغى الموعد', 'Provider cancelled'), [R, 5, '10:15']],
    ['RF-0887', 'U-19530', 'PR-0011', tx('مستشفى الندى العام', 'Al-Nada General Hospital'), 440, tx('انخصم مبلغ زيادة', 'Charged too much'), [R, 6, '15:40']],
    ['RF-0888', 'U-21118', 'PR-0066', tx('مستشفى الأفق التخصصي', 'Al-Ofoq Specialist Hospital'), 245.28, tx('انخصم مبلغ زيادة', 'Charged too much'), [R, 4, '18:20']],
    ['RF-0889', 'U-17654', 'PR-0066', tx('مستشفى الأفق التخصصي', 'Al-Ofoq Specialist Hospital'), 150, tx('المزود تأخر عن الموعد', 'The provider was late'), [R, 7, '09:55']],
    ['RF-0890', 'U-22015', 'PR-0061', tx('مجمع عيادات الريم', 'Al-Reem Clinics Complex'), 914.41, tx('الخدمة ما اكتملت', 'The service wasn’t completed'), [R, 5, '14:30']],
    ['RF-0891', 'U-21877', 'PR-0061', tx('مجمع عيادات الريم', 'Al-Reem Clinics Complex'), 480, tx('المزود ألغى الموعد', 'Provider cancelled'), [R, 6, '19:10']],
  ].map(([id, userId, providerId, providerName, sar, reason, when, more = {}]) => {
    const level = sar <= 500 ? 1 : 2
    const by = level === 1 ? 'AD-07' : 'AD-04'
    const t = ht(...when)
    return { id, userId, bookingId: null, reason, level, chargedTo: 'provider', providerId, providerName, status: 'approved', amount: sr(sar), requestedAt: t, requestedBy: 'AD-07', decidedAt: t, decidedBy: by, settlementId: 'ST-1448-28', ...more }
  }),
]


/** Refunds charged to a provider inside a settlement (CHARGED from the read model: pending ones count). */
const chargedIn = (stId, providerId) =>
  refunds.filter((r) => r.settlementId === stId && r.chargedTo === 'provider' && r.providerId === providerId && CHARGED.has(r.status) && !r.settlementRelease)

/** An ST-1448-28 line: payments as stored, deductions and net from the money rules + its refund records. */
function line(providerId, providerName, rate, payments, status = 'ready', more = {}) {
  const own = chargedIn('ST-1448-28', providerId)
  const refundsSum = own.reduce((s, r) => s + r.amount, 0)
  const st = providerStatement({ gross: sr(payments), rate, refunds: refundsSum })
  return { providerId, providerName, rate, payments: st.gross, deductions: st.gross - st.net, net: st.net, status, refundIds: own.map((r) => r.id), note: null, ...more }
}

/** A transferred week (history): components from the money rules, refunds = what is left to reach the drawn net. */
function pastWeek(payments, net, commissionRate) {
  const p = sr(payments)
  const commission = Math.round(p * commissionRate)
  const fees = Math.round(p * 0.025)
  const withVat = (x) => x + Math.round(x * 0.15)
  return { payments: p, commission, fees, refunds: p - withVat(commission) - withVat(fees) - sr(net), net: sr(net) }
}

const TAIBA_PAYMENTS = 214600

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
    wafeqEntry: 'JV-1448-0928',
    wafeqCompany: tx('نبضي للخدمات الصحية', 'Nabdi Health Services'),
    bankAccount: { bank: tx('مصرف الراجحي', 'Al Rajhi Bank'), last4: '0091' },
    bankFile: null, // → 'NB-BF-1448-28' (SARIE bulk) once exported
    bankRef: null, // → 'TRF-1448-28-0091' once transferred
    // The run (WAVE5_MAP §6): exceptions → wafeq → bankFile → statements → approve → transferred. Not started on Thursday;
    // «جهّز التسوية» starts it (stamps follow the drawn run day, Sun 11 Rajab). events: { key, at, by }.
    run: { step: 'exceptions', startedAt: null, failedAt: null, events: [], statementsSentAt: null, sentForApprovalAt: null, transferredAt: null, approvedBy: null, snapshot: null },
    lines: [
      line('PR-0009', tx('مستشفى طيبة التخصصي', 'Taiba Specialist Hospital'), 0.1, TAIBA_PAYMENTS, 'ready', {
        note: tx('عمولة 10% · استرداد RF-0912', '10% commission · refund RF-0912'),
        paymentsCount: 412,
        byService: [
          { key: 'clinics', count: 286, amount: sr(128400) },
          { key: 'homeCare', count: 74, amount: sr(54900) },
          { key: 'imagingLab', count: 52, amount: sr(31300) },
        ],
      }),
      line('PR-0017', tx('مستشفى رواء التخصصي', 'Rawa Specialist Hospital'), 0.1, 168250),
      // Al Rayhan: half up gives 4,562.53 / 47,617.47 (Figma draws 4,562.52 / 47,617.48; brief §6a: computed wins).
      line('PR-0040', tx('صيدليات الريحان الطبية', 'Al Rayhan Pharmacies'), 0.05, 52180),
      line('PR-0128', tx('مركز توازن للعلاج الطبيعي', 'Tawazun Physiotherapy Centre'), 0.1, 38400, 'onHold', { note: tx('آيبان جديد', 'New IBAN') }),
      line('PR-0146', tx('مختبرات دقة الطبية', 'Diqqa Medical Labs'), 0.1, 24960, 'disputed', { note: tx('فيه اعتراض', 'Disputed'), ticketId: 'NB-T-2310', bookingId: 'HC-3316' }),
      line('PR-0143', tx('صيدلية دار الدواء', 'Dar Al-Dawa Pharmacy'), 0.05, 3150, 'carriedOver', { note: tx('مرتجعات', 'Returns') }),
      // Extra, fictional (payments per WAVE5_MAP §12.2 so every component ties)
      line('PR-0024', tx('مركز الرؤية للعيون', 'Al-Ruya Eye Centre'), 0.1, 61240),
      line('PR-0031', tx('عيادات نجد سمايل لطب الأسنان', 'Najd Smile Dental Clinics'), 0.1, 88404.86),
      line('PR-0052', tx('مختبرات وتين', 'Wateen Labs'), 0.08, 47310),
      line('PR-0058', tx('مجمع عيادات الأندلس', 'Al-Andalus Clinics Complex'), 0.1, 72890.33),
      line('PR-0063', tx('عيادات سمع الطبية', 'Samaa Medical Clinics'), 0.1, 18907.44),
      line('PR-0011', tx('مستشفى الندى العام', 'Al-Nada General Hospital'), 0.1, 121480),
      line('PR-0014', tx('مجمع عيادات الياسمين', 'Al-Yasmin Clinics Complex'), 0.1, 64266.68),
      line('PR-0021', tx('مركز لمسة للجلدية', 'Lamsa Dermatology Centre'), 0.1, 38760),
      line('PR-0027', tx('عيادات بسمة لطب الأسنان', 'Basma Dental Clinics'), 0.1, 52390),
      line('PR-0035', tx('صيدليات نخيل', 'Nakheel Pharmacies'), 0.05, 120343.14),
      line('PR-0038', tx('صيدلية روافد', 'Rawafed Pharmacy'), 0.05, 21896.86),
      line('PR-0044', tx('مختبرات أثير', 'Atheer Labs'), 0.08, 33540),
      line('PR-0047', tx('مركز نبراس للعيون', 'Nebras Eye Centre'), 0.1, 44690),
      line('PR-0055', tx('مركز همم للعلاج الطبيعي', 'Hemam Physiotherapy Centre'), 0.1, 29817.37),
      line('PR-0061', tx('مجمع عيادات الريم', 'Al-Reem Clinics Complex'), 0.1, 57320),
      line('PR-0066', tx('مستشفى الأفق التخصصي', 'Al-Ofoq Specialist Hospital'), 0.1, 96450),
      line('PR-0070', tx('مركز براعم لطب الأطفال', 'Baraem Paediatrics Centre'), 0.1, 41260),
      line('PR-0074', tx('عيادات غيم الطبية', 'Ghaim Medical Clinics'), 0.1, 23155.58),
      line('PR-0079', tx('صيدلية ديم', 'Deem Pharmacy'), 0.05, 17650),
      line('PR-0083', tx('مستشفى منار العام', 'Manar General Hospital'), 0.1, 89067.74),
    ],
    exceptions: [
      { kind: 'ibanUnconfirmed', providerId: 'PR-0128', amount: sr(32880), blocking: true },
      // Diqqa's disputed 180 doesn't stop the transfer (Figma: Diqqa is paid with the dispute noted).
      { kind: 'disputedDeduction', providerId: 'PR-0146', amount: sr(180), bookingId: 'HC-3316', ticketId: 'NB-T-2310', blocking: false },
      { kind: 'carriedOver', providerId: 'PR-0143', amount: sr(-240), blocking: false },
    ],
  },
  // ST-1448-27 as drawn (B 1019:4958): JV-1448-0915, transferred by Hind Sun 4 Rajab 9:48, reached Mon 5 Rajab.
  {
    id: 'ST-1448-27', status: 'transferred', weekStart: hd(J2, 26), weekEnd: hd(R, 3), transferOn: hd(R, 4), providers: 25,
    payments: sr(1528940), commission: sr(141380), fees: sr(38223.5), refunds: sr(25980.17), net: sr(1296415.8),
    wafeqEntry: 'JV-1448-0915', bankFile: 'NB-BF-1448-27', bankRef: 'TRF-1448-27-0091', approvedBy: 'AD-05', reachedOn: hd(R, 5),
    events: [
      { key: 'wafeq', at: ht(R, 4, '06:38') },
      { key: 'bankFile', at: ht(R, 4, '07:02') },
      { key: 'statements', at: ht(R, 4, '07:02') },
      { key: 'transferred', at: ht(R, 4, '09:48'), by: 'AD-05' },
      { key: 'reached', at: ht(R, 5, '09:00') },
    ],
    lines: [],
  },
  { id: 'ST-1448-26', status: 'transferred', weekStart: hd(J2, 19), weekEnd: hd(J2, 25), transferOn: hd(J2, 26), providers: 25, ...pastWeek(1471205, 1248930.4, 0.0925), wafeqEntry: 'JV-1448-0902', bankFile: 'NB-BF-1448-26', bankRef: 'TRF-1448-26-0091', approvedBy: 'AD-05', reachedOn: hd(J2, 27), lines: [] },
  { id: 'ST-1448-25', status: 'transferred', weekStart: hd(J2, 12), weekEnd: hd(J2, 18), transferOn: hd(J2, 19), providers: 24, ...pastWeek(1402660, 1190822.15, 0.0925), wafeqEntry: 'JV-1448-0889', bankFile: 'NB-BF-1448-25', bankRef: 'TRF-1448-25-0091', approvedBy: 'AD-05', reachedOn: hd(J2, 20), lines: [] },
  { id: 'ST-1448-24', status: 'transferred', weekStart: hd(J2, 5), weekEnd: hd(J2, 11), transferOn: hd(J2, 12), providers: 24, ...pastWeek(1385100, 1176410.6, 0.0925), wafeqEntry: 'JV-1448-0876', bankFile: 'NB-BF-1448-24', bankRef: 'TRF-1448-24-0091', approvedBy: 'AD-05', reachedOn: hd(J2, 13), lines: [] },
]

/**
 * Points & commission rules (B 1017:2544). Point value = 5 halalas (user decision; Figma «نقطة = 1 ر.س» is wrong).
 * scheduled: changes confirmed for a later date (applied when the demo clock passes appliesFrom). history: the drawn
 * change log, newest first (new confirmed changes are prepended by the rules action).
 */
const J1 = M.jumada1
export const rules = {
  points: { earnRate: 0.02, pointValueHalalas: 5, validityMonths: 12, liabilityPoints: 386240, holders: 41280, expiringThisMonth: 18420, redeemedThisMonth: 52610 },
  // supply (Wave 6, lead decision 1): Nabdi Supply commission, 4% of the pre-VAT item value since 1 Muharram 1448
  // (AU-20790), no VAT on it, off the supplier's net. Not a Finance field (COMMISSION_FIELDS): Supply › Commissions
  // changes it through the same scheduled / history pattern (rule 'commissions.supply').
  commissions: { centre: 0.1, pharmacy: 0.05, firstBooking: 0.15, addOn: 0.05, referralMonths: 6, charity: null, supply: 0.04 },
  scheduled: [],
  history: [
    { id: 'RC-0003', rule: 'commissions.pharmacy', before: 0.04, after: 0.05, appliesFrom: hd(J1 + 1, 1), by: 'AD-05', at: ht(J1, 20, '11:30') },
    { id: 'RC-0002', rule: 'points.validityMonths', before: 6, after: 12, appliesFrom: hd(M.rabi2, 1), by: 'AD-05', at: ht(M.rabi1, 22, '16:40'), auditId: 'AU-20815' },
    { id: 'RC-0001', rule: 'commissions.referralMonths', before: 3, after: 6, appliesFrom: hd(M.safar, 1), by: 'AD-01', at: ht(M.muharram, 20, '10:00') },
  ],
}
