// Refund detail fields (Wave 4, B RF-0912 1008:4583; WAVE4_MAP §7, §11.3) — keyed by refund id, merged into data.refunds by
// seed/index.js as ONE key: `detail`. Filled by the Refunds builder.
//   title         the header card title («استرداد جزئي لزيارة منزلية»)
//   reasonDetail  the «السبب» row (null → the record's own `reason`)
//   method        refund method key: mada | visa (text only, brief rule 12)
//   approverId    who a waiting refund waits for (activity «بانتظار موافقة المالية · ماجد القرني»)
//   provider      the patient card's provider line («مستشفى طيبة · الرعاية المنزلية»); null → the record's providerName
//   providerShort the short name in the approve toast («ينخصم من تسوية طيبة 11 رجب»)
//   of            the amount the refund is part of (halalas), only for refunds without a booking in the seed
// The activity («السجل») is derived from the record's state (src/lib/domain/refund-flow.js refundTrail), so it moves on
// after Approve / Decline; for RF-0912 it reads word for word as drawn. RF-0912 is drawn; the others are fictional.
import { tx, sr } from './h'

export const REFUND_DETAILS = {
  'RF-0912': {
    detail: {
      title: tx('استرداد جزئي لزيارة منزلية', 'Partial refund for a home visit'),
      reasonDetail: tx('الفريق وصل متأخر ساعتين وما كمّل الفحص', 'The team was 2 hours late and didn’t finish the check-up'),
      method: 'mada',
      approverId: 'AD-04',
      provider: tx('مستشفى طيبة · الرعاية المنزلية', 'Taiba Hospital · Home care'),
      providerShort: tx('طيبة', 'Taiba'),
    },
  },
  'RF-0914': {
    detail: {
      title: tx('استرداد جزئي لعملية', 'Partial refund for a procedure'),
      reasonDetail: null,
      method: 'visa',
      approverId: 'AD-05',
      provider: tx('مستشفى رواء التخصصي', 'Rawa Specialist Hospital'),
      providerShort: tx('رواء', 'Rawa'),
      of: sr(9800),
    },
  },
  'RF-0915': {
    detail: {
      title: tx('استرداد جزئي لطلب صيدلية', 'Partial refund for a pharmacy order'),
      reasonDetail: tx('سيتافيل ما وصل مع الطلب', 'Cetaphil was missing from the order'),
      method: 'mada',
      approverId: null,
      provider: tx('صيدليات الريحان · فرع الياسمين', 'Al Rayhan Pharmacies · Al Yasmin'),
      providerShort: tx('الريحان', 'Al Rayhan'),
    },
  },
  'RF-0908': {
    detail: {
      title: tx('استرداد كامل لحجز', 'Full refund for a booking'),
      reasonDetail: tx('المزود ألغى الموعد: الطبيب اعتذر', 'The provider cancelled: doctor unavailable'),
      method: 'mada',
      approverId: null,
      provider: tx('مستشفى رواء التخصصي · فرع العليا', 'Rawa Specialist Hospital · Al Olaya'),
      providerShort: tx('رواء', 'Rawa'),
    },
  },
  'RF-0906': {
    detail: {
      title: tx('استرداد كامل لجلسة علاج', 'Full refund for a treatment session'),
      reasonDetail: null,
      method: 'visa',
      approverId: 'AD-04',
      provider: null,
      providerShort: tx('نبضي', 'Nabdi'),
      of: sr(450),
    },
  },
  'RF-0916': {
    detail: {
      title: tx('استرداد جزئي لجلسة علاج طبيعي', 'Partial refund for a physio session'),
      reasonDetail: tx('الجلسة انقطعت بعد 20 دقيقة', 'The session stopped after 20 minutes'),
      method: 'mada',
      approverId: 'AD-04',
      provider: tx('مركز توازن للعلاج الطبيعي', 'Tawazun Physio Centre'),
      providerShort: tx('توازن', 'Tawazun'),
      of: sr(1280),
    },
  },
  // Wave 5, fictional: the other ST-1448-28 deductions (finance.js RF-0881…0891).
  ...Object.fromEntries(
    [
      ['RF-0881', tx('استرداد كامل لسحب عينات', 'Full refund for a sample collection'), tx('مختبرات دقة الطبية', 'Diqqa Medical Labs'), tx('دقة', 'Diqqa'), 180],
      ['RF-0882', tx('مرتجع طلب صيدلية', 'Pharmacy order return'), tx('صيدلية دار الدواء', 'Dar Al-Dawa Pharmacy'), tx('دار الدواء', 'Dar Al-Dawa'), 812.4],
      ['RF-0883', tx('مرتجع طلب صيدلية', 'Pharmacy order return'), tx('صيدلية دار الدواء', 'Dar Al-Dawa Pharmacy'), tx('دار الدواء', 'Dar Al-Dawa'), 905.15],
      ['RF-0884', tx('مرتجع طلب صيدلية', 'Pharmacy order return'), tx('صيدلية دار الدواء', 'Dar Al-Dawa Pharmacy'), tx('دار الدواء', 'Dar Al-Dawa'), 640],
      ['RF-0885', tx('مرتجع طلب صيدلية', 'Pharmacy order return'), tx('صيدلية دار الدواء', 'Dar Al-Dawa Pharmacy'), tx('دار الدواء', 'Dar Al-Dawa'), 760.76],
      ['RF-0886', tx('استرداد كامل لحجز', 'Full refund for a booking'), tx('مستشفى الندى العام', 'Al-Nada General Hospital'), tx('الندى', 'Al-Nada'), 680],
      ['RF-0887', tx('استرداد جزئي لحجز', 'Partial refund for a booking'), tx('مستشفى الندى العام', 'Al-Nada General Hospital'), tx('الندى', 'Al-Nada'), 1250],
      ['RF-0888', tx('استرداد جزئي لحجز', 'Partial refund for a booking'), tx('مستشفى الأفق التخصصي', 'Al-Ofoq Specialist Hospital'), tx('الأفق', 'Al-Ofoq'), 820],
      ['RF-0889', tx('استرداد جزئي لحجز', 'Partial refund for a booking'), tx('مستشفى الأفق التخصصي', 'Al-Ofoq Specialist Hospital'), tx('الأفق', 'Al-Ofoq'), 450],
      ['RF-0890', tx('استرداد جزئي لحجز', 'Partial refund for a booking'), tx('مجمع عيادات الريم', 'Al-Reem Clinics Complex'), tx('الريم', 'Al-Reem'), 1620],
      ['RF-0891', tx('استرداد كامل لحجز', 'Full refund for a booking'), tx('مجمع عيادات الريم', 'Al-Reem Clinics Complex'), tx('الريم', 'Al-Reem'), 480],
    ].map(([id, title, provider, providerShort, of]) => [id, { detail: { title, reasonDetail: null, method: 'mada', approverId: null, provider, providerShort, of: sr(of) } }]),
  ),
}
